import { usePresence } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { ease, screen } from "../../design/motion";
import { FLIGHT, landing, leaving } from "../../lib/flight";
import { play, reducedMotion } from "../../lib/play";

const FADE = 0.15; // s, Tier 3 and reduced motion (motion.ts › utilityFade)
const MAX_STAGGER = 10; // the blocks after these are below the fold: no need to wait for them

/** The blocks of a screen: everything inside its content column. Floating headers stay put. */
const blocksOf = (main: Element) => [...main.children].filter((c) => c.tagName !== "HEADER").flatMap((c) => (c.children.length ? [...c.children] : [c]));
/** What sits beside the screen: coloured background, action bar. */
const besides = (main: Element) => [...main.parentElement!.children].filter((c) => c !== main);
/** Everything around an element, level by level, up to the block that holds it. */
function around(el: Element, block: Element): Element[] {
  const out: Element[] = [];
  for (let e = el; e !== block; e = e.parentElement!) out.push(...[...e.parentElement!.children].filter((c) => c !== e));
  return out;
}
const visible = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight;
};

/**
 * Every route renders inside one Screen: side gutter + safe areas (.screen in tokens.css) and the screen change.
 * Places and content pages (Tier 2): blocks leave upwards, the new ones drop into place one after the other.
 * utility (Tier 3: settings, forms, pickers, results): a short cross-fade.
 */
export function Screen({ children, utility }: { children: ReactNode; utility?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useRef(new WeakSet<Element>());
  const [present, leave] = usePresence();
  const fade = () => utility || reducedMotion();

  // After every render, so what replaces a spinner drops in too.
  useLayoutEffect(() => {
    const main = ref.current!;
    const first = !seen.current.has(main);
    seen.current.add(main);
    const fresh = blocksOf(main).filter((b) => !seen.current.has(b));
    fresh.forEach((b) => seen.current.add(b));
    if (fade()) {
      if (first) play(main, [{ opacity: 0 }, { opacity: 1 }], { seconds: FADE, ease: ease.out });
      return;
    }
    const hero = landing();
    const wait = hero && main.contains(hero) ? FLIGHT.hold : 0;
    fresh
      .filter((b) => !hero || !b.contains(hero))
      .forEach((b, i) =>
        play(b, [{ transform: `translateY(${-screen.offset}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], {
          seconds: screen.enter,
          ease: ease.emphasized,
          delay: wait + Math.min(i, MAX_STAGGER) * (wait ? FLIGHT.stagger : screen.stagger),
        }),
      );
    if (first) besides(main).forEach((b) => play(b, [{ opacity: 0 }, { opacity: 1 }], { seconds: screen.enter, ease: ease.out }));
  });

  useEffect(() => {
    if (present) return;
    const main = ref.current!;
    const quick = fade();
    const hero = leaving();
    const out = quick ? [main] : blocksOf(main).filter(visible).flatMap((b) => (hero && b.contains(hero) ? around(hero, b) : [b])).slice(0, MAX_STAGGER);
    const seconds = quick ? FADE * 0.8 : screen.exit;
    const step = screen.stagger / 2;
    const exits = out.map((b, i) =>
      play(b, [{ opacity: 1 }, quick ? { opacity: 0 } : { transform: `translateY(${-screen.offset}px)`, opacity: 0 }], { seconds, ease: ease.standard, delay: i * step, fill: "both" }),
    );
    exits.push(...besides(main).map((b) => play(b, [{ opacity: 1 }, { opacity: 0 }], { seconds, ease: ease.out, fill: "both" })));
    // A timer, not the animations' own end: those stop while the app is in the background.
    const t = setTimeout(() => leave?.(), "animate" in main ? (seconds + Math.max(0, out.length - 1) * step) * 1000 : 0);
    // Back before it has left: it stays, so it must not keep the invisible last frame.
    return () => {
      clearTimeout(t);
      exits.forEach((a) => a?.cancel());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the screen starts to leave
  }, [present]);

  return (
    <main ref={ref} className="screen">
      {children}
    </main>
  );
}
