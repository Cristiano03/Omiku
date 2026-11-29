// Collection and wishlist on the Omiku backend (Supabase). Same tables and database functions as the old app
// (supabase/schema.sql), so both apps see the same cards. Only this file knows their names and shapes.
import { z } from "zod";
import type { ManaColor } from "../../components/mana/ManaSymbol";
import { AppError } from "../errors";
import { supabase } from "./client";

export type Finish = "nonfoil" | "foil" | "etched";
export type Condition = "M" | "NM" | "EX" | "GD" | "LP" | "PL" | "PO";

/** One row of the collection: identical copies (same printing, language, finish, condition). */
export type CopyGroup = {
  id: number;
  printingId: string;
  name: string;
  set: string;
  number: string;
  lang: string;
  finish: Finish;
  condition: Condition;
  note: string | null;
  qty: number;
  free: number; // not reserved by a deck
  inDecks: number; // copies reserved by decks
  rarity: string;
  image: string | null;
  typeLine: string;
  colors: ManaColor[]; // colour identity
  manaValue: number;
  priceEur: number | null; // one copy
  priceAt: string | null; // when the price was read
  addedAt: string;
};

export type WishEntry = {
  id: number;
  oracleId: string;
  printingId: string | null;
  name: string;
  qtyWanted: number;
  note: string | null;
  set: string | null;
  shownPrintingId: string | null; // the printing shown (and saved by "Got it")
  typeLine: string;
  colors: ManaColor[];
  image: string | null;
  priceEur: number | null; // chosen printing, else the cheapest one we know
  addedAt: string;
  deckId: number | null; // the deck it is for ("For Yuriko Ninja")
};

const ORDER: ManaColor[] = ["W", "U", "B", "R", "G"];
const colors = (ci: string[] | null) => ORDER.filter((c) => ci?.includes(c));

/** Supabase/PostgREST error → AppError. The database functions raise PTnnn codes (nnn = HTTP status). */
function fail(e: { message?: string; code?: string }): never {
  const code = e.code ?? "";
  if (/fetch|network|load failed/i.test(e.message ?? "")) throw new AppError("OMIKU", navigator.onLine ? "SERVER" : "OFFLINE", { cause: e });
  if (code === "PT409") throw new AppError("OMIKU", "IN_DECK", { status: 409, cause: e });
  if (code === "PT404") throw new AppError("OMIKU", "NOT_FOUND", { status: 404, cause: e });
  if (code === "PT429") throw new AppError("OMIKU", "RATE_LIMIT", { status: 429, cause: e });
  if (/JWT|PGRST30/.test(code + (e.message ?? ""))) throw new AppError("OMIKU", "SIGNED_OUT", { status: 401, cause: e });
  throw new AppError("OMIKU", "SAVE_FAILED", { cause: e });
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

const listRow = z.object({
  id: z.number(),
  printing_id: z.string(),
  name: z.string(),
  set_code: z.string(),
  collector_number: z.string(),
  lang: z.string(),
  finish: z.enum(["nonfoil", "foil", "etched"]),
  condition: z.enum(["M", "NM", "EX", "GD", "LP", "PL", "PO"]),
  note: z.string().nullable(),
  qty: z.number(),
  assigned: z.number(),
  free: z.number(),
  rarity: z.string().nullable(),
  image_small: z.string().nullable(),
  type_line: z.string(),
  color_identity: z.array(z.string()).nullable(),
  cmc: z.number().nullable(),
  price: z.number().nullable(),
  price_at: z.string().nullable().optional(),
  created_at: z.string(),
});

export async function listCollection(): Promise<CopyGroup[]> {
  const rows = z.array(listRow).parse(await rpc("collection_list"));
  return rows.map((r) => ({
    id: r.id,
    printingId: r.printing_id,
    name: r.name,
    set: r.set_code,
    number: r.collector_number,
    lang: r.lang,
    finish: r.finish,
    condition: r.condition,
    note: r.note,
    qty: r.qty,
    free: r.free,
    inDecks: r.assigned,
    rarity: r.rarity ?? "",
    image: r.image_small,
    typeLine: r.type_line,
    colors: colors(r.color_identity),
    manaValue: r.cmc ?? 0,
    priceEur: r.price,
    priceAt: r.price_at ?? null,
    addedAt: r.created_at,
  }));
}

/** Puts Scryfall printings into the shared card catalogue (needed before saving them). The server takes 75 at a time. */
export async function ensureInCatalog(...printingIds: string[]) {
  const ids = [...new Set(printingIds)];
  for (let i = 0; i < ids.length; i += 75) await rpc("catalog_fetch", { p_ids: ids.slice(i, i + 75) });
}

/** Returns the saved row (id and its new total), so the add can be undone. */
export async function addCopies(p: { printingId: string; qty: number; lang?: string; finish: Finish; condition: Condition }) {
  await ensureInCatalog(p.printingId);
  const row = await rpc<{ id: number; qty: number }>("collection_add", {
    p_printing: p.printingId,
    p_qty: p.qty,
    p_lang: p.lang ?? null,
    p_finish: p.finish,
    p_condition: p.condition,
  });
  return { id: row.id, qty: row.qty };
}

/** 0 removes the row. Copies reserved by a deck need `release` (they leave the deck too). */
export const setQuantity = (id: number, qty: number, release = false) => rpc("collection_set_qty", { p_id: id, p_qty: qty, p_release: release });

export async function editCopies(id: number, p: { printingId?: string; lang?: string; finish?: Finish; condition?: Condition; note?: string }) {
  if (p.printingId) await ensureInCatalog(p.printingId);
  const patch = { printing_id: p.printingId, lang: p.lang, finish: p.finish, condition: p.condition, note: p.note };
  await rpc("collection_edit", { p_id: id, p: JSON.parse(JSON.stringify(patch)) }); // drops undefined keys
}

const wishRow = z.object({
  id: z.number(),
  oracle_id: z.string(),
  printing_id: z.string().nullable(),
  qty_wanted: z.number(),
  note: z.string().nullable(),
  created_at: z.string(),
  deck_id: z.number().nullable().optional(),
  cards: z.object({ name: z.string(), type_line: z.string(), color_identity: z.array(z.string()).nullable() }),
  printings: z.object({ id: z.string(), set_code: z.string(), price_eur: z.number().nullable(), price_eur_foil: z.number().nullable(), image_small: z.string().nullable() }).nullable(),
});
const printRow = z.object({ id: z.string(), oracle_id: z.string(), set_code: z.string(), price_eur: z.number().nullable(), image_small: z.string().nullable() });

export async function listWishlist(): Promise<WishEntry[]> {
  const res = await supabase
    .from("wishlist")
    .select("id,oracle_id,printing_id,qty_wanted,note,created_at,deck_id,cards(name,type_line,color_identity),printings(id,set_code,price_eur,price_eur_foil,image_small)")
    .order("created_at", { ascending: false });
  if (res.error) fail(res.error);
  const rows = z.array(wishRow).parse(res.data);
  // "Any printing" wishes: show the cheapest printing we already have in the catalogue.
  const open = rows.filter((r) => !r.printings).map((r) => r.oracle_id);
  const cheapest = new Map<string, z.infer<typeof printRow>>();
  if (open.length) {
    const p = await supabase.from("printings").select("id,oracle_id,set_code,price_eur,image_small").in("oracle_id", open);
    if (p.error) fail(p.error);
    for (const x of z.array(printRow).parse(p.data)) {
      const best = cheapest.get(x.oracle_id);
      if (!best || (x.price_eur ?? Infinity) < (best.price_eur ?? Infinity)) cheapest.set(x.oracle_id, x);
    }
  }
  return rows.map((r) => {
    const p = r.printings ?? cheapest.get(r.oracle_id);
    return {
      id: r.id,
      oracleId: r.oracle_id,
      printingId: r.printing_id,
      name: r.cards.name,
      qtyWanted: r.qty_wanted,
      note: r.note,
      set: p?.set_code ?? null,
      shownPrintingId: p?.id ?? null,
      typeLine: r.cards.type_line,
      colors: colors(r.cards.color_identity),
      image: p?.image_small ?? null,
      priceEur: p?.price_eur ?? null,
      addedAt: r.created_at,
      deckId: r.deck_id ?? null,
    };
  });
}

/** Adds one wanted copy (any printing). The printing is only used to put the card in the catalogue. */
export async function addWish(printingId: string, oracleId: string) {
  await ensureInCatalog(printingId);
  await rpc("wishlist_add", { p_oracle: oracleId, p_qty: 1 });
}

export async function setWishQuantity(id: number, qty: number) {
  const res = await supabase.from("wishlist").update({ qty_wanted: qty }).eq("id", id);
  if (res.error) fail(res.error);
}

export async function removeWish(id: number) {
  const res = await supabase.from("wishlist").delete().eq("id", id);
  if (res.error) fail(res.error);
}

/** "Got it": the copies enter the collection and the wish goes down, in one step on the server. */
export async function gotWish(id: number, p: { printingId: string; qty: number; finish: Finish; condition: Condition }) {
  await ensureInCatalog(p.printingId);
  await rpc("wishlist_purchase", { p_id: id, p: { printing_id: p.printingId, qty: p.qty, finish: p.finish, condition: p.condition } });
}

export type ImportRow = { printingId: string; oracleId: string; qty: number; finish: Finish; condition: Condition };

/** Whole list into the collection in one server step (all or nothing). Returns the number of copies added. */
export async function importToCollection(rows: ImportRow[]): Promise<number> {
  await ensureInCatalog(...rows.map((r) => r.printingId));
  const res = await rpc<{ imported: number }>("import_commit", {
    p_target: "collection",
    p_rows: rows.map((r) => ({ printing_id: r.printingId, qty: r.qty, finish: r.finish, condition: r.condition })),
  });
  return res.imported;
}

/** Each card adds its quantity to the wishlist (any printing). */
export async function importToWishlist(rows: ImportRow[]): Promise<number> {
  await ensureInCatalog(...rows.map((r) => r.printingId));
  for (const r of rows) await rpc("wishlist_add", { p_oracle: r.oracleId, p_qty: r.qty });
  return rows.reduce((n, r) => n + r.qty, 0);
}

/** Fresh Cardmarket prices from Scryfall for these printings (75 per server call). */
export async function refreshPrices(printingIds: string[]) {
  const ids = [...new Set(printingIds)];
  for (let i = 0; i < ids.length; i += 75) await rpc("catalog_refresh", { p_printings: ids.slice(i, i + 75) });
}
