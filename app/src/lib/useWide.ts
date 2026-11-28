import { useSyncExternalStore } from "react";

// Tablet and desktop start at 600 px (HANDOFF: BottomNav below, SideRail and centred dialogs above).
const query = "(min-width: 600px)";

export function useWide(): boolean {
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
