import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import type { IconName } from "../icons/Icon";
import styles from "./ActionBar.module.css";

type ActionBarProps = {
  primary: { label: string; onPress: () => void; state?: "default" | "loading" | "disabled"; icon?: IconName };
  side?: { icon: IconName; label: string; onPress: () => void; active?: boolean };
};

/** Fixed bottom bar of detail screens: optional side button + the primary action. */
export function ActionBar({ primary, side }: ActionBarProps) {
  return (
    <div className={`${styles.bar} glass`}>
      {side && (
        <IconButton
          icon={side.icon}
          label={side.label}
          onPress={side.onPress}
          variant={side.active ? "accent" : "glass"}
          pressed={side.active}
          className={side.active ? undefined : styles.side}
        />
      )}
      <Button icon={primary.icon} state={primary.state} onPress={primary.onPress}>
        {primary.label}
      </Button>
    </div>
  );
}
