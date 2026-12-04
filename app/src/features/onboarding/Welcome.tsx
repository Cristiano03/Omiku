import { pendingJoin } from "../play/JoinPage";
import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { utilityFade } from "../../design/motion";
import { toast } from "../../components/feedback/Toast";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { Button } from "../../components/ui/Button";
import { Logo } from "../../components/ui/Logo";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { TextLink } from "../../components/ui/Small";
import { TextField } from "../../components/ui/TextField";
import { authMessage } from "../../services/omiku/client";
import { continueAsGuest, logIn, sendPasswordReset, signUp, useAccount } from "../auth/account";
import styles from "./Welcome.module.css";

type Mode = "signup" | "login";
const MODES = [
  { label: "Sign up", value: "signup" },
  { label: "Log in", value: "login" },
] as const satisfies { label: string; value: Mode }[];

/** First run · Welcome. ?mode=signup|login shows the form on the same screen (Sign up ↔ Log in = replace). */
export function Welcome() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const account = useAccount();
  const mode = params.get("mode") as Mode | null;
  const isForm = mode === "signup" || mode === "login";

  if (account.status === "account" && !isForm) return <Navigate to="/" replace />;

  return (
    <motion.main className={styles.welcome} variants={utilityFade} initial="initial" animate="animate" exit="exit">
      {isForm && <DetailHeader parent="/welcome" />}
      <div className={styles.brand}>
        <p className={`${styles.secondary} t-subtitle-l`}>Welcome to</p>
        <Logo brand className={styles.logo} />
        <p className={`${styles.tagline} t-body-m`}>Your cards, your decks and your table, in one place.</p>
      </div>
      <div className={styles.auth}>
        {isForm ? (
          <>
            <SegmentedControl label="Sign up or log in" options={MODES} value={mode} onChange={(m) => setParams({ mode: m }, { replace: true })} />
            {/* shortcut: the official Apple and Google buttons (features/auth/SignInButton) come once the providers
                are set up (Apple Developer account, Google Cloud client id). Until then: email + password only. */}
            <AuthForm key={mode} mode={mode} />
          </>
        ) : (
          <>
            <Button onPress={() => navigate("/welcome?mode=signup")}>Sign up</Button>
            <Button variant="secondary" onPress={() => navigate("/welcome?mode=login")}>
              I have an account
            </Button>
            <div className={styles.center}>
              <TextLink
                onPress={() => {
                  continueAsGuest();
                  navigate("/", { replace: true });
                }}
              >
                Continue without an account
              </TextLink>
            </div>
          </>
        )}
      </div>
    </motion.main>
  );
}

function AuthForm({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = {
      email: validEmail ? undefined : "Enter your email.",
      password: signup ? (password.length >= 8 ? undefined : "Use at least 8 characters.") : password ? undefined : "Enter your password.",
    };
    setErrors(next);
    if (next.email || next.password) return;
    setBusy(true);
    try {
      if (signup) {
        const { needsConfirmation } = await signUp(email.trim(), password);
        if (needsConfirmation) {
          toast({ label: "Check your email to confirm your account" });
          navigate("/welcome?mode=login", { replace: true });
        } else navigate(pendingJoin() ?? "/start", { replace: true });
      } else {
        await logIn(email.trim(), password);
        navigate(pendingJoin() ?? "/", { replace: true });
      }
    } catch (err) {
      setErrors({ form: authMessage(err as Error) });
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!validEmail) return setErrors({ email: "Enter your email first." });
    try {
      await sendPasswordReset(email.trim());
      toast({ label: "Check your email for a reset link" });
    } catch (err) {
      setErrors({ form: authMessage(err as Error) });
    }
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <TextField label="Email" type="email" autoComplete="email" placeholder="you@email.com" value={email} onChange={setEmail} error={errors.email} />
      <TextField
        label="Password"
        type="password"
        autoComplete={signup ? "new-password" : "current-password"}
        placeholder={signup ? "At least 8 characters" : "Your password"}
        value={password}
        onChange={setPassword}
        error={errors.password}
        labelAction={signup ? undefined : <TextLink onPress={forgot}>Forgot password?</TextLink>}
      />
      {errors.form && (
        <p className={`${styles.error} t-body-s`} role="alert">
          {errors.form}
        </p>
      )}
      <Button type="submit" state={busy ? "loading" : "default"}>
        {signup ? "Create account" : "Log in"}
      </Button>
      <p className={`${styles.footnote} t-body-xs`}>
        By continuing you agree to the <Link to="/settings/terms">Terms of use</Link> and the{" "}
        {/* shortcut: no Privacy policy page in the screen map yet; link it when it exists. */}
        <span className={styles.underline}>Privacy policy</span>. You must be 14 or older.
      </p>
    </form>
  );
}
