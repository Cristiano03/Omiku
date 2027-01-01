import { useIsPresent, usePresenceData } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { FLIGHT, hasOrigin, isComing, land, takeOff } from "../../lib/flight";
import { play } from "../../lib/play";
import { Tilt } from "../../lib/Tilt";
import type { DeckSummary } from "../../services/omiku/decks";
import { DeckBox } from "./DeckBox";
import styles from "./DeckHero.module.css";

/**
 * Deck open (Figma Motion, Tier 1): the tapped box flies here turning in 3D, then the lid lifts and the commander comes out.
 * Back: the commander drops in, the lid closes and the box flies home. Opened any other way it is already open.
 */
export function DeckHero({ deck }: { deck: Pick<DeckSummary, "id" | "name" | "color" | "art" | "cards" | "colors"> }) {
  const key = `deck:${deck.id}`;
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(() => !isComing(key));
  const present = useIsPresent();
  const goingBack = usePresenceData() === "POP" && !present && hasOrigin(key);

  useLayoutEffect(() => {
    const flight = land(key, box.current!);
    if (!flight) return;
    const turn = play(
      box.current!.firstElementChild!,
      [
        { transform: "perspective(900px) rotateX(0deg) rotateY(0deg) rotateZ(0deg)" },
        { transform: "perspective(900px) rotateX(0deg) rotateY(-20deg) rotateZ(-5deg)", offset: 0.45 },
      ],
      FLIGHT,
    );
    return () => {
      flight.cancel();
      turn?.cancel();
    };
  }, [key]);
  useEffect(() => {
    if (open) return;
    // The lid lifts while the box is still settling: waiting for it to stop feels slow.
    const t = setTimeout(() => setOpen(true), FLIGHT.seconds * 600);
    return () => clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (goingBack) takeOff(key, box.current!, { back: true });
  }, [goingBack, key]);

  return (
    <div className={styles.hero} style={{ "--deck": `var(--deck-${deck.color})` } as CSSProperties}>
      <div ref={box} className={styles.box}>
        <Tilt className={`${styles.pose} ${goingBack ? styles.flat : ""}`} glare={false}>
          <span className={styles.aura} />
          <DeckBox deck={deck} open={open && !goingBack} />
        </Tilt>
      </div>
    </div>
  );
}
