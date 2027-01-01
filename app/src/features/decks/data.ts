import { useQuery } from "@tanstack/react-query";
import { queryClient } from "../../app/queryClient";
import { withSnapshot } from "../../data/db";
import { decksWithCard, getDeck, listDecks, listOwnedCards, type Deck, type DeckSummary } from "../../services/omiku/decks";
import { searchCards } from "../../services/scryfall";
import { accountId, useAccountId } from "../auth/account";

export function useDecks() {
  const uid = useAccountId();
  return useQuery({ queryKey: ["decks", uid], queryFn: () => withSnapshot(`${uid}:decks`, listDecks), enabled: !!uid, staleTime: 60_000 });
}

export function useDeck(id: number) {
  const uid = useAccountId();
  return useQuery({ queryKey: ["deck", uid, id], queryFn: () => withSnapshot(`${uid}:deck:${id}`, () => getDeck(id)), enabled: !!uid && id > 0, staleTime: 60_000 });
}

/** What the list knows of a deck, in the shape of its page: enough for the box while the cards load. */
export const emptyDeck = (d: DeckSummary): Deck => ({ ...d, description: null, visibility: "friends", playstyle: null, gamePlan: null, bracket: null, rows: [] });

export function useDecksWithCard(oracleId: string | undefined) {
  const uid = useAccountId();
  return useQuery({ queryKey: ["decksWithCard", uid, oracleId], queryFn: () => decksWithCard(oracleId!), enabled: !!uid && !!oracleId, staleTime: 60_000 });
}

/** After a deck change: decks, that deck and the collection (reserved copies) are read again. */
export const refreshDecks = () =>
  Promise.all(["decks", "deck", "decksWithCard", "collection", "owned", "wishlist"].map((k) => queryClient.invalidateQueries({ queryKey: [k, accountId()] })));

/** Names of the official Game Changers (Scryfall keeps the list). Changes a few times a year. */
export function useGameChangers() {
  return useQuery({
    queryKey: ["gameChangers"],
    queryFn: async ({ signal }) => new Set((await searchCards("is:gamechanger", { signal })).cards.map((c) => c.name)),
    staleTime: 24 * 60 * 60_000,
  });
}

/** Owned copies with their card text (Swaps). */
export function useOwnedCards() {
  const uid = useAccountId();
  return useQuery({ queryKey: ["owned", uid], queryFn: listOwnedCards, enabled: !!uid, staleTime: 60_000 });
}
