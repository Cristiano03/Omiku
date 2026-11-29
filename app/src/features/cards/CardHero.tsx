import { manaVar, type ManaColor } from "../../components/mana/ManaSymbol";
import glow from "../../assets/card-glow.jpg";
import type { Card } from "../../services/scryfall";
import styles from "./CardHero.module.css";

// Figma "Mana Tint": vivid first colour → vivid second colour → deep last colour, blended over the glow.
function tint(colors: ManaColor[]): string {
  const c = colors.length ? colors.map((x) => manaVar[x]) : ["colorless"];
  const vivid = (n: string) => (n === "colorless" ? "var(--mana-colorless)" : `var(--mana-vivid-${n})`);
  const deep = (n: string) => (n === "colorless" ? "var(--mana-dim-colorless)" : `var(--mana-deep-${n})`);
  const second = c[1] ?? c[0];
  return `linear-gradient(127deg, ${vivid(c[0])} 14%, ${vivid(second)} 54%, ${deep(c[c.length - 1])} 86%)`;
}

/**
 * Card page hero: the card image over the Figma background. The background is a still render of the Figma shader
 * (WebGPU in Figma, a static image here so it works on every phone), tinted with the card's colours.
 */
export function CardBackground({ card }: { card: Card }) {
  return (
    <div className={styles.background} aria-hidden="true">
      <img className={styles.glow} src={glow} alt="" />
      <span className={styles.tint} style={{ backgroundImage: tint(card.colors) }} />
      <span className={styles.shades} />
    </div>
  );
}

export function CardHero({ card }: { card: Card }) {
  return (
    <div className={styles.hero}>
      {card.image ? <img className={styles.card} src={card.image.normal} alt={card.name} /> : <span className={styles.card} />}
    </div>
  );
}
