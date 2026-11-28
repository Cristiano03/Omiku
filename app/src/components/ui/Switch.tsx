import { motion } from "motion/react";
import styles from "./Switch.module.css";

// Knob spring from Figma (Switch description): stiffness 500, damping 32.
const knobSpring = { type: "spring", stiffness: 500, damping: 32 } as const;

type SwitchProps = { checked: boolean; onChange: (checked: boolean) => void; label: string; id?: string };

/** iOS-style switch. role=switch. */
export function Switch({ checked, onChange, label, id }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={styles.track}
      onClick={() => onChange(!checked)}
    >
      <motion.span layout transition={knobSpring} className={styles.knob} />
    </button>
  );
}
