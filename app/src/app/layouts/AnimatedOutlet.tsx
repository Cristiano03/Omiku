import { AnimatePresence } from "motion/react";
import { useContext, useEffect, useLayoutEffect, useState } from "react";
import { UNSAFE_LocationContext as LocationContext, useLocation, useNavigationType, useOutlet } from "react-router";

// Scroll is ours: with the outgoing screen still there, the browser would move the wrong one.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const scrolls = new Map<string, number>();

/** A new screen opens from the top; going back finds it where it was. Sits before the screen, so it scrolls before the screen measures itself. */
function Scroll() {
  const { key } = useLocation();
  const [start] = useState(() => scrolls.get(key) ?? 0);
  useLayoutEffect(() => {
    document.documentElement.scrollTop = start;
  }, [start]);
  useEffect(() => {
    const save = () => scrolls.set(key, window.scrollY);
    // A filter or a tab changes the address without scrolling: the new one starts from here.
    if (!scrolls.has(key)) save();
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key]);
  return null;
}

/** Pages that change their address without a screen change: My cards and Wishlist are one page with a switch, the card page swipes to the next card. */
const pageKey = (path: string) => (path.startsWith("/collection") ? "/collection" : path.replace(/^\/card\/[^/]+$/, "/card"));

/**
 * Keeps the outgoing screen mounted while it animates out (Screen), then shows the next one.
 * Each screen keeps its own location: if the outgoing one read the new URL it would lose its ?deck= or ?card=,
 * swap its content mid-exit and never finish leaving.
 */
export function AnimatedOutlet({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const location = useContext(LocationContext);
  const direction = useNavigationType(); // POP = Back: usePresenceData() in the screen that leaves
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false} custom={direction}>
      <div key={pageKey(pathname)} className={className}>
        <LocationContext value={location}>
          <Scroll />
          {outlet}
        </LocationContext>
      </div>
    </AnimatePresence>
  );
}
