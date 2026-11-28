import { motion } from "motion/react";
import { duration, ease } from "../../design/motion";
import { Icon, type IconName } from "../icons/Icon";
import styles from "./IconButton.module.css";

export type IconButtonVariant = "glass" | "solid" | "accent";

type IconButtonProps = {
  icon: IconName;
  /** Required: icon-only controls need an accessible name. */
  label: string;
  variant?: IconButtonVariant;
  onPress?: () => void;
  disabled?: boolean;
  className?: string;
  /** For toggle buttons (e.g. selected view). */
  pressed?: boolean;
  expanded?: boolean;
};

/** The only icon-only button: 52 px squircle. */
export function IconButton({ icon, label, variant = "glass", onPress, disabled, className, pressed, expanded }: IconButtonProps) {
  return (
    <motion.button
      type="button"
      className={`${styles.button} ${styles[variant]} ${className ?? ""}`}
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onPress}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: duration.fast, ease: ease.standard }}
    >
      <Icon name={icon} className={styles.icon} />
    </motion.button>
  );
}
