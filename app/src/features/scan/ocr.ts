// Frame → crop of a card zone → OCR (tesseract.js, loaded only when Scan opens; the first time it downloads a few MB).
import type { Worker } from "tesseract.js";
import { FOOTER, TITLE } from "./recognize";

type Zone = { x: number; y: number; w: number; h: number };
/** Where the card is in the video, in video pixels. */
export type CardRect = Zone;
let nameWorker: Promise<Worker> | null = null;
let footWorker: Promise<Worker> | null = null;

async function make(langs: string, whitelist: string) {
  const { createWorker, PSM } = await import("tesseract.js");
  const w = await createWorker(langs, 1);
  await w.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK, tessedit_char_whitelist: whitelist, preserve_interword_spaces: "1" });
  return w;
}

export function loadOcr() {
  nameWorker ??= make("eng+ita", "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÀÈÉÌÒÙàèéìòù',- ");
  footWorker ??= make("eng", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/•. ");
  return Promise.all([nameWorker, footWorker]);
}

export async function stopOcr() {
  for (const w of [nameWorker, footWorker]) (await w?.catch(() => null))?.terminate();
  nameWorker = footWorker = null;
}

/** Crops a zone of the card from the frame: enlarged, grey, stretched contrast, inverted when the text is light. */
function crop(video: HTMLVideoElement, g: CardRect, z: Zone) {
  const sx = g.x + z.x * g.w, sy = g.y + z.y * g.h, sw = z.w * g.w, sh = z.h * g.h;
  const scale = Math.max(1, 1000 / sw);
  const cv = document.createElement("canvas");
  cv.width = Math.round(sw * scale);
  cv.height = Math.round(sh * scale);
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  const im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data;
  let min = 255, max = 0, sum = 0;
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = y;
    if (y < min) min = y;
    if (y > max) max = y;
    sum += y;
  }
  const invert = sum / (d.length / 4) < 110, k = 255 / Math.max(1, max - min);
  for (let i = 0; i < d.length; i += 4) {
    let y = (d[i] - min) * k;
    if (invert) y = 255 - y;
    d[i] = d[i + 1] = d[i + 2] = y;
  }
  ctx.putImageData(im, 0, 0);
  return cv;
}

export async function readCard(video: HTMLVideoElement, card: CardRect) {
  const [nw, fw] = await loadOcr();
  const [n, f] = await Promise.all([nw.recognize(crop(video, card, TITLE)), fw.recognize(crop(video, card, FOOTER))]);
  return { nameText: n.data.text, nameConf: n.data.confidence, footerText: f.data.text };
}

/**
 * The on-screen frame → the same area in video pixels. The video fills the screen with object-fit: cover,
 * so it is scaled up and centred; the frame must be mapped back through that.
 */
export function frameInVideo(video: HTMLVideoElement, frame: DOMRect): CardRect {
  const v = video.getBoundingClientRect();
  const s = Math.max(v.width / video.videoWidth, v.height / video.videoHeight);
  const ox = (v.width - video.videoWidth * s) / 2, oy = (v.height - video.videoHeight * s) / 2;
  return { x: (frame.left - v.left - ox) / s, y: (frame.top - v.top - oy) / s, w: frame.width / s, h: frame.height / s };
}
