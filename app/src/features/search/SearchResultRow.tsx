import { manaVar } from "../../components/mana/ManaSymbol";
import { Icon } from "../../components/icons/Icon";
import { Badge } from "../../components/ui/Badge";
import { mainType, type Card } from "../../services/scryfall";
import { CardThumb } from "../cards/cardStack";
import styles from "./SearchResultRow.module.css";

type Props = { card: Card; ownedCount?: number; wished?: boolean; onOpen: () => void; onWish: () => void; onAdd: () => void };

/** Row of Search (all Magic cards): thumb, name, colours · set · type, You own N, star and +. */
export function SearchResultRow({ card, ownedCount = 0, wished = false, onOpen, onWish, onAdd }: Props) {
  return (
    <div className={styles.row}>
      <button type="button" className={styles.open} onClick={onOpen}>
        <CardThumb id={card.id} image={card.image?.small} className={styles.thumb} loading="lazy" />
        <span className={styles.info}>
          <span className={`${styles.name} t-body-m`}>{card.name}</span>
          <span className={`${styles.meta} t-caption`}>
            {card.colors.length > 0 && (
              <span className={styles.pips} aria-hidden="true">
                {card.colors.map((c) => (
                  <span key={c} className={styles.pip} style={{ background: `var(--mana-${manaVar[c]})` }} />
                ))}
              </span>
            )}
            {card.set.toUpperCase()} · {mainType(card)}
          </span>
          {ownedCount > 0 && <Badge tone="accent" icon="check" label={`You own ${ownedCount}`} />}
        </span>
      </button>
      <span className={styles.actions}>
        <button type="button" className={styles.wish} aria-label={`Add ${card.name} to wishlist`} aria-pressed={wished} onClick={onWish}>
          <Icon name={wished ? "star-filled" : "star"} className={styles.icon} />
        </button>
        <button type="button" className={styles.add} aria-label={`Add ${card.name} to collection`} onClick={onAdd}>
          <Icon name="plus" className={styles.icon} />
        </button>
      </span>
    </div>
  );
}
