// Saved games and Join (step 11d): supabase/aggiorna-omiku-partite.sql.
import { z } from "zod";
import { AppError } from "../errors";
import { supabase } from "./client";

function fail(e: { message?: string; code?: string }): never {
  if (/fetch|network|load failed/i.test(e.message ?? "")) throw new AppError("OMIKU", navigator.onLine ? "SERVER" : "OFFLINE", { cause: e });
  if (e.code === "P0002") throw new AppError("OMIKU", "GAME_CLOSED", { cause: e });
  if (e.code === "42501") throw new AppError("OMIKU", "SEAT_TAKEN", { cause: e });
  throw new AppError("OMIKU", "SAVE_FAILED", { cause: e });
}

export type SavedSeat = { name: string; userId?: string; commanderName?: string; commanderPrinting?: string; commanderArt?: string | null; life: number };

/** Saves the finished game with its seats. Returns the id for the QR (/join/<id>). */
export async function saveGame(g: { playedAt: string; minutes: number; winnerSeat: number | null; seats: SavedSeat[] }): Promise<string> {
  const res = await supabase.from("games").insert({ played_at: g.playedAt, minutes: g.minutes, players: g.seats.length, winner_seat: g.winnerSeat }).select("id").single();
  if (res.error) fail(res.error);
  const id = z.object({ id: z.string() }).parse(res.data).id;
  const seats = await supabase.from("game_seats").insert(
    g.seats.map((s, i) => ({
      game_id: id,
      seat: i,
      name: s.name.slice(0, 24),
      user_id: s.userId ?? null,
      commander_name: s.commanderName ?? null,
      commander_printing: s.commanderPrinting || null,
      commander_art: s.commanderArt ?? null,
      life: s.life,
    })),
  );
  if (seats.error) fail(seats.error);
  return id;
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
