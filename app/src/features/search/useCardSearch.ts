import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { searchCards } from "../../services/scryfall";

const DEBOUNCE_MS = 250;

/** Debounced Scryfall search. Empty query = no request. Pages load on demand (Show more). */
export function useCardSearch(query: string, order?: string) {
  const [debounced, setDebounced] = useState(query);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);

  return useInfiniteQuery({
    queryKey: ["search", debounced, order],
    enabled: debounced.length > 0,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => searchCards(debounced, { order, page: pageParam, signal }),
    getNextPageParam: (last) => last.next,
    staleTime: 5 * 60_000,
  });
}
