import { play, reducedMotion } from "./play";

// Shared element (Figma Motion, Tier 1): the thing you tap flies from the screen you leave to the one it opens, and back.
// deck:<id> = deck box, card:<printing> = card image.
// Motion's layoutId can't do it here: the next screen mounts only after the previous one has left.
export const FLIGHT = { seconds: 0.55, ease: [0.3, 1.12, 0.4, 1], hold: 0.45, stagger: 0.04 } as const; // Figma: 500–600 ms, slight spring, then the content every 40 ms
const BACK = 0.8; // the way back takes 80% of the time
const FRESH_MS = 1500; // an older take-off belongs to another navigation

type Flight = { key: string; el: HTMLElement; from: DOMRect; back: boolean; at: number };
let flight: Flight | null = null;
let arrived: HTMLElement | null = null;
const origins = new Map<string, string>(); // key → the slot it left from, so it goes back to the same one

const onScreen = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
const current = (key: string, back: boolean) => (flight && flight.key === key && flight.back === back && performance.now() - flight.at < FRESH_MS ? flight : null);

/** The element leaving: call it right before the navigation. Slot tells apart two copies of the same thing on a page. */
export function takeOff(key: string, el: HTMLElement, { slot = "", back = false } = {}) {
  const from = el.getBoundingClientRect();
  if (reducedMotion() || !onScreen(from)) return;
  if (!back) origins.set(key, slot);
  flight = { key, el, from, back, at: performance.now() };
}

/** True when this thing was opened from a slot, so Back can send it there. */
export const hasOrigin = (key: string) => origins.has(key);

/** The page now shows another one (card swipe): Back looks for that one in the same slot. */
export function swapOrigin(from: string, to: string) {
  const slot = origins.get(from);
  if (slot !== undefined) origins.set(to, slot);
}

/** True when this thing is on its way here from the screen before. */
export const isComing = (key: string) => !!current(key, false);

/** True when Back is bringing this thing here. */
export const isReturning = (key: string) => !!current(key, true);

/** The element that stays still while its screen leaves around it. */
export const leaving = () => (flight && performance.now() - flight.at < FRESH_MS ? flight.el : null);

/** The element flying into the new screen: it moves by itself, the rest waits for it. */
export const landing = () => (arrived?.isConnected ? arrived : null);

function fly(el: HTMLElement, from: DOMRect, seconds: number) {
  const to = el.getBoundingClientRect();
  const x = from.left + from.width / 2 - to.left - to.width / 2;
  const y = from.top + from.height / 2 - to.top - to.height / 2;
  return play(el, [{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: "none" }], { seconds, ease: FLIGHT.ease });
}

/** On the page it opens (layout effect): start from where it was tapped. Returns the animation, to cancel in the cleanup. */
export function land(key: string, el: HTMLElement): Animation | undefined {
  const f = current(key, false);
  const a = f && fly(el, f.from, FLIGHT.seconds);
  if (!a) return;
  arrived = el;
  a.onfinish = () => (arrived = null);
  return a;
}

/** Back in its slot (layout effect). A copy does the flying: slots live in scrolling rows that would cut it. */
export function landBack(key: string, el: HTMLElement, slot = "") {
  const f = current(key, true);
  if (!f || origins.get(key) !== slot || !onScreen(el.getBoundingClientRect())) return;
  const to = el.getBoundingClientRect();
  const copy = el.cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  Object.assign(copy.style, { position: "fixed", top: `${to.top}px`, left: `${to.left}px`, width: `${to.width}px`, height: `${to.height}px`, margin: "0", zIndex: "9" });
  document.body.append(copy);
  el.style.visibility = "hidden";
  const a = fly(copy, f.from, FLIGHT.seconds * BACK);
  const done = () => { copy.remove(); el.style.visibility = ""; };
  if (a) a.onfinish = a.oncancel = done; else done();
  return done;
}
