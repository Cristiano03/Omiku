import { IconButton } from "../ui/IconButton";
import { Logo } from "../ui/Logo";
import styles from "./headers.module.css";

/** Top bar of Home: Omiku wordmark, Add (optional) and Profile. */
export function AppHeader({ onAdd, onProfile }: { onAdd?: () => void; onProfile: () => void }) {
  return (
    <header className={styles.app}>
      <Logo className={styles.appLogo} />
      <div className={styles.actions}>
        {onAdd && <IconButton icon="plus" label="Add" onPress={onAdd} />}
        <IconButton icon="user" label="Profile" onPress={onProfile} />
      </div>
    </header>
  );
}
