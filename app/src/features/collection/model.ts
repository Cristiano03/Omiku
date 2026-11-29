// Collection filters, sorting and totals. Pure functions (tested in model.test.ts).
import type { ManaColor } from "../../components/mana/ManaSymbol";
import type { CopyGroup, WishEntry } from "../../services/omiku/collection";

export type SortKey = "price" | "name" | "added" | "mana" | "copies";
export type Filters = {
  text: string;
  colors: ManaColor[]; // C = colourless
  colorMode: "include" | "playable";
  rarities: string[];
  status: "all" | "available" | "decks";
  multiple: boolean;
  foilOnly: boolean;
  sort: SortKey;
  dir: "desc" | "asc";
};

export const DEFAULT_FILTERS: Filters = {
  text: "",
  colors: [],
  colorMode: "include",
  rarities: [],
  status: "all",
  multiple: false,
  foilOnly: false,
  sort: "price",
  dir: "desc",
};

/** How many filters are on (the Filter Button bubble). Text and sorting don't count. */
export const activeFilters = (f: Filters) =>
  (f.colors.length ? 1 : 0) + (f.rarities.length ? 1 : 0) + (f.status !== "all" ? 1 : 0) + (f.multiple ? 1 : 0) + (f.foilOnly ? 1 : 0);

/**
 * Include: the card has every chosen colour (possibly others). Playable: the card fits inside the chosen colours
 * (a deck of those colours can play it; colourless always fits).
 */
export function colorMatch(cardColors: ManaColor[], chosen: ManaColor[], mode: Filters["colorMode"]): boolean {
  if (!chosen.length) return true;
  const wanted: ManaColor[] = chosen.filter((c) => c !== "C");
  if (mode === "playable") return cardColors.every((c) => wanted.includes(c));
  if (chosen.includes("C") && cardColors.length === 0) return true;
  return wanted.length > 0 && wanted.every((c) => cardColors.includes(c));
}

const text = (name: string, typeLine: string, q: string) => {
  const t = q.trim().toLowerCase();
  return !t || name.toLowerCase().includes(t) || typeLine.toLowerCase().includes(t);
};

export function filterCopies(rows: CopyGroup[], f: Filters): CopyGroup[] {
  const out = rows.filter(
    (r) =>
      text(r.name, r.typeLine, f.text) &&
      colorMatch(r.colors, f.colors, f.colorMode) &&
      (!f.rarities.length || f.rarities.includes(r.rarity)) &&
      (f.status === "all" || (f.status === "available" ? r.free > 0 : r.inDecks > 0)) &&
      (!f.multiple || r.qty > 1) &&
      (!f.foilOnly || r.finish !== "nonfoil"),
  );
  const key: Record<SortKey, (r: CopyGroup) => number | string> = {
    price: (r) => r.priceEur ?? -1,
    name: (r) => r.name,
    added: (r) => r.addedAt,
    mana: (r) => r.manaValue,
    copies: (r) => r.qty,
  };
  const sign = f.dir === "desc" ? -1 : 1;
  return out.sort((a, b) => {
    const x = key[f.sort](a), y = key[f.sort](b);
    return (x < y ? -1 : x > y ? 1 : a.name.localeCompare(b.name)) * sign;
  });
}

export function filterWishes(rows: WishEntry[], f: Filters): WishEntry[] {
  return rows
    .filter((r) => text(r.name, r.typeLine, f.text) && colorMatch(r.colors, f.colors, f.colorMode))
    .sort((a, b) => {
      const sign = f.dir === "desc" ? -1 : 1;
      if (f.sort === "name") return a.name.localeCompare(b.name) * sign;
      if (f.sort === "added") return a.addedAt.localeCompare(b.addedAt) * sign;
      return ((a.priceEur ?? -1) - (b.priceEur ?? -1)) * sign;
    });
}

/** "38 printings · 61 copies · €214.80" */
export function totals(rows: CopyGroup[]) {
  return {
    printings: new Set(rows.map((r) => r.printingId)).size,
    copies: rows.reduce((n, r) => n + r.qty, 0),
    value: rows.reduce((n, r) => n + (r.priceEur ?? 0) * r.qty, 0),
  };
}

// Filters live in the URL (?q=&c=&cm=&r=&s=&m=1&f=1&sort=&dir=) so Back and refresh keep them.
export function readFilters(p: URLSearchParams): Filters {
  const d = DEFAULT_FILTERS;
  return {
    text: p.get("q") ?? "",
    colors: (p.get("c") ?? "").split("").filter((c): c is ManaColor => "WUBRGC".includes(c)),
    colorMode: p.get("cm") === "playable" ? "playable" : "include",
    rarities: (p.get("r") ?? "").split(",").filter(Boolean),
    status: (["available", "decks"] as const).find((s) => s === p.get("s")) ?? "all",
    multiple: p.get("m") === "1",
    foilOnly: p.get("f") === "1",
    sort: (["price", "name", "added", "mana", "copies"] as const).find((s) => s === p.get("sort")) ?? d.sort,
    dir: p.get("dir") === "asc" ? "asc" : "desc",
  };
}

export function writeFilters(f: Filters): Record<string, string> {
  const out: Record<string, string> = {};
  if (f.text) out.q = f.text;
  if (f.colors.length) out.c = f.colors.join("");
  if (f.colorMode !== "include") out.cm = f.colorMode;
  if (f.rarities.length) out.r = f.rarities.join(",");
  if (f.status !== "all") out.s = f.status;
  if (f.multiple) out.m = "1";
  if (f.foilOnly) out.f = "1";
  if (f.sort !== DEFAULT_FILTERS.sort) out.sort = f.sort;
  if (f.dir !== DEFAULT_FILTERS.dir) out.dir = f.dir;
  return out;
}
