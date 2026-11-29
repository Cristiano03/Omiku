// Decks on the Omiku backend: the old app's tables and database functions, plus the Omiku columns
// (box_color, pinned, visibility, playstyle, game_plan, bracket: supabase/aggiorna-omiku-mazzi.sql).
import { z } from "zod";
import type { ManaColor } from "../../components/mana/ManaSymbol";
import { AppError } from "../errors";
import { ensureInCatalog } from "./collection";
import { supabase } from "./client";

export const DECK_COLORS = ["blue", "purple", "red", "green", "gold", "teal", "slate", "rose"] as const;
export type DeckColor = (typeof DECK_COLORS)[number];
export type Visibility = "published" | "friends" | "hidden";

export type DeckSummary = {
  id: number;
  name: string;
  physical: boolean;
  archived: boolean;
  updatedAt: string;
  cards: number;
  colors: ManaColor[];
  commanders: string;
  color: DeckColor;
  pinned: boolean;
  missing: number; // cards not reserved yet (physical decks)
  art: string | null; // commander art crop
  artPrintingId: string | null; // to credit the artist (Art Credits)
};

export type DeckCard = {
  oracleId: string;
  printingId: string | null;
  name: string;
  typeLine: string;
  oracleText: string;
  manaCost: string;
  manaValue: number;
  colors: ManaColor[];
  image: string | null; // small
  set: string | null;
  number: string | null;
  priceEur: number | null;
  commander: boolean;
  qty: number;
  owned: number; // copies you own (any printing)
  inDeck: number; // copies reserved for this deck
};

export type Deck = DeckSummary & {
  description: string | null;
  visibility: Visibility;
  playstyle: string | null;
  gamePlan: string | null;
  bracket: number | null;
  rows: DeckCard[];
};

const ORDER: ManaColor[] = ["W", "U", "B", "R", "G"];
const colors = (ci: string[] | null | undefined) => ORDER.filter((c) => ci?.includes(c));
/** Scryfall image URLs differ only by size folder. */
export const imageSize = (small: string | null, size: "normal" | "art_crop") => small?.replace("/small/", `/${size}/`) ?? null;

/** Box colour when the player hasn't picked one: from the commander's colours (Figma "Suggested from … colors"). */
export function suggestedColor(c: ManaColor[]): DeckColor {
  if (c.length !== 1) return c.length ? "teal" : "slate";
  return ({ W: "gold", U: "blue", B: "purple", R: "red", G: "green", C: "slate" } as const)[c[0]];
}

function fail(e: { message?: string; code?: string }): never {
  if (/fetch|network|load failed/i.test(e.message ?? "")) throw new AppError("OMIKU", navigator.onLine ? "SERVER" : "OFFLINE", { cause: e });
  if (e.code === "PT404") throw new AppError("OMIKU", "NOT_FOUND", { status: 404, cause: e });
  throw new AppError("OMIKU", "SAVE_FAILED", { cause: e });
}

const listRow = z.object({
  id: z.number(),
  name: z.string(),
  mode: z.string(),
  archived: z.boolean(),
  updated_at: z.string(),
  cards: z.number(),
  assigned: z.number().optional(),
  ci: z.array(z.string()).nullable(),
  commanders: z.string(),
});
const settingsRow = z.object({ id: z.number(), box_color: z.enum(DECK_COLORS).nullable(), pinned: z.boolean() });
const commanderRow = z.object({ deck_id: z.number(), oracle_id: z.string(), printing_id: z.string().nullable() });
const printRow = z.object({ id: z.string(), oracle_id: z.string(), image_small: z.string().nullable() });

export async function listDecks(): Promise<DeckSummary[]> {
  const [list, settings, commanders] = await Promise.all([
    supabase.rpc("decks_list"),
    supabase.from("decks").select("id,box_color,pinned"),
    supabase.from("deck_cards").select("deck_id,oracle_id,printing_id").eq("is_commander", true),
  ]);
  for (const r of [list, settings, commanders]) if (r.error) fail(r.error);
  const rows = z.array(listRow).parse(list.data);
  const extra = new Map(z.array(settingsRow).parse(settings.data).map((s) => [s.id, s]));
  const cmd = z.array(commanderRow).parse(commanders.data);
  // One printing image per commander: the one chosen for the deck, else any we know.
  const prints = cmd.length
    ? await supabase.from("printings").select("id,oracle_id,image_small").in("oracle_id", [...new Set(cmd.map((c) => c.oracle_id))])
    : { data: [], error: null };
  if (prints.error) fail(prints.error);
  const ps = z.array(printRow).parse(prints.data);
  const printOf = (deckId: number) => {
    const c = cmd.find((x) => x.deck_id === deckId);
    return c ? (ps.find((x) => x.id === c.printing_id) ?? ps.find((x) => x.oracle_id === c.oracle_id && x.image_small)) : undefined;
  };
  return rows.map((r) => {
    const s = extra.get(r.id);
    const ci = colors(r.ci);
    return {
      id: r.id,
      name: r.name,
      physical: r.mode === "physical",
      archived: r.archived,
      updatedAt: r.updated_at,
      cards: r.cards,
      missing: r.mode === "physical" ? Math.max(0, r.cards - (r.assigned ?? r.cards)) : 0,
      colors: ci,
      commanders: r.commanders,
      color: s?.box_color ?? suggestedColor(ci),
      pinned: s?.pinned ?? false,
      art: imageSize(printOf(r.id)?.image_small ?? null, "art_crop"),
      artPrintingId: printOf(r.id)?.id ?? null,
    };
  });
}

const deckRow = z.object({
  id: z.number(),
  name: z.string(),
  mode: z.string(),
  description: z.string().nullable(),
  archived: z.boolean(),
  updated_at: z.string(),
  box_color: z.enum(DECK_COLORS).nullable().optional(),
  pinned: z.boolean().optional(),
  visibility: z.enum(["published", "friends", "hidden"]).optional(),
  playstyle: z.string().nullable().optional(),
  game_plan: z.string().nullable().optional(),
  bracket: z.number().nullable().optional(),
});
const cardRow = z.object({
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
  got_total: z.number(),
  owned: z.number(),
});

export async function getDeck(id: number): Promise<Deck> {
  const { data, error } = await supabase.rpc("deck_get", { p_id: id });
  if (error) fail(error);
  const res = z.object({ deck: deckRow, rows: z.array(cardRow) }).parse(data);
  const d = res.deck;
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
    owned: r.owned,
    inDeck: r.got_total,
  }));
  const commanders = rows.filter((r) => r.commander);
  const ci = ORDER.filter((c) => commanders.some((r) => r.colors.includes(c)));
  return {
    id: d.id,
    name: d.name,
    physical: d.mode === "physical",
    archived: d.archived,
    updatedAt: d.updated_at,
    cards: rows.reduce((n, r) => n + r.qty, 0),
    missing: d.mode === "physical" ? rows.reduce((n, r) => n + Math.max(0, r.qty - r.inDeck), 0) : 0,
    colors: ci,
    commanders: commanders.map((r) => r.name).join(" + "),
    color: d.box_color ?? suggestedColor(ci),
    pinned: d.pinned ?? false,
    art: imageSize(commanders[0]?.image ?? null, "art_crop"),
    artPrintingId: commanders[0]?.printingId ?? null,
    description: d.description,
    visibility: d.visibility ?? "friends",
    playstyle: d.playstyle ?? null,
    gamePlan: d.game_plan ?? null,
    bracket: d.bracket ?? null,
    rows,
  };
}

export type DeckPatch = Partial<{
  name: string;
  description: string | null;
  box_color: DeckColor;
  pinned: boolean;
  visibility: Visibility;
  playstyle: string | null;
  game_plan: string | null;
  bracket: number | null;
}>;

// Game plan (Figma Deck · Details › Game plan): kept as JSON in decks.game_plan (≤ 4000 characters).
const gamePlanSchema = z.object({
  difficulty: z.enum(["beginner", "intermediate", "complex"]).nullable().catch(null),
  early: z.string().catch(""),
  mid: z.string().catch(""),
  close: z.string().catch(""),
  wins: z.array(z.object({ name: z.string(), text: z.string().catch(""), cards: z.array(z.string()).catch([]) })).catch([]),
  keys: z.array(z.string()).catch([]),
});
export type GamePlan = z.infer<typeof gamePlanSchema>;
export const EMPTY_PLAN: GamePlan = { difficulty: null, early: "", mid: "", close: "", wins: [], keys: [] };

/** Reads the stored plan. Plain text from elsewhere becomes the "Early" line rather than being lost. */
export function readPlan(raw: string | null): GamePlan {
  if (!raw) return EMPTY_PLAN;
  try {
    return gamePlanSchema.parse(JSON.parse(raw));
  } catch {
    return { ...EMPTY_PLAN, early: raw };
  }
}
export const isEmptyPlan = (p: GamePlan) => !p.difficulty && !p.early && !p.mid && !p.close && !p.wins.length && !p.keys.length;
export const writePlan = (p: GamePlan) => (isEmptyPlan(p) ? null : JSON.stringify(p));

/** Playstyle tags, stored as one line ("Tempo · Ninja tribal", ≤ 200 characters). */
export const readTags = (raw: string | null) => (raw ? raw.split(" · ").filter(Boolean) : []);
export const writeTags = (tags: string[]) => (tags.length ? tags.join(" · ").slice(0, 200) : null);

export async function updateDeck(id: number, patch: DeckPatch) {
  const res = await supabase.from("decks").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
  if (res.error) fail(res.error);
}

/** Deletes the deck. Its reserved copies go back to the collection (they are never deleted). */
export async function deleteDeck(id: number) {
  const { error } = await supabase.rpc("deck_delete", { p_id: id });
  if (error) fail(error);
}

/** Decks that contain a card (card page › In decks). */
export async function decksWithCard(oracleId: string): Promise<{ id: number; name: string; qty: number; commander: boolean }[]> {
  const res = await supabase.from("deck_cards").select("deck_id,qty,is_commander,decks(name)").eq("oracle_id", oracleId);
  if (res.error) fail(res.error);
  return z
    .array(z.object({ deck_id: z.number(), qty: z.number(), is_commander: z.boolean(), decks: z.object({ name: z.string() }) }))
    .parse(res.data)
    .map((r) => ({ id: r.deck_id, name: r.decks.name, qty: r.qty, commander: r.is_commander }));
}

/** Moxfield / Arena text: "1 Sol Ring (C21) 263", commander first. */
export function deckToText(deck: Deck): string {
  const line = (r: DeckCard) => `${r.qty} ${r.name}${r.set && r.number ? ` (${r.set.toUpperCase()}) ${r.number}` : ""}`;
  const cmd = deck.rows.filter((r) => r.commander);
  const main = deck.rows.filter((r) => !r.commander);
  return [...(cmd.length ? ["Commander", ...cmd.map(line), "", "Deck"] : []), ...main.map(line)].join("\n");
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

/** New deck led by its commander. Decks are "physical": they reserve your free copies, the rest counts as missing. */
export async function createDeck(p: { name: string; color: DeckColor; commander: { printingId: string; oracleId: string } }): Promise<number> {
  await ensureInCatalog(p.commander.printingId);
  const res = await supabase.from("decks").insert({ name: p.name.slice(0, 120), mode: "physical", box_color: p.color }).select("id").single();
  if (res.error) fail(res.error);
  const id = z.object({ id: z.number() }).parse(res.data).id;
  try {
    await changeCard(id, p.commander, 1, true);
  } catch (e) {
    await supabase.rpc("deck_delete", { p_id: id }); // no half-made deck without its commander
    throw e;
  }
  return id;
}

/** Adds (delta > 0) or removes copies of a card. The server reserves free copies you own. */
export async function changeCard(deckId: number, card: { oracleId: string; printingId?: string | null }, delta: number, commander = false) {
  if (card.printingId) await ensureInCatalog(card.printingId);
  await rpc("deck_change_card", { p_id: deckId, p_oracle: card.oracleId, p_delta: delta, p_commander: commander, p_printing: card.printingId ?? null });
}

/** Copies from your collection (collection row ids) into the deck. */
export const addFromCollection = (deckId: number, itemIds: number[]) => rpc<{ added: number }>("deck_add_items", { p_id: deckId, p_items: itemIds });

/** Moves every copy of a card to another deck (as a normal card there). */
export async function moveCard(from: number, to: number, card: DeckCard) {
  await changeCard(to, card, card.qty);
  await changeCard(from, card, -card.qty, card.commander);
}

export type DeckImportRow = { printingId: string; qty: number; commander: boolean; exact: boolean };

/** A whole list into a deck in one server step (all or nothing). Returns the number of cards added. */
export async function importToDeck(deckId: number, rows: DeckImportRow[]): Promise<number> {
  await ensureInCatalog(...rows.map((r) => r.printingId));
  const res = await rpc<{ imported: number }>("import_commit", {
    p_target: String(deckId),
    p_rows: rows.map((r) => ({ printing_id: r.printingId, qty: r.qty, section: r.commander ? "cmd" : "", exact: r.exact })),
  });
  return res.imported;
}

/** Same cards and settings, named "… (copy)". Returns the new deck id. */
export async function duplicateDeck(deck: Deck): Promise<number> {
  const res = await supabase
    .from("decks")
    .insert({
      name: `${deck.name} (copy)`.slice(0, 120),
      mode: "physical",
      description: deck.description,
      box_color: deck.color,
      visibility: deck.visibility,
      playstyle: deck.playstyle,
      game_plan: deck.gamePlan,
      bracket: deck.bracket,
    })
    .select("id")
    .single();
  if (res.error) fail(res.error);
  const id = z.object({ id: z.number() }).parse(res.data).id;
  const rows = deck.rows.filter((r) => r.printingId).map((r) => ({ printingId: r.printingId!, qty: r.qty, commander: r.commander, exact: true }));
  if (rows.length) await importToDeck(id, rows);
  return id;
}

/** Missing cards → wishlist (one row per card, at least the missing copies), marked as "for" this deck. */
export async function missingToWishlist(deckId: number, oracleIds: string[]) {
  await rpc("wishlist_from_deck", { p_id: deckId });
  if (!oracleIds.length) return;
  const res = await supabase.from("wishlist").update({ deck_id: deckId }).in("oracle_id", oracleIds).is("deck_id", null);
  if (res.error) fail(res.error);
}

/** Swap: an owned card takes the place of a missing one. The missing card leaves the wishlist if it was there for this deck. */
export async function swapCard(deckId: number, missing: DeckCard, owned: { itemId: number }) {
  await addFromCollection(deckId, [owned.itemId]);
  await changeCard(deckId, missing, -missing.qty, missing.commander);
  const res = await supabase.from("wishlist").delete().eq("oracle_id", missing.oracleId).eq("deck_id", deckId);
  if (res.error) fail(res.error);
}

/** Every owned copy with its card text (for roles and swaps). */
export type OwnedCard = { itemId: number; printingId: string; qty: number; legal: boolean; oracleId: string; name: string; typeLine: string; oracleText: string; manaValue: number; colors: ManaColor[]; free: number; priceEur: number | null; image: string | null };

export async function listOwnedCards(): Promise<OwnedCard[]> {
  const res = await supabase
    .from("collection_items")
    .select("id,qty,printing_id,printings(oracle_id,image_small,price_eur,cards(name,type_line,oracle_text,cmc,color_identity,commander_legality))")
    .order("id")
    .range(0, 4999); // shortcut: one request, up to the server's row limit; page it when collections grow past that.
  if (res.error) fail(res.error);
  const rows = z
    .array(
      z.object({
        id: z.number(),
        qty: z.number(),
        printing_id: z.string(),
        printings: z.object({
          oracle_id: z.string(),
          image_small: z.string().nullable(),
          price_eur: z.number().nullable(),
          cards: z.object({ name: z.string(), type_line: z.string(), oracle_text: z.string().nullable(), cmc: z.number().nullable(), color_identity: z.array(z.string()).nullable(), commander_legality: z.string().nullable() }),
        }),
      }),
    )
    .parse(res.data);
  const reserved = await supabase.from("deck_assignments").select("item_id,qty");
  if (reserved.error) fail(reserved.error);
  const used = new Map<number, number>();
  for (const a of z.array(z.object({ item_id: z.number(), qty: z.number() })).parse(reserved.data)) used.set(a.item_id, (used.get(a.item_id) ?? 0) + a.qty);
  return rows.map((r) => ({
    itemId: r.id,
    printingId: r.printing_id,
    qty: r.qty,
    legal: r.printings.cards.commander_legality !== "banned" && r.printings.cards.commander_legality !== "not_legal",
    oracleId: r.printings.oracle_id,
    name: r.printings.cards.name,
    typeLine: r.printings.cards.type_line,
    oracleText: r.printings.cards.oracle_text ?? "",
    manaValue: r.printings.cards.cmc ?? 0,
    colors: colors(r.printings.cards.color_identity),
    free: r.qty - (used.get(r.id) ?? 0),
    priceEur: r.printings.price_eur,
    image: r.printings.image_small,
  }));
}

/** Clone someone else's deck into yours (Clone deck). Missing cards can go straight to your wishlist. */
export async function cloneDeck(deck: Deck, addMissingToWishlist: boolean): Promise<number> {
  const res = await supabase
    .from("decks")
    .insert({ name: deck.name.slice(0, 120), mode: "physical", description: deck.description, box_color: deck.color, playstyle: deck.playstyle, game_plan: deck.gamePlan, bracket: deck.bracket })
    .select("id")
    .single();
  if (res.error) fail(res.error);
  const id = z.object({ id: z.number() }).parse(res.data).id;
  const rows = deck.rows.filter((r) => r.printingId).map((r) => ({ printingId: r.printingId!, qty: r.qty, commander: r.commander, exact: true }));
  if (rows.length) await importToDeck(id, rows);
  if (addMissingToWishlist) await missingToWishlist(id, deck.rows.filter((r) => r.owned < r.qty).map((r) => r.oracleId));
  return id;
}
