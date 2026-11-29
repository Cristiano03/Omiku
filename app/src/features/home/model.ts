// Home numbers from the collection (pure: model.test.ts).
import type { ManaColor } from "../../components/mana/ManaSymbol";
import type { CopyGroup } from "../../services/omiku/collection";

export const IDENTITY: ManaColor[] = ["W", "U", "B", "R", "G", "C"];

/** Copies per colour of identity (a multicolour card counts in each), with their share of all copies. */
export function colorIdentity(groups: CopyGroup[]) {
  const total = groups.reduce((n, g) => n + g.qty, 0);
  return IDENTITY.map((color) => {
    const count = groups.filter((g) => (color === "C" ? g.colors.length === 0 : g.colors.includes(color))).reduce((n, g) => n + g.qty, 0);
    return { color, count, share: total ? count / total : 0 };
  });
}

/** Featured: the three most valuable different cards you own. */
export function featured(groups: CopyGroup[], n = 3) {
  const best = new Map<string, CopyGroup>();
  for (const g of groups) if ((g.priceEur ?? 0) > (best.get(g.name)?.priceEur ?? -1)) best.set(g.name, g);
  return [...best.values()].filter((g) => g.image).sort((a, b) => (b.priceEur ?? 0) - (a.priceEur ?? 0)).slice(0, n);
}

/** Newest copies first. */
export const recentlyAdded = (groups: CopyGroup[], n = 3) => [...groups].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, n);

/** "added today", "yesterday", or the date. */
export function addedWhen(iso: string, now = new Date()) {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(new Date(iso))) / 86_400_000);
  if (days <= 0) return "added today";
  if (days === 1) return "yesterday";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Latest price date across the collection ("Cardmarket prices · 8 Nov 2026"). */
export function pricesDate(groups: CopyGroup[]) {
  const latest = groups.reduce<string | null>((m, g) => (g.priceAt && (!m || g.priceAt > m) ? g.priceAt : m), null);
  return latest ? new Date(latest).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null;
}
