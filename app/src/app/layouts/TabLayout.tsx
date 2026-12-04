import { SideRail } from "../../components/navigation/SideRail";
import { useState } from "react";
import { useLocation } from "react-router";
import { BottomNav, type NavTab } from "../../components/navigation/BottomNav";
import { ActionFan } from "../../features/add/ActionFan";
import { AnimatedOutlet } from "./AnimatedOutlet";
import styles from "./layouts.module.css";

function activeTab(pathname: string): NavTab | "none" {
  if (pathname === "/") return "home";
  const first = pathname.split("/")[1];
  return first === "collection" || first === "decks" || first === "friends" ? first : "none";
}

/** Main places: header in the flow under the status bar, BottomNav and action fan on phone. */
export function TabLayout() {
  const { pathname } = useLocation();
  const [fanOpen, setFanOpen] = useState(false);
  return (
    <div className={styles.tabs}>
      <div className={styles.shade} aria-hidden="true" />
      <SideRail />
      <AnimatedOutlet />
      <ActionFan open={fanOpen} onClose={() => setFanOpen(false)} />
      <BottomNav active={activeTab(pathname)} fanOpen={fanOpen} onToggleFan={() => setFanOpen((o) => !o)} />
    </div>
  );
}
