import type { CSSProperties, ReactNode } from "react";
import styles from "./Table.module.css";

/**
 * The table: seats around a centre button. Turn order runs clockwise from bottom-left;
 * the top row faces the other side of the table (rotated 180°, except on desktop).
 * 4 = 2 × 2 · 3 = one on top, two below · 2 = one each side.
 */
export function Table({ count, seat, center }: { count: number; seat: (i: number) => ReactNode; center: ReactNode }) {
  const top = count === 4 ? [1, 2] : [1];
  const bottom = count === 4 ? [0, 3] : count === 3 ? [0, 2] : [0];
  const row = (seats: number[], flipped: boolean) => (
    <div className={styles.row} style={{ "--cols": seats.length } as CSSProperties}>
      {seats.map((i) => (
        <div key={i} className={`${styles.cell} ${flipped ? styles.flipped : ""} ${seats.length === 1 ? styles.alone : ""}`}>
          {seat(i)}
        </div>
      ))}
    </div>
  );
  return (
    <main className={styles.table}>
      {row(top, true)}
      {row(bottom, false)}
      <div className={styles.center}>{center}</div>
    </main>
  );
}

/** Table Button: the round button in the middle (Start, or the game menu). */
export function TableButton({ label, children, onPress }: { label: string; children: ReactNode; onPress: () => void }) {
  return (
    <button type="button" className={`${styles.tableButton} t-body-s`} aria-label={label} onClick={onPress}>
      {children}
    </button>
  );
}
