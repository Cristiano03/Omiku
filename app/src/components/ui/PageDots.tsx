import { motion } from "motion/react";
import { duration } from "../../design/motion";
import s from "./bits.module.css";

/** Carousel position. The active dot stretches. */
export function PageDots({ count, active }: { count: number; active: number }) {
  return (
    <div className={s.dots} role="img" aria-label={`${active + 1} of ${count}`}>
      {Array.from({ length: count }, (_, i) => (
        <motion.span key={i} layout transition={{ duration: duration.base }} className={s.dot} data-active={i === active || undefined} />
      ))}
    </div>
  );
}
