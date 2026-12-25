import { useNavigate } from "react-router";
import { Sheet } from "../../components/layout/Sheet";
import { DESKTOP, useWide } from "../../lib/useWide";
import { requireAccount } from "../auth/AccountNeeded";
import { ActionTile } from "./ActionTile";
import styles from "./AddSheet.module.css";

/** "Add" sheet (Home and Collection +): Scan (not on desktop) · Search card · Import list. */
export function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const desktop = useWide(DESKTOP);
  const go = (to: string) => () => {
    onClose();
    navigate(to);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Add" subtitle="How do you want to add cards?">
      <div className={styles.grid}>
        {!desktop && <ActionTile primary icon="scan" title="Scan" subtitle="With the camera" onPress={go("/scan")} />}
        <ActionTile primary={desktop} icon="search" title="Search card" subtitle="By name or set" onPress={go("/search")} />
        <div className={desktop ? undefined : styles.wide}>
          <ActionTile icon="list" title="Import list" subtitle="Text or file" onPress={() => {
              onClose();
              requireAccount(() => navigate("/import"));
            }} />
        </div>
      </div>
    </Sheet>
  );
}
