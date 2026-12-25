import { useSyncExternalStore } from "react";

// Tablet and desktop start at 600 px (HANDOFF: BottomNav below, SideRail and centred dialogs above).
const TABLET = "(min-width: 600px)";
/** Same rule as the Desktop mode in tokens.css: wide screen with a mouse or trackpad. */
export const DESKTOP = "(min-width: 1025px) and (hover: hover) and (pointer: fine)";

/** Default: tablet and up. Pass a query for other breakpoints (e.g. split views from 1024 px). */
export function useWide(query = TABLET): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}
