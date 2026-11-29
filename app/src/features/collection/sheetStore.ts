// Which collection sheet is open. One at a time; any screen can open them.
import { useSyncExternalStore } from "react";
import type { Card } from "../../services/scryfall";
import type { CopyGroup, WishEntry } from "../../services/omiku/collection";

export type OpenSheet =
  | { kind: "add"; card: Card }
  | { kind: "edit"; group: CopyGroup }
  | { kind: "wish"; entry: WishEntry }
  | null;

let open: OpenSheet = null;
const listeners = new Set<() => void>();
export function setSheet(next: OpenSheet) {
  open = next;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useOpenSheet = () => useSyncExternalStore(subscribe, () => open);
