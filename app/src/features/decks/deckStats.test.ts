import { describe, expect, it } from "vitest";
import type { DeckCard } from "../../services/omiku/decks";
import { colorBalance, estimateBracket, findSwaps, manaCurve, missingCards, producedColors, roleCounts, rolesOf } from "./deckStats";

const card = (name: string, typeLine: string, oracleText: string, manaCost = "", manaValue = 0, qty = 1): DeckCard => ({
  oracleId: name, printingId: null, name, typeLine, oracleText, manaCost, manaValue, colors: [], image: null, set: null, number: null,
  priceEur: null, commander: false, qty, owned: 0, inDeck: 0,
});

const deck = [
  card("Sol Ring", "Artifact", "{T}: Add {C}{C}.", "{1}", 1),
  card("Arcane Signet", "Artifact", "{T}: Add one mana of any color in your commander's color identity.", "{2}", 2),
  card("Rhystic Study", "Enchantment", "Whenever an opponent casts a spell, you may draw a card unless that player pays {1}.", "{2}{U}", 3),
  card("Counterspell", "Instant", "Counter target spell.", "{U}{U}", 2),
  card("Toxic Deluge", "Sorcery", "As an additional cost to cast this spell, pay X life. All creatures get -X/-X until end of turn.", "{2}{B}", 3),
  card("Damnation", "Sorcery", "Destroy all creatures. They can't be regenerated.", "{2}{B}{B}", 4),
  card("Island", "Basic Land — Island", "({T}: Add {U}.)", "", 0, 10),
  card("Watery Grave", "Land — Island Swamp", "({T}: Add {U} or {B}.)", "", 0),
  card("Expropriate", "Sorcery", "Council's dilemma — … For each time time is chosen, take an extra turn after this one.", "{7}{U}{U}", 9),
];

describe("deck insights", () => {
  it("counts spells by mana value, 7+ together", () => {
    const { bars, average } = manaCurve(deck);
    expect(bars).toEqual([0, 1, 2, 2, 1, 0, 0, 1]);
    expect(average).toBeCloseTo(24 / 7);
  });

  it("finds colour sources in lands and rocks", () => {
    expect(producedColors(deck[7])).toEqual(["U", "B"]);
    expect(producedColors(deck[1])).toHaveLength(5);
    const { list } = colorBalance(deck, ["U", "B"]);
    expect(list.map((x) => Math.round(x.costs * 100))).toEqual([63, 38]); // U: Rhystic 1 + Counterspell 2 + Expropriate 2; B: Deluge 1 + Damnation 2
  });

  it("gives cards their roles", () => {
    expect(rolesOf(deck[0])).toEqual(["ramp"]);
    expect(rolesOf(deck[2])).toEqual(["draw"]);
    expect(rolesOf(deck[3])).toEqual(["interaction"]);
    expect(rolesOf(deck[5])).toEqual(["wipes"]);
    expect(roleCounts(deck)).toMatchObject({ ramp: 2, draw: 1, interaction: 1, lands: 11 });
  });

  it("estimates the bracket from Game Changers and extra turns", () => {
    expect(estimateBracket(deck, new Set()).bracket).toBe(2);
    const est = estimateBracket(deck, new Set(["Rhystic Study"]));
    expect(est).toMatchObject({ bracket: 3, minimum: 3, gameChangers: ["Rhystic Study"], extraTurns: ["Expropriate"] });
  });
});

describe("missing cards and swaps", () => {
  const owned = (name: string, typeLine: string, oracleText: string, manaValue: number, free = 1) => ({
    itemId: name.length, oracleId: name, name, typeLine, oracleText, manaValue, colors: [] as never[], free,
  });

  it("finds a free card you own that does the same job", () => {
    const deckRows = [card("Counterspell", "Instant", "Counter target spell.", "{U}{U}", 2), card("Island", "Basic Land — Island", "", "", 0, 10)];
    const missing = missingCards({ physical: true, rows: deckRows }).map((x) => x.row);
    expect(missing.map((r) => r.name)).toEqual(["Counterspell", "Island"]);
    const swaps = findSwaps(missing, [owned("Negate", "Instant", "Counter target noncreature spell.", 2), owned("Shock", "Instant", "Shock deals 2 damage to any target.", 1), owned("Opt", "Instant", "Scry 1. Draw a card.", 1, 0)], { colors: ["U"], rows: deckRows });
    expect(swaps.map((s) => [s.missing.name, s.owned.name])).toEqual([["Counterspell", "Negate"]]);
  });
});
