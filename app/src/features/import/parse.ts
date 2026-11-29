// Card lists → import lines. Pure functions (parse.test.ts). Text: Moxfield / Arena / MTGO exports.
// CSV: Moxfield, ManaBox, Deckbox, Archidekt exports; we match the columns ourselves (DATA-SOURCES › Import).
import type { Condition, Finish } from "../../services/omiku/collection";

export type Line = {
  text: string; // what the player wrote, for "to check" rows
  qty: number;
  name: string;
  set?: string;
  number?: string;
  scryfallId?: string;
  finish: Finish;
  condition?: Condition;
  lang?: string;
  commander?: boolean; // under a "Commander" header (decks)
};

export const MAX_LINES = 600;

/** "4 Island", "1x Sol Ring (C21) 263", "1 Ingenious Infiltrator *F*", section headers and comments. */
export function parseText(text: string): { lines: Line[]; skipped: string[] } {
  const lines: Line[] = [];
  const skipped: string[] = [];
  let ignore = false; // inside Sideboard / Maybeboard / Tokens
  let commander = false;
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l || l.startsWith("#")) continue;
    const head = l.replace(/^\/\/\s*/, "").replace(/\s*\(\d+\)\s*$/, "").replace(/:$/, "").trim();
    if (/^(sideboard|maybeboard|considering|tokens?)$/i.test(head)) { ignore = true; commander = false; continue; }
    if (/^(commanders?|companions?|mainboard|main|deck|the deck|cards?)$/i.test(head)) { ignore = false; commander = /^commanders?$/i.test(head); continue; }
    if (l.startsWith("//") || ignore) continue;
    const finish: Finish = /\*E\*\s*$/.test(l) ? "etched" : /\*F\*\s*$/.test(l) ? "foil" : "nonfoil";
    const clean = l.replace(/\s*\[[^\]]*\]/g, "").replace(/\s+\*[FE]\*\s*$/, "");
    const m = clean.match(/^(\d+)\s*x?\s+(.+?)(?:\s+\((\w+)\)(?:\s+(\S+))?)?$/i) ?? clean.match(/^()(.+?)(?:\s+\((\w+)\)(?:\s+(\S+))?)?$/);
    if (!m || !m[2]) { skipped.push(l); continue; }
    lines.push({ text: l, qty: Math.max(1, Number(m[1] || 1)), name: m[2].trim(), set: m[3]?.toLowerCase(), number: m[4], finish, ...(commander && { commander }) });
  }
  return { lines, skipped };
}

/** RFC 4180 CSV: quoted fields, "" escapes, commas/newlines inside quotes. Also accepts ; separators. */
export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

// Column names in the exports we know, lower case. First match wins.
const COLUMNS = {
  qty: ["count", "quantity", "qty", "amount"],
  name: ["name", "card name", "card"],
  set: ["edition code", "set code", "edition", "set"],
  number: ["collector number", "card number", "number", "collector #"],
  scryfallId: ["scryfall id", "scryfall_id", "scryfallid"],
  finish: ["foil", "finish", "printing"],
  condition: ["condition"],
  lang: ["language", "lang"],
} as const;

const CONDITIONS: Record<string, Condition> = {
  m: "M", mint: "M", nm: "NM", "near mint": "NM", ex: "EX", excellent: "EX", "lightly played": "LP", lp: "LP", "slightly played": "EX",
  gd: "GD", good: "GD", "moderately played": "GD", mp: "GD", pl: "PL", played: "PL", "heavily played": "PL", hp: "PL", po: "PO", poor: "PO", damaged: "PO",
};
const LANGS: Record<string, string> = {
  english: "en", italian: "it", japanese: "ja", german: "de", french: "fr", spanish: "es", portuguese: "pt", korean: "ko", russian: "ru",
  "chinese simplified": "zhs", "chinese traditional": "zht", en: "en", it: "it", ja: "ja", jp: "ja", de: "de", fr: "fr", es: "es", pt: "pt", ko: "ko", ru: "ru",
};

export type CsvResult = { lines: Line[]; format: string; matched: number; ignored: string[]; skipped: number };

/** CSV export → import lines, plus a short description of what we understood ("ManaBox CSV · 7 columns matched"). */
export function parseCsvExport(text: string): CsvResult | null {
  const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/, ""));
  if (!header) return null;
  const h = header.map((x) => x.trim().toLowerCase());
  const col = Object.fromEntries(
    Object.entries(COLUMNS).map(([k, names]) => [k, names.map((n) => h.indexOf(n)).find((i) => i >= 0) ?? -1]),
  ) as Record<keyof typeof COLUMNS, number>;
  if (col.name < 0) return null;
  const used = new Set(Object.values(col).filter((i) => i >= 0));
  const format = h.includes("scryfall id") && h.includes("purchase price currency") ? "ManaBox" : h.includes("tradelist count") ? "Moxfield" : h.includes("edition code") ? "Archidekt" : h.includes("card number") ? "Deckbox" : "CSV";
  const lines: Line[] = [];
  let skipped = 0;
  for (const r of rows) {
    const get = (k: keyof typeof COLUMNS) => (col[k] >= 0 ? (r[col[k]] ?? "").trim() : "");
    const name = get("name");
    if (!name) { skipped++; continue; }
    const f = get("finish").toLowerCase();
    lines.push({
      text: name,
      qty: Math.max(1, Number(get("qty")) || 1),
      name,
      set: get("set").toLowerCase() || undefined,
      number: get("number") || undefined,
      scryfallId: /^[0-9a-f-]{36}$/i.test(get("scryfallId")) ? get("scryfallId").toLowerCase() : undefined,
      finish: f === "etched" ? "etched" : f && f !== "normal" && f !== "nonfoil" && f !== "false" && f !== "0" ? "foil" : "nonfoil",
      condition: CONDITIONS[get("condition").toLowerCase().replace(/_/g, " ")],
      lang: LANGS[get("lang").toLowerCase()],
    });
  }
  const ignored = header.filter((_, i) => !used.has(i) && /price/i.test(header[i])).map((x) => x.trim());
  return { lines, format, matched: used.size, ignored, skipped };
}
