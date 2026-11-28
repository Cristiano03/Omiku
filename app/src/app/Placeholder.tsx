import { motion } from "motion/react";
import { screenItem } from "../design/motion";
import { Screen } from "./layouts/Screen";

/** Temporary screen: title only. Replaced by the real page when its feature is built. */
export function Placeholder({ title }: { title: string }) {
  return (
    <Screen>
      <motion.h1 className="t-title-l" variants={screenItem}>
        {title}
      </motion.h1>
      <motion.p className="t-body-m" variants={screenItem} style={{ color: "var(--text-secondary)" }}>
        Coming soon.
      </motion.p>
    </Screen>
  );
}
