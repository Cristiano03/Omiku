import type { DeckCard } from "../../services/omiku/decks";

// Sections of the decklist, in Figma order. A card goes in the first type its type line has.
const TYPES = [
  ["Creature", "Creatures"],
  ["Planeswalker", "Planeswalkers"],
  ["Battle", "Battles"],
  ["Instant", "Instants"],
  ["Sorcery", "Sorceries"],
  ["Artifact", "Artifacts"],
  ["Enchantment", "Enchantments"],
  ["Land", "Lands"],
] as const;
export const typeOf = (r: DeckCard) => TYPES.find(([t]) => r.typeLine.split(" // ")[0].includes(t))?.[1] ?? "Other";

/** Non-commander cards by type section (Figma order), each sorted by mana value then name. Empty sections are left out. */
export function groupByType(rows: DeckCard[]) {
  return [...TYPES.map(([, label]): string => label), "Other"]
    .map((label) => ({ label, rows: rows.filter((r) => !r.commander && typeOf(r) === label).sort((a, b) => a.manaValue - b.manaValue || a.name.localeCompare(b.name)) }))
    .filter((g) => g.rows.length);
}

export const countCards = (rows: DeckCard[]) => rows.reduce((n, r) => n + r.qty, 0);
