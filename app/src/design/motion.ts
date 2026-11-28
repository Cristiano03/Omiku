// Omiku · motion tokens for Motion (motion.dev, ex Framer Motion)
// Mirrors the Figma "Motion" variable collection 1:1. Durations in seconds.

import type { Transition, Variants } from "motion/react";

export const duration = {
  fast: 0.2,      // menus fade, small taps, Home featured swipe
  quick: 0.24,    // chips, filter toggles, menu open
  base: 0.3,      // tabs, Segmented Control indicator, Section Tabs
  swipe: 0.34,    // card-to-card swipe on the card page, scan flip
  push: 0.35,     // page push (forward navigation)
  sheetIn: 0.38,  // sheet / overlay opening
  sheetOut: 0.5,  // sheet closing (tap outside / drag down), 3D tilt
} as const;

export const ease = {
  standard: [0.2, 0.8, 0.2, 1],     // state changes
  enter: [0.2, 0.9, 0.25, 1],       // things arriving (sheets opening, swipe)
  emphasized: [0.32, 0.72, 0, 1],   // sheets closing, page push, text reveal
  tilt: [0.19, 0, 0, 1],            // 3D card tilt
  out: "easeOut",                   // simple fades (toasts, scan status)
} as const;

export const spring = {
  slow: { type: "spring", duration: 0.16, bounce: 0 } as Transition,     // action fan open (Figma "Slow" spring)
  gentle: { type: "spring", duration: 0.22, bounce: 0.15 } as Transition, // action fan shuffle (Figma "Gentle" spring)
};

// ---------- Sheets ----------
export const sheet: Variants = {
  initial: { y: "100%" },
  animate: { y: 0, transition: { duration: duration.sheetIn, ease: ease.enter } },
  exit: { y: "100%", transition: { duration: duration.sheetOut, ease: ease.emphasized } },
};

// ---------- Screen change ----------
// Outgoing cards/components: move UP and fade out.
// Incoming ones: start slightly ABOVE, move DOWN into place, fade 0 -> 1, staggered top to bottom.
export const screen = {
  offset: 12,     // px
  exit: 0.2,      // s, ease standard
  enter: 0.35,    // s, ease emphasized
  stagger: 0.03,  // s between items
};

// ---------- Transition tiers ----------
// Tier 1 Signature: custom choreography + shared elements (layoutId): deck box opening, card → card page,
//   card swipe, action fan, scan, Play → game, profile deck → deck page, end of game → add table as friends.
// Tier 2 Standard: screenContainer / screenItem below (main places and content pages).
// Tier 3 Utility: utilityFade (settings, edit profile, pickers, import steps, waitlist, search results, forms).
// Back = reverse of the way in, at 80% duration.
export const utilityFade: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.15, ease: "easeOut" } },
  exit: { opacity: 0, transition: { duration: 0.15 * 0.8, ease: "easeOut" } },
};

export const screenContainer: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: screen.stagger } },
  exit: { transition: { staggerChildren: screen.stagger * 0.5 } },
};

export const screenItem: Variants = {
  initial: { y: -screen.offset, opacity: 0 },
  animate: { y: 0, opacity: 1, transition: { duration: screen.enter, ease: ease.emphasized } },
  exit: { y: -screen.offset, opacity: 0, transition: { duration: screen.exit, ease: ease.standard } },
};

// ---------- Text reveal (hero text: Home featured card, action fan labels…) ----------
// Title: per character. Subtitle: one block. Badges + price: rise and fade, no blur.
export const textReveal = {
  title: { rise: 16, blur: 8, stagger: 0.028, duration: 0.42 },
  subtitle: { rise: 12, blur: 6, delay: 0.18, duration: 0.4 },
  badge: { rise: 8, delay: 0.3, stagger: 0.05, duration: 0.32 },
  ease: ease.emphasized,
} as const;

export const titleChar: Variants = {
  hidden: { y: textReveal.title.rise, opacity: 0, filter: `blur(${textReveal.title.blur}px)` },
  show: (i: number) => ({
    y: 0, opacity: 1, filter: "blur(0px)",
    transition: { delay: i * textReveal.title.stagger, duration: textReveal.title.duration, ease: textReveal.ease },
  }),
};

export const subtitleBlock: Variants = {
  hidden: { y: textReveal.subtitle.rise, opacity: 0, filter: `blur(${textReveal.subtitle.blur}px)` },
  show: {
    y: 0, opacity: 1, filter: "blur(0px)",
    transition: { delay: textReveal.subtitle.delay, duration: textReveal.subtitle.duration, ease: textReveal.ease },
  },
};

export const badgeItem: Variants = {
  hidden: { y: textReveal.badge.rise, opacity: 0 },
  show: (i: number) => ({
    y: 0, opacity: 1,
    transition: { delay: textReveal.badge.delay + i * textReveal.badge.stagger, duration: textReveal.badge.duration, ease: textReveal.ease },
  }),
};

// Respect reduced motion: wrap the app in <MotionConfig reducedMotion="user">.

// ---------- Toast ----------
export const toast = {
  hold: 1.8,     // s visible (motion/toast/hold)
  holdUndo: 4,   // s visible when it has an Undo action (motion/toast/hold-undo)
  initial: { y: -12, opacity: 0 },
  animate: { y: 0, opacity: 1, transition: { duration: duration.quick, ease: ease.standard } },
  exit: { opacity: 0, transition: { duration: duration.fast, ease: ease.out } },
};

// ---------- Game table (Figma motion/game/*) ----------
// Player Card: the card content switches instantly; only the two bottom labels animate.
// Old label: y 0 → −8, fade out. New label: y 8 → 0, fade in. Both centred. Use AnimatePresence mode="popLayout".
export const game = {
  labelRise: 8,       // px (motion/game/label-rise)
  labelDuration: 0.32, // s (motion/game/label-duration), ease emphasized
  toggle: 0.24,       // s: counter on/off, Day <-> Night (motion/game/toggle), ease standard
  rollHold: 1.5,      // s: "Goes first" stays before the game starts; tap skips (motion/game/roll-hold)
} as const;

export const navLabel: Variants = {
  initial: { y: game.labelRise, opacity: 0 },
  animate: { y: 0, opacity: 1, transition: { duration: game.labelDuration, ease: ease.emphasized } },
  exit: { y: -game.labelRise, opacity: 0, transition: { duration: game.labelDuration, ease: ease.emphasized } },
};

// ---------- Splash logo (approved in the artifact "Omiku · Splash motion lab") ----------
// Logo SVG viewBox "-10 -30 142 90". The O is drawn as a closed box; the card path carries a stroke in --bg-app
// (stroke-width 3.6, paint-order: stroke) that carves the notch in the O as it lands.
// The card keeps --brand-card-gradient (#9B77FE -> #6D38FD, 135deg) on its own path: it moves with every transform.
// Timeline (ms from start):
//   0      O: opacity 0 -> 1, scale 0.86 -> 1, 260, ease emphasized (origin 15.6, 25)
//   200    card pops out: from {y: 9, scale: 0.55, opacity: 0} to {y: -12, rotate: -13deg, scale: 1, opacity: 1}, 340, ease enter (origin 15, 15)
//   540    card lands back: to {y: 0, rotate: 0}, 220, cubic-bezier(0.34, 1.52, 0.64, 1) (bounce 0.2)
//   672    pictogram slides from x +45.4 (centred alone) to 0, 310, ease emphasized;
//          "miku" from {x: -26, opacity: 0} to {x: 0, opacity: 1}, same timing, revealed by a clip that moves with the pictogram
//   982    hold 220, then cross-fade 150 to the first screen. Total about 1.35 s.
// Reduced motion: show the finished logo, fade 150.
export const splash = {
  oIn: 0.26,
  cardDelay: 0.2,
  cardPop: 0.34, cardRise: 12, cardTilt: 13,
  cardLand: 0.22, cardLandEase: [0.34, 1.52, 0.64, 1],
  slide: 0.31, slideShift: 45.4, wordFrom: -26, letterStagger: 0,
  hold: 0.22, exitFade: 0.15,
} as const;

// ---------- Reduced motion ----------
// For custom choreography call useReducedMotion() and swap every transition for this fade
// (motion/reduced/duration). No movement, blur, stagger or springs.
export const reduced: Transition = { duration: 0.15, ease: "easeOut" };
