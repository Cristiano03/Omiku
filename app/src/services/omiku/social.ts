// Feed, likes and comments (step 11b): supabase/aggiorna-omiku-feed.sql. Everything hangs on a deck and follows its visibility.
import { z } from "zod";
import type { ManaColor } from "../../components/mana/ManaSymbol";
import { AppError } from "../errors";
import { supabase } from "./client";
import { DECK_COLORS, imageSize, suggestedColor, type DeckSummary } from "./decks";
import { THEMES } from "./profile";

const ORDER: ManaColor[] = ["W", "U", "B", "R", "G"];
const colors = (ci: string[] | null | undefined) => ORDER.filter((c) => ci?.includes(c));

function fail(e: { message?: string; code?: string }): never {
  if (/fetch|network|load failed/i.test(e.message ?? "")) throw new AppError("OMIKU", navigator.onLine ? "SERVER" : "OFFLINE", { cause: e });
  throw new AppError("OMIKU", "SAVE_FAILED", { cause: e });
}
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

export type Social = { likes: number; liked: boolean; comments: number };
export type FeedItem = Social & {
  deck: DeckSummary & { bracket: number | null; playstyle: string | null };
  author: { id: string; username: string | null; displayName: string; cardColor: (typeof THEMES)[number] | null };
  body: string | null;
  at: string;
};

export async function feed(before?: string): Promise<FeedItem[]> {
  const rows = z
    .array(
      z.object({
        deck_id: z.number(),
        deck_name: z.string(),
        cards: z.number(),
        ci: z.array(z.string()).nullable(),
        commanders: z.string(),
        box_color: z.enum(DECK_COLORS).nullable(),
        bracket: z.number().nullable(),
        playstyle: z.string().nullable(),
        art_printing_id: z.string().nullable(),
        art: z.string().nullable(),
        author_id: z.string(),
        username: z.string().nullable(),
        display_name: z.string(),
        card_color: z.enum(THEMES).nullable(),
        body: z.string().nullable(),
        at: z.string(),
        likes: z.number(),
        liked: z.boolean(),
        comments: z.number(),
      }),
    )
    .parse(await rpc("feed", { p_before: before ?? null }));
  return rows.map((r) => {
    const ci = colors(r.ci);
    return {
      deck: {
        id: r.deck_id,
        name: r.deck_name,
        physical: true,
        archived: false,
        updatedAt: r.at,
        cards: r.cards,
        missing: 0,
        colors: ci,
        commanders: r.commanders,
        color: r.box_color ?? suggestedColor(ci),
        pinned: false,
        art: imageSize(r.art, "art_crop"),
        artPrintingId: r.art_printing_id,
        bracket: r.bracket,
        playstyle: r.playstyle,
      },
      author: { id: r.author_id, username: r.username, displayName: r.display_name || r.username || "Player", cardColor: r.card_color },
      body: r.body,
      at: r.at,
      likes: r.likes,
      liked: r.liked,
      comments: r.comments,
    };
  });
}

export async function deckSocial(deckId: number): Promise<Social | null> {
  const rows = z.array(z.object({ likes: z.number(), liked: z.boolean(), comments: z.number() })).parse(await rpc("deck_social", { p_deck: deckId }));
  return rows[0] ?? null;
}

export async function setLike(deckId: number, like: boolean) {
  // The row rules only let you delete your own like.
  const res = like ? await supabase.from("deck_likes").insert({ deck_id: deckId }) : await supabase.from("deck_likes").delete().eq("deck_id", deckId);
  // Liking twice (two taps, two devices) is fine.
  if (res.error && res.error.code !== "23505") fail(res.error);
}

export type Comment = { id: number; userId: string; username: string | null; displayName: string; body: string; at: string; isAuthor: boolean; mine: boolean };

export async function listComments(deckId: number): Promise<Comment[]> {
  return z
    .array(
      z.object({
        id: z.number(),
        user_id: z.string(),
        username: z.string().nullable(),
        display_name: z.string(),
        body: z.string(),
        created_at: z.string(),
        is_author: z.boolean(),
        mine: z.boolean(),
      }),
    )
    .parse(await rpc("deck_comments_list", { p_deck: deckId }))
    .map((r) => ({ id: r.id, userId: r.user_id, username: r.username, displayName: r.display_name || r.username || "Player", body: r.body, at: r.created_at, isAuthor: r.is_author, mine: r.mine }));
}

export async function addComment(deckId: number, body: string) {
  const res = await supabase.from("deck_comments").insert({ deck_id: deckId, body: body.trim().slice(0, 500) });
  if (res.error) fail(res.error);
}

export async function deleteComment(id: number) {
  const res = await supabase.from("deck_comments").delete().eq("id", id);
  if (res.error) fail(res.error);
}

/** Share: a message about your deck; it brings the deck to the top of your friends' feed. */
export async function postDeck(deckId: number, body: string) {
  const res = await supabase.from("deck_posts").insert({ deck_id: deckId, body: body.trim().slice(0, 500) });
  if (res.error) fail(res.error);
}

/** "2h", "5h", "1d", or the date. */
export function ago(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (m < 60) return `${Math.max(1, m)}m`;
  if (m < 24 * 60) return `${Math.round(m / 60)}h`;
  if (m < 7 * 24 * 60) return `${Math.round(m / 1440)}d`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
