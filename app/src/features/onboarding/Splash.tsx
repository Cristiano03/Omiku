import { animate, cubicBezier, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect } from "react";
import { ease, reduced, splash } from "../../design/motion";
import { CARD_PATH, CARVE, LOGO, Logo, O_PATH, O_RIGHT, WORD_PATHS, useCardFill } from "../../components/ui/Logo";
import styles from "./Splash.module.css";

// motion.ts › splash works in a 48-tall box; the logo here is drawn at its Figma size (76.8 tall), 1 unit = 1 px.
const K = LOGO.height / 48;
const shift = splash.slideShift * K;
// The slide starts 60% into the card landing (672 ms in the motion.ts timeline).
const slideAt = splash.cardDelay + splash.cardPop + splash.cardLand * 0.6;
const slideEnd = slideAt + splash.slide;

/** Splash: the logo builds itself (motion.ts › splash), holds, then the overlay cross-fades to the first screen. */
export function Splash({ onDone }: { onDone: () => void }) {
  const still = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(onDone, (still ? splash.hold : slideEnd + splash.hold) * 1000);
    return () => clearTimeout(t);
  }, [still, onDone]);

  return (
    <motion.div
      className={styles.splash}
      aria-hidden="true"
      exit={{ opacity: 0, transition: still ? reduced : { duration: splash.exitFade, ease: ease.out } }}
    >
      {still ? <Logo brand className={styles.logo} /> : <AnimatedLogo />}
    </motion.div>
  );
}

const bezier = (e: readonly number[]) => cubicBezier(e[0], e[1], e[2], e[3]);
const emphasized = bezier(ease.emphasized);
const cardStart = splash.cardDelay, cardPeak = cardStart + splash.cardPop, cardEnd = cardPeak + splash.cardLand;

/**
 * One clock (t, in seconds) drives every part. Separate animations start on different engines (opacity can
 * run off the main thread, transforms can't) and drift apart while the app is still loading.
 */
function AnimatedLogo() {
  const t = useMotionValue(0);
  useEffect(() => {
    const run = animate(t, slideEnd, { duration: slideEnd, ease: "linear" });
    return () => run.stop();
  }, [t]);

  const oIn = { ease: emphasized };
  const oOpacity = useTransform(t, [0, splash.oIn], [0, 1], oIn);
  const oScale = useTransform(t, [0, splash.oIn], [0.86, 1], oIn);

  const cardTimes = [cardStart, cardPeak, cardEnd];
  const cardEase = { ease: [bezier(ease.enter), bezier(splash.cardLandEase)] };
  const cardY = useTransform(t, cardTimes, [9 * K, -splash.cardRise * K, 0], cardEase);
  const cardRotate = useTransform(t, cardTimes, [0, -splash.cardTilt, 0], cardEase);
  const cardScale = useTransform(t, cardTimes, [0.55, 1, 1], cardEase);
  const cardOpacity = useTransform(t, cardTimes, [0, 1, 1], cardEase);

  const slide = [slideAt, slideEnd];
  const pictoX = useTransform(t, slide, [shift, 0], oIn);
  // "miku" moves inside the sliding clip, so its own offset is relative to the pictogram's.
  const wordX = useTransform(t, slide, [(splash.wordFrom - splash.slideShift) * K, 0], oIn);
  const wordOpacity = useTransform(t, slide, [0, 1], oIn);

  const card = useCardFill(true);
  const box = `0 0 ${LOGO.width} ${LOGO.height}`;
  return (
    <div className={styles.logo}>
      {/* Pictogram: O fades and grows in, the card pops out of it and lands back, then both slide left. */}
      <motion.div className={styles.layer} style={{ x: pictoX }}>
        <motion.svg
          className={styles.layer}
          viewBox={box}
          overflow="visible"
          style={{ originX: `${15.6 * K}px`, originY: `${25 * K}px`, opacity: oOpacity, scale: oScale }}
        >
          <path d={O_PATH} fill="var(--text-primary)" fillRule="evenodd" />
        </motion.svg>
        <motion.svg
          className={styles.layer}
          viewBox={box}
          overflow="visible"
          style={{ originX: `${15 * K}px`, originY: `${15 * K}px`, y: cardY, rotate: cardRotate, scale: cardScale, opacity: cardOpacity }}
        >
          {card.defs}
          <path d={CARD_PATH} fill={card.fill} stroke="var(--bg-app)" strokeWidth={CARVE} paintOrder="stroke" />
        </motion.svg>
      </motion.div>
      {/* "miku" slides in from the left, revealed by a clip whose left edge moves with the pictogram. */}
      <motion.div className={styles.layer} style={{ x: pictoX }}>
        <div className={styles.clip} style={{ left: O_RIGHT }}>
          <motion.svg
            className={styles.word}
            style={{ left: -O_RIGHT, width: LOGO.width, height: LOGO.height, x: wordX, opacity: wordOpacity }}
            viewBox={box}
          >
            {WORD_PATHS.map((d) => (
              <path key={d} d={d} fill="var(--text-primary)" />
            ))}
          </motion.svg>
        </div>
      </motion.div>
    </div>
  );
}
