import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { toast } from "../../components/feedback/Toast";
import { ActionBar } from "../../components/layout/ActionBar";
import { Sheet } from "../../components/layout/Sheet";
import { Badge } from "../../components/ui/Badge";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { FieldRow } from "../../components/ui/FieldRow";
import { PriceSource } from "../../components/ui/PriceSource";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { SearchField } from "../../components/ui/SearchField";
import { Spinner } from "../../components/ui/Spinner";
import { formatPrice, formatPriceWhole } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { createDeck, importToDeck, suggestedColor, type DeckColor } from "../../services/omiku/decks";
import { splitName, type Card } from "../../services/scryfall";
import { useCard } from "../cards/useCard";
import { useCollection } from "../collection";
import { save } from "../collection/data";
import { setDraft } from "../import/store";
import { useCardSearch } from "../search/useCardSearch";
import { BoxColorSheet } from "./BoxColorSheet";
import { BUILD_ROLES, buildFromCollection, colorNames, type BuildRole, type Pick } from "./deckStats";
import { refreshDecks, useDecks, useOwnedCards } from "./data";
import { CardRow } from "./Rows";
import styles from "./NewDeck.module.css";


/** New deck (/decks/new): 1 · choose the commander, 2 (?commander=printing id) · how to start, then the box colour. */
export function NewDeckPage() {
  const [params] = useSearchParams();
  const commander = params.get("commander") ?? "";
  const build = params.has("build");
  return (
    <Screen>
      <DetailHeader parent="/decks" />
      <div className={styles.page}>{commander ? build ? <Build printingId={commander} /> : <Start printingId={commander} /> : <ChooseCommander />}</div>
    </Screen>
  );
}

function ChooseCommander() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const search = useCardSearch(text.trim() ? `${text} is:commander game:paper` : "");
  const collection = useCollection();
  const decks = useDecks();
  const pick = (printingId: string) => navigate(`/decks/new?commander=${printingId}`);
  // shortcut: "legend you own" = a legendary creature in the collection; planeswalkers that can lead show up in search.
  const legends = [...new Map((collection.data ?? []).filter((g) => /Legendary.*Creature/.test(g.typeLine)).map((g) => [g.name, g])).values()];
  const leads = (name: string) => decks.data?.find((d) => d.commanders.split(" + ").includes(name));
  const ownedNames = new Set((collection.data ?? []).map((g) => g.name));

  return (
    <>
      <PageHeader title="New deck" subtitle="Step 1 of 3 · Choose your commander" />
      <SearchField value={text} onChange={setText} placeholder="Search a legendary creature" />
      {text.trim() ? (
        <section className={styles.section}>
          <div className={styles.head}>
            <h2 className="t-subtitle-m">Results</h2>
            {search.data && <span className={`${styles.muted} t-body-s`}>{search.data.pages[0].total} legends</span>}
          </div>
          {search.isFetching && !search.data ? (
            <div className={styles.loading} role="status" aria-label="Searching">
              <Spinner />
            </div>
          ) : search.isError ? (
            <p className={`${styles.muted} t-body-s`}>{userMessage(search.error)}</p>
          ) : (
            <div>
              {(search.data?.pages.flatMap((p) => p.cards) ?? []).slice(0, 30).map((c) => (
                <CardRow
                  key={c.id}
                  image={c.image?.small ?? null}
                  name={c.name}
                  manaCost={c.manaCost}
                  typeLine={c.typeLine}
                  detail={ownedNames.has(c.name) ? "Owned" : `Not in your collection · ${formatPrice(c.priceEur)}`}
                  onOpen={() => pick(c.id)}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        legends.length > 0 && (
          <section className={styles.section}>
            <div className={styles.head}>
              <h2 className="t-subtitle-m">From your collection</h2>
              <span className={`${styles.muted} t-body-s`}>
                {legends.length} {legends.length === 1 ? "legend" : "legends"} you own
              </span>
            </div>
            <div>
              {legends.map((g) => {
                const deck = leads(g.name);
                return (
                  <CardRow
                    key={g.name}
                    image={g.image}
                    name={g.name}
                    manaCost=""
                    typeLine={g.typeLine}
                    detail={["Owned", g.finish !== "nonfoil" && (g.finish === "foil" ? "Foil" : "Etched"), deck ? `leads ${deck.name}` : "not leading a deck yet"].filter(Boolean).join(" · ")}
                    onOpen={() => pick(g.printingId)}
                  />
                );
              })}
            </div>
          </section>
        )
      )}
    </>
  );
}

type Way = "import" | "empty";

function Start({ printingId }: { printingId: string }) {
  const navigate = useNavigate();
  const card = useCard(printingId);
  const owned = useOwnedCards();
  const [way, setWay] = useState<Way | null>(null);
  const [busy, setBusy] = useState(false);

  if (card.isPending)
    return (
      <div className={styles.loading} role="status" aria-label="Loading commander">
        <Spinner />
      </div>
    );
  if (card.isError) return <EmptyState icon="alert" title="Can't open this card" text={userMessage(card.error)} primary={{ label: "Try again", onPress: () => card.refetch() }} />;
  const c: Card = card.data;
  const short = splitName(c).title;

  const create = async (color: DeckColor) => {
    setBusy(true);
    let id = 0;
    const ok = await save(async () => {
      id = await createDeck({ name: short, color, commander: { printingId: c.id, oracleId: c.oracleId } });
    });
    setBusy(false);
    if (!ok) return;
    await refreshDecks();
    setWay(null);
    if (way === "import") {
      setDraft({ target: "deck", deck: { id, name: short }, source: "paste", text: "", file: undefined });
      navigate(`/import?deck=${id}`, { replace: true });
    } else navigate(`/deck/${id}`, { replace: true });
  };

  return (
    <>
      <PageHeader title="New deck" subtitle="Step 2 of 3 · How do you want to start?" />
      <section className={styles.section}>
        <div className={styles.head}>
          <h2 className="t-subtitle-m">Commander</h2>
          <span className={`${styles.muted} t-body-s`}>
            {short} · {colorNames(c.colors)}
          </span>
        </div>
        <CardRow image={c.image?.small ?? null} name={c.name} manaCost={c.manaCost} typeLine={c.typeLine} detail={c.canBeCommander ? undefined : "Not a commander: pick a legendary creature"} />
      </section>
      <div className={styles.ways}>
        {owned.data && (
          <button type="button" className={styles.way} onClick={() => navigate(`/decks/new?commander=${c.id}&build=1`)}>
            <span className={styles.wayHead}>
              <span className="t-title-s">Build from your collection</span>
              <Badge label="Suggested" />
            </span>
            <span className={`${styles.muted} t-body-s`}>
              We fill {filled(buildFromCollection(owned.data, c, "free").picks)} of 99 slots with cards you own that fit {short}. You review every card before saving.
            </span>
          </button>
        )}
        <button type="button" className={styles.way} onClick={() => setWay("import")}>
          <span className="t-title-s">Import a list</span>
          <span className={`${styles.muted} t-body-s`}>Paste a decklist exported from Moxfield, Archidekt or MTGGoldfish.</span>
        </button>
        <button type="button" className={styles.way} onClick={() => setWay("empty")}>
          <span className="t-title-s">Start empty</span>
          <span className={`${styles.muted} t-body-s`}>Just the commander. You add the cards in Edit deck.</span>
        </button>
      </div>
      <BoxColorSheet
        open={way !== null}
        onClose={() => setWay(null)}
        initial={suggestedColor(c.colors)}
        subtitle={`Suggested from ${short}’s colors`}
        media={c.image && <img className={styles.thumb} src={c.image.small} alt="" />}
        action="Continue"
        busy={busy}
        onPick={(color) => void create(color)}
      />
    </>
  );
}

const filled = (picks: Record<BuildRole, Pick[]>) => Object.values(picks).flat().reduce((n, p) => n + p.qty, 0);

/** Step 3 · From your collection: role slots filled with cards you own; tap a role to change its cards. */
function Build({ printingId }: { printingId: string }) {
  const navigate = useNavigate();
  const card = useCard(printingId);
  const owned = useOwnedCards();
  const [use, setUse] = useState<"free" | "any">("free");
  // Cards the player took out or put in by hand, per role.
  const [changes, setChanges] = useState<{ out: Set<string>; in: Map<BuildRole, Pick[]> }>({ out: new Set(), in: new Map() });
  const [role, setRole] = useState<BuildRole | null>(null);
  const [coloring, setColoring] = useState(false);
  const [busy, setBusy] = useState(false);

  if (card.isPending || owned.isPending)
    return (
      <div className={styles.loading} role="status" aria-label="Picking cards">
        <Spinner />
      </div>
    );
  if (card.isError || owned.isError)
    return <EmptyState icon="alert" title="Can't build the deck" text={userMessage(card.error ?? owned.error)} primary={{ label: "Try again", onPress: () => (card.refetch(), owned.refetch()) }} />;
  const c = card.data;
  const short = splitName(c).title;
  const built = buildFromCollection(owned.data, c, use);
  const final = Object.fromEntries(
    BUILD_ROLES.map(([r]) => [r, [...built.picks[r].filter((p) => !changes.out.has(p.oracleId)), ...(changes.in.get(r) ?? [])]]),
  ) as Record<BuildRole, Pick[]>;
  const total = filled(final);
  const value = Object.values(final).flat().reduce((n, p) => n + (p.priceEur ?? 0) * p.qty, 0);
  const toggle = (r: BuildRole, p: Pick, on: boolean) =>
    setChanges((x) => {
      const out = new Set(x.out);
      const added = new Map(x.in);
      const mine = added.get(r) ?? [];
      if (on) {
        out.delete(p.oracleId);
        if (!built.picks[r].some((q) => q.oracleId === p.oracleId)) added.set(r, [...mine, p]);
      } else {
        out.add(p.oracleId);
        added.set(r, mine.filter((q) => q.oracleId !== p.oracleId));
      }
      return { out, in: added };
    });

  const create = async (color: DeckColor) => {
    setBusy(true);
    let id = 0;
    const ok = await save(async () => {
      id = await createDeck({ name: short, color, commander: { printingId: c.id, oracleId: c.oracleId } });
      const rows = Object.values(final).flat().map((p) => ({ printingId: p.printingId, qty: p.qty, commander: false, exact: true }));
      if (rows.length) await importToDeck(id, rows);
    });
    setBusy(false);
    if (!ok) return;
    await refreshDecks();
    setColoring(false);
    toast({ label: `${short} created with ${total + 1} cards`, icon: "deck-box" });
    navigate(`/deck/${id}`, { replace: true });
  };

  const shownRole = role && BUILD_ROLES.find(([r]) => r === role);
  return (
    <>
      <PageHeader title="From your collection" subtitle="Step 3 of 3 · Check what we picked" />
      <div className={styles.summary}>
        <span className="t-title-s">{total} of 99 slots filled</span>
        <span className={styles.track}>
          <span style={{ transform: `scaleX(${Math.min(1, total / 99)})` }} />
        </span>
        <span className={styles.summaryLine}>
          <span className={`${styles.muted} t-body-s`}>
            All legal in {short}’s colors · {formatPriceWhole(value)} of cards you already own
          </span>
          <PriceSource />
        </span>
      </div>
      <section className={styles.section}>
        <h2 className={`${styles.muted} t-body-s`}>Use cards</h2>
        <SegmentedControl
          label="Use cards"
          options={[
            { label: "Not in other decks", value: "free" },
            { label: "Any I own", value: "any" },
          ]}
          value={use}
          onChange={(u) => (setUse(u), setChanges({ out: new Set(), in: new Map() }))}
        />
      </section>
      <section className={styles.section}>
        <h2 className={`${styles.muted} t-body-s`}>Picked by role</h2>
        <div className={styles.group}>
          {BUILD_ROLES.map(([r, label, target]) => (
            <FieldRow key={r} label={label} value={`${filled({ [r]: final[r] } as Record<BuildRole, Pick[]>)} of ${target}`} onPress={() => setRole(r)} />
          ))}
        </div>
        <p className={`${styles.muted} t-caption`}>
          Tap a role to swap cards. {99 - total > 0 && `The ${99 - total} empty slots stay open: fill them later in Edit → Discover, also with cards you don’t own.`}
        </p>
      </section>
      <ActionBar primary={{ label: `Create deck with ${total + 1} cards`, onPress: () => setColoring(true) }} />
      <Sheet open={!!role} onClose={() => setRole(null)} closeButton title={shownRole ? shownRole[1] : ""} subtitle="Tap a card to take it out or put it in">
        {role && (
          <div className={styles.chips}>
            {[...final[role], ...built.spare[role].filter((p) => !final[role].some((q) => q.oracleId === p.oracleId)).slice(0, 30)].map((p) => {
              const on = final[role].some((q) => q.oracleId === p.oracleId);
              return <Chip key={p.oracleId} label={p.qty > 1 ? `${p.qty} × ${p.name}` : p.name} selected={on} onToggle={() => toggle(role, p, !on)} />;
            })}
          </div>
        )}
      </Sheet>
      <BoxColorSheet
        open={coloring}
        onClose={() => setColoring(false)}
        initial={suggestedColor(c.colors)}
        subtitle={`Suggested from ${short}’s colors`}
        media={c.image && <img className={styles.thumb} src={c.image.small} alt="" />}
        action={`Create deck with ${total + 1} cards`}
        busy={busy}
        onPick={(color) => void create(color)}
      />
    </>
  );
}
