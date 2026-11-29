// Deck Insights, computed from the decklist alone (pure functions: deckStats.test.ts).
// shortcut: roles and colour sources read the card text with simple patterns, not Scryfall's tags; good enough for a guide, upgrade if players report wrong counts.
import type { ManaColor } from "../../components/mana/ManaSymbol";
import type { DeckCard } from "../../services/omiku/decks";

const COLOR_NAME: Record<ManaColor, string> = { W: "White", U: "Blue", B: "Black", R: "Red", G: "Green", C: "Colorless" };
export const colorNames = (c: ManaColor[]) => (c.length ? c.map((x) => COLOR_NAME[x]).join("–") : "Colorless");

const qty = (rows: DeckCard[]) => rows.reduce((n, r) => n + r.qty, 0);
const isLand = (r: { typeLine: string }) => /\bLand\b/.test(r.typeLine.split(" // ")[0]);

/** Spells by mana value 0…6 and 7+, and their average. */
export function manaCurve(rows: DeckCard[]) {
  const spells = rows.filter((r) => !isLand(r));
  const bars = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const r of spells) bars[Math.min(7, Math.floor(r.manaValue))] += r.qty;
  const n = qty(spells);
  return { bars, average: n ? spells.reduce((s, r) => s + r.manaValue * r.qty, 0) / n : 0 };
}

const COLORS: ManaColor[] = ["W", "U", "B", "R", "G"];
const BASIC: Record<string, ManaColor> = { Plains: "W", Island: "U", Swamp: "B", Mountain: "R", Forest: "G" };

/** Colours a land or mana rock makes (empty for other cards). */
export function producedColors(r: { typeLine: string; oracleText: string }): ManaColor[] {
  const out = new Set<ManaColor>();
  for (const [type, c] of Object.entries(BASIC)) if (new RegExp(`\\b${type}\\b`).test(r.typeLine)) out.add(c);
  for (const m of r.oracleText.matchAll(/Add ([^.]*)/g)) {
    if (/any color|any one color|mana of any/i.test(m[1])) COLORS.forEach((c) => out.add(c));
    for (const [, c] of m[1].matchAll(/\{([WUBRG])\}/g)) out.add(c as ManaColor);
  }
  return [...out];
}

/** Share of coloured mana symbols in spells (costs) vs share of colour sources (lands and rocks), per deck colour. */
export function colorBalance(rows: DeckCard[], deckColors: ManaColor[]) {
  const costs = new Map<ManaColor, number>(), sources = new Map<ManaColor, number>();
  for (const r of rows) {
    if (!isLand(r)) for (const [, s] of r.manaCost.matchAll(/\{([^}]+)\}/g)) for (const c of s.split("/")) if (deckColors.includes(c as ManaColor)) costs.set(c as ManaColor, (costs.get(c as ManaColor) ?? 0) + r.qty);
    if (isLand(r) || /Artifact/.test(r.typeLine)) for (const c of producedColors(r)) if (deckColors.includes(c)) sources.set(c, (sources.get(c) ?? 0) + r.qty);
  }
  const total = (m: Map<ManaColor, number>) => [...m.values()].reduce((a, b) => a + b, 0) || 1;
  const list = deckColors.map((c) => ({ color: c, costs: (costs.get(c) ?? 0) / total(costs), sources: (sources.get(c) ?? 0) / total(sources) }));
  // A tip only when they drift apart (Figma note): more than 15 points.
  const off = list.find((x) => x.costs - x.sources > 0.15);
  return { list, off: off?.color ?? null };
}

// Typical Commander deck (Figma "vs. a typical Commander deck").
export const ROLE_TARGETS = { ramp: 10, draw: 10, interaction: 8, wipes: 2, lands: 36 } as const;
export type Role = keyof typeof ROLE_TARGETS;

/** Roles a card plays. A card can have several. */
export function rolesOf(r: { typeLine: string; oracleText: string }): Role[] {
  const t = r.oracleText;
  const out: Role[] = [];
  if (isLand(r)) return ["lands"];
  if (/\bAdd (?:\{|one mana|\w+ mana)|search your library for (?:a|up to \w+) (?:basic )?lands? cards?[^.]*onto the battlefield|search your library for [^.]*land[^.]*put (?:it|them) onto the battlefield/i.test(t)) out.push("ramp");
  if (/\bdraws? (?:a|two|three|four|X|that many|cards?)\b|draw cards? equal/i.test(t)) out.push("draw");
  if (/(?:destroy|exile) all |each (?:creature|other creature|nonland permanent)[^.]*(?:destroy|sacrifice|gets -)|all creatures get -|deals? \d+ damage to each creature/i.test(t)) out.push("wipes");
  else if (/(?:destroy|exile) target|counter target|return target [^.]*to (?:its|their) owner's hand|deals? \d+ damage to (?:target|any target)|target [^.]* gets -\d/i.test(t)) out.push("interaction");
  return out;
}

export function roleCounts(rows: DeckCard[]): Record<Role, number> {
  const counts: Record<Role, number> = { ramp: 0, draw: 0, interaction: 0, wipes: 0, lands: 0 };
  for (const r of rows) if (!r.commander) for (const role of rolesOf(r)) counts[role] += r.qty;
  return counts;
}

export const BRACKET_NAMES = ["", "Exhibition", "Core", "Upgraded", "Optimized", "cEDH"] as const;

/**
 * Estimated bracket from the official rules we can check: Game Changers (Scryfall list), mass land denial, extra turns.
 * shortcut: two-card combos aren't checked yet (Commander Spellbook needs the maintainers' OK first, DATA-SOURCES).
 */
export function estimateBracket(rows: DeckCard[], gameChangers: Set<string>) {
  const gc = rows.filter((r) => gameChangers.has(r.name)).map((r) => r.name);
  const mld = rows.filter((r) => /destroy all lands|each player sacrifices (?:all|\w+) lands|destroy all nonbasic lands/i.test(r.oracleText)).map((r) => r.name);
  const turns = rows.filter((r) => /takes? an extra turn/i.test(r.oracleText)).map((r) => r.name);
  const bracket = mld.length || gc.length > 3 ? 4 : gc.length || turns.length > 1 ? 3 : 2;
  // The lowest bracket a player can declare: Game Changers rule out 1 and 2, more than three rule out 3.
  const minimum = mld.length || gc.length > 3 ? 4 : gc.length ? 3 : 1;
  return { bracket, minimum, gameChangers: gc, landDenial: mld, extraTurns: turns };
}

/** Cards the deck still needs: physical decks count reserved copies, the others count copies you own. */
export const missingCards = (deck: { physical: boolean; rows: DeckCard[] }) =>
  deck.rows.map((r) => ({ row: r, n: r.qty - (deck.physical ? r.inDeck : r.owned) })).filter((x) => x.n > 0);

type Owned = { itemId: number; oracleId: string; name: string; typeLine: string; oracleText: string; manaValue: number; colors: ManaColor[]; free: number };
const mainType = (t: string) => ["Creature", "Planeswalker", "Instant", "Sorcery", "Artifact", "Enchantment", "Land", "Battle"].find((x) => t.split(" // ")[0].includes(x));

/**
 * Swaps: for each missing card, a free card you own that does the same job (same main type, a shared role
 * when the missing card has one, mana value within 1, in the deck's colours, not already in the deck).
 * Each owned card is used once. Lands are never swapped.
 */
export function findSwaps<O extends Owned>(missing: DeckCard[], owned: O[], deck: { colors: ManaColor[]; rows: DeckCard[] }) {
  const inDeck = new Set(deck.rows.map((r) => r.oracleId));
  const pool = [...new Map(owned.filter((o) => o.free > 0 && !inDeck.has(o.oracleId) && o.colors.every((c) => deck.colors.includes(c))).map((o) => [o.oracleId, o])).values()];
  const used = new Set<string>();
  const swaps: { missing: DeckCard; owned: O }[] = [];
  for (const m of missing) {
    if (m.commander || isLand(m)) continue;
    const type = mainType(m.typeLine);
    const roles = rolesOf(m);
    const best = pool
      .filter((o) => !used.has(o.oracleId) && mainType(o.typeLine) === type && Math.abs(o.manaValue - m.manaValue) <= 1)
      .filter((o) => !roles.length || rolesOf(o).some((r) => roles.includes(r)))
      .sort((a, b) => Math.abs(a.manaValue - m.manaValue) - Math.abs(b.manaValue - m.manaValue) || a.name.localeCompare(b.name))[0];
    if (best) {
      used.add(best.oracleId);
      swaps.push({ missing: m, owned: best });
    }
  }
  return swaps;
}
