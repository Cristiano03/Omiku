import type { ReactNode } from "react";
import styles from "./Split.module.css";

export const SPLIT = "(min-width: 1024px)";

/**
 * Tablet landscape and desktop (HANDOFF › Tablet): the list on the left (cols 1–5), what it opens on the right (cols 6–12).
 * The right pane scrolls on its own and keeps its own header and action bar.
 */
export function Split({ list, pane }: { list: ReactNode; pane: ReactNode }) {
  return (
    <div className={styles.split}>
      {list}
      <div className={styles.pane}>
        <div className={styles.scroll}>{pane}</div>
      </div>
    </div>
  );
}
