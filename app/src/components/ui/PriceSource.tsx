import { Icon } from "../icons/Icon";
import styles from "./PriceSource.module.css";

/** "Cardmarket ↗": the only link to Cardmarket in the app. Never a buy button. */
export function PriceSource() {
  return (
    <a className={`${styles.link} t-caption`} href="https://www.cardmarket.com" target="_blank" rel="noopener noreferrer">
      Cardmarket
      <Icon name="external" className={styles.icon} />
    </a>
  );
}
