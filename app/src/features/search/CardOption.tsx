import { formatPrice } from "../../lib/formatPrice";
import { mainType, type Card } from "../../services/scryfall";
import styles from "./CardOption.module.css";

/** A card to pick in the import sheets: thumb, name, type · set · number, price. */
export function CardOption({ card, onPick, selected }: { card: Card; onPick: () => void; selected?: boolean }) {
  return (
    <button type="button" className={styles.option} aria-pressed={selected} onClick={onPick}>
      {card.image ? <img className={styles.thumb} src={card.image.small} alt="" loading="lazy" /> : <span className={styles.thumb} />}
      <span className={styles.info}>
        <span className="t-body-m">{card.name}</span>
        <span className={`${styles.meta} t-caption`}>{[mainType(card), card.set.toUpperCase(), `#${card.number}`].join(" · ")}</span>
      </span>
      <span className="t-body-m">{formatPrice(card.priceEur)}</span>
    </button>
  );
}
