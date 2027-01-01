import { AnimatePresence, motion, useIsPresent, usePresenceData, type PanInfo } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { manaVar, type ManaColor } from "../../components/mana/ManaSymbol";
import { duration, ease } from "../../design/motion";
import { FLIGHT, hasOrigin, land, takeOff } from "../../lib/flight";
import { play } from "../../lib/play";
import { Tilt } from "../../lib/Tilt";
import { imageSize } from "../../services/omiku/decks";
import glow from "../../assets/card-glow.jpg";
import type { StackCard } from "./cardStack";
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
 * Background of the card page and of the deck page. It is a still render of the Figma shader
 * (WebGPU in Figma, a static image here so it works on every phone), tinted with the card's or the deck's colours.
 */
export function CardBackground({ colors }: { colors: ManaColor[] }) {
  return (
    <div className={styles.background} aria-hidden="true">
      <img className={styles.glow} src={glow} alt="" />
      <span className={styles.tint} style={{ backgroundImage: tint(colors) }} />
      <span className={styles.shades} />
    </div>
  );
}

const SWIPE = 60; // px, as on Home
// The next card peeks out behind the one in front (px from the centre of the hero).
const FRONT = { x: 0, y: 0, rotate: 0, opacity: 1 };
const BEHIND = { x: 27, y: 19, rotate: 6, opacity: 1 };
const AWAY = { x: -420, y: 0, rotate: -10, opacity: 0 };
type Step = 1 | -1 | 0;
const slot = {
  from: ([step, front]: [Step, boolean]) => (front && step < 0 ? AWAY : { ...(front ? FRONT : BEHIND), opacity: 0 }),
  // Next: the front card leaves to the left. Previous: the one behind just goes away.
  gone: ([step]: [Step, boolean]) => (step > 0 ? { ...AWAY, zIndex: 2, transition: { zIndex: { duration: 0 }, duration: duration.swipe } } : { opacity: 0 }),
};

type Props = { card: StackCard; name: string; behind: StackCard | null; foil: boolean; gyro: boolean; onSwipe: (step: 1 | -1) => void };

/** The card in live 3D, the next one behind it. It flies in from the thumb you tapped and back to it; swipe for the next or the previous. */
export function CardHero({ card, name, behind, foil, gyro, onSwipe }: Props) {
  const key = `card:${card.id}`;
  const hero = useRef<HTMLDivElement>(null);
  // By id, not with a ref on the front card: the one swiped away would empty it when it finally unmounts.
  const box = () => hero.current!.querySelector<HTMLElement>(`[data-hero="${card.id}"]`)!;
  const [step, setStep] = useState<Step>(0);
  const present = useIsPresent();
  const goingBack = usePresenceData() === "POP" && !present && hasOrigin(key);

  useLayoutEffect(() => {
    const flight = land(key, box());
    if (!flight) return;
    const peek = hero.current!.querySelector("[data-behind]");
    const shown = peek && play(peek, [{ opacity: 0 }, { opacity: 1 }], { seconds: duration.base, ease: ease.out, delay: FLIGHT.hold });
    return () => {
      flight.cancel();
      shown?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens: after that cards are swiped
  }, []);
  useEffect(() => {
    if (goingBack) takeOff(key, box(), { back: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- box() reads the page, it is not a value
  }, [goingBack, key]);

  const swipe = (to: 1 | -1) => {
    setStep(to);
    onSwipe(to);
  };
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > SWIPE) swipe(info.offset.x < 0 ? 1 : -1);
  };
  return (
    <div ref={hero} className={styles.hero}>
      <AnimatePresence initial={false} custom={[step, false]}>
        {[behind, card].map((c) => {
          if (!c) return null;
          const front = c === card;
          return (
            <motion.div
              key={c.id}
              className={styles.slot}
              style={{ zIndex: front ? 1 : 0 }}
              data-behind={front ? undefined : ""}
              custom={[step, front]}
              variants={slot}
              initial="from"
              animate={front ? FRONT : BEHIND}
              exit="gone"
              transition={{ duration: duration.swipe, ease: ease.enter }}
            >
              <motion.div className={styles.drag} drag={front && behind ? "x" : false} dragSnapToOrigin onDragEnd={onDragEnd}>
                <div data-hero={c.id}>
                  <Tilt className={`${styles.card} ${front && !goingBack ? styles.lean : ""}`} gyro={gyro && front} foil={foil && front}>
                    {c.image ? (
                      // The small image is already here from the list: it shows until the big one arrives.
                      <img src={imageSize(c.image, "normal")!} alt={front ? name : ""} draggable={false} style={{ backgroundImage: `url(${c.image})` }} />
                    ) : (
                      <span className={styles.blank} role="img" aria-label={name} />
                    )}
                    <span className={`${styles.veil} ${front ? styles.clear : ""}`} />
                  </Tilt>
                </div>
              </motion.div>
              {!front && <button type="button" className={styles.next} tabIndex={-1} aria-hidden="true" onClick={() => swipe(1)} />}
            </motion.div>
          );
        })}
      </AnimatePresence>
      {/* For keyboard and screen readers. Outside the cards: a button on a card goes away with it, and the focus too. */}
      {behind && (
        <div className={styles.steps}>
          <button type="button" className={`${styles.step} t-body-s`} onClick={() => swipe(-1)}>
            Previous card
          </button>
          <button type="button" className={`${styles.step} t-body-s`} onClick={() => swipe(1)}>
            Next card
          </button>
        </div>
      )}
    </div>
  );
}
