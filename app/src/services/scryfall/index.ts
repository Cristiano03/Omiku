import { AppError } from "../errors";
import { scryfall } from "./client";
import { toCard, type Card } from "./mappers";
import { scryfallCard, scryfallCollection, scryfallList, scryfallRulings } from "./schemas";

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
  const cards: Card[] = [];
  // 175 printings a page: one is enough for most cards, basic lands have five.
  for (let page: string | undefined = `/cards/search?${q}`; page; ) {
    const res: SearchPage = await searchCards("", { page, signal });
    cards.push(...res.cards);
    page = res.next;
  }
  return cards;
}

export async function getRulings(card: Card, signal?: AbortSignal): Promise<Ruling[]> {
  const res = await scryfall(card.rulingsUri, scryfallRulings, signal);
  return res.data.map((r) => ({ text: r.comment, date: r.published_at, official: r.source === "wotc" }));
}

export type Identifier = { id: string } | { set: string; collector_number: string } | { name: string };

/** Up to 75 cards in one request (Scryfall /cards/collection). Identifiers it can't find are simply missing from the answer. */
export async function getCollection(ids: Identifier[], signal?: AbortSignal): Promise<Card[]> {
  const res = await scryfall("/cards/collection", scryfallCollection, signal, { identifiers: ids });
  return res.data.map(toCard);
}

/** Best guess for a misspelled name ("Sol Rnig" → Sol Ring), or null. */
export async function guessCard(name: string, signal?: AbortSignal): Promise<Card | null> {
  try {
    return toCard(await scryfall(`/cards/named?${new URLSearchParams({ fuzzy: name })}`, scryfallCard, signal));
  } catch (e) {
    if (e instanceof AppError && e.code === "SCRYFALL_NOT_FOUND") return null; // no guess: on purpose
    throw e;
  }
}
