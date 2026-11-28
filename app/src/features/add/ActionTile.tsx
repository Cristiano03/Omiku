import { Icon, type IconName } from "../../components/icons/Icon";
import styles from "./AddSheet.module.css";

type ActionTileProps = { icon: IconName; title: string; subtitle: string; primary?: boolean; onPress: () => void };

/** Large option in the Add sheet. Primary = the recommended one. */
export function ActionTile({ icon, title, subtitle, primary, onPress }: ActionTileProps) {
  return (
    <button type="button" className={`${styles.tile} ${primary ? styles.primary : ""}`} onClick={onPress}>
      <Icon name={icon} className={styles.icon} />
      <span className={styles.info}>
        <span className="t-body-m">{title}</span>
        <span className={`${styles.sub} t-caption`}>{subtitle}</span>
      </span>
    </button>
  );
}
