import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { ManaSymbol, parseManaCost } from "../../components/mana/ManaSymbol";
import { Badge } from "../../components/ui/Badge";
import { DetailRow } from "../../components/ui/DetailRow";
import { EmptyState } from "../../components/ui/EmptyState";
import { SectionTabs } from "../../components/ui/SectionTabs";
import { LongList } from "../../components/ui/LongList";
import { Spinner } from "../../components/ui/Spinner";
import { StatTile } from "../../components/ui/StatTile";
import { swapOrigin } from "../../lib/flight";
import { askTilt, canTilt } from "../../lib/Tilt";
import { userMessage } from "../../services/errors";
import type { Card } from "../../services/scryfall";
import { addToCollection, addToWishlist, editCopies, editWish, useCollection, useWishlist } from "../collection";
import { CardBackground, CardHero } from "./CardHero";
import { CardSummary } from "./CardSummary";
import { OracleLine } from "./OracleText";
import { OwnershipCard } from "./OwnershipCard";
import { PrintRow } from "./PrintRow";
import { replaceInStack, type StackCard } from "./cardStack";
import { cardQuery, useCard, usePrints } from "./useCard";
import { ArtistCredits } from "../decks/ArtistCredits";
import { useDecksWithCard } from "../decks/data";
import { addToDeck } from "../decks/DeckSheets";
import styles from "./CardPage.module.css";

type Tab = "card" | "printings" | "decks";
const TABS = [
  { label: "Card", value: "card" },
  { label: "Printings", value: "printings" },
  { label: "In decks", value: "decks" },
] as const satisfies { label: string; value: Tab }[];

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Card Detail (/card/:id, id = Scryfall printing id). Tabs live in ?tab= with replace. */
export function CardPage({ paneId }: { paneId?: string } = {}) {
  const params0 = useParams();
  const id = paneId ?? params0.id ?? "";
  const back = paneId === undefined;
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.value === params.get("tab")) ? params.get("tab") : "card") as Tab;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const card = useCard(id);
  const collection = useCollection();
  const wishlist = useWishlist();
  const c = card.data;

  // The list this card was opened from, if any. Its image is shown at once, while the card is still loading.
  const { state } = useLocation() as { state: { stack?: StackCard[] } | null };
  const stack = (back && state?.stack) || [];
  const at = stack.findIndex((x) => x.id === id);
  const near = (step: number) => (at >= 0 && stack.length > 1 ? stack[(at + step + stack.length) % stack.length] : null);
  const shown = at >= 0 ? stack[at] : c && { id, image: c.image?.normal ?? null };
  const [behind, before] = [near(1), near(-1)];
  const [nextId, previousId] = [behind?.id, before?.id];
  useEffect(() => {
    for (const x of [nextId, previousId]) if (x) void queryClient.prefetchQuery(cardQuery(x));
  }, [nextId, previousId, queryClient]);
  const swipe = (step: 1 | -1) => {
    const to = near(step);
    if (!to) return;
    swapOrigin(`card:${id}`, `card:${to.id}`);
    navigate({ pathname: `/card/${to.id}`, search: params.toString() }, { replace: true, state });
  };

  const tilt = useTiltHint(back);
  // Copies of this card in any printing (the collection list has names, not oracle ids).
  const copies = c ? (collection.data ?? []).filter((g) => g.name === c.name) : [];
  const wish = c && wishlist.data?.find((w) => w.oracleId === c.oracleId);
  return (
    <>
      {c && <CardBackground colors={c.colors} />}
      <Screen>
        <DetailHeader
          parent="/search"
          back={back}
          hint={
            tilt.ask && (
              <button type="button" className={`${styles.tilt} t-body-s`} onClick={tilt.ask}>
                Tilt to see it shine
              </button>
            )
          }
        />
        <div className={styles.content}>
          {shown && !card.isError && (
            <CardHero card={shown} name={c?.name ?? ""} behind={behind} foil={copies.some((g) => g.printingId === id && g.finish !== "nonfoil")} gyro={tilt.on} onSwipe={swipe} />
          )}
          {card.isPending ? (
            <div className={styles.loading} role="status" aria-label="Loading card">
              <Spinner />
            </div>
          ) : card.isError ? (
            <EmptyState icon="alert" title="Can't open this card" text={userMessage(card.error)} primary={{ label: "Try again", onPress: () => card.refetch() }} />
          ) : (
            <>
              <CardSummary card={card.data} />
              <OwnershipCard copies={copies} wish={wish} onAddCopy={() => addToCollection(card.data)} onOpenCopy={editCopies} />
              <div className={styles.tabs}>
                <SectionTabs label="Card sections" tabs={TABS} value={tab} onChange={(t) => setParams((p) => (p.set("tab", t), p), { replace: true, state })} />
                <div className={styles.panel} role="tabpanel">
                  {tab === "card" && <CardTab card={card.data} />}
                  {tab === "printings" && <PrintingsTab card={card.data} stack={stack} />}
                  {tab === "decks" && <DecksTab card={card.data} />}
                </div>
              </div>
              {/* Only the card behind: the one in front is whole and shows its own artist. */}
              {behind && <ArtistCredits printingIds={[behind.id]} />}
            </>
          )}
        </div>
      </Screen>
      {c && (
        <ActionBar
          side={
            wish
              ? { icon: "star-filled", label: "On your wishlist", active: true, onPress: () => editWish(wish) }
              : { icon: "star", label: "Add to wishlist", onPress: () => addToWishlist(c) }
          }
          // Figma: a card you own goes into a deck; one you don't goes into the collection first.
          primary={copies.length ? { label: "Add to a deck", icon: "deck-box", onPress: () => addToDeck(c) } : { label: "Add to collection", icon: "plus", onPress: () => addToCollection(c) }}
        />
      )}
    </>
  );
}

const TILT_KEY = "omiku:tilt"; // "on" = cards follow the phone, "seen" = the chip had its turn

/** "Tilt to see it shine" (Figma): once, on the first card page opened on a phone that can feel it. */
function useTiltHint(page: boolean) {
  const [state, setState] = useState(() => (page && canTilt() ? (localStorage.getItem(TILT_KEY) ?? "ask") : "seen"));
  useEffect(() => {
    if (state === "ask") localStorage.setItem(TILT_KEY, "seen");
  }, [state]);
  const ask = async () => {
    const next = (await askTilt()) ? "on" : "seen";
    localStorage.setItem(TILT_KEY, next);
    setState(next);
  };
  // shortcut: iPhone forgets the permission when the app is reopened and the card only follows the scroll; ask again on a tap if it is missed.
  return { on: state === "on", ask: state === "ask" ? () => void ask() : undefined };
}

function CardTab({ card }: { card: Card }) {
  const navigate = useNavigate();
  const rules = () => navigate(`/card/${card.id}/rules`);
  const commander = card.legalities.commander;
  return (
    <>
      {card.oracleText && (
        <div className={`${styles.oracle} t-body-m`}>
          {card.oracleText.split("\n").map((line, i) => (line ? <OracleLine key={i} text={line} /> : <hr key={i} className={styles.faceBreak} />))}
        </div>
      )}
      <section className={styles.section}>
        <h2 className="t-title-s">Details</h2>
        <div className={styles.stats}>
          <StatTile value={card.manaValue} label="Mana value" />
          <StatTile value={card.power != null ? `${card.power}/${card.toughness}` : "—"} label="Power / Tough." />
          <StatTile value={capital(card.rarity)} label="Rarity" />
        </div>
        <div className={styles.list}>
          {card.manaCost && (
            <div className={styles.costRow}>
              <span className={`${styles.muted} t-body-s`}>Mana cost</span>
              <span className={styles.pips} aria-label={card.manaCost}>
                {parseManaCost(card.manaCost).map((s, i) => (
                  <ManaSymbol key={i} symbol={s} size={18} />
                ))}
              </span>
            </div>
          )}
          <DetailRow label="Type" value={card.typeLine} />
          <DetailRow label="Set" value={`${card.setName} · #${card.number}`} />
          <DetailRow label="Artist" value={card.artist} />
        </div>
      </section>
      <section className={styles.section}>
        <h2 className="t-title-s">Legality</h2>
        <div className={styles.list}>
          <div className={styles.format}>
            <span className="t-body-m">Commander</span>
            <span className={styles.badges}>
              {commander === "legal" ? (
                <Badge tone="accent" icon="check" label="Legal" />
              ) : (
                <Badge tone="warning" label={commander === "banned" ? "Banned" : "Not legal"} />
              )}
              {card.canBeCommander && <Badge tone="accent" icon="crown" label="Can be your commander" />}
            </span>
          </div>
          <DetailRow label="Other formats" value="Show" onPress={rules} />
          <DetailRow label="Rules and rulings" value="Show" onPress={rules} />
        </div>
      </section>
    </>
  );
}

function PrintingsTab({ card, stack }: { card: Card; stack: StackCard[] }) {
  const navigate = useNavigate();
  const prints = usePrints(card);
  if (prints.isPending)
    return (
      <div className={styles.loading} role="status" aria-label="Loading printings">
        <Spinner />
      </div>
    );
  if (prints.isError) return <p className={`${styles.note} t-body-s`}>{userMessage(prints.error)}</p>;
  const list = prints.data;
  // The printing takes the place of the one shown, so swiping goes on from there.
  const open = (p: Card) =>
    navigate(`/card/${p.id}?tab=printings`, { replace: true, state: { stack: replaceInStack(stack, card.id, { id: p.id, image: p.image?.normal ?? null }) } });
  return (
    <section className={styles.section}>
      <div>
        <h2 className="t-title-s">Printings</h2>
        <p className={`${styles.muted} t-body-xs`}>
          {list.length} {list.length === 1 ? "printing" : "printings"}
        </p>
      </div>
      <div className={styles.list}>
        <LongList name="printings" items={list}>
          {(p) => <PrintRow key={p.id} print={p} current={p.id === card.id} onPress={() => open(p)} />}
        </LongList>
      </div>
      <p className={`${styles.muted} t-caption`}>Tap a printing to preview it and update the price.</p>
    </section>
  );
}

function DecksTab({ card }: { card: Card }) {
  const decks = useDecksWithCard(card.oracleId);
  if (decks.isPending && decks.fetchStatus === "fetching")
    return (
      <div className={styles.loading} role="status" aria-label="Loading decks">
        <Spinner />
      </div>
    );
  if (!decks.data?.length) return <p className={`${styles.note} t-body-s`}>Not in any of your decks yet.</p>;
  return (
    <div className={styles.list}>
      {decks.data.map((d) => (
        <Link key={`${d.id}:${d.commander}`} to={`/deck/${d.id}`} className={`${styles.deckRow} t-body-m`}>
          <span>{d.name}</span>
          <span className={`${styles.muted} t-body-s`}>{d.commander ? "Commander" : `${d.qty} ${d.qty === 1 ? "copy" : "copies"}`}</span>
        </Link>
      ))}
    </div>
  );
}
