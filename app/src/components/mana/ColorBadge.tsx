import { ManaSymbol, manaName, manaVar, type ManaColor } from "./ManaSymbol";
import styles from "./mana.module.css";

/** Mana colour badge with symbol and colour name (Card Summary). */
export function ColorBadge({ color }: { color: ManaColor }) {
  const c = manaVar[color];
  return (
    <span className={`${styles.badge} t-body-s`} style={{ background: `var(--mana-tint-${c})`, borderColor: `var(--mana-${c})`, color: `var(--mana-${c})` }}>
      <ManaSymbol symbol={color} size={14} />
      {manaName(color)}
    </span>
  );
}
