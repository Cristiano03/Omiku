import { useQuery } from "@tanstack/react-query";
import { ArtCredits } from "../../components/ui/Small";
import { getCollection } from "../../services/scryfall";

/** Art Credits for the commander art shown in deck boxes: artists come from Scryfall, never hard-coded. */
export function ArtistCredits({ printingIds }: { printingIds: (string | null)[] }) {
  const ids = [...new Set(printingIds.filter((x): x is string => !!x))].slice(0, 75);
  const cards = useQuery({
    queryKey: ["artists", ids],
    queryFn: ({ signal }) => getCollection(ids.map((id) => ({ id })), signal),
    enabled: ids.length > 0,
    staleTime: Infinity,
  });
  const byId = new Map((cards.data ?? []).map((c) => [c.id, c]));
  const credits = ids.flatMap((id) => {
    const c = byId.get(id);
    return c?.artist ? [{ artist: c.artist, card: c.name.split(" // ")[0] }] : [];
  });
  return <ArtCredits credits={credits} />;
}
