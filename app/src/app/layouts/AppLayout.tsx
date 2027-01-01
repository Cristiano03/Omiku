import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useLocation, useMatches } from "react-router";
import { BottomNav, type NavTab } from "../../components/navigation/BottomNav";
import { SideRail } from "../../components/navigation/SideRail";
import { utilityFade } from "../../design/motion";
import { ActionFan } from "../../features/add/ActionFan";
import { AnimatedOutlet } from "./AnimatedOutlet";
import styles from "./layouts.module.css";

/** Route handle of the main places: header in the flow, BottomNav and action fan on phone. The others float their header over the content. */
export const MAIN_PLACE = "main-place";

function activeTab(pathname: string): NavTab | "none" {
  if (pathname === "/") return "home";
  const first = pathname.split("/")[1];
  return first === "collection" || first === "decks" || first === "friends" ? first : "none";
}

/** Keeps the fan's state, so leaving the main places closes it. */
function MainNav({ active }: { active: NavTab | "none" }) {
  const [fanOpen, setFanOpen] = useState(false);
  return (
    <>
      <ActionFan open={fanOpen} onClose={() => setFanOpen(false)} />
      <BottomNav active={active} fanOpen={fanOpen} onToggleFan={() => setFanOpen((o) => !o)} />
    </>
  );
}

/** One frame for every page with navigation: the outgoing page can leave before the next one comes, whichever kind they are. */
export function AppLayout() {
  const { pathname } = useLocation();
  const main = useMatches().some((m) => m.handle === MAIN_PLACE);
  return (
    <>
      <div className={styles.shade} aria-hidden="true" />
      <SideRail />
      <AnimatedOutlet className={main ? styles.tabs : styles.detail} />
      <AnimatePresence initial={false}>
        {main && (
          <motion.div key="nav" variants={utilityFade} initial="initial" animate="animate" exit="exit">
            <MainNav active={activeTab(pathname)} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
