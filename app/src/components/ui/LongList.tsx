import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router";

const PAGE = 60; // rows drawn at a time: a few screens

// How far each list was opened, per history entry: Back finds the list as long as it was, so the scroll position holds.
const opened = new Map<string, number>();

/** A list that can have thousands of rows: draws the first ones, then more as the end gets near. */
export function LongList<T>({ name, items, children }: { name: string; items: T[]; children: (item: T) => ReactNode }) {
  const key = `${useLocation().key}:${name}`;
  const [shown, setShown] = useState(() => opened.get(key) ?? PAGE);
  useEffect(() => void opened.set(key, shown), [key, shown]);
  return (
    <>
      {items.slice(0, shown).map(children)}
      {shown < items.length && <motion.span key={shown} aria-hidden="true" viewport={{ margin: "100%" }} onViewportEnter={() => setShown(shown + PAGE)} />}
    </>
  );
}
