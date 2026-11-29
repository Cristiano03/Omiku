import { manaVar, type ManaColor } from "../../components/mana/ManaSymbol";
import { Icon } from "../../components/icons/Icon";
import { Stepper } from "../../components/ui/Stepper";
import { formatPrice } from "../../lib/formatPrice";
import type { CopyGroup, WishEntry } from "../../services/omiku/collection";
import styles from "./Rows.module.css";

function Pips({ colors }: { colors: ManaColor[] }) {
  if (!colors.length) return null;
  return (
    <span className={styles.pips} aria-hidden="true">
      {colors.map((c) => (
        <span key={c} className={styles.pip} style={{ background: `var(--mana-${manaVar[c]})` }} />
      ))}
    </span>
  );
}

const status = (g: CopyGroup) =>
  [g.free > 0 && `${g.free} available`, g.inDecks > 0 && `${g.inDecks} in decks`].filter(Boolean).join(" · ");

/** Collection Row: thumb, name, colours · set · number, copy status, price, compact Stepper. Tap opens the card. */
export function CollectionRow({ group, onOpen, onQuantity }: { group: CopyGroup; onOpen: () => void; onQuantity: (qty: number) => void }) {
  return (
    <div className={styles.row}>
      <button type="button" className={styles.open} onClick={onOpen}>
        {group.image ? <img className={styles.thumb} src={group.image} alt="" loading="lazy" /> : <span className={styles.thumb} />}
        <span className={styles.info}>
          <span className={`${styles.name} t-body-m`}>{group.name}</span>
          <span className={`${styles.meta} t-caption`}>
            <Pips colors={group.colors} />
            {group.set.toUpperCase()} · #{group.number}
            {group.finish !== "nonfoil" && ` · ${group.finish === "foil" ? "Foil" : "Etched"}`}
          </span>
          <span className={`${styles.status} t-caption`}>{status(group)}</span>
        </span>
      </button>
      <span className={styles.right}>
        <span className="t-body-m">{formatPrice(group.priceEur)}</span>
        <Stepper size="compact" label={`Copies of ${group.name}`} value={group.qty} min={1} onChange={onQuantity} />
      </span>
    </div>
  );
}

/** Wishlist row: like a collection row, with "Got it" instead of the stepper. */
export function WishRow({ entry, onOpen, onGotIt }: { entry: WishEntry; onOpen: () => void; onGotIt: () => void }) {
  const type = entry.typeLine.split(" — ")[0].replace(/^Legendary /, "");
  return (
    <div className={styles.row}>
      <button type="button" className={styles.open} onClick={onOpen}>
        {entry.image ? <img className={styles.thumb} src={entry.image} alt="" loading="lazy" /> : <span className={styles.thumb} />}
        <span className={styles.info}>
          <span className={`${styles.name} t-body-m`}>{entry.name}</span>
          <span className={`${styles.meta} t-caption`}>
            <Pips colors={entry.colors} />
            {[entry.set?.toUpperCase(), type].filter(Boolean).join(" · ")}
          </span>
          {(entry.qtyWanted > 1 || entry.note) && (
            <span className={`${styles.status} t-caption`}>{[entry.qtyWanted > 1 && `Wanted ×${entry.qtyWanted}`, entry.note].filter(Boolean).join(" · ")}</span>
          )}
        </span>
      </button>
      <span className={styles.right}>
        <span className="t-body-m">{formatPrice(entry.priceEur)}</span>
        <button type="button" className={`${styles.gotIt} t-body-s`} onClick={onGotIt} aria-label={`Got ${entry.name}`}>
          <Icon name="check" className={styles.check} />
          Got it
        </button>
      </span>
    </div>
  );
}
