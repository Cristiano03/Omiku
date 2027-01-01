import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { queryClient } from "../../app/queryClient";
import { cardsForMyDecks, friendCollection, friendsList, playerDeck, playerDecks, playerProfile, searchPlayers } from "../../services/omiku/friends";
import { accountId, useAccountId } from "../auth/account";

export function useFriends() {
  const uid = useAccountId();
  return useQuery({ queryKey: ["friends", uid], queryFn: friendsList, enabled: !!uid, staleTime: 30_000 });
}

/** Debounced player search (3+ characters). */
export function usePlayerSearch(text: string) {
  const uid = useAccountId();
  const [q, setQ] = useState(text);
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim().toLowerCase().replace(/^@/, "")), 250);
    return () => clearTimeout(t);
  }, [text]);
  return useQuery({ queryKey: ["players", uid, q], queryFn: () => searchPlayers(q), enabled: !!uid && q.length >= 3, staleTime: 30_000 });
}

export function usePlayer(id: string) {
  const uid = useAccountId();
  return useQuery({ queryKey: ["player", uid, id], queryFn: () => playerProfile(id), enabled: !!uid && !!id, staleTime: 60_000 });
}
export function usePlayerDecks(id: string) {
  const uid = useAccountId();
  return useQuery({ queryKey: ["playerDecks", uid, id], queryFn: () => playerDecks(id), enabled: !!uid && !!id, staleTime: 60_000 });
}
export function usePlayerDeck(deckId: number) {
  const uid = useAccountId();
  return useQuery({ queryKey: ["playerDeck", uid, deckId], queryFn: () => playerDeck(deckId), enabled: !!uid && deckId > 0, staleTime: 60_000 });
}
export function useFriendCollection(id: string, enabled = true) {
  const uid = useAccountId();
  return useQuery({ queryKey: ["friendCollection", uid, id], queryFn: () => friendCollection(id), enabled: !!uid && !!id && enabled, staleTime: 60_000 });
}
export function useCardsForMyDecks(id: string, enabled = true) {
  const uid = useAccountId();
  return useQuery({ queryKey: ["cardsForMe", uid, id], queryFn: () => cardsForMyDecks(id), enabled: !!uid && !!id && enabled, staleTime: 60_000 });
}

/** After a friendship changes: lists, searches and that player's page are read again. */
export const refreshFriends = () => Promise.all(["friends", "players", "player"].map((k) => queryClient.invalidateQueries({ queryKey: [k, accountId()] })));

export const friendsSince = (iso: string) => `Friends since ${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
