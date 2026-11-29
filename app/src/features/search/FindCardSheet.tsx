import { useState } from "react";
import { Sheet } from "../../components/layout/Sheet";
import { SearchField } from "../../components/ui/SearchField";
import { Spinner } from "../../components/ui/Spinner";
import type { Card } from "../../services/scryfall";
import { CardOption } from "./CardOption";
import { useCardSearch } from "./useCardSearch";
import styles from "./FindCardSheet.module.css";

/** Search a card by name inside a flow (Scan, Import): never the global Search tab (HANDOFF › Rules). */
export function FindCard({ initial = "", onPick, query }: { initial?: string; onPick: (c: Card) => void; query?: (text: string) => string }) {
  const [text, setText] = useState(initial);
  // query narrows the search (e.g. commanders only) without showing it in the field.
  const search = useCardSearch(text.trim() && query ? query(text) : text);
  const page = search.data?.pages[0];
  return (
    <div className={styles.find}>
      <SearchField value={text} onChange={setText} placeholder="Card name" />
      {search.isFetching ? (
        <div className={styles.loading} role="status" aria-label="Searching">
          <Spinner />
        </div>
      ) : (
        text.trim() && (
          <>
            <p className={`${styles.muted} t-body-s`}>Results · {page?.total ?? 0}</p>
            <div className={styles.options}>
              {(page?.cards ?? []).slice(0, 20).map((c) => (
                <CardOption key={c.id} card={c} onPick={() => onPick(c)} />
              ))}
            </div>
          </>
        )
      )}
    </div>
  );
}

/** ⧉ Find card */
export function FindCardSheet({ open, onClose, onPick, initial }: { open: boolean; onClose: () => void; onPick: (c: Card) => void; initial?: string }) {
  return (
    <Sheet open={open} onClose={onClose} title="Find a card">
      <FindCard initial={initial} onPick={onPick} />
    </Sheet>
  );
}
