import { Icon, type IconName } from "../icons/Icon";
import styles from "./Badge.module.css";

export type BadgeTone = "neutral" | "accent" | "solid" | "warning" | "muted";

/** Small status tag. Neutral = info, Accent = positive, Solid = needs you, Warning = missing, Muted = waiting. */
export function Badge({ label, tone = "neutral", icon }: { label: string; tone?: BadgeTone; icon?: IconName }) {
  return (
    <span className={`${styles.badge} ${styles[tone]} t-caption`}>
      {icon && <Icon name={icon} className={styles.icon} />}
      {label}
    </span>
  );
}
