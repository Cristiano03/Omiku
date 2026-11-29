import { useQuery } from "@tanstack/react-query";
import { queryClient } from "../../app/queryClient";
import { withSnapshot } from "../../data/db";
import { decksWithCard, getDeck, listDecks } from "../../services/omiku/decks";
import { accountId, useAccount } from "../auth/account";

const useUid = () => {
  const a = useAccount();
  return a.status === "account" ? a.session.user.id : null;
};

export function useDecks() {
  const uid = useUid();
  return useQuery({ queryKey: ["decks", uid], queryFn: () => withSnapshot(`${uid}:decks`, listDecks), enabled: !!uid, staleTime: 60_000 });
}

export function useDeck(id: number) {
  const uid = useUid();
  return useQuery({ queryKey: ["deck", uid, id], queryFn: () => withSnapshot(`${uid}:deck:${id}`, () => getDeck(id)), enabled: !!uid && id > 0, staleTime: 60_000 });
}

export function useDecksWithCard(oracleId: string | undefined) {
  const uid = useUid();
  return useQuery({ queryKey: ["decksWithCard", uid, oracleId], queryFn: () => decksWithCard(oracleId!), enabled: !!uid && !!oracleId, staleTime: 60_000 });
}

/** After a deck change: decks, that deck and the collection (reserved copies) are read again. */
export const refreshDecks = () =>
  Promise.all(["decks", "deck", "decksWithCard", "collection"].map((k) => queryClient.invalidateQueries({ queryKey: [k, accountId()] })));
