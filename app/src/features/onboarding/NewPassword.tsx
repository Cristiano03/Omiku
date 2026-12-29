import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { toast } from "../../components/feedback/Toast";
import { Button } from "../../components/ui/Button";
import { Logo } from "../../components/ui/Logo";
import { TextField } from "../../components/ui/TextField";
import { utilityFade } from "../../design/motion";
import { authMessage } from "../../services/omiku/client";
import { setNewPassword, useAccount } from "../auth/account";
import styles from "./Welcome.module.css";

/** New password (/new-password): opened by the reset email, whose link signs the player in. Not in Figma. */
export function NewPassword() {
  const navigate = useNavigate();
  const { status } = useAccount();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (status === "loading") return null;
  const signedIn = status === "account";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    setError(undefined);
    setBusy(true);
    try {
      await setNewPassword(password);
      toast({ label: "Password changed" });
      navigate("/", { replace: true });
    } catch (err) {
      setError(authMessage(err as Error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.main className={styles.welcome} variants={utilityFade} initial="initial" animate="animate" exit="exit">
      <div className={styles.brand}>
        <Logo brand className={styles.logo} />
        <h1 className="t-subtitle-l">{signedIn ? "Choose a new password" : "This link doesn't work anymore"}</h1>
        {!signedIn && <p className={`${styles.tagline} t-body-m`}>Ask for a new one: enter your email and tap “Forgot password?”.</p>}
      </div>
      <div className={styles.auth}>
        {signedIn ? (
          <form className={styles.form} onSubmit={submit} noValidate>
            <TextField
              label="New password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={setPassword}
              error={error}
            />
            <Button type="submit" state={busy ? "loading" : "default"}>
              Save password
            </Button>
          </form>
        ) : (
          <Button onPress={() => navigate("/welcome?mode=login", { replace: true })}>Go to log in</Button>
        )}
      </div>
    </motion.main>
  );
}
