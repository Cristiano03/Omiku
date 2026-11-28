import { motion } from "motion/react";
import { useId } from "react";
import { duration, ease } from "../../design/motion";
import type { Option } from "./SegmentedControl";
import styles from "./SectionTabs.module.css";

type SectionTabsProps<T extends string> = { tabs: Option<T>[]; value: T; onChange: (value: T) => void; label?: string };

/** Underline tabs = sections of the same object (Card | Printings | In decks). */
export function SectionTabs<T extends string>({ tabs, value, onChange, label }: SectionTabsProps<T>) {
  const id = useId();
  return (
    <div className={styles.row} role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={t.value === value}
          className={`${styles.tab} t-body-s`}
          onClick={() => onChange(t.value)}
        >
          {t.label}
          {t.value === value && (
            <motion.span layoutId={id} className={styles.indicator} transition={{ duration: duration.base, ease: ease.standard }} />
          )}
        </button>
      ))}
    </div>
  );
}
