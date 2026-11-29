// Cards waiting to be sorted into decks (Decks › "N new cards" and the Sort tray).
// shortcut: "kept available" choices live on this device only; move them to the server if players sort on two devices.
import { useSyncExternalStore } from "react";
import type { CopyGroup } from "../../services/omiku/collection";
import type { DeckSummary } from "../../services/omiku/decks";

const NEW_DAYS = 14; // a copy counts as new for two weeks after it was added
const key = (uid: string) => `omiku.kept.${uid}`;
const listeners = new Set<() => void>();
let cache: { uid: string; ids: Set<number> } | null = null;

function kept(uid: string) {
  if (cache?.uid !== uid) {
    let ids: number[] = [];
    try {
      ids = JSON.parse(localStorage.getItem(key(uid)) ?? "[]");
    } catch {
      /* unreadable: start empty */
    }
    cache = { uid, ids: new Set(ids) };
  }
  return cache.ids;
}

/** "Up: keep it available": the copy stays in the collection and leaves the tray. */
export function keepAvailable(uid: string, id: number, undo = false) {
  const ids = new Set(kept(uid));
  if (undo) ids.delete(id);
  else ids.add(id);
  localStorage.setItem(key(uid), JSON.stringify([...ids]));
  cache = { uid, ids };
  listeners.forEach((l) => l());
}

export const useKept = (uid: string | null) =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => (uid ? kept(uid) : null),
  );

/** Decks a card can go into: its colours fit the deck's. */
export const decksFor = (g: Pick<CopyGroup, "colors">, decks: DeckSummary[]) => decks.filter((d) => !d.archived && g.colors.every((c) => d.colors.includes(c)));

/** New copies not in any deck yet, not kept aside, with at least one deck they fit. Newest first. */
export function cardsToSort(collection: CopyGroup[], decks: DeckSummary[], keptIds: Set<number> | null, now = Date.now()) {
  const since = now - NEW_DAYS * 86_400_000;
  return collection
    .filter((g) => g.inDecks === 0 && g.free > 0 && !/Basic Land/.test(g.typeLine) && Date.parse(g.addedAt) >= since && !keptIds?.has(g.id) && decksFor(g, decks).length > 0)
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}
