import { Icon, type IconName } from "../icons/Icon";
import { Button } from "./Button";
import styles from "./EmptyState.module.css";

type Action = { label: string; icon?: IconName; onPress: () => void };
type EmptyStateProps = { icon: IconName; title: string; text: string; primary?: Action; secondary?: Action };

/** Empty and no-result states. Always say what to do next. */
export function EmptyState({ icon, title, text, primary, secondary }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <span className={styles.iconCircle}>
        <Icon name={icon} className={styles.icon} />
      </span>
      <h2 className="t-title-s">{title}</h2>
      <p className={`${styles.text} t-body-s`}>{text}</p>
      {(primary || secondary) && (
        <div className={styles.actions}>
          {primary && (
            <Button icon={primary.icon} onPress={primary.onPress}>
              {primary.label}
            </Button>
          )}
          {secondary && (
            <Button variant="secondary" icon={secondary.icon} onPress={secondary.onPress}>
              {secondary.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
