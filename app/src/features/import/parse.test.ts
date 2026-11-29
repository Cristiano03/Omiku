import { describe, expect, it } from "vitest";
import { parseCsv, parseCsvExport, parseText } from "./parse";

describe("text lists", () => {
  it("reads quantities, sets, numbers, foil and sections", () => {
    const { lines, skipped } = parseText(
      ["Commander", "1 Yuriko, the Tiger's Shadow (C18) 52", "", "Deck", "4 Island", "1x Sol Ring (C21) 263", "1 Ingenious Infiltrator *F*", "Arcane Signet", "Sideboard", "1 Counterspell", "// comment"].join("\n"),
    );
    expect(skipped).toEqual([]);
    expect(lines.map((l) => [l.qty, l.name, l.set, l.number, l.finish])).toEqual([
      [1, "Yuriko, the Tiger's Shadow", "c18", "52", "nonfoil"],
      [4, "Island", undefined, undefined, "nonfoil"],
      [1, "Sol Ring", "c21", "263", "nonfoil"],
      [1, "Ingenious Infiltrator", undefined, undefined, "foil"],
      [1, "Arcane Signet", undefined, undefined, "nonfoil"],
    ]);
    expect(lines.map((l) => !!l.commander)).toEqual([true, false, false, false, false]);
  });
});

describe("CSV exports", () => {
  it("splits quoted fields", () => {
    expect(parseCsv('a,b\n"Yuriko, the Tiger\'s Shadow","say ""hi"""\n')).toEqual([["a", "b"], ["Yuriko, the Tiger's Shadow", 'say "hi"']]);
  });

  it("reads a Moxfield collection export", () => {
    const csv = [
      '"Count","Tradelist Count","Name","Edition","Condition","Language","Foil","Tags","Last Modified","Collector Number","Alter","Proxy","Purchase Price"',
      '"2","0","Sol Ring","c21","Near Mint","English","","","2026-01-01","263","False","False","1.20"',
      '"1","0","Fierce Guardianship","c20","Lightly Played","Italian","foil","","2026-01-01","35","False","False",""',
    ].join("\n");
    const r = parseCsvExport(csv)!;
    expect(r.format).toBe("Moxfield");
    expect(r.ignored).toEqual(["Purchase Price"]);
    expect(r.lines).toEqual([
      { text: "Sol Ring", qty: 2, name: "Sol Ring", set: "c21", number: "263", scryfallId: undefined, finish: "nonfoil", condition: "NM", lang: "en" },
      { text: "Fierce Guardianship", qty: 1, name: "Fierce Guardianship", set: "c20", number: "35", scryfallId: undefined, finish: "foil", condition: "LP", lang: "it" },
    ]);
  });

  it("reads a ManaBox export with Scryfall ids", () => {
    const csv = "Name,Set code,Set name,Collector number,Foil,Rarity,Quantity,ManaBox ID,Scryfall ID,Purchase price,Misprint,Altered,Condition,Language,Purchase price currency\n" +
      "Sol Ring,C21,Commander 2021,263,normal,uncommon,3,1,6e5ab6a6-62e8-4a5f-8a6f-3a3c3c4a4b2a,1.2,false,false,near_mint,en,EUR\n";
    const r = parseCsvExport(csv)!;
    expect(r.format).toBe("ManaBox");
    expect(r.lines[0]).toMatchObject({ qty: 3, set: "c21", number: "263", scryfallId: "6e5ab6a6-62e8-4a5f-8a6f-3a3c3c4a4b2a", finish: "nonfoil", condition: "NM", lang: "en" });
  });

  it("refuses files without a name column", () => {
    expect(parseCsvExport("a,b\n1,2")).toBeNull();
  });
});
