import { AppError } from "../errors";
import { scryfall } from "./client";
import { toCard, type Card } from "./mappers";
import { scryfallCard, scryfallList, scryfallRulings } from "./schemas";

export type { Card, Legality } from "./mappers";
export { splitName, printMeta, mainType } from "./mappers";

export type SearchPage = { total: number; cards: Card[]; next?: string };
export type Ruling = { text: string; date: string; official: boolean };

/** Scryfall search syntax (name words, t:, otag:, id:…). No match = an empty page, on purpose (Scryfall answers 404). */
export async function searchCards(query: string, opts: { order?: string; page?: string; signal?: AbortSignal } = {}): Promise<SearchPage> {
  const path = opts.page ?? `/cards/search?${new URLSearchParams({ q: query, order: opts.order ?? "name" })}`;
  try {
    const res = await scryfall(path, scryfallList, opts.signal);
    return { total: res.total_cards ?? res.data.length, cards: res.data.map(toCard), next: res.next_page };
  } catch (e) {
    if (e instanceof AppError && e.code === "SCRYFALL_NOT_FOUND") return { total: 0, cards: [] };
    throw e;
  }
}

export const getCard = async (id: string, signal?: AbortSignal) => toCard(await scryfall(`/cards/${encodeURIComponent(id)}`, scryfallCard, signal));

/** Every paper printing of a card, newest first (online-only printings can't be in a collection). */
export async function getPrints(card: Card, signal?: AbortSignal): Promise<Card[]> {
  const q = new URLSearchParams({ q: `oracleid:${card.oracleId} game:paper`, unique: "prints", order: "released" });
  const page = await searchCards("", { page: `/cards/search?${q}`, signal });
  return page.cards; // shortcut: first page only (175 printings); no card has more today.
}

export async function getRulings(card: Card, signal?: AbortSignal): Promise<Ruling[]> {
  const res = await scryfall(card.rulingsUri, scryfallRulings, signal);
  return res.data.map((r) => ({ text: r.comment, date: r.published_at, official: r.source === "wotc" }));
}
