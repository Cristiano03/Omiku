import { Icon } from "../icons/Icon";
import styles from "./Stepper.module.css";

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: "default" | "compact";
  /** What is being counted, for screen readers ("Copies of Sol Ring"). */
  label: string;
};

/** Quantity stepper. Minus is disabled at min, plus at max. */
export function Stepper({ value, onChange, min = 0, max, size = "default", label }: StepperProps) {
  return (
    <div className={`${styles.stepper} ${styles[size]}`} role="group" aria-label={label}>
      <button type="button" className={styles.step} aria-label="Decrease" disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Icon name="minus" className={styles.icon} />
      </button>
      <output className={`${styles.count} ${size === "default" ? "t-title-s" : "t-body-m"}`} aria-live="polite">
        {value}
      </output>
      <button type="button" className={styles.step} aria-label="Increase" disabled={max !== undefined && value >= max} onClick={() => onChange(value + 1)}>
        <Icon name="plus" className={styles.icon} />
      </button>
    </div>
  );
}
