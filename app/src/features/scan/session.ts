// Cards added during this scan session (the "N scanned · €total" bar). Kept until the tab closes.
import { useSyncExternalStore } from "react";

export type Scanned = { key: string; name: string; set: string; image?: string; priceEur: number | null; qty: number; to: string }; // to = "collection", "wishlist" or the deck name

const KEY = "omiku.scanSession";
let items: Scanned[] = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Scanned[];
  } catch {
    return [];
  }
})();
const listeners = new Set<() => void>();
function set(next: Scanned[]) {
  items = next;
  sessionStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}
export const addScanned = (s: Scanned) => set([s, ...items]);
export const removeScanned = (key: string) => set(items.filter((x) => x.key !== key));
export const clearScanned = () => set([]);
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useScanned = () => useSyncExternalStore(subscribe, () => items);
