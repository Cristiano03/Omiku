// Saved games and Join (step 11d): supabase/aggiorna-omiku-partite.sql.
import { z } from "zod";
import { backend, supabase, type Fail } from "./client";
import { ensureInCatalog } from "./collection";

const api = backend({ P0002: "GAME_CLOSED", "42501": "SEAT_TAKEN" });
const fail: Fail = api.fail;

export type SavedSeat = { name: string; userId?: string; commanderName?: string; commanderPrinting?: string; commanderArt?: string | null; life: number };

/** Saves the finished game with its seats, all or nothing. Returns the id for the QR (/join/<id>). */
export async function saveGame(g: { playedAt: string; minutes: number; winnerSeat: number | null; seats: SavedSeat[] }): Promise<string> {
  // A commander picked by search or camera may not be in our catalogue yet.
  await ensureInCatalog(...g.seats.flatMap((s) => s.commanderPrinting || []));
  const saved = await backend().rpc("game_save", {
    p: {
      played_at: g.playedAt,
      minutes: g.minutes,
      winner_seat: g.winnerSeat,
      seats: g.seats.map((s) => ({
        name: s.name,
        user_id: s.userId ?? null,
        commander_name: s.commanderName ?? null,
        commander_printing: s.commanderPrinting || null,
        commander_art: s.commanderArt ?? null,
        life: s.life,
      })),
    },
  });
  return z.string().parse(saved);
}

export type GamePreview = {
  id: string;
  playedAt: string;
  minutes: number | null;
  players: number;
  winnerSeat: number | null;
  host: string | null;
  seats: { seat: number; name: string; commander: string | null; art: string | null; life: number | null; claimed: boolean; mine: boolean; username: string | null }[];
};

/** null when the game doesn't exist or can't be joined any more (7 days). Works without signing in. */
export async function gamePreview(id: string): Promise<GamePreview | null> {
  const { data, error } = await supabase.rpc("game_preview", { p_id: id });
  if (error) fail(error);
  if (!data) return null;
  const r = z
    .object({
      id: z.string(),
      played_at: z.string(),
      minutes: z.number().nullable(),
      players: z.number(),
      winner_seat: z.number().nullable(),
      host: z.string().nullable(),
      seats: z.array(
        z.object({
          seat: z.number(),
          name: z.string(),
          commander: z.string().nullable(),
          art: z.string().nullable(),
          life: z.number().nullable(),
          claimed: z.boolean(),
          mine: z.boolean().nullable(),
          username: z.string().nullable(),
        }),
      ),
    })
    .parse(data);
  return {
    id: r.id,
    playedAt: r.played_at,
    minutes: r.minutes,
    players: r.players,
    winnerSeat: r.winner_seat,
    host: r.host,
    seats: r.seats.map((s) => ({ ...s, mine: !!s.mine })),
  };
}

/** Takes a seat; returns the other accounts at the table. */
export async function claimSeat(id: string, seat: number) {
  const { data, error } = await supabase.rpc("game_claim", { p_id: id, p_seat: seat });
  if (error) fail(error);
  return z.array(z.object({ id: z.string(), username: z.string().nullable(), display_name: z.string() })).parse(data);
}

export type LastGame = { id: string; playedAt: string; winnerName: string | null; winnerIsMe: boolean; myCommander: string | null };
export async function myLastGame(): Promise<LastGame | null> {
  const { data, error } = await supabase.rpc("my_last_game");
  if (error) fail(error);
  const r = z
    .array(z.object({ id: z.string(), played_at: z.string(), winner_name: z.string().nullable(), winner_is_me: z.boolean(), my_commander: z.string().nullable() }))
    .parse(data)[0];
  return r ? { id: r.id, playedAt: r.played_at, winnerName: r.winner_name, winnerIsMe: r.winner_is_me, myCommander: r.my_commander } : null;
}
