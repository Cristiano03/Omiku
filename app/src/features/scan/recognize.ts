// Card recognition logic, pure (tested in recognize.test.ts). Ported from the old app's scanner, which works on real cards.

/** Card guide (63 × 88 mm) inside a w × h feed, as fractions 0…1. */
export function guideRect(w: number, h: number) {
  const ratio = 63 / 88;
  let gh = 0.92 * h, gw = gh * ratio;
  if (gw > 0.9 * w) { gw = 0.9 * w; gh = gw / ratio; }
  return { x: (w - gw) / 2 / w, y: (h - gh) / 2 / h, w: gw / w, h: gh / h };
}

/** Zones of the card (fractions of the card): the name bar, and the bottom-left line with set and number. */
export const TITLE = { x: 0.04, y: 0.025, w: 0.74, h: 0.085 };
export const FOOTER = { x: 0.03, y: 0.895, w: 0.5, h: 0.08 };

const LETTERS = /[A-Za-zÀ-ÖØ-öø-ÿ]/g;
const letters = (s: string) => (s.match(LETTERS) ?? []).length;

/** From the OCR text of the name bar: keep the most name-like line and drop stray characters. */
export function cleanOcrName(text: string): string {
  const lines = text
    .split("\n")
    .map((l) => l.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ',\- ]/g, " ").replace(/\s+/g, " ").trim())
    .filter((l) => letters(l) >= 3);
  if (!lines.length) return "";
  const best = lines.sort((a, b) => letters(b) - letters(a))[0];
  // One-letter words at the ends are usually mana symbols read as letters.
  return best.replace(/^(\S\s)+/, "").replace(/(\s\S)+$/, "").replace(/^[-,' ]+|[-,' ]+$/g, "").trim();
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");

/** Similarity 0…1 (normalised Levenshtein), ignoring case, accents, spaces and punctuation. */
export function similarity(a: string, b: string): number {
  const x = norm(a), y = norm(b);
  if (!x.length || !y.length) return 0;
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length);
}

/** Double-faced cards: the closest face counts. */
export const nameSimilarity = (ocr: string, name: string) => Math.max(similarity(ocr, name), ...name.split(" // ").map((n) => similarity(ocr, n)));

/** Bottom line of modern cards, e.g. "0123/0281 R" + "MKM • EN": set, number and language when readable. */
export function parseFooter(text: string): { number?: string; set?: string; lang?: string } {
  const t = text.toUpperCase().replace(/[|]/g, "/");
  const num = t.match(/\b0*(\d{1,4})\s*\/\s*\d{1,4}\b/) ?? t.match(/\b[CURMSLTP]\s+0*(\d{1,4})\b/) ?? t.match(/\b0*(\d{3,4})\b/);
  const set = t.match(/\b([A-Z0-9]{3,5})\s*[•·*.-]?\s*(EN|IT|DE|FR|ES|PT|JA|JP|ZH|KO|RU)\b/);
  return {
    number: num ? String(Number(num[1])) : undefined,
    set: set ? set[1].toLowerCase() : undefined,
    lang: set ? set[2].toLowerCase().replace("jp", "ja") : undefined,
  };
}

type Print = { set: string; number: string; lang: string };

/** Picks the printing: set + number read first, then set only, else the newest (to be checked). */
export function pickPrinting<P extends Print>(prints: P[], f: { set?: string; number?: string; lang?: string }): { printing: P; certain: boolean } {
  const sameLang = (p: P) => !f.lang || p.lang === f.lang;
  const num = (p: P) => p.number.replace(/^0+/, "");
  const exact = prints.find((p) => p.set === f.set && num(p) === f.number && sameLang(p)) ?? prints.find((p) => p.set === f.set && num(p) === f.number);
  if (exact) return { printing: exact, certain: true };
  const inSet = prints.filter((p) => p.set === f.set);
  if (inSet.length) return { printing: inSet.find(sameLang) ?? inSet[0], certain: inSet.length === 1 };
  return { printing: prints.find(sameLang) ?? prints[0], certain: false };
}

/** The name counts as certain only when OCR was confident and very close to the name found. */
export const nameCertain = (sim: number, ocrConfidence: number) => sim >= 0.85 && ocrConfidence >= 55;
