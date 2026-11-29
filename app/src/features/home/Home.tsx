import { Navigate, useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { Placeholder } from "../../app/Placeholder";
import { AppHeader } from "../../components/layout/AppHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { requireAccount } from "../auth/AccountNeeded";
import { useAccount } from "../auth/account";
import styles from "./Home.module.css";

/** Home. First run goes to Welcome; a guest sees Home · Guest. */
export function Home() {
  const account = useAccount();
  const navigate = useNavigate();
  if (account.status === "loading") return null;
  if (account.status === "new") return <Navigate to="/welcome" replace />;
  // shortcut: the signed-in Home is built in step 8 (Home); until then its placeholder.
  if (account.status === "account") return <Placeholder title="Home" />;
  return (
    <Screen>
      <div className={styles.home}>
        <AppHeader onProfile={() => navigate("/welcome")} />
        <EmptyState
          icon="collection"
          title="Bring your collection in"
          text="Scan cards one at a time, or import a list from Moxfield or a CSV file."
          primary={{ label: "Scan a card", icon: "scan", onPress: () => navigate("/scan") }}
          secondary={{ label: "Import list", icon: "swap", onPress: () => requireAccount(() => navigate("/import")) }}
        />
      </div>
    </Screen>
  );
}
