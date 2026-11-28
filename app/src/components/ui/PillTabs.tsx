import type { Option } from "./SegmentedControl";
import styles from "./PillTabs.module.css";

type PillTabsProps<T extends string> = { options: Option<T>[]; value: T; onChange: (value: T) => void; label?: string };

/** Single-select filter inside a block (deck type, curve). Chips toggle; Pill Tabs pick one view. */
export function PillTabs<T extends string>({ options, value, onChange, label }: PillTabsProps<T>) {
  return (
    <div className={styles.row} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={`${styles.pill} t-body-s`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
