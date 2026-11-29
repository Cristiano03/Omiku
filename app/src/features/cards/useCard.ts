import { useQuery } from "@tanstack/react-query";
import { getCard, getPrints, getRulings, type Card } from "../../services/scryfall";

// Card data changes rarely; prices update once a day on Scryfall.
const HOUR = 60 * 60_000;

export const useCard = (id: string) =>
  useQuery({ queryKey: ["card", id], queryFn: ({ signal }) => getCard(id, signal), enabled: id !== "", staleTime: HOUR });

export const usePrints = (card: Card | undefined, enabled = true) =>
  useQuery({
    queryKey: ["prints", card?.oracleId],
    queryFn: ({ signal }) => getPrints(card!, signal),
    enabled: !!card && enabled,
    staleTime: HOUR,
  });

export const useRulings = (card: Card | undefined) =>
  useQuery({ queryKey: ["rulings", card?.oracleId], queryFn: ({ signal }) => getRulings(card!, signal), enabled: !!card, staleTime: 24 * HOUR });
