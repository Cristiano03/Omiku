import { ManaSymbol, manaName, manaVar, type ManaColor } from "./ManaSymbol";
import styles from "./mana.module.css";

const all: ManaColor[] = ["W", "U", "B", "R", "G", "C"];

/** One colour toggle. Selected shows the mana-coloured ring. */
export function ManaFilter({ color, selected, onToggle }: { color: ManaColor; selected: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={styles.filter}
      aria-pressed={selected}
      aria-label={manaName(color)}
      style={{ "--ring": color === "C" ? "var(--text-secondary)" : `var(--mana-${manaVar[color]})` } as React.CSSProperties}
      onClick={onToggle}
    >
      <ManaSymbol symbol={color} size={20} />
    </button>
  );
}

/** The usual group of six colour filters. */
export function ManaFilters({ selected, onToggle }: { selected: ManaColor[]; onToggle: (c: ManaColor) => void }) {
  return (
    <div className={styles.filters} role="group" aria-label="Colors">
      {all.map((c) => (
        <ManaFilter key={c} color={c} selected={selected.includes(c)} onToggle={() => onToggle(c)} />
      ))}
    </div>
  );
}
