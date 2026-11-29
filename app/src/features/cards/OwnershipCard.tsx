import { Icon } from "../../components/icons/Icon";
import styles from "./OwnershipCard.module.css";

/** Your copies of a card. Not owned: "None yet" + Add a copy. (Owned and wishlist states come with the collection.) */
export function OwnershipCard({ onAddCopy }: { onAddCopy: () => void }) {
  return (
    <section className={styles.card} aria-label="Your copies">
      <div className={styles.head}>
        <h2 className="t-body-l">Your copies</h2>
        <span className={`${styles.muted} t-caption`}>None yet</span>
      </div>
      <button type="button" className={`${styles.add} t-body-m`} onClick={onAddCopy}>
        <Icon name="plus" className={styles.icon} />
        Add a copy
      </button>
    </section>
  );
}
