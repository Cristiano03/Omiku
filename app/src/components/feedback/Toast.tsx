import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast as toastMotion } from "../../design/motion";
import { Icon, type IconName } from "../icons/Icon";
import styles from "./Toast.module.css";

export type ToastInput = {
  label: string;
  /** check (default), star (wishlist), deck-box (decks), swap (exchanges). */
  icon?: IconName;
  action?: { label: string; onPress: () => void };
};

type Shown = ToastInput & { id: number };

// One toast at a time: a new one replaces the old.
let current: Shown | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(input: ToastInput) {
  current = { ...input, id: nextId++ };
  emit();
}

function dismiss(id: number) {
  if (current?.id === id) {
    current = null;
    emit();
  }
}

/** Renders the toast once, at the top of the app. Put it next to the router. */
export function ToastProvider() {
  const shown = useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
  );
  return (
    <div className={styles.viewport} role="status" aria-live="polite">
      <AnimatePresence mode="popLayout">{shown && <ToastView key={shown.id} toast={shown} />}</AnimatePresence>
    </div>
  );
}

function ToastView({ toast: t }: { toast: Shown }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const hold = (t.action ? toastMotion.holdUndo : toastMotion.hold) * 1000;
    const timer = setTimeout(() => dismiss(t.id), hold);
    return () => clearTimeout(timer);
  }, [t, paused]);
  return (
    <motion.div
      className={`${styles.toast} glass`}
      initial={toastMotion.initial}
      animate={toastMotion.animate}
      exit={toastMotion.exit}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <Icon name={t.icon ?? "check"} className={styles.icon} />
      <span className="t-body-s">{t.label}</span>
      {t.action && (
        <button
          type="button"
          className={`${styles.action} t-body-s`}
          onClick={() => {
            t.action!.onPress();
            dismiss(t.id);
          }}
        >
          {t.action.label}
        </button>
      )}
    </motion.div>
  );
}
