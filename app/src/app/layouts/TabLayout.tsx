import { useState } from "react";
import { useLocation } from "react-router";
import { BottomNav, type NavTab } from "../../components/navigation/BottomNav";
import { AnimatedOutlet } from "./AnimatedOutlet";
import styles from "./layouts.module.css";

function activeTab(pathname: string): NavTab | "none" {
  if (pathname === "/") return "home";
  const first = pathname.split("/")[1];
  return first === "collection" || first === "decks" || first === "friends" ? first : "none";
}

/** Main places: content scrolls under the floating header and above the BottomNav. */
export function TabLayout() {
  const { pathname } = useLocation();
  // shortcut: the action fan is not built yet; the button only toggles its own state.
  const [fanOpen, setFanOpen] = useState(false);
  return (
    <div className={styles.tabs}>
      <AnimatedOutlet />
      <BottomNav active={activeTab(pathname)} fanOpen={fanOpen} onToggleFan={() => setFanOpen((o) => !o)} />
    </div>
  );
}
