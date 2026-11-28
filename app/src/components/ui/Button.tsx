import { motion } from "motion/react";
import type { ReactNode } from "react";
import { duration, ease } from "../../design/motion";
import { Icon, type IconName } from "../icons/Icon";
import { Spinner } from "./Spinner";
import styles from "./Button.module.css";

type ButtonProps = {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger";
  state?: "default" | "loading" | "disabled";
  icon?: IconName;
  onPress?: () => void;
  type?: "button" | "submit";
  className?: string;
};

/** Primary (one per screen), secondary and danger buttons. Fills the width it is given. */
export function Button({ children, variant = "primary", state = "default", icon, onPress, type = "button", className }: ButtonProps) {
  return (
    <motion.button
      type={type}
      className={`${styles.button} ${styles[variant]} ${className ?? ""} t-body-m`}
      disabled={state !== "default"}
      aria-busy={state === "loading" || undefined}
      data-state={state}
      onClick={onPress}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: duration.fast, ease: ease.standard }}
    >
      {state === "loading" ? <Spinner /> : icon && <Icon name={icon} className={styles.icon} />}
      {children}
    </motion.button>
  );
}
