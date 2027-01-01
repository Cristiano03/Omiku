import { useLayoutEffect, useRef, type RefObject } from "react";
import { useNavigate } from "react-router";
import { landBack, takeOff } from "../../lib/flight";

/** The cards of the list you came from: the card page swipes through them (Figma: swipe = next/previous card). */
export type StackCard = { id: string; image: string | null };
type Listed = { printingId: string | null; image: string | null };

// shortcut: the 100 cards on each side of the tapped one (it travels in the browser history), widen if someone swipes that far.
const AROUND = 100;

export function stackOf(list: readonly Listed[], id: string): { stack: StackCard[] } {
  const all = [...new Map(list.flatMap((c) => (c.printingId ? [[c.printingId, { id: c.printingId, image: c.image }] as const] : []))).values()];
  const at = all.findIndex((c) => c.id === id);
  return { stack: all.slice(Math.max(0, at - AROUND), at + AROUND + 1) };
}

/** Another printing takes the place of the card shown. If it was in the list already, it leaves its old place: twice, swiping would get stuck on it. */
export const replaceInStack = (stack: StackCard[], id: string, next: StackCard) =>
  stack.filter((c) => c.id === id || c.id !== next.id).map((c) => (c.id === id ? next : c));

const thumbOf = (id: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-card="${id}"]`)].find((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  });

/** Right before opening a card page: its small image takes off. */
export function flyCard(id: string) {
  const thumb = thumbOf(id);
  if (thumb) takeOff(`card:${id}`, thumb);
}

export function useOpenCard() {
  const navigate = useNavigate();
  return (id: string, list: readonly Listed[] = []) => {
    flyCard(id);
    navigate(`/card/${id}`, { state: stackOf(list, id) });
  };
}

/** Small card image that flies into the card page and back (Figma Motion, Tier 1). */
export function CardThumb({ id, image, className, loading }: { id: string | null; image: string | null | undefined; className?: string; loading?: "lazy" }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    // The same printing can be listed twice (normal and foil): only one of them gets it back.
    if (id && thumbOf(id) === ref.current) return landBack(`card:${id}`, ref.current!);
  }, [id]);
  const same = { className, "data-card": id ?? undefined };
  return image ? <img ref={ref as RefObject<HTMLImageElement>} src={image} alt="" loading={loading} {...same} /> : <span ref={ref} {...same} />;
}
