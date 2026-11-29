// Trades, gifts and loans between friends (step 11c): supabase/aggiorna-omiku-scambi.sql.
import { z } from "zod";
import { AppError } from "../errors";
import { supabase } from "./client";
import { THEMES } from "./profile";

export type Kind = "trade" | "gift" | "loan";
export type Status = "open" | "agreed" | "done" | "declined" | "canceled" | "returned";

function fail(e: { message?: string; code?: string }): never {
  if (/fetch|network|load failed/i.test(e.message ?? "")) throw new AppError("OMIKU", navigator.onLine ? "SERVER" : "OFFLINE", { cause: e });
  if (e.code === "P0002") throw new AppError("OMIKU", "CARDS_GONE", { cause: e });
  if (e.code === "42501") throw new AppError("OMIKU", "NOT_NOW", { cause: e });
  throw new AppError("OMIKU", "SAVE_FAILED", { cause: e });
}
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

const itemRow = z.object({
  item_id: z.number(),
  giver: z.string(),
  printing_id: z.string(),
  qty: z.number(),
  added_by: z.string(),
  name: z.string(),
  image: z.string().nullable(),
  set_code: z.string(),
  price: z.number().nullable(),
  decks: z.array(z.string()),
});
const exchangeRow = z.object({
  id: z.number(),
  kind: z.enum(["trade", "gift", "loan"]),
  status: z.enum(["open", "agreed", "done", "declined", "canceled", "returned"]),
  turn: z.string().nullable(),
  from_user: z.string(),
  to_user: z.string(),
  from_swapped: z.boolean(),
  to_swapped: z.boolean(),
  due_date: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  other: z.object({ id: z.string(), username: z.string().nullable(), display_name: z.string(), card_color: z.enum(THEMES).nullable() }).nullable(),
  items: z.array(itemRow),
});

export type ExchangeItem = { itemId: number; mine: boolean; printingId: string; qty: number; isNew: boolean; name: string; image: string | null; set: string; priceEur: number | null; decks: string[] };
export type Exchange = {
  id: number;
  kind: Kind;
  status: Status;
  /** I started it (proposer, giver, lender). */
  started: boolean;
  myTurn: boolean;
  iSwapped: boolean;
  theySwapped: boolean;
  dueDate: string | null;
  updatedAt: string;
  other: { id: string; name: string; cardColor: (typeof THEMES)[number] | null };
  items: ExchangeItem[];
};

export async function exchangesList(me: string): Promise<Exchange[]> {
  return z
    .array(exchangeRow)
    .parse(await rpc("exchanges_list"))
    .map((e) => {
      const started = e.from_user === me;
      const otherId = started ? e.to_user : e.from_user;
      return {
        id: e.id,
        kind: e.kind,
        status: e.status,
        started,
        myTurn: e.turn === me,
        iSwapped: started ? e.from_swapped : e.to_swapped,
        theySwapped: started ? e.to_swapped : e.from_swapped,
        dueDate: e.due_date,
        updatedAt: e.updated_at,
        other: { id: otherId, name: e.other?.username ?? e.other?.display_name ?? "Friend", cardColor: e.other?.card_color ?? null },
        items: e.items.map((i) => ({
          itemId: i.item_id,
          mine: i.giver === me,
          printingId: i.printing_id,
          qty: i.qty,
          isNew: i.added_by !== me && e.status === "open",
          name: i.name,
          image: i.image,
          set: i.set_code,
          priceEur: i.price,
          decks: i.decks,
        })),
      };
    });
}

export type Pick = { itemId: number; qty: number };
export const createExchange = (kind: Kind, to: string, items: Pick[], due?: string | null) =>
  rpc<number>("exchange_create", { p_kind: kind, p_to: to, p_items: items.map((i) => ({ item_id: i.itemId, qty: i.qty })), p_due: due ?? null });
export const changeTrade = (id: number, items: Pick[]) => rpc("exchange_change", { p_id: id, p_items: items.map((i) => ({ item_id: i.itemId, qty: i.qty })) });
export const actOnExchange = (id: number, action: "accept" | "decline" | "cancel" | "swapped" | "returned") => rpc<Status>("exchange_act", { p_id: id, p_action: action });

export type FriendItem = { itemId: number; printingId: string; name: string; set: string; image: string | null; finish: string; condition: string; free: number; priceEur: number | null; deckName: string | null; wished: boolean; inTrade: boolean };

export async function friendItems(user: string): Promise<FriendItem[]> {
  return z
    .array(
      z.object({
        item_id: z.number(),
        printing_id: z.string(),
        name: z.string(),
        set_code: z.string(),
        image: z.string().nullable(),
        finish: z.string(),
        condition: z.string(),
        free: z.number(),
        price: z.number().nullable(),
        deck_name: z.string().nullable(),
        wished: z.boolean(),
        in_trade: z.boolean(),
      }),
    )
    .parse(await rpc("friend_items", { p_user: user }))
    .map((r) => ({
      itemId: r.item_id,
      printingId: r.printing_id,
      name: r.name,
      set: r.set_code,
      image: r.image,
      finish: r.finish,
      condition: r.condition,
      free: r.free,
      priceEur: r.price,
      deckName: r.deck_name,
      wished: r.wished,
      inTrade: r.in_trade,
    }));
}

/** What an exchange waits for from me (badge on Friends). */
export const needsMe = (e: Exchange) =>
  (e.status === "open" && ((e.kind === "trade" && e.myTurn) || (e.kind !== "trade" && !e.started))) || (e.status === "agreed" && e.kind === "trade" && !e.iSwapped);
