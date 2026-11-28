import type { IconName } from "../icons/Icon";
import { IconButton } from "./IconButton";
import styles from "./CountBubble.module.css";

type BadgeButtonProps = { icon: IconName; label: string; count: number; onPress?: () => void };

/** Icon Button with a count bubble for things waiting for you. 0 hides it, over 9 reads 9+. */
export function BadgeButton({ icon, label, count, onPress }: BadgeButtonProps) {
  const shown = count > 9 ? "9+" : String(count);
  return (
    <span className={styles.wrap}>
      <IconButton icon={icon} label={count > 0 ? `${label}, ${shown}` : label} onPress={onPress} />
      {count > 0 && (
        <span className={`${styles.bubble} t-micro`} aria-hidden="true">
          {shown}
        </span>
      )}
    </span>
  );
}
