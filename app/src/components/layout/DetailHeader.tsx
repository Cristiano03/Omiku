import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { IconButton } from "../ui/IconButton";
import styles from "./headers.module.css";

type DetailHeaderProps = {
  /** Where Back goes when the history is not ours (opened from a link, QR, notification). */
  parent: string;
  /** One optional action on the right (More, QR…). */
  action?: ReactNode;
};

/** Floating header of pushed screens: glass Back + one optional action. */
export function DetailHeader({ parent, action }: DetailHeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  // "default" = first entry of this tab: there is no screen of ours to go back to.
  const back = () => (location.key === "default" ? navigate(parent, { replace: true }) : navigate(-1));
  return (
    <header className={styles.detail}>
      <IconButton icon="back" label="Back" onPress={back} />
      {action}
    </header>
  );
}
