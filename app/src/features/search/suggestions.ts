// "Try" chips on Search (Figma 04 · Search). The label goes in the field; the Scryfall query runs behind it.
export const SUGGESTIONS = [
  { label: "Blue-Black commanders", q: "is:commander id=ub" },
  { label: "Ninja", q: "t:ninja" },
  { label: "Removal", q: "otag:removal" },
  { label: "Card draw", q: "otag:card-draw" },
  { label: "Lands", q: "t:land -t:basic" },
  { label: "New releases", q: "game:paper", order: "released" },
] as const;

/** Text typed by the player → the Scryfall query (a suggestion label maps to its query). */
export function toQuery(text: string): { q: string; order?: string } {
  const s = SUGGESTIONS.find((x) => x.label.toLowerCase() === text.trim().toLowerCase());
  return s ? { q: s.q, order: "order" in s ? s.order : undefined } : { q: text };
}
