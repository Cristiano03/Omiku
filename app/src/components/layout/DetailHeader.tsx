import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { IconButton } from "../ui/IconButton";
import styles from "./headers.module.css";

type DetailHeaderProps = {
  /** Where Back goes when the history is not ours (opened from a link, QR, notification). */
  parent: string;
  /** One optional action on the right (More, QR…). */
  action?: ReactNode;
  /** Floating chip in the middle (Card: "Tilt to see it shine"). */
  hint?: ReactNode;
  /** false in a tablet pane opened from the list beside it (HANDOFF › Back on tablet). */
  back?: boolean;
};

/** Floating header of pushed screens: glass Back + one optional action. */
export function DetailHeader({ parent, action, hint, back: showBack = true }: DetailHeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  // "default" = first entry of this tab: there is no screen of ours to go back to.
  const back = () => (location.key === "default" ? navigate(parent, { replace: true }) : navigate(-1));
  return (
    <header className={styles.detail}>
      {showBack ? <IconButton icon="back" label="Back" onPress={back} /> : <span />}
      {hint}
      {/* Keeps the chip in the middle. */}
      {action ?? (hint && <span className={styles.balance} />)}
    </header>
  );
}
