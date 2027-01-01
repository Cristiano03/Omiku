import { useQuery } from "@tanstack/react-query";
import { ArtCredits } from "../../components/ui/Small";
import { getCollection } from "../../services/scryfall";

/** Who drew each printing, by printing id: artists come from Scryfall, never hard-coded. */
export function useArtists(printingIds: (string | null)[]) {
  const ids = [...new Set(printingIds.filter((x): x is string => !!x))].slice(0, 75);
  const cards = useQuery({
    queryKey: ["artists", ids],
    queryFn: ({ signal }) => getCollection(ids.map((id) => ({ id })), signal),
    enabled: ids.length > 0,
    staleTime: Infinity,
  });
  const byId = new Map((cards.data ?? []).map((c) => [c.id, c]));
  return ids.flatMap((id) => {
    const c = byId.get(id);
    return c?.artist ? [{ id, artist: c.artist, card: c.name.split(" // ")[0] }] : [];
  });
}

/** Art Credits for the commander art shown in deck boxes. */
export const ArtistCredits = ({ printingIds }: { printingIds: (string | null)[] }) => <ArtCredits credits={useArtists(printingIds)} />;
