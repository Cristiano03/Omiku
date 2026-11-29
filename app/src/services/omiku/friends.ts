// Friends (step 11a): friendships and what a friend may see, through the functions in supabase/aggiorna-omiku-amici.sql.
import { z } from "zod";
import type { ManaColor } from "../../components/mana/ManaSymbol";
import { AppError } from "../errors";
import { supabase } from "./client";
import { DECK_COLORS, imageSize, suggestedColor, type Deck, type DeckCard, type DeckSummary } from "./decks";
import { THEMES } from "./profile";

export type Relation = "friend" | "incoming" | "outgoing" | "none";
export type Person = { id: string; username: string | null; displayName: string; cardColor: (typeof THEMES)[number] | null; relation: Relation; mutual?: number; since?: string };

const ORDER: ManaColor[] = ["W", "U", "B", "R", "G"];
const colors = (ci: string[] | null | undefined) => ORDER.filter((c) => ci?.includes(c));

function fail(e: { message?: string; code?: string }): never {
  if (/fetch|network|load failed/i.test(e.message ?? "")) throw new AppError("OMIKU", navigator.onLine ? "SERVER" : "OFFLINE", { cause: e });
  if (e.code === "42501") throw new AppError("OMIKU", "NOT_ACCEPTING", { cause: e });
  throw new AppError("OMIKU", "SAVE_FAILED", { cause: e });
}
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

const personRow = z.object({
  id: z.string(),
  username: z.string().nullable(),
  display_name: z.string().nullable(),
  card_color: z.enum(THEMES).nullable(),
  relation: z.enum(["friend", "incoming", "outgoing", "none"]),
  mutual: z.number().optional(),
  since: z.string().optional(),
});
const toPerson = (r: z.infer<typeof personRow>): Person => ({
  id: r.id,
  username: r.username,
  displayName: r.display_name || r.username || "Player",
  cardColor: r.card_color,
  relation: r.relation,
  mutual: r.mutual,
  since: r.since,
});

export const searchPlayers = async (q: string) => z.array(personRow).parse(await rpc("search_players", { p_q: q })).map(toPerson);
export const friendsList = async () => z.array(personRow).parse(await rpc("friends_list")).map(toPerson);
/** Sends a request, or accepts theirs if they asked first. Returns the new relation. */
export const sendFriendRequest = (id: string) => rpc<Relation>("friend_request", { p_user: id });
export const respondToRequest = (id: string, accept: boolean) => rpc("friend_respond", { p_user: id, p_accept: accept });

/** Unfriend, or cancel a request you sent. */
export async function removeFriend(id: string) {
  const { data } = await supabase.auth.getUser();
  const me = data.user?.id;
  const res = await supabase.from("friendships").delete().or(`and(requester.eq.${me},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${me})`);
  if (res.error) fail(res.error);
}

export type PlayerProfile = {
  id: string;
  username: string | null;
  displayName: string;
  bio: string | null;
  colors: ManaColor[];
  cardColor: (typeof THEMES)[number] | null;
  petPrintingId: string | null;
  petNote: string | null;
  spotlight: number[];
  isFriend: boolean;
  decks: number;
  cards: number;
  friends: number;
};

/** null when you may not see this profile. */
export async function playerProfile(id: string): Promise<PlayerProfile | null> {
  const rows = z
    .array(
      z.object({
        id: z.string(),
        username: z.string().nullable(),
        display_name: z.string(),
        bio: z.string().nullable(),
        color_identity: z.array(z.string()),
        card_color: z.enum(THEMES).nullable(),
        pet_printing_id: z.string().nullable(),
        pet_note: z.string().nullable(),
        spotlight: z.array(z.number()),
        is_friend: z.boolean(),
        decks: z.number(),
        cards: z.number(),
        friends: z.number(),
      }),
    )
    .parse(await rpc("player_profile", { p_user: id }));
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id,
    username: r.username,
    displayName: r.display_name || r.username || "Player",
    bio: r.bio,
    colors: colors(r.color_identity),
    cardColor: r.card_color,
    petPrintingId: r.pet_printing_id,
    petNote: r.pet_note,
    spotlight: r.spotlight,
    isFriend: r.is_friend,
    decks: r.decks,
    cards: r.cards,
    friends: r.friends,
  };
}

export async function playerDecks(id: string): Promise<DeckSummary[]> {
  const rows = z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        updated_at: z.string(),
        cards: z.number(),
        ci: z.array(z.string()).nullable(),
        commanders: z.string(),
        box_color: z.enum(DECK_COLORS).nullable(),
        art_printing_id: z.string().nullable(),
        art: z.string().nullable(),
      }),
    )
    .parse(await rpc("player_decks", { p_user: id }));
  return rows.map((r) => {
    const ci = colors(r.ci);
    return {
      id: r.id,
      name: r.name,
      physical: true,
      archived: false,
      updatedAt: r.updated_at,
      cards: r.cards,
      missing: 0,
      colors: ci,
      commanders: r.commanders,
      color: r.box_color ?? suggestedColor(ci),
      pinned: false,
      art: imageSize(r.art, "art_crop"),
      artPrintingId: r.art_printing_id,
    };
  });
}

/** Someone else's deck, shaped like your own (owned = copies *you* own, for Clone deck). */
export async function playerDeck(deckId: number): Promise<{ deck: Deck; ownerId: string; ownerName: string } | null> {
  const data = await rpc<unknown>("player_deck", { p_id: deckId });
  if (!data) return null;
  const res = z
    .object({
      deck: z.object({
        id: z.number(),
        user_id: z.string(),
        name: z.string(),
        description: z.string().nullable(),
        box_color: z.enum(DECK_COLORS).nullable(),
        bracket: z.number().nullable(),
        playstyle: z.string().nullable(),
        game_plan: z.string().nullable(),
        updated_at: z.string(),
        owner: z.object({ username: z.string().nullable(), display_name: z.string() }).nullable(),
      }),
      rows: z.array(
        z.object({
          oracle_id: z.string(),
          name: z.string(),
          color_identity: z.array(z.string()).nullable(),
          cmc: z.number().nullable(),
          mana_cost: z.string().nullable(),
          type_line: z.string(),
          oracle_text: z.string().nullable(),
          printing_id: z.string().nullable(),
          image: z.string().nullable(),
          set_code: z.string().nullable(),
          collector_number: z.string().nullable(),
          price_eur: z.number().nullable(),
          price_eur_foil: z.number().nullable(),
          is_commander: z.boolean(),
          need: z.number(),
          mine: z.number(),
        }),
      ),
    })
    .parse(data);
  const rows: DeckCard[] = res.rows.map((r) => ({
    oracleId: r.oracle_id,
    printingId: r.printing_id,
    name: r.name,
    typeLine: r.type_line,
    oracleText: r.oracle_text ?? "",
    manaCost: r.mana_cost ?? "",
    manaValue: r.cmc ?? 0,
    colors: colors(r.color_identity),
    image: r.image,
    set: r.set_code,
    number: r.collector_number,
    priceEur: r.price_eur ?? r.price_eur_foil,
    commander: r.is_commander,
    qty: r.need,
    owned: r.mine,
    inDeck: 0,
  }));
  const commanders = rows.filter((r) => r.commander);
  const ci = ORDER.filter((c) => commanders.some((r) => r.colors.includes(c)));
  const d = res.deck;
  return {
    ownerId: d.user_id,
    ownerName: d.owner?.username ?? d.owner?.display_name ?? "Player",
    deck: {
      id: d.id,
      name: d.name,
      physical: false, // "missing" for you = copies you don't own
      archived: false,
      updatedAt: d.updated_at,
      cards: rows.reduce((n, r) => n + r.qty, 0),
      missing: rows.reduce((n, r) => n + Math.max(0, r.qty - r.owned), 0),
      colors: ci,
      commanders: commanders.map((r) => r.name).join(" + "),
      color: d.box_color ?? suggestedColor(ci),
      pinned: false,
      art: imageSize(commanders[0]?.image ?? null, "art_crop"),
      artPrintingId: commanders[0]?.printingId ?? null,
      description: d.description,
      visibility: "friends",
      playstyle: d.playstyle,
      gamePlan: d.game_plan,
      bracket: d.bracket,
      rows,
    },
  };
}

export type FriendCard = { printingId: string; oracleId: string; name: string; set: string; number: string; image: string | null; typeLine: string; colors: ManaColor[]; qty: number; free: number; priceEur: number | null };

export async function friendCollection(id: string): Promise<FriendCard[]> {
  return z
    .array(
      z.object({
        printing_id: z.string(),
        oracle_id: z.string(),
        name: z.string(),
        set_code: z.string(),
        collector_number: z.string(),
        image: z.string().nullable(),
        type_line: z.string(),
        color_identity: z.array(z.string()).nullable(),
        qty: z.number(),
        free: z.number(),
        price: z.number().nullable(),
      }),
    )
    .parse(await rpc("friend_collection", { p_user: id }))
    .map((r) => ({
      printingId: r.printing_id,
      oracleId: r.oracle_id,
      name: r.name,
      set: r.set_code,
      number: r.collector_number,
      image: r.image,
      typeLine: r.type_line,
      colors: colors(r.color_identity),
      qty: r.qty,
      free: r.free,
      priceEur: r.price,
    }));
}

export type CardForYou = { printingId: string; oracleId: string; name: string; image: string | null; free: number; priceEur: number | null; deckId: number | null; deckName: string | null; wished: boolean };

export async function cardsForMyDecks(id: string): Promise<CardForYou[]> {
  return z
    .array(
      z.object({
        printing_id: z.string(),
        oracle_id: z.string(),
        name: z.string(),
        image: z.string().nullable(),
        free: z.number(),
        price: z.number().nullable(),
        deck_id: z.number().nullable(),
        deck_name: z.string().nullable(),
        wished: z.boolean(),
      }),
    )
    .parse(await rpc("cards_for_my_decks", { p_user: id }))
    .map((r) => ({ printingId: r.printing_id, oracleId: r.oracle_id, name: r.name, image: r.image, free: r.free, priceEur: r.price, deckId: r.deck_id, deckName: r.deck_name, wished: r.wished }));
}
