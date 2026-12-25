import { useQueryClient } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { Icon } from "../../components/icons/Icon";
import { PageHeader } from "../../components/layout/PageHeader";
import { ManaFilters } from "../../components/mana/ManaFilter";
import { EmptyState } from "../../components/ui/EmptyState";
import { FilterButton } from "../../components/ui/FilterButton";
import { IconButton } from "../../components/ui/IconButton";
import { LongList } from "../../components/ui/LongList";
import { SearchField } from "../../components/ui/SearchField";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Spinner } from "../../components/ui/Spinner";
import { formatPrice } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { gotWish, setQuantity, type CopyGroup, type WishEntry } from "../../services/omiku/collection";
import { useDecks } from "../decks/data";
import { AddSheet } from "../add/AddSheet";
import { useFirstCards } from "../add/useFirstCards";
import { CardPage } from "../cards/CardPage";
import { Split, SPLIT } from "../../components/layout/Split";
import { useWide } from "../../lib/useWide";
import { accountId } from "../auth/account";
import { save, useCollection, useWishlist } from "./data";
import { activeFilters, filterCopies, filterWishes, readFilters, totals, writeFilters, type Filters, type SortKey } from "./model";
import { FiltersSheet } from "./FiltersSheet";
import { CollectionRow, WishRow } from "./Rows";
import styles from "./CollectionPage.module.css";

type Scope = "cards" | "wishlist";
const SORT_LABEL: Record<SortKey, string> = { price: "Price", name: "Name", added: "Date added", mana: "Mana cost", copies: "Copies" };

/** Collection (/collection) and Wishlist (/collection/wishlist). Filters live in the URL (replace). */
export function CollectionPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const scope: Scope = pathname.endsWith("/wishlist") ? "wishlist" : "cards";
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  // The open card (split view) survives filter changes.
  const setFilters = (f: Filters) =>
    setParams((p) => {
      const next = new URLSearchParams(writeFilters(f));
      if (p.get("card")) next.set("card", p.get("card")!);
      return next;
    }, { replace: true });
  const split = useWide(SPLIT);
  const card = split ? params.get("card") : null;
  const openCard = (id: string) => (split ? setParams((p) => (p.set("card", id), p), { replace: true }) : navigate(`/card/${id}`));
  const [adding, setAdding] = useState(false);
  const [filtering, setFiltering] = useState(false);

  const firstCards = useFirstCards();
  const collection = useCollection();
  const wishlist = useWishlist();
  const query = scope === "cards" ? collection : wishlist;
  const all = scope === "cards" ? (collection.data ?? []) : (wishlist.data ?? []);
  const empty = query.isSuccess && all.length === 0;

  const page = (
    <Screen>
      <div className={styles.page}>
        <PageHeader
          title="Collection"
          actions={<IconButton icon="plus" label="Add cards" onPress={() => setAdding(true)} />}
        />
        <SegmentedControl
          label="Show"
          options={[
            { label: "My cards", value: "cards" },
            { label: "Wishlist", value: "wishlist" },
          ]}
          value={scope}
          onChange={(s) => navigate({ pathname: s === "cards" ? "/collection" : "/collection/wishlist", search: params.toString() }, { replace: true })}
        />
        {query.isPending && query.fetchStatus === "fetching" ? (
          <div className={styles.loading} role="status" aria-label="Loading">
            <Spinner />
          </div>
        ) : query.isError ? (
          <EmptyState icon="alert" title="Can't load your cards" text={userMessage(query.error)} primary={{ label: "Try again", onPress: () => query.refetch() }} />
        ) : empty || query.isPending ? (
          scope === "cards" ? (
            <EmptyState
              icon="collection"
              title="Your binder is empty"
              {...firstCards}
            />
          ) : (
            <EmptyState
              icon="star"
              title="Nothing on your wishlist"
              text="Tap the star on any card to save it for a deck you're building."
              secondary={{ label: "Search cards", icon: "search", onPress: () => navigate("/search") }}
            />
          )
        ) : (
          <Lists scope={scope} filters={filters} setFilters={setFilters} onFilters={() => setFiltering(true)} openCard={openCard} />
        )}
      </div>
      <AddSheet open={adding} onClose={() => setAdding(false)} />
      <FiltersSheet
        open={filtering}
        onClose={() => setFiltering(false)}
        filters={filters}
        wishlist={scope === "wishlist"}
        count={(f) => (scope === "cards" ? filterCopies(collection.data ?? [], f).length : filterWishes(wishlist.data ?? [], f).length)}
        onApply={setFilters}
      />
    </Screen>
  );
  return card ? <Split list={page} pane={<CardPage key={card} paneId={card} />} /> : page;
}

/** Wishlist by deck: "For <deck>" groups first (cards saved from Missing cards), then the rest. No groups when no wish has a deck. */
function wishGroups(wishes: WishEntry[], decks: { id: number; name: string }[]) {
  const named = new Map(decks.map((d) => [d.id, d.name]));
  const forDeck = (w: WishEntry) => (w.deckId && named.has(w.deckId) ? w.deckId : null);
  if (!wishes.some(forDeck)) return [{ key: "all", title: "", items: wishes }];
  const ids = [...new Set(wishes.map(forDeck).filter((x): x is number => x !== null))];
  const groups = ids.map((id) => ({ key: `deck${id}`, title: `For ${named.get(id)}`, items: wishes.filter((w) => forDeck(w) === id) }));
  const other = wishes.filter((w) => !forDeck(w));
  return other.length ? [...groups, { key: "other", title: "Other", items: other }] : groups;
}

function Lists({ scope, filters, setFilters, onFilters, openCard }: { scope: Scope; filters: Filters; setFilters: (f: Filters) => void; onFilters: () => void; openCard: (id: string) => void }) {
  const queryClient = useQueryClient();
  const collection = useCollection();
  const wishlist = useWishlist();
  const decks = useDecks();
  const copies = scope === "cards" ? filterCopies(collection.data ?? [], filters) : [];
  const wishes = scope === "wishlist" ? filterWishes(wishlist.data ?? [], filters) : [];

  // The stepper answers at once; the server confirms (and the list is read again) right after.
  const changeQty = (g: CopyGroup, qty: number) => {
    queryClient.setQueryData<CopyGroup[]>(["collection", accountId()], (rows) => rows?.map((r) => (r.id === g.id ? { ...r, qty, free: r.free + qty - r.qty } : r)));
    void save(() => setQuantity(g.id, qty));
  };

  let summary: string;
  if (scope === "cards") {
    const t = totals(copies);
    summary = `${t.printings} ${t.printings === 1 ? "printing" : "printings"} · ${t.copies} ${t.copies === 1 ? "copy" : "copies"} · ${formatPrice(t.value)}`;
  } else {
    const value = wishes.reduce((n, w) => n + (w.priceEur ?? 0) * w.qtyWanted, 0);
    summary = `${wishes.length} ${wishes.length === 1 ? "card" : "cards"} · about ${formatPrice(value)}`;
  }

  return (
    <>
      <div className={styles.toolbar}>
        <SearchField
          value={filters.text}
          onChange={(text) => setFilters({ ...filters, text })}
          placeholder={scope === "cards" ? "Filter your cards" : "Filter wishlist"}
        />
        <FilterButton count={activeFilters(filters)} onPress={onFilters} />
      </div>
      <ManaFilters
        selected={filters.colors}
        onToggle={(c) => setFilters({ ...filters, colors: filters.colors.includes(c) ? filters.colors.filter((x) => x !== c) : [...filters.colors, c] })}
      />
      <p className={`${styles.summary} t-body-s`} role="status">
        {summary}
      </p>
      <button type="button" className={`${styles.sort} t-body-s`} onClick={onFilters}>
        <Icon name="sort" className={styles.sortIcon} />
        {SORT_LABEL[filters.sort]}
      </button>
      <div className={styles.list}>
        {scope === "cards" ? (
          <LongList key={JSON.stringify(filters)} name="cards" items={copies}>
            {(g) => <CollectionRow key={g.id} group={g} onOpen={() => openCard(g.printingId)} onQuantity={(q) => changeQty(g, q)} />}
          </LongList>
        ) : (
          wishGroups(wishes, decks.data ?? []).map((g) => (
              <Fragment key={g.key}>
                {g.title && (
                  <div className={styles.groupHead}>
                    <h2 className="t-subtitle-m">{g.title}</h2>
                    <span className={`${styles.summary} t-body-s`}>{g.items.length}</span>
                  </div>
                )}
                <LongList name={g.key} items={g.items}>
                  {(w) => (
                    <WishRow
                      key={w.id}
                      entry={w}
                      onOpen={() => w.shownPrintingId && openCard(w.shownPrintingId)}
                      onGotIt={async () => {
                        if (!w.shownPrintingId) return;
                        const ok = await save(() => gotWish(w.id, { printingId: w.shownPrintingId!, qty: 1, finish: "nonfoil", condition: "NM" }));
                        if (ok) toast({ label: "Moved to your collection", icon: "check" });
                      }}
                    />
                  )}
                </LongList>
              </Fragment>
            ))
        )}
      </div>
      {(scope === "cards" ? copies : wishes).length === 0 && (
        <EmptyState icon="filter" title="No cards match these filters" text="Change or reset the filters to see more." secondary={{ label: "Reset filters", onPress: () => setFilters({ ...filters, text: "", colors: [], rarities: [], status: "all", multiple: false, foilOnly: false }) }} />
      )}
    </>
  );
}
