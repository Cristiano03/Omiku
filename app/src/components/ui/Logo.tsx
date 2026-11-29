import { useId, type ReactNode } from "react";

// Logo/Full paths from Figma (Assets › Logo/Full, drawn 76.8 tall). The O is a closed box: the card's stroke in
// --bg-app carves the notch where it sits (motion.ts › splash), so the same paths work while the card moves.
export const LOGO = { width: 194.33, height: 76.8 };
/** Right edge of the O: where "miku" is revealed from during the splash. */
export const O_RIGHT = 50;
export const O_PATH =
  "M0 18.34C0 18.19.12 18.07.27 18.07L34.82 18.09C43.29 18.54 50 25.63 50 34.09V45.94C50 54.73 42.77 61.96 33.98 61.96H16.02C7.23 61.96 0 54.73 0 45.94V18.34Z" +
  "M16.01 25.74C12.7 25.74 9.98 28.47 9.98 31.78V47.68C9.98 50.99 12.7 53.71 16.01 53.71H33.99C37.3 53.71 40.03 50.99 40.03 47.68V31.78C40.03 28.47 37.3 25.74 33.99 25.74Z";
export const CARD_PATH =
  "M12.03 14.97L10.02 4.61C10 4.48 10.1 4.33 10.23 4.3L32 .07C34.03-.33 36.03 1.02 36.43 3.06L38.83 15.42C38.86 15.6 38.69 15.77 38.51 15.73C37.35 15.45 36.18 15.27 34.99 15.21C33.18 15.11 31.72 16.5 31.67 18.27C31.56 21.85 28.59 24.74 25 24.74C21.41 24.74 18.43 21.84 18.34 18.25C18.29 16.55 16.88 15.18 15.18 15.18H12.29C12.16 15.18 12.05 15.09 12.03 14.97Z";
export const WORD_PATHS = [
  "M56.84 61.13C56.7 61.13 56.6 61.03 56.6 60.89V29.09C56.6 28.96 56.7 28.85 56.84 28.85H72.13C76.05 28.85 79.81 30.42 82.56 33.19C82.65 33.29 82.81 33.29 82.9 33.19C85.65 30.42 89.41 28.85 93.33 28.85H94.18C102.24 28.85 108.86 35.48 108.86 43.53V60.89C108.86 61.03 108.76 61.13 108.62 61.13H100.94C100.8 61.13 100.7 61.03 100.7 60.89V41.84C100.7 38.81 98.2 36.31 95.16 36.31H92.34C89.31 36.31 86.81 38.81 86.81 41.84V60.89C86.81 61.03 86.71 61.13 86.57 61.13H78.89C78.75 61.13 78.65 61.03 78.65 60.89V41.84C78.65 38.81 76.15 36.31 73.11 36.31H70.29C67.26 36.31 64.76 38.81 64.76 41.84V60.89C64.76 61.03 64.66 61.13 64.52 61.13Z",
  "M123.38 29.3C123.51 29.3 123.62 29.4 123.62 29.54V60.89C123.62 61.03 123.51 61.13 123.38 61.13H115.69C115.56 61.13 115.45 61.03 115.45 60.89V29.54C115.45 29.4 115.56 29.3 115.69 29.3Z",
  "M114.35 20.51C114.35 20.43 114.35 20.35 114.35 20.27C114.35 18.87 114.84 17.68 115.82 16.72C116.8 15.77 118.05 15.29 119.56 15.29C121.03 15.29 122.26 15.77 123.25 16.72C124.24 17.68 124.73 18.87 124.73 20.27C124.73 21.64 124.24 22.8 123.25 23.76C122.26 24.72 121.03 25.2 119.56 25.2H114.59C114.46 25.2 114.35 25.09 114.35 24.96Z",
  "M130.21 15.53C130.21 15.39 130.32 15.29 130.45 15.29H138.18C138.32 15.29 138.42 15.39 138.42 15.53V41.44C138.42 41.58 138.53 41.68 138.66 41.68H140.35C140.42 41.68 140.49 41.65 140.54 41.6L150.92 29.38C150.96 29.33 151.03 29.3 151.1 29.3H161.12C161.33 29.3 161.44 29.54 161.3 29.69L147.77 44.94C147.69 45.04 147.69 45.17 147.77 45.26L161.39 60.74C161.53 60.89 161.42 61.13 161.21 61.13H151.15C151.08 61.13 151.01 61.1 150.96 61.05L140.51 48.61C140.47 48.55 140.4 48.52 140.33 48.52H138.66C138.53 48.52 138.42 48.63 138.42 48.76V60.89C138.42 61.03 138.32 61.13 138.18 61.13H130.45C130.32 61.13 130.21 61.03 130.21 60.89Z",
  "M164.34 29.3C164.21 29.3 164.1 29.4 164.1 29.54V46.9C164.1 54.95 170.73 61.58 178.78 61.58H194.08C194.21 61.58 194.32 61.47 194.32 61.34V29.54C194.32 29.4 194.21 29.3 194.08 29.3H186.39C186.26 29.3 186.15 29.4 186.15 29.54V48.72C186.15 51.75 183.65 54.25 180.62 54.25H177.8C174.76 54.25 172.27 51.75 172.27 48.72V29.54C172.27 29.4 172.16 29.3 172.03 29.3Z",
];
// motion.ts carves with a 3.6 stroke in its 48-tall box; these paths are 76.8 tall.
export const CARVE = 3.6 * (LOGO.height / 48);

/**
 * Card fill. brand = --brand-card-gradient (Splash, Welcome, Sign up, Log in only), on the card path itself
 * (objectBoundingBox) so it moves with the card. accent = in the app, the card follows the player's theme.
 */
export function useCardFill(brand: boolean): { fill: string; defs: ReactNode } {
  const id = useId();
  if (!brand) return { fill: "var(--accent-default)", defs: null };
  return {
    fill: `url(#${id})`,
    defs: (
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--brand-card-start)" }} />
          <stop offset="1" style={{ stopColor: "var(--brand-card-end)" }} />
        </linearGradient>
      </defs>
    ),
  };
}

/** Logo/Full. Height comes from the caller (className); the width follows. */
export function Logo({ brand = false, className }: { brand?: boolean; className?: string }) {
  const card = useCardFill(brand);
  return (
    <svg className={className} viewBox={`0 0 ${LOGO.width} ${LOGO.height}`} role="img" aria-label="Omiku" overflow="visible">
      {card.defs}
      <path d={O_PATH} fill="var(--text-primary)" fillRule="evenodd" />
      <path d={CARD_PATH} fill={card.fill} stroke="var(--bg-app)" strokeWidth={CARVE} paintOrder="stroke" />
      {WORD_PATHS.map((d) => (
        <path key={d} d={d} fill="var(--text-primary)" />
      ))}
    </svg>
  );
}
