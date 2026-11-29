// The import being prepared. Kept in sessionStorage so Back from Review (or a refresh) keeps the list.
import { useSyncExternalStore } from "react";
import type { CsvResult } from "./parse";

export type Draft = {
  target: "collection" | "wishlist" | "deck";
  deck?: { id: number; name: string }; // when target is "deck"
  source: "paste" | "file";
  text: string;
  file?: { name: string; csv: CsvResult };
};

const KEY = "omiku.import";
const EMPTY: Draft = { target: "collection", source: "paste", text: "" };
let draft: Draft = (() => {
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
})();
const listeners = new Set<() => void>();

export function setDraft(patch: Partial<Draft>) {
  draft = { ...draft, ...patch };
  sessionStorage.setItem(KEY, JSON.stringify(draft));
  listeners.forEach((l) => l());
}
export const clearDraft = () => {
  sessionStorage.removeItem(KEY);
  draft = EMPTY;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useDraft = () => useSyncExternalStore(subscribe, () => draft);
