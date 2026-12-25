import { useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { DESKTOP, useWide } from "../../lib/useWide";
import { requireAccount } from "../auth/AccountNeeded";
import { ActionTile } from "../add/ActionTile";
import styles from "./HowToStart.module.css";

/** First run · How to start: right after sign-up. Every option can be done later. */
export function HowToStart() {
  const navigate = useNavigate();
  const desktop = useWide(DESKTOP);
  return (
    <Screen>
      <DetailHeader parent="/" />
      <div className={styles.content}>
        <PageHeader title="How do you start?" subtitle="Pick one. You can do the others later." />
        <div className={styles.options}>
          {!desktop && <ActionTile primary icon="scan" title="Scan your first cards" subtitle="Point the camera at a card" onPress={() => navigate("/scan")} />}
          <ActionTile primary={desktop} icon="download" title="Import a deck" subtitle="Paste the list from Moxfield or Archidekt" onPress={() => requireAccount(() => navigate("/decks/new"))} />
          <ActionTile icon="collection" title="Import your collection" subtitle="From a file or a list" onPress={() => navigate("/import")} />
        </div>
        <Button variant="secondary" onPress={() => navigate("/", { replace: true })}>
          Explore first
        </Button>
      </div>
    </Screen>
  );
}
