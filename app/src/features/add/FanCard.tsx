import { motion, type Variants } from "motion/react";
import { Icon, type IconName } from "../../components/icons/Icon";
import styles from "./ActionFan.module.css";

/** Glass card of the action fan. */
export function FanCard({ icon, label, onPress, variants }: { icon: IconName; label: string; onPress: () => void; variants: Variants }) {
  return (
    <motion.button type="button" role="menuitem" className={`${styles.card} glass`} variants={variants} onClick={onPress}>
      <Icon name={icon} className={styles.icon} />
      <span className="t-subtitle-m">{label}</span>
    </motion.button>
  );
}
