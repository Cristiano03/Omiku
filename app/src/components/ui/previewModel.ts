// Which card to show on hover and where (pure: previewModel.test.ts).
const WIDTH = 250;
const HEIGHT = 349;
const GAP = 20; // from the cursor
const EDGE = 12; // from the window

/** Full card for the hovered row: its only card image, if shown smaller than the preview. */
export function previewImage(target: Element): string | null {
  const imgs = target.closest("a, button")?.querySelectorAll<HTMLImageElement>('img[src*="/small/"], img[src*="/normal/"]');
  if (imgs?.length !== 1 || imgs[0].width >= WIDTH * 0.9) return null;
  // The front card of Home is already large and draggable.
  return imgs[0].draggable ? imgs[0].src.replace("/small/", "/normal/") : null;
}

/** Right of the cursor, or left when there's no room; always inside the window. */
export function previewPosition(x: number, y: number, w: number, h: number) {
  const left = x + GAP + WIDTH + EDGE <= w ? x + GAP : Math.max(EDGE, x - GAP - WIDTH);
  return { left, top: Math.max(EDGE, Math.min(y - HEIGHT / 2, h - HEIGHT - EDGE)) };
}
