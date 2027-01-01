import { motion } from "motion/react";
import { ColorBadge } from "../../components/mana/ColorBadge";
import { PriceSource } from "../../components/ui/PriceSource";
import { badgeItem, subtitleBlock, titleChar } from "../../design/motion";
import { formatPrice } from "../../lib/formatPrice";
import { splitName, type Card } from "../../services/scryfall";
import styles from "./CardSummary.module.css";

/** Name that appears letter by letter. Inside a motion parent with initial="hidden" animate="show". */
export function Letters({ text }: { text: string }) {
  return [...text].map((ch, i) => (
    <motion.span key={i} className={styles.char} custom={i} variants={titleChar} aria-hidden="true">
      {ch}
    </motion.span>
  ));
}

/** Card header: name, subtitle, colour badges, price with its source. Text reveal on first appearance. */
export function CardSummary({ card }: { card: Card }) {
  const { title, subtitle } = splitName(card);
  return (
    <motion.div className={styles.summary} initial="hidden" animate="show" key={card.id}>
      <h1 className="t-title-xl" aria-label={card.name}>
        <Letters text={title} />
      </h1>
      <motion.p className={`${styles.subtitle} t-subtitle-l`} variants={subtitleBlock}>
        {subtitle}
      </motion.p>
      <div className={styles.badges}>
        {(card.colors.length ? card.colors : (["C"] as const)).map((c, i) => (
          <motion.span key={c} custom={i} variants={badgeItem}>
            <ColorBadge color={c} />
          </motion.span>
        ))}
      </div>
      <div className={styles.price}>
        <span className="t-title-s">{formatPrice(card.priceEur)}</span>
        {/* shortcut: no 7-day trend; Scryfall has no price history. Needs our own daily price snapshots. */}
        <PriceSource />
      </div>
    </motion.div>
  );
}
