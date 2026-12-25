import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { duration } from "../../design/motion";
import { DESKTOP, useWide } from "../../lib/useWide";
import { previewImage, previewPosition } from "./previewModel";
import styles from "./CardPreview.module.css";

/** Desktop: hovering any row or tile with a small card image shows the whole card beside the cursor. Mounted once. */
export function CardPreview() {
  return useWide(DESKTOP) ? <Hover /> : null;
}

function Hover() {
  const [card, setCard] = useState<{ src: string; x: number; y: number } | null>(null);
  useEffect(() => {
    const show = (e: PointerEvent) => {
      const src = e.pointerType === "mouse" && !e.buttons ? previewImage(e.target as Element) : null;
      setCard(src ? { src, x: e.clientX, y: e.clientY } : null);
    };
    const hide = () => setCard(null);
    document.addEventListener("pointermove", show);
    document.addEventListener("pointerdown", hide);
    document.addEventListener("scroll", hide, true);
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      document.removeEventListener("pointermove", show);
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("scroll", hide, true);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);
  if (!card) return null;
  return (
    <motion.img
      key={card.src}
      className={styles.preview}
      style={previewPosition(card.x, card.y, window.innerWidth, window.innerHeight)}
      src={card.src}
      alt=""
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: duration.fast }}
    />
  );
}
