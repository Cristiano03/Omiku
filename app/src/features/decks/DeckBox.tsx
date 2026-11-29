import type { CSSProperties } from "react";
import { Icon } from "../../components/icons/Icon";
import { ManaSymbol } from "../../components/mana/ManaSymbol";
import type { DeckSummary } from "../../services/omiku/decks";
import styles from "./DeckBox.module.css";

/**
 * The deck object of Omiku (Figma Deck Box, Size=Large). One colour sets body, lid and notch.
 * Status is only x/100: ✓ when complete, ! when over or under. The art is never covered; no credit on the box.
 */
export function DeckBox({ deck, size = "large" }: { deck: Pick<DeckSummary, "name" | "color" | "art" | "cards" | "colors">; size?: "large" | "hero" }) {
  const ready = deck.cards === 100;
  const style = { "--deck": `var(--deck-${deck.color})` } as CSSProperties;
  return (
    <span className={`${styles.box} ${styles[size]}`} style={style}>
      <span className={styles.lid} />
      <span className={styles.body}>
        <span className={styles.notch} />
        <span className={styles.glint} />
        <span className={`${styles.glint} ${styles.thin}`} />
        <span className={styles.window}>{deck.art && <img src={deck.art} alt="" loading="lazy" />}</span>
        <span className={styles.info}>
          <span className={`${styles.name} t-title-xs`}>{deck.name}</span>
          <span className={`${styles.status} t-caption`}>
            {deck.cards}/100
            <Icon name={ready ? "check" : "alert"} className={ready ? styles.ready : styles.problem} />
            <span className={styles.spacer} />
            {deck.colors.map((c) => (
              <ManaSymbol key={c} symbol={c} size={12} />
            ))}
          </span>
        </span>
        <span className={styles.track}>
          <span style={{ transform: `scaleX(${Math.min(1, deck.cards / 100)})` }} />
        </span>
      </span>
    </span>
  );
}
