import { motion } from "motion/react";
import type { ReactNode } from "react";
import { screenContainer } from "../../design/motion";

/** Every route renders inside one Screen: side gutter + safe areas (.screen in tokens.css), staggered screen change. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <motion.main className="screen" variants={screenContainer} initial="initial" animate="animate" exit="exit">
      {children}
    </motion.main>
  );
}
