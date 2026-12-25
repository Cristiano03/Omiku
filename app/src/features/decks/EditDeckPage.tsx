import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { PillTabs } from "../../components/ui/PillTabs";
import { LongList } from "../../components/ui/LongList";
import { SearchField } from "../../components/ui/SearchField";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Spinner } from "../../components/ui/Spinner";
import { Stepper } from "../../components/ui/Stepper";
import { formatPrice } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { addFromCollection, changeCard, type Deck, type DeckCard } from "../../services/omiku/decks";
import type { Card } from "../../services/scryfall";
import { useCollection } from "../collection";
import { save } from "../collection/data";
import { useCardSearch } from "../search/useCardSearch";
import { ArtistCredits } from "./ArtistCredits";
import { refreshDecks, useDeck } from "./data";
import { openCardInDeck } from "./DeckSheets";
import { CardRow, DeckRow, RowButton } from "./Rows";
import { countCards, groupByType } from "./sections";
import styles from "./EditDeck.module.css";

type Tab = "list" | "collection" | "discover";
const TABS: { label: string; value: Tab }[] = [
  { label: "Decklist", value: "list" },
  { label: "Collection", value: "collection" },
  { label: "Discover", value: "discover" },
];
// Basic lands and "any number of cards named …" can have more than one copy.
const many = (r: { typeLine: string; oracleText: string }) => /Basic Land/.test(r.typeLine) || /any number of cards named/i.test(r.oracleText);
const fits = (deck: Deck, colors: string[]) => colors.every((c) => (deck.colors as string[]).includes(c));

/** Edit deck (/deck/:id/edit?tab=): the decklist with − / +, cards from your collection, new cards from Scryfall. */
export function EditDeckPage() {
  const id = Number(useParams().id);
  const deck = useDeck(id);
  return (
    <Screen>
      <DetailHeader parent={`/deck/${id}`} />
      {deck.isPending ? (
        <div className={styles.loading} role="status" aria-label="Loading deck">
          <Spinner />
        </div>
      ) : deck.isError ? (
        <EmptyState icon="alert" title="Can't open this deck" text={userMessage(deck.error)} primary={{ label: "Try again", onPress: () => deck.refetch() }} />
      ) : (
        <Editor deck={deck.data} />
      )}
    </Screen>
  );
}

function Editor({ deck }: { deck: Deck }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.value === params.get("tab")) ? params.get("tab") : "list") as Tab;
  const [busy, setBusy] = useState(false);
  // One change at a time; the deck is read again after each one.
  const run = async (change: () => Promise<unknown>, done?: string) => {
    if (busy) return;
    setBusy(true);
    const ok = await save(change);
    if (ok) await refreshDecks();
    setBusy(false);
    if (ok && done) toast({ label: done, icon: "deck-box" });
  };

  return (
    <div className={styles.page}>
      <PageHeader title="Edit deck" />
      <DeckRow
        deck={deck}
        subtitle={[`${deck.cards} of 100 cards`, deck.bracket && `Bracket ${deck.bracket}`].filter(Boolean).join(" · ")}
        detail="Details, color and game plan"
        onPress={() => navigate(`/deck/${deck.id}/details`)}
      />
      <SegmentedControl label="Edit deck" options={TABS} value={tab} onChange={(t) => setParams(t === "list" ? {} : { tab: t }, { replace: true })} />
      {tab === "list" && <Decklist deck={deck} busy={busy} run={run} />}
      {tab === "collection" && <FromCollection deck={deck} busy={busy} run={run} />}
      {tab === "discover" && <Discover deck={deck} busy={busy} run={run} />}
      <ArtistCredits printingIds={[deck.artPrintingId]} />
    </div>
  );
}

type PanelProps = { deck: Deck; busy: boolean; run: (change: () => Promise<unknown>, done?: string) => Promise<void> };

function Decklist({ deck, busy, run }: PanelProps) {
  const [text, setText] = useState("");
  const [type, setType] = useState("All");
  const q = text.trim().toLowerCase();
  const match = (r: DeckCard) => !q || r.name.toLowerCase().includes(q);
  const groups = groupByType(deck.rows);
  const commanders = deck.rows.filter((r) => r.commander && match(r));
  const shown = groups.map((g) => ({ ...g, rows: g.rows.filter(match) })).filter((g) => g.rows.length && (type === "All" || g.label === type));

  const row = (r: DeckCard) => (
    <CardRow
      key={`${r.oracleId}:${r.commander}`}
      image={r.image}
      name={r.name}
      manaCost={r.manaCost}
      typeLine={r.typeLine}
      detail={[r.set?.toUpperCase(), r.number && `#${r.number}`, deck.physical && r.inDeck < r.qty && "Missing"].filter(Boolean).join(" · ")}
      onOpen={() => openCardInDeck(deck, r)}
      right={
        r.commander ? undefined : many(r) ? (
          <Stepper size="compact" label={`Copies of ${r.name}`} value={r.qty} min={0} onChange={(n) => void run(() => changeCard(deck.id, r, n - r.qty))} />
        ) : (
          <RowButton icon="minus" label={`Remove ${r.name}`} disabled={busy} onPress={() => void run(() => changeCard(deck.id, r, -1), `${r.name} removed`)} />
        )
      }
    />
  );

  return (
    <>
      <SearchField value={text} onChange={setText} placeholder="Search this deck" />
      <div className={styles.pills}>
        <PillTabs
          label="Card type"
          options={[{ label: "All", value: "All" }, ...groups.map((g) => ({ label: `${g.label} ${countCards(g.rows)}`, value: g.label }))]}
          value={groups.some((g) => g.label === type) ? type : "All"}
          onChange={setType}
        />
      </div>
      <p className={`${styles.muted} t-body-s`}>Tap a card to see it, remove it or move it.</p>
      {commanders.length > 0 && type === "All" && <Section label="Commander" count={commanders.length}>{commanders.map(row)}</Section>}
      {shown.map((g) => (
        <Section key={g.label} label={g.label} count={countCards(g.rows)}>
          {g.rows.map(row)}
        </Section>
      ))}
      {!shown.length && !commanders.length && <p className={`${styles.muted} t-body-s`}>{q ? "No card in this deck matches." : "No cards yet. Add some from Collection or Discover."}</p>}
    </>
  );
}

function FromCollection({ deck, busy, run }: PanelProps) {
  const collection = useCollection();
  const [text, setText] = useState("");
  const q = text.trim().toLowerCase();
  const inDeck = new Set(deck.rows.map((r) => r.name));
  // One row per card: free copies of cards that fit the commander's colours and aren't in the deck yet.
  const cards = [
    ...new Map(
      (collection.data ?? [])
        .filter((g) => g.free > 0 && !inDeck.has(g.name) && fits(deck, g.colors) && (!q || g.name.toLowerCase().includes(q)))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((g) => [g.name, g]),
    ).values(),
  ];
  if (collection.isPending && collection.fetchStatus === "fetching")
    return (
      <div className={styles.loading} role="status" aria-label="Loading collection">
        <Spinner />
      </div>
    );
  return (
    <>
      <SearchField value={text} onChange={setText} placeholder="Search your collection" />
      <p className={`${styles.muted} t-body-s`}>
        {cards.length} available {cards.length === 1 ? "card fits" : "cards fit"} {deck.commanders || "this deck"}
      </p>
      <div>
        <LongList key={q} name="collection" items={cards}>
          {(g) => (
            <CardRow
              key={g.id}
              image={g.image}
              name={g.name}
              manaCost=""
              typeLine={g.typeLine}
              detail={`${g.set.toUpperCase()} · #${g.number} · ${g.free} available`}
              right={<RowButton icon="plus" label={`Add ${g.name}`} disabled={busy} onPress={() => void run(() => addFromCollection(deck.id, [g.id]), `${g.name} added`)} />}
            />
          )}
        </LongList>
      </div>
    </>
  );
}

function Discover({ deck, busy, run }: PanelProps) {
  const collection = useCollection();
  const [text, setText] = useState("");
  const identity = deck.colors.length ? deck.colors.join("").toLowerCase() : "c";
  const search = useCardSearch(text.trim() ? `${text} id<=${identity} legal:commander game:paper` : "");
  const owned = new Set((collection.data ?? []).map((g) => g.name));
  const inDeck = new Set(deck.rows.map((r) => r.oracleId));
  const cards: Card[] = search.data?.pages.flatMap((p) => p.cards) ?? [];
  return (
    <>
      <SearchField value={text} onChange={setText} placeholder={`Search cards in ${deck.commanders || "the deck"}'s colors`} />
      {!text.trim() ? (
        <p className={`${styles.muted} t-body-s`}>Find any card that fits the deck, also cards you don't own yet. They count as missing until you get them.</p>
      ) : search.isFetching && !search.data ? (
        <div className={styles.loading} role="status" aria-label="Searching">
          <Spinner />
        </div>
      ) : search.isError ? (
        <p className={`${styles.muted} t-body-s`}>{userMessage(search.error)}</p>
      ) : (
        <div>
          {cards.slice(0, 60).map((c) => (
            <CardRow
              key={c.id}
              image={c.image?.small ?? null}
              name={c.name}
              manaCost={c.manaCost}
              typeLine={c.typeLine}
              detail={inDeck.has(c.oracleId) ? "In this deck" : owned.has(c.name) ? "Owned" : `Not in your collection · ${formatPrice(c.priceEur)}`}
              right={
                !inDeck.has(c.oracleId) && (
                  <RowButton icon="plus" label={`Add ${c.name}`} disabled={busy} onPress={() => void run(() => changeCard(deck.id, c, 1), `${c.name} added`)} />
                )
              }
            />
          ))}
          {!cards.length && <p className={`${styles.muted} t-body-s`}>No cards found in these colors.</p>}
        </div>
      )}
    </>
  );
}

function Section({ label, count, children }: { label: string; count: number; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <div className={styles.head}>
        <h2 className="t-subtitle-m">{label}</h2>
        <span className={`${styles.muted} t-body-s`}>{count}</span>
      </div>
      <div>{children}</div>
    </section>
  );
}
