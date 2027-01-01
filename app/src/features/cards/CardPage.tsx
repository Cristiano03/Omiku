import { useNavigate, useParams, useSearchParams } from "react-router";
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
import { userMessage } from "../../services/errors";
import type { Card } from "../../services/scryfall";
import { addToCollection, addToWishlist, editCopies, editWish, useCollection, useWishlist } from "../collection";
import { CardBackground, CardHero } from "./CardHero";
import { CardSummary } from "./CardSummary";
import { OracleLine } from "./OracleText";
import { OwnershipCard } from "./OwnershipCard";
import { PrintRow } from "./PrintRow";
import { useCard, usePrints } from "./useCard";
import { useDecksWithCard } from "../decks/data";
import { addToDeck } from "../decks/DeckSheets";
import { Link } from "react-router";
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
  const card = useCard(id);
  const collection = useCollection();
  const wishlist = useWishlist();

  if (card.isPending)
    return (
      <Screen>
        <DetailHeader parent="/search" back={back} />
        <div className={styles.loading} role="status" aria-label="Loading card">
          <Spinner />
        </div>
      </Screen>
    );
  if (card.isError)
    return (
      <Screen>
        <DetailHeader parent="/search" back={back} />
        <EmptyState icon="alert" title="Can't open this card" text={userMessage(card.error)} primary={{ label: "Try again", onPress: () => card.refetch() }} />
      </Screen>
    );

  const c = card.data;
  // Copies of this card in any printing (the collection list has names, not oracle ids).
  const copies = (collection.data ?? []).filter((g) => g.name === c.name);
  const wish = wishlist.data?.find((w) => w.oracleId === c.oracleId);
  return (
    <>
      <CardBackground card={c} />
      <Screen>
        <DetailHeader parent="/search" back={back} />
        <div className={styles.content}>
          <CardHero card={c} />
          <CardSummary card={c} />
          <OwnershipCard copies={copies} wish={wish} onAddCopy={() => addToCollection(c)} onOpenCopy={editCopies} />
          <div className={styles.tabs}>
            <SectionTabs label="Card sections" tabs={TABS} value={tab} onChange={(t) => setParams((p) => (p.set("tab", t), p), { replace: true })} />
            <div className={styles.panel} role="tabpanel">
              {tab === "card" && <CardTab card={c} />}
              {tab === "printings" && <PrintingsTab card={c} />}
              {tab === "decks" && <DecksTab card={c} />}
            </div>
          </div>
        </div>
      </Screen>
      <ActionBar
        side={
          wish
            ? { icon: "star-filled", label: "On your wishlist", active: true, onPress: () => editWish(wish) }
            : { icon: "star", label: "Add to wishlist", onPress: () => addToWishlist(c) }
        }
        // Figma: a card you own goes into a deck; one you don't goes into the collection first.
        primary={copies.length ? { label: "Add to a deck", icon: "deck-box", onPress: () => addToDeck(c) } : { label: "Add to collection", icon: "plus", onPress: () => addToCollection(c) }}
      />
    </>
  );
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

function PrintingsTab({ card }: { card: Card }) {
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
          {(p) => <PrintRow key={p.id} print={p} current={p.id === card.id} onPress={() => navigate(`/card/${p.id}?tab=printings`, { replace: true })} />}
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
