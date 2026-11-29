import { describe, expect, it } from "vitest";
import delver from "../../test/fixtures/scryfall/card-dfc-delver.json";
import yuriko from "../../test/fixtures/scryfall/card-yuriko.json";
import search from "../../test/fixtures/scryfall/search-yuriko.json";
import { mainType, printMeta, splitName, toCard } from "./mappers";
import { scryfallCard, scryfallList } from "./schemas";

const card = (json: unknown) => toCard(scryfallCard.parse(json));

describe("Scryfall mappers (real responses)", () => {
  it("maps a commander", () => {
    const c = card(yuriko);
    expect(c.name).toBe("Yuriko, the Tiger's Shadow");
    expect(c.colors).toEqual(["U", "B"]);
    expect(c.canBeCommander).toBe(true);
    expect(mainType(c)).toBe("Commander");
    expect(splitName(c)).toEqual({ title: "Yuriko", subtitle: "the Tiger's Shadow" });
    expect(printMeta(c)).toMatch(/^[A-Z0-9]+ · #\w+ · EN · (Non-foil|Foil|Etched)$/);
    expect(c.image?.normal).toMatch(/^https:/);
  });

  it("maps a double-faced card from its front face", () => {
    const c = card(delver);
    expect(c.manaCost).toBe("{U}");
    expect(c.image?.normal).toMatch(/^https:/);
    expect(c.oracleText).toContain("\n\n");
    expect(c.canBeCommander).toBe(false);
    expect(mainType(c)).toBe("Creature");
    expect(splitName(c).subtitle).toBe(c.setName);
  });

  it("parses a search page", () => {
    expect(scryfallList.parse(search).data.length).toBeGreaterThan(0);
  });
});
