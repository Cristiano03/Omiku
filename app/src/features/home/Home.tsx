import { Navigate, useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { AppHeader } from "../../components/layout/AppHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { useFirstCards } from "../add/useFirstCards";
import { useAccount } from "../auth/account";
import { SignedInHome } from "./SignedInHome";
import styles from "./Home.module.css";

/** Home. First run goes to Welcome; a guest sees Home · Guest. */
export function Home() {
  const account = useAccount();
  const navigate = useNavigate();
  const firstCards = useFirstCards();
  if (account.status === "loading") return null;
  if (account.status === "new") return <Navigate to="/welcome" replace />;
  if (account.status === "account") return <SignedInHome />;
  return (
    <Screen>
      <div className={styles.home}>
        <AppHeader onProfile={() => navigate("/welcome")} />
        <EmptyState
          icon="collection"
          title="Bring your collection in"
          {...firstCards}
        />
      </div>
    </Screen>
  );
}
