import { useNavigate } from "react-router";
import { Sheet } from "../../components/layout/Sheet";
import { requireAccount } from "../auth/AccountNeeded";
import { ActionTile } from "./ActionTile";
import styles from "./AddSheet.module.css";

/** "Add" sheet (Home and Collection +): Scan · Search card · Import list. */
export function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const go = (to: string) => () => {
    onClose();
    navigate(to);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Add" subtitle="How do you want to add cards?">
      <div className={styles.grid}>
        <ActionTile primary icon="scan" title="Scan" subtitle="With the camera" onPress={go("/scan")} />
        <ActionTile icon="search" title="Search card" subtitle="By name or set" onPress={go("/search")} />
        <div className={styles.wide}>
          <ActionTile icon="list" title="Import list" subtitle="Text or file" onPress={() => {
              onClose();
              requireAccount(() => navigate("/import"));
            }} />
        </div>
      </div>
    </Sheet>
  );
}
