import { expect, test, vi } from "vitest";
import { supabase } from "./client";
import { saveGame } from "./games";

test("a commander enters the catalogue before the game is saved", async () => {
  const rpc = vi.spyOn(supabase, "rpc").mockImplementation(((fn: string) => Promise.resolve({ data: fn === "game_save" ? "game-id" : null, error: null })) as never);
  const seats = [{ name: "Kevin", life: 12, commanderPrinting: "yuriko" }, { name: "Guest", life: 0 }];
  expect(await saveGame({ playedAt: "2027-01-01T20:00:00Z", minutes: 60, winnerSeat: 0, seats })).toBe("game-id");
  expect(rpc.mock.calls.map(([fn]) => fn)).toEqual(["catalog_fetch", "game_save"]);
  expect(rpc.mock.calls[0][1]).toEqual({ p_ids: ["yuriko"] });
  rpc.mockRestore();
});
