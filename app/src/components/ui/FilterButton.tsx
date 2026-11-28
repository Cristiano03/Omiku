import { BadgeButton } from "./BadgeButton";

/** Opens Filters and sorting; the bubble shows how many filters are on. */
export function FilterButton({ count, onPress }: { count: number; onPress?: () => void }) {
  return <BadgeButton icon="filter" label="Filters" count={count} onPress={onPress} />;
}
