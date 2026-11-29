// OCR text → a Scryfall card and its printing.
import { getPrints, guessCard, searchCards, type Card } from "../../services/scryfall";
import { cleanOcrName, nameCertain, nameSimilarity, parseFooter, pickPrinting } from "./recognize";

export type Match = { card: Card; certain: boolean; read: string };

/** Name (English, else Italian printed name), then the printing from the bottom line. Null = not recognized. */
export async function matchScan(r: { nameText: string; nameConf: number; footerText: string }): Promise<Match | null | "unreadable"> {
  const read = cleanOcrName(r.nameText);
  if (read.replace(/[^A-Za-zÀ-ÿ]/g, "").length < 3) return "unreadable";
  let card = await guessCard(read);
  if (!card) card = (await searchCards(`lang:it "${read.replace(/"/g, "")}"`)).cards[0] ?? null;
  if (!card) return null;
  const footer = parseFooter(r.footerText);
  const prints = await getPrints(card).catch(() => [card]);
  const { printing, certain } = pickPrinting(prints.length ? prints : [card], footer);
  return { card: printing, certain: certain && nameCertain(nameSimilarity(read, card.name), r.nameConf), read };
}
