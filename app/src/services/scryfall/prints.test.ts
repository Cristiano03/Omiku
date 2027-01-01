import { expect, test, vi } from "vitest";
import search from "../../test/fixtures/scryfall/search-yuriko.json";
import { getPrints, type Card } from "./index";

test("printings are read from every page", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  for (const next_page of ["https://api.scryfall.com/cards/search?page=2", undefined]) fetch.mockResolvedValueOnce(Response.json({ ...search, next_page }));
  const prints = await getPrints({ oracleId: "x" } as Card);
  expect(prints).toHaveLength(search.data.length * 2);
  expect(fetch).toHaveBeenCalledTimes(2);
  fetch.mockRestore();
});
