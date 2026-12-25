import { AnimatePresence } from "motion/react";
import { useContext } from "react";
import { UNSAFE_LocationContext as LocationContext, useLocation, useOutlet } from "react-router";

/**
 * Keeps the outgoing screen mounted while it animates out (screenItem exit), then shows the next one.
 * Each screen keeps its own location: if the outgoing one read the new URL it would lose its ?deck= or ?card=,
 * swap its content mid-exit and never finish leaving.
 */
export function AnimatedOutlet() {
  const { pathname } = useLocation();
  const location = useContext(LocationContext);
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <div key={pathname}>
        <LocationContext value={location}>{outlet}</LocationContext>
      </div>
    </AnimatePresence>
  );
}
