import { AnimatePresence, motion, type Variants } from "motion/react";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { spring } from "../../design/motion";
import type { IconName } from "../../components/icons/Icon";
import { FanCard } from "./FanCard";
import styles from "./ActionFan.module.css";

// Figma "Overlay · Action fan": the cards rise from behind the button as a stack (spring slow),
// then spread (spring gentle). Offsets are from the stacked position (Figma x 152, y 612).
const RISE = 148;
const cards: { icon: IconName; label: string; to: string; x: number; y: number; rotate: number }[] = [
  { icon: "search", label: "Search", to: "/search", x: -120, y: -6, rotate: -12 },
  { icon: "dice", label: "Play", to: "/play", x: 120, y: -6, rotate: 12 },
  { icon: "scan", label: "Scan", to: "/scan", x: 0, y: -40, rotate: 0 },
];

const cardVariants = (c: (typeof cards)[number]): Variants => ({
  closed: { x: 0, y: RISE, rotate: 0, transition: spring.slow },
  open: {
    x: c.x,
    y: c.y,
    rotate: c.rotate,
    transition: { y: spring.slow, x: { ...spring.gentle, delay: spring.slow.duration }, rotate: { ...spring.gentle, delay: spring.slow.duration } },
  },
});

/** Overlay opened by the Action Button (phone only): Search · Play · Scan. */
export function ActionFan({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.overlay}
          initial="closed"
          animate="open"
          exit="closed"
          variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }}
        >
          <div className={styles.veil} onClick={onClose} aria-hidden="true" />
          <div className={styles.stage} role="menu" aria-label="Add">
            {cards.map((c) => (
              <FanCard
                key={c.label}
                icon={c.icon}
                label={c.label}
                variants={cardVariants(c)}
                onPress={() => {
                  onClose();
                  navigate(c.to);
                }}
              />
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
