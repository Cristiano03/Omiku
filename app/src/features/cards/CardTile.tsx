import type { ReactNode } from "react";
import { CardThumb } from "./cardStack";
import styles from "./CardTile.module.css";

/** Card Tile (deck and collection grids): the whole card, its name, a line about it and its status. corner: a button over the art. */
export function CardTile(p: { id: string | null; image: string | null; name: string; meta: ReactNode; status?: string; qty?: number; corner?: ReactNode; onOpen: () => void }) {
  return (
    <div className={styles.tile}>
      <button type="button" className={styles.open} onClick={p.onOpen}>
        <span className={styles.art}>
          <CardThumb id={p.id} image={p.image} className={styles.image} loading="lazy" />
          {(p.qty ?? 1) > 1 && <span className={`${styles.qty} t-title-2xs`}>×{p.qty}</span>}
        </span>
        <span className={`${styles.name} t-body-m`}>{p.name}</span>
        <span className={`${styles.meta} t-caption`}>{p.meta}</span>
        {p.status && <span className={`${styles.status} t-caption`}>{p.status}</span>}
      </button>
      {p.corner && <span className={styles.corner}>{p.corner}</span>}
    </div>
  );
}

export const CardGrid = ({ children }: { children: ReactNode }) => <div className={styles.grid}>{children}</div>;
