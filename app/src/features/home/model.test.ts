import { describe, expect, it } from "vitest";
import type { CopyGroup } from "../../services/omiku/collection";
import { addedWhen, colorIdentity, featured, recentlyAdded } from "./model";

const g = (name: string, colors: CopyGroup["colors"], qty: number, priceEur: number, addedAt = "2026-11-01"): CopyGroup => ({
  id: name.length, printingId: name, name, set: "c18", number: "1", lang: "en", finish: "nonfoil", condition: "NM", note: null,
  qty, free: qty, inDecks: 0, rarity: "rare", image: "x", typeLine: "Creature", colors, manaValue: 1, priceEur, priceAt: null, addedAt,
});

const groups = [g("Yuriko", ["U", "B"], 1, 4.2, "2026-11-29"), g("Island", [], 3, 0.1), g("Counterspell", ["U"], 2, 1.5, "2026-11-28"), g("Sol Ring", [], 1, 2)];

describe("home", () => {
  it("counts copies per colour, multicolour in each", () => {
    const ci = colorIdentity(groups);
    expect(ci.find((x) => x.color === "U")).toMatchObject({ count: 3, share: 3 / 7 });
    expect(ci.find((x) => x.color === "C")?.count).toBe(4);
  });

  it("features the most valuable cards and lists the newest", () => {
    expect(featured(groups).map((x) => x.name)).toEqual(["Yuriko", "Sol Ring", "Counterspell"]);
    expect(recentlyAdded(groups, 2).map((x) => x.name)).toEqual(["Yuriko", "Counterspell"]);
  });

  it("says when a card was added", () => {
    const now = new Date(2026, 10, 29, 12);
    expect(addedWhen(new Date(2026, 10, 29, 8).toISOString(), now)).toBe("added today");
    expect(addedWhen(new Date(2026, 10, 28, 20).toISOString(), now)).toBe("yesterday");
  });
});
