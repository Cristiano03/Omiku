// Import lines → Scryfall cards. Exact lookups in batches of 75, then one guess per unknown name.
import { getCollection, guessCard, searchCards, type Card, type Identifier } from "../../services/scryfall";
import type { Line } from "./parse";

export type Resolved = { line: Line; card: Card };
export type Issue =
  | { kind: "guess"; line: Line; card: Card } // "Sol Rnig" → did you mean Sol Ring?
  | { kind: "choose"; line: Line; cards: Card[] } // "Sakura Tribe" → 2 cards match
  | { kind: "missing"; line: Line }; // nothing found: find it by name

const front = (name: string) => name.split(" // ")[0].toLowerCase();
const idOf = (l: Line): Identifier => (l.scryfallId ? { id: l.scryfallId } : l.set && l.number ? { set: l.set, collector_number: l.number } : { name: l.name });

function matches(l: Line, c: Card): boolean {
  if (l.scryfallId) return c.id === l.scryfallId;
  if (l.set && l.number) return c.set === l.set && c.number === l.number;
  return front(c.name) === front(l.name);
}

/** Resolves every line. `onProgress` gets the share done (0…1) for long lists. */
export async function resolveLines(lines: Line[], onProgress?: (done: number) => void): Promise<{ ok: Resolved[]; issues: Issue[] }> {
  const ok: Resolved[] = [];
  const unknown: Line[] = [];
  for (let i = 0; i < lines.length; i += 75) {
    const batch = lines.slice(i, i + 75);
    const found = await getCollection(batch.map(idOf));
    for (const l of batch) {
      const c = found.find((x) => matches(l, x));
      if (c) ok.push({ line: l, card: c });
      else unknown.push(l);
    }
    onProgress?.(Math.min(1, (i + 75) / lines.length) * 0.7);
  }
  const issues: Issue[] = [];
  for (const [n, l] of unknown.entries()) {
    const issue = await check(l, ok);
    if (issue) issues.push(issue);
    onProgress?.(0.7 + (0.3 * (n + 1)) / unknown.length);
  }
  return { ok, issues };
}

/**
 * One unknown line: a set/number that didn't match falls back to the name; then a guess; then a name search
 * (also Italian names). Returns null when the line got resolved after all (added to `ok`).
 */
async function check(l: Line, ok: Resolved[]): Promise<Issue | null> {
  if (l.set || l.scryfallId) {
    const byName = (await getCollection([{ name: l.name }]))[0];
    if (byName) {
      ok.push({ line: l, card: byName });
      return null;
    }
  }
  const guess = await guessCard(l.name);
  if (guess) {
    if (front(guess.name) === front(l.name)) {
      ok.push({ line: l, card: guess });
      return null;
    }
    return { kind: "guess", line: l, card: guess };
  }
  const named = await searchCards(l.name);
  const distinct = [...new Map(named.cards.map((c) => [c.oracleId, c])).values()].slice(0, 6);
  if (distinct.length > 1) return { kind: "choose", line: l, cards: distinct };
  if (distinct.length === 1) return { kind: "guess", line: l, card: distinct[0] };
  const italian = await searchCards(`lang:it "${l.name.replace(/"/g, "")}"`);
  if (italian.cards[0]) return { kind: "guess", line: l, card: italian.cards[0] };
  return { kind: "missing", line: l };
}
