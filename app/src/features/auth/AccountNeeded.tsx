import { useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import { InfoRow } from "../../components/ui/InfoRow";
import { getAccount } from "./account";
import styles from "./auth.module.css";

let open = false;
const listeners = new Set<() => void>();
const setOpen = (v: boolean) => {
  open = v;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));

/** Every save action goes through here: runs it with an account, opens ⧉ Account needed for a guest. */
export function requireAccount(save: () => void) {
  if (getAccount().status === "account") save();
  else setOpen(true);
}

/** ⧉ Account needed. Mounted once inside the router. */
export function AccountNeededSheet() {
  const isOpen = useSyncExternalStore(subscribe, () => open);
  const navigate = useNavigate();
  const close = () => setOpen(false);
  const go = (mode: "login" | "signup") => {
    close();
    navigate(`/welcome?mode=${mode}`);
  };
  return (
    <Sheet open={isOpen} onClose={close} title="Save it with a free account" subtitle="Search cards and play games without one." closeButton>
      <div className={styles.reasons}>
        <InfoRow icon="collection" title="Keep your cards" subtitle="Your collection and wishlist, on every device" />
        {/* Figma says "checks, combos and missing cards": no combos at launch (HANDOFF › Not in this version). */}
        <InfoRow icon="deck-box" title="Build and save decks" subtitle="With checks and missing cards" />
        <InfoRow icon="people" title="Unlock Friends" subtitle="Play together, share decks, swap cards" />
      </div>
      <div className={styles.footer}>
        <Button variant="secondary" className={styles.hug} onPress={() => go("login")}>
          Log in
        </Button>
        <Button onPress={() => go("signup")}>
          Sign up
        </Button>
      </div>
    </Sheet>
  );
}
