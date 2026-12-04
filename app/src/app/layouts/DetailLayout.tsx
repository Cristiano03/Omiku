import { SideRail } from "../../components/navigation/SideRail";
import { AnimatedOutlet } from "./AnimatedOutlet";
import styles from "./layouts.module.css";

/** Pushed screens (details, flows): no BottomNav. Headers and action bars come with each screen. */
export function DetailLayout() {
  return (
    <div className={styles.detail}>
      <div className={styles.shade} aria-hidden="true" />
      <SideRail />
      <AnimatedOutlet />
    </div>
  );
}
