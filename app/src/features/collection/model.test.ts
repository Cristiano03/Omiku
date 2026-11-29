import { describe, expect, it } from "vitest";
import type { CopyGroup } from "../../services/omiku/collection";
import { DEFAULT_FILTERS, activeFilters, colorMatch, filterCopies, readFilters, totals, writeFilters } from "./model";

const row = (p: Partial<CopyGroup>): CopyGroup => ({
  id: 1, printingId: "p1", name: "Card", set: "c18", number: "1", lang: "en", finish: "nonfoil", condition: "NM", note: null,
  qty: 1, free: 1, inDecks: 0, rarity: "rare", image: null, typeLine: "Creature", colors: [], manaValue: 1, priceEur: 1, priceAt: null, addedAt: "2026-01-01", ...p,
});

describe("collection model", () => {
  it("matches colours: include vs playable", () => {
    expect(colorMatch(["U", "B"], ["U"], "include")).toBe(true);
    expect(colorMatch(["U", "B"], ["U"], "playable")).toBe(false);
    expect(colorMatch([], ["U"], "playable")).toBe(true); // colourless fits every deck
    expect(colorMatch([], ["C"], "include")).toBe(true);
    expect(colorMatch(["G"], ["C"], "include")).toBe(false);
  });

  it("filters and sorts by price, highest first", () => {
    const rows = [row({ id: 1, name: "A", priceEur: 1 }), row({ id: 2, name: "B", priceEur: 5, finish: "foil" }), row({ id: 3, name: "C", priceEur: null })];
    expect(filterCopies(rows, DEFAULT_FILTERS).map((r) => r.id)).toEqual([2, 1, 3]);
    expect(filterCopies(rows, { ...DEFAULT_FILTERS, foilOnly: true }).map((r) => r.id)).toEqual([2]);
    expect(filterCopies(rows, { ...DEFAULT_FILTERS, text: "b" }).map((r) => r.id)).toEqual([2]);
  });

  it("adds up totals", () => {
    expect(totals([row({ qty: 2, priceEur: 1.5 }), row({ printingId: "p2", qty: 1, priceEur: null })])).toEqual({ printings: 2, copies: 3, value: 3 });
  });

  it("round-trips filters through the URL", () => {
    const f = { ...DEFAULT_FILTERS, colors: ["U", "B"] as const, rarities: ["rare"], status: "available" as const, sort: "name" as const, dir: "asc" as const };
    const back = readFilters(new URLSearchParams(writeFilters({ ...f, colors: [...f.colors] })));
    expect(back).toEqual({ ...f, colors: ["U", "B"] });
    expect(activeFilters(back)).toBe(3);
    expect(writeFilters(DEFAULT_FILTERS)).toEqual({});
  });
});
