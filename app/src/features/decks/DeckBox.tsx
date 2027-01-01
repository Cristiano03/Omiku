import type { CSSProperties } from "react";
import { Link } from "react-router";
import { useLayoutEffect, useRef } from "react";
import { Icon } from "../../components/icons/Icon";
import { ManaSymbol } from "../../components/mana/ManaSymbol";
import { landBack, takeOff } from "../../lib/flight";
import type { DeckSummary } from "../../services/omiku/decks";
import styles from "./DeckBox.module.css";

type BoxDeck = Pick<DeckSummary, "name" | "color" | "art" | "cards" | "colors">;

/**
 * The deck object of Omiku (Figma Deck Box, Size=Large). One colour sets body, lid and notch.
 * Status is only x/100: ✓ when complete, ! when over or under. The art is never covered; no credit on the box.
 * With open it is the hero of the deck page (Figma Deck Box 3D): open lifts the lid and the commander comes out of two sleeves.
 */
export function DeckBox({ deck, open }: { deck: BoxDeck; open?: boolean }) {
  const ready = deck.cards === 100;
  const hero = open !== undefined;
  const style = {
    "--deck": `var(--deck-${deck.color})`,
    "--sleeve": `var(--deck-sleeve-${deck.color})`,
    "--sleeve-back": `var(--deck-sleeve-back-${deck.color})`,
  } as CSSProperties;
  return (
    <span className={`${styles.box} ${hero ? styles.hero : ""}`} style={style} data-open={open || undefined}>
      {hero && (
        <>
          <span className={`${styles.card} ${styles.sleeveBack}`} />
          <span className={`${styles.card} ${styles.sleeve}`} />
          {/* Same picture as the window, whole: Scryfall keeps every size under the same name. */}
          {deck.art && <img className={`${styles.card} ${styles.commander}`} src={deck.art.replace("/art_crop/", "/normal/")} alt="" />}
        </>
      )}
      <span className={styles.lid} />
      <span className={styles.body}>
        <span className={styles.notch} />
        <span className={styles.glint} />
        <span className={`${styles.glint} ${styles.thin}`} />
        <span className={styles.window}>{deck.art && <img src={deck.art} alt="" loading={hero ? "eager" : "lazy"} />}</span>
        <span className={styles.info}>
          <span className={`${styles.name} t-title-xs`}>{deck.name}</span>
          <span className={`${styles.status} t-caption`}>
            {deck.cards}/100
            <Icon name={ready ? "check" : "alert"} className={ready ? undefined : styles.problem} />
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

/** A box that opens its deck: it flies to the deck page and, with Back, returns to this very place (slot: the shelf it is on). */
export function DeckLink({ deck, to = `/deck/${deck.id}`, slot, className = "", decorative }: { deck: BoxDeck & { id: number }; to?: string; slot: string; className?: string; decorative?: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const key = `deck:${deck.id}`;
  useLayoutEffect(() => landBack(key, ref.current!, slot), [key, slot]);
  return (
    <Link
      ref={ref}
      to={to}
      className={`${styles.link} ${className}`}
      aria-label={`${deck.name}, ${deck.cards} of 100 cards`}
      aria-hidden={decorative}
      tabIndex={decorative ? -1 : undefined}
      onClick={() => takeOff(key, ref.current!, { slot })}
    >
      <DeckBox deck={deck} />
    </Link>
  );
}
