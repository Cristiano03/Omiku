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
import styles from "./Decks.module.css";

type Sort = "recent" | "name";

/** Decks (/decks): pinned decks first, then all decks as boxes. Sort lives in the URL (?sort=, replace). */
export function DecksPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const sort: Sort = params.get("sort") === "name" ? "name" : "recent";
  const [menu, setMenu] = useState(false);
  const decks = useDecks();
  const all = [...(decks.data ?? [])].sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt)));
  const pinned = all.filter((d) => d.pinned);
  const newDeck = () => requireAccount(() => navigate("/decks/new"));

  return (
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
            {pinned.length > 0 && <Shelf title="Pinned" decks={pinned} />}
            <Shelf
              title="All decks"
              decks={all}
              action={
                <span className={styles.sort}>
                  <DropdownPill label={sort === "name" ? "Name" : "Recent"} expanded={menu} onPress={() => setMenu(true)} />
                  {menu && <button type="button" className={styles.backdrop} aria-label="Close menu" onClick={() => setMenu(false)} />}
                  {menu && (
                    <span className={styles.menu}>
                      <Menu label="Sort decks" onClose={() => setMenu(false)}>
                        {(["recent", "name"] as const).map((s) => (
                          <MenuItem
                            key={s}
                            icon={s === "recent" ? "refresh" : "sort"}
                            title={s === "recent" ? "Recent" : "Name"}
                            selected={sort === s}
                            onSelect={() => {
                              setParams(s === "recent" ? {} : { sort: s }, { replace: true });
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
}

function Shelf({ title, decks, action }: { title: string; decks: DeckSummary[]; action?: React.ReactNode }) {
  return (
    <section className={styles.shelf}>
      <div className={styles.head}>
        <h2 className="t-subtitle-m">{title}</h2>
        {action}
      </div>
      <div className={styles.grid}>
        {decks.map((d) => (
          <Link key={d.id} to={`/deck/${d.id}`} className={styles.tile} aria-label={`${d.name}, ${d.cards} of 100 cards`}>
            <DeckBox deck={d} />
          </Link>
        ))}
      </div>
    </section>
  );
}
