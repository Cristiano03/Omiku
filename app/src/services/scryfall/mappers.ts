// Scryfall JSON → Omiku domain types. Pure functions, tested with real fixtures (test/fixtures/scryfall).
import type { ManaColor } from "../../components/mana/ManaSymbol";
import type { ScryfallCard } from "./schemas";

export type Legality = "legal" | "not_legal" | "banned" | "restricted";

export type Card = {
  id: string; // this printing
  oracleId: string; // the card across all printings
  name: string;
  manaCost: string; // "{2}{U}" (front face for double-faced cards)
  manaValue: number;
  typeLine: string;
  oracleText: string; // faces joined by a blank line
  power?: string;
  toughness?: string;
  colors: ManaColor[]; // colour identity, W U B R G order; [] = colourless
  set: string; // "c18"
  setName: string;
  number: string;
  lang: string;
  rarity: string;
  artist: string;
  finishes: string[];
  image?: { small: string; normal: string };
  priceEur: number | null; // non-foil, or foil when the printing only exists in foil
  legalities: Record<string, Legality>;
  canBeCommander: boolean;
  rulingsUri: string;
};

const ORDER: ManaColor[] = ["W", "U", "B", "R", "G"];
const price = (v: string | null | undefined) => (v ? Number(v) : null);

export function toCard(c: ScryfallCard): Card {
  const front = c.card_faces?.[0];
  const faces = c.card_faces ?? [];
  const isCommander =
    (/\bLegendary\b/.test(c.type_line ?? "") && /\bCreature\b/.test(front?.type_line ?? c.type_line ?? "")) ||
    /can be your commander/i.test(c.oracle_text ?? faces.map((f) => f.oracle_text).join("\n"));
  return {
    id: c.id,
    oracleId: c.oracle_id ?? c.id,
    name: c.name,
    manaCost: c.mana_cost ?? front?.mana_cost ?? "",
    manaValue: c.cmc ?? 0,
    typeLine: c.type_line ?? front?.type_line ?? "",
    oracleText: c.oracle_text ?? faces.map((f) => f.oracle_text ?? "").join("\n\n"),
    power: c.power ?? front?.power,
    toughness: c.toughness ?? front?.toughness,
    colors: ORDER.filter((x) => c.color_identity.includes(x)),
    set: c.set,
    setName: c.set_name,
    number: c.collector_number,
    lang: c.lang,
    rarity: c.rarity,
    artist: c.artist ?? front?.artist ?? "",
    finishes: c.finishes,
    image: c.image_uris ?? front?.image_uris,
    priceEur: price(c.prices.eur) ?? (c.finishes.includes("nonfoil") ? null : price(c.prices.eur_foil)),
    legalities: c.legalities as Record<string, Legality>,
    canBeCommander: isCommander && c.legalities.commander === "legal",
    rulingsUri: c.rulings_uri,
  };
}

/** "Yuriko, the Tiger's Shadow" → title "Yuriko", subtitle "the Tiger's Shadow"; names without a comma keep the set as subtitle. */
export function splitName(card: Pick<Card, "name" | "setName">): { title: string; subtitle: string } {
  const name = card.name.split(" // ")[0];
  const i = name.indexOf(", ");
  return i > 0 ? { title: name.slice(0, i), subtitle: name.slice(i + 2) } : { title: name, subtitle: card.setName };
}

const LANG: Record<string, string> = { en: "EN", it: "IT", fr: "FR", de: "DE", es: "ES", pt: "PT", ja: "JA", ko: "KO", ru: "RU", zhs: "ZHS", zht: "ZHT" };
/** Print Row meta: "C18 · #052 · EN · Non-foil". */
export function printMeta(card: Card): string {
  const finish = card.finishes.includes("nonfoil") ? "Non-foil" : card.finishes.includes("etched") ? "Etched" : "Foil";
  return [card.set.toUpperCase(), `#${card.number}`, LANG[card.lang] ?? card.lang.toUpperCase(), finish].join(" · ");
}

/** Short type for result rows: "Commander" for cards that can lead a deck, else the main type ("Creature"). */
export function mainType(card: Card): string {
  if (card.canBeCommander) return "Commander";
  const types = card.typeLine.split(" — ")[0].split(" // ")[0];
  return types.replace(/\b(Legendary|Basic|Snow|World|Tribal|Kindred)\s/g, "").trim();
}
