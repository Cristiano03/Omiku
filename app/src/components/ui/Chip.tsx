import styles from "./Chip.module.css";

/** Toggle chip for filters. aria-pressed mirrors selected. */
export function Chip({ label, selected, onToggle }: { label: string; selected: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`${styles.chip} t-body-s`} aria-pressed={selected} onClick={onToggle}>
      {label}
    </button>
  );
}
