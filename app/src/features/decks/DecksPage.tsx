import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { PageHeader } from "../../components/layout/PageHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { IconButton } from "../../components/ui/IconButton";
import { Menu, MenuItem } from "../../components/ui/Menu";
import { DropdownPill } from "../../components/ui/Small";
import { Spinner } from "../../components/ui/Spinner";
import { userMessage } from "../../services/errors";
import type { DeckSummary } from "../../services/omiku/decks";
import { requireAccount } from "../auth/AccountNeeded";
import { ArtistCredits } from "./ArtistCredits";
import { DeckBox } from "./DeckBox";
import { useDecks } from "./data";
import { DeckPage } from "./DeckPage";
import { DeckRow } from "./Rows";
import { useWide } from "../../lib/useWide";
import { cardsToSort, useKept } from "./sortStore";
import { useCollection } from "../collection";
import { useAccount } from "../auth/account";
import styles from "./Decks.module.css";

type Sort = "recent" | "name" | "colors" | "completion";
// shortcut: Figma's "Value" sort needs deck prices in the list; it comes when the deck list carries them.
const SORTS: { value: Sort; title: string; subtitle: string; icon: "refresh" | "sort" | "filter" | "check" }[] = [
  { value: "recent", title: "Recent", subtitle: "Last opened first", icon: "refresh" },
  { value: "name", title: "Name", subtitle: "A to Z", icon: "sort" },
  { value: "colors", title: "Color identity", subtitle: "White, blue, black, red, green", icon: "filter" },
  { value: "completion", title: "Completion", subtitle: "Unfinished decks first", icon: "check" },
];
const WUBRG = "WUBRG";
const colorKey = (d: DeckSummary) => (d.colors.length ? d.colors.map((c) => WUBRG.indexOf(c)).join("") : "9");
const compare: Record<Sort, (a: DeckSummary, b: DeckSummary) => number> = {
  recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  name: (a, b) => a.name.localeCompare(b.name),
  colors: (a, b) => a.colors.length - b.colors.length || colorKey(a).localeCompare(colorKey(b)) || a.name.localeCompare(b.name),
  completion: (a, b) => Number(a.cards === 100) - Number(b.cards === 100) || a.cards - b.cards,
};

/** Decks (/decks): pinned decks first, then all decks as boxes. Sort lives in the URL (?sort=, replace). */
export function DecksPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const sort: Sort = SORTS.find((x) => x.value === params.get("sort"))?.value ?? "recent";
  const [menu, setMenu] = useState(false);
  const decks = useDecks();
  const all = [...(decks.data ?? [])].sort(compare[sort]);
  const collection = useCollection();
  const account = useAccount();
  const keptIds = useKept(account.status === "account" ? account.session.user.id : null);
  const toSort = collection.data && decks.data ? cardsToSort(collection.data, decks.data, keptIds) : [];
  const pinned = all.filter((d) => d.pinned);
  const newDeck = () => requireAccount(() => navigate("/decks/new"));
  // Landscape tablet and desktop: the list on the left, the open deck on the right (/decks?deck=:id, replace).
  const split = useWide("(min-width: 1024px)");
  const open = Number(params.get("deck")) || all[0]?.id;
  const openDeck = split ? (id: number) => setParams((p) => (p.set("deck", String(id)), p), { replace: true }) : undefined;

  const list = (
    <Screen>
      <div className={styles.page}>
        <PageHeader
          title="Decks"
          subtitle={decks.data?.length ? `${decks.data.length} ${decks.data.length === 1 ? "deck" : "decks"}` : undefined}
          actions={<IconButton icon="plus" label="New deck" onPress={newDeck} />}
        />
        {decks.isPending && decks.fetchStatus === "fetching" ? (
          <div className={styles.loading} role="status" aria-label="Loading">
            <Spinner />
          </div>
        ) : decks.isError ? (
          <EmptyState icon="alert" title="Can't load your decks" text={userMessage(decks.error)} primary={{ label: "Try again", onPress: () => decks.refetch() }} />
        ) : !all.length ? (
          <EmptyState
            icon="deck-box"
            title="No decks yet"
            text="Pick a commander and build from your collection, or paste a list from Moxfield."
            primary={{ label: "New deck", icon: "plus", onPress: newDeck }}
          />
        ) : (
          <>
            {toSort.length > 0 && (
              <Link to="/decks/sort" className={styles.toSort}>
                <span className={styles.fan} aria-hidden="true">
                  {toSort.slice(0, 2).map((g) => g.image && <img key={g.id} src={g.image} alt="" />)}
                </span>
                <span className={styles.toSortText}>
                  <span className="t-title-s">
                    {toSort.length} new {toSort.length === 1 ? "card" : "cards"}
                  </span>
                  <span className={`${styles.muted} t-body-s`}>Ready to sort into decks</span>
                </span>
                <span className={`${styles.sortPill} t-body-s`}>Sort</span>
              </Link>
            )}
            {pinned.length > 0 && <Shelf title="Pinned" decks={pinned} onOpen={openDeck} selected={open} />}
            <Shelf
              title="All decks"
              decks={all}
              onOpen={openDeck}
              selected={open}
              action={
                <span className={styles.sort}>
                  <DropdownPill label={SORTS.find((x) => x.value === sort)!.title} expanded={menu} onPress={() => setMenu(true)} />
                  {menu && <button type="button" className={styles.backdrop} aria-label="Close menu" onClick={() => setMenu(false)} />}
                  {menu && (
                    <span className={styles.menu}>
                      <Menu label="Sort decks" onClose={() => setMenu(false)}>
                        {SORTS.map((x) => (
                          <MenuItem
                            key={x.value}
                            icon={x.icon}
                            title={x.title}
                            subtitle={x.subtitle}
                            selected={sort === x.value}
                            onSelect={() => {
                              setParams(x.value === "recent" ? {} : { sort: x.value }, { replace: true });
                              setMenu(false);
                            }}
                          />
                        ))}
                      </Menu>
                    </span>
                  )}
                </span>
              }
            />
            <ArtistCredits printingIds={all.map((d) => d.artPrintingId)} />
          </>
        )}
      </div>
    </Screen>
  );
  if (!split || !all.length) return list;
  return (
    <div className={styles.split}>
      {list}
      <div className={styles.pane}>{open && <DeckPage key={open} paneId={open} />}</div>
    </div>
  );
}

function Shelf({ title, decks, action, onOpen, selected }: { title: string; decks: DeckSummary[]; action?: React.ReactNode; onOpen?: (id: number) => void; selected?: number }) {
  return (
    <section className={styles.shelf}>
      <div className={styles.head}>
        <h2 className="t-subtitle-m">{title}</h2>
        {action}
      </div>
      {onOpen ? (
        <div className={styles.rows}>
          {decks.map((d) => (
            <div key={d.id} className={d.id === selected ? styles.selected : undefined}>
              <DeckRow deck={d} subtitle={`${d.cards}/100${d.commanders ? ` · ${d.commanders}` : ""}`} onPress={() => onOpen(d.id)} />
            </div>
          ))}
        </div>
      ) : (
      <div className={styles.grid}>
        {decks.map((d) => (
          <Link key={d.id} to={`/deck/${d.id}`} className={styles.tile} aria-label={`${d.name}, ${d.cards} of 100 cards`}>
            <DeckBox deck={d} />
          </Link>
        ))}
      </div>
      )}
    </section>
  );
}
