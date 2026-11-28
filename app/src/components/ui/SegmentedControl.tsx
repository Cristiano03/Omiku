import { motion } from "motion/react";
import { useId } from "react";
import { duration, ease } from "../../design/motion";
import styles from "./SegmentedControl.module.css";

export type Option<T extends string> = { label: string; value: T };

type SegmentedControlProps<T extends string> = { options: Option<T>[]; value: T; onChange: (value: T) => void; label?: string };

/** 2–3 options that switch what you are looking at. The pill slides to the selected one. */
export function SegmentedControl<T extends string>({ options, value, onChange, label }: SegmentedControlProps<T>) {
  const id = useId();
  return (
    <div className={styles.track} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={`${styles.segment} t-body-s`}
          onClick={() => onChange(o.value)}
        >
          {o.value === value && (
            <motion.span layoutId={id} className={styles.indicator} transition={{ duration: duration.base, ease: ease.standard }} />
          )}
          <span className={styles.label}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
