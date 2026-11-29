import { Badge } from "../../components/ui/Badge";
import { formatPrice } from "../../lib/formatPrice";
import { printMeta, type Card } from "../../services/scryfall";
import styles from "./PrintRow.module.css";

/** One printing of a card (Card page › Printings): set, meta, price, how many you own. */
export function PrintRow({ print, ownedCount = 0, current, onPress }: { print: Card; ownedCount?: number; current?: boolean; onPress: () => void }) {
  return (
    <button type="button" className={styles.row} aria-current={current || undefined} onClick={onPress}>
      {print.image ? <img className={styles.thumb} src={print.image.small} alt="" loading="lazy" /> : <span className={styles.thumb} />}
      <span className={styles.info}>
        <span className="t-body-m">{print.setName}</span>
        <span className={`${styles.meta} t-caption`}>{printMeta(print)}</span>
      </span>
      <span className={styles.right}>
        <span className="t-body-m">{formatPrice(print.priceEur)}</span>
        {ownedCount > 0 && <Badge tone="accent" icon="check" label={`×${ownedCount}`} />}
      </span>
    </button>
  );
}
