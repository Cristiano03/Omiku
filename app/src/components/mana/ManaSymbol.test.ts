import { expect, it } from "vitest";
import { parseManaCost } from "./ManaSymbol";

it("parses Scryfall mana costs into symbols", () => {
  expect(parseManaCost("{2}{U}{B}")).toEqual(["2", "U", "B"]);
  expect(parseManaCost("{W/U}{B/P}{X}")).toEqual(["W", "U", "B"]);
  expect(parseManaCost("{12}")).toEqual(["1", "2"]);
  expect(parseManaCost("")).toEqual([]);
});
