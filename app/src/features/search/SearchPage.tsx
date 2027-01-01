import { motion } from "motion/react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { PageHeader } from "../../components/layout/PageHeader";
import { Icon } from "../../components/icons/Icon";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchField } from "../../components/ui/SearchField";
import { Spinner } from "../../components/ui/Spinner";
import { utilityFade } from "../../design/motion";
import { userMessage } from "../../services/errors";
import type { Card } from "../../services/scryfall";
import { addToCollection, addToWishlist, useCollection, useWishlist } from "../collection";
import { useOpenCard } from "../cards/cardStack";
import { addRecent, clearRecent, readRecent } from "./recent";
import { SearchResultRow } from "./SearchResultRow";
import { SUGGESTIONS, toQuery } from "./suggestions";
import { useCardSearch } from "./useCardSearch";
import styles from "./SearchPage.module.css";

/** Search: every Magic card (Scryfall). The text lives in the URL (?q=, replace), so Back leaves in one step. */
export function SearchPage() {
  const openCard = useOpenCard();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get("q") ?? "");
  const [recent, setRecent] = useState(readRecent);
  const { q, order } = toQuery(text);
  const search = useCardSearch(q, order);
  const collection = useCollection();
  const wishlist = useWishlist();
  const owned = (name: string) => (collection.data ?? []).reduce((n, g) => (g.name === name ? n + g.qty : n), 0);
  const wished = (oracleId: string) => !!wishlist.data?.some((w) => w.oracleId === oracleId);

  const change = (value: string) => {
    setText(value);
    setParams(value ? { q: value } : {}, { replace: true });
  };
  const open = (card: Card) => {
    setRecent(addRecent(text));
    openCard(card.id, cards.map((c) => ({ printingId: c.id, image: c.image?.small ?? null })));
  };

  const pages = search.data?.pages ?? [];
  const cards = pages.flatMap((p) => p.cards);
  const total = pages[0]?.total ?? 0;
  const typing = text.trim() !== "" && (search.isPending || search.isPlaceholderData);

  return (
    <Screen utility>
      <div className={styles.page}>
        <PageHeader title="Search" />
        <SearchField value={text} onChange={change} placeholder="Every Magic card" />

        {!text.trim() ? (
          <>
            {recent.length > 0 && (
              <section className={styles.recent}>
                <div className={styles.head}>
                  <h2 className="t-subtitle-m">Recent searches</h2>
                  <button
                    type="button"
                    className={`${styles.clear} t-body-s`}
                    onClick={() => {
                      clearRecent();
                      setRecent([]);
                    }}
                  >
                    Clear
                  </button>
                </div>
                {recent.slice(0, 3).map((r) => (
                  <button key={r} type="button" className={`${styles.recentRow} t-body-m`} onClick={() => change(r)}>
                    <Icon name="search" className={styles.recentIcon} />
                    <span className={styles.recentText}>{r}</span>
                    <Icon name="chevron" className={styles.chevron} />
                  </button>
                ))}
              </section>
            )}
            <section className={styles.try}>
              <h2 className="t-subtitle-m">Try</h2>
              <div className={styles.chips}>
                {SUGGESTIONS.map((s) => (
                  <Chip key={s.label} label={s.label} selected={false} onToggle={() => change(s.label)} />
                ))}
              </div>
              <p className={`${styles.hint} t-caption`}>Search by name, type or card text.</p>
            </section>
          </>
        ) : search.isError ? (
          <EmptyState icon="alert" title="Search isn't working" text={userMessage(search.error)} primary={{ label: "Try again", onPress: () => search.refetch() }} />
        ) : typing ? (
          <div className={styles.loading} role="status" aria-label="Searching">
            <Spinner />
          </div>
        ) : total === 0 ? (
          <>
            <p className={`${styles.summary} t-body-s`}>0 cards</p>
            <EmptyState
              icon="search"
              title={`No cards match “${text.trim()}”`}
              text="Check the spelling, or search by type or rules text."
              secondary={{ label: "Clear search", icon: "close", onPress: () => change("") }}
            />
          </>
        ) : (
          <motion.div variants={utilityFade} initial="initial" animate="animate">
            <p className={`${styles.summary} t-body-s`} role="status">
              {total.toLocaleString("en")} {total === 1 ? "card" : "cards"}
            </p>
            <div className={styles.list}>
              {cards.map((card) => (
                <SearchResultRow
                  key={card.id}
                  card={card}
                  ownedCount={owned(card.name)}
                  wished={wished(card.oracleId)}
                  onOpen={() => open(card)}
                  onWish={() => addToWishlist(card)}
                  onAdd={() => addToCollection(card)}
                />
              ))}
            </div>
            {search.hasNextPage && (
              <div className={styles.more}>
                <Button variant="secondary" state={search.isFetchingNextPage ? "loading" : "default"} onPress={() => search.fetchNextPage()}>
                  Show more
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </Screen>
  );
}
