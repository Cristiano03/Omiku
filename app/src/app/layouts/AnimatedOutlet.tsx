import { AnimatePresence } from "motion/react";
import { useLocation, useOutlet } from "react-router";

/** Keeps the outgoing screen mounted while it animates out (screenItem exit), then shows the next one. */
export function AnimatedOutlet() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <div key={pathname}>{outlet}</div>
    </AnimatePresence>
  );
}
