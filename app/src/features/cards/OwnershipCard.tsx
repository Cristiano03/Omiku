import { Icon } from "../../components/icons/Icon";
import { formatPrice } from "../../lib/formatPrice";
import type { CopyGroup, WishEntry } from "../../services/omiku/collection";
import styles from "./OwnershipCard.module.css";

const FINISH = { nonfoil: "Normal", foil: "Foil", etched: "Etched" } as const;
const LANG: Record<string, string> = { en: "English", it: "Italian", ja: "Japanese", de: "German", fr: "French", es: "Spanish", pt: "Portuguese", ko: "Korean", ru: "Russian", zhs: "Chinese", zht: "Chinese" };

type Props = { copies: CopyGroup[]; wish?: WishEntry; onAddCopy: () => void; onOpenCopy: (g: CopyGroup) => void };

/** Your copies of a card: one row per group of identical copies, or "None yet" / "On your wishlist", then Add a copy. */
export function OwnershipCard({ copies, wish, onAddCopy, onOpenCopy }: Props) {
  const count = copies.reduce((n, g) => n + g.qty, 0);
  const value = copies.reduce((n, g) => n + (g.priceEur ?? 0) * g.qty, 0);
  const head = count ? `${count} ${count === 1 ? "copy" : "copies"} · ${formatPrice(value)}` : wish ? "On your wishlist" : "None yet";
  return (
    <section className={styles.card} aria-label="Your copies">
      <div className={styles.head}>
        <h2 className="t-body-l">Your copies</h2>
        <span className={`${styles.muted} t-caption`}>{head}</span>
      </div>
      {copies.map((g) => (
        <button key={g.id} type="button" className={styles.copy} onClick={() => onOpenCopy(g)}>
          <span className={`${styles.qty} t-body-s`}>{g.qty}×</span>
          <span className={styles.text}>
            <span className="t-body-m">{[FINISH[g.finish], g.condition === "M" ? "MT" : g.condition, LANG[g.lang] ?? g.lang.toUpperCase()].join(" · ")}</span>
            <span className={`${styles.muted} t-caption`}>
              {[`${g.set.toUpperCase()} · #${g.number}`, g.inDecks ? `${g.inDecks} in decks` : "Available"].join(" · ")}
            </span>
          </span>
          <span className="t-body-m">{formatPrice(g.priceEur)}</span>
          <Icon name="chevron" className={styles.chevron} />
        </button>
      ))}
      <button type="button" className={`${styles.add} t-body-m`} onClick={onAddCopy}>
        <Icon name="plus" className={styles.icon} />
        Add a copy
      </button>
    </section>
  );
}
