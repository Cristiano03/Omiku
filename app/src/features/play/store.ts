// The game in progress, saved after every action so a refresh or a closed tab never loses it (ARCHITECTURE › Navigation).
// shortcut: kept in localStorage (small, synchronous); move to Dexie with the other offline data if games grow (history, sync).
import { useSyncExternalStore } from "react";
import type { ManaColor } from "../../components/mana/ManaSymbol";
import { imageSize } from "../../services/omiku/decks";
import type { Card } from "../../services/scryfall";
import { gameReducer, type Action, type Commander, type Game } from "./gameReducer";

const KEY = "omiku.game";
const listeners = new Set<() => void>();
let game: Game | null = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Game | null;
  } catch {
    return null;
  }
})();

function set(next: Game | null) {
  game = next;
  if (next) localStorage.setItem(KEY, JSON.stringify(next));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export const dispatch = (a: Action) => {
  if (a.type === "NEW_GAME" || game) set(gameReducer(game as Game, a));
};
export const clearGame = () => set(null);
export const getGame = () => game;
export const useGame = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => game,
  );
/** A game that isn't over yet: Home and Play offer "Resume game". */
export const inProgress = (g: Game | null) => !!g && g.phase !== "over";

/** A Scryfall card as a seat's commander (art crop for the Player Card). */
export const commanderOf = (c: Card): Commander => ({ name: c.name, printingId: c.id, art: c.image ? imageSize(c.image.small, "art_crop") : null, colors: c.colors });
/** A deck's commander from the deck list. */
export const commanderOfDeck = (d: { commanders: string; art: string | null; artPrintingId: string | null; colors: ManaColor[] }): Commander | undefined =>
  d.commanders ? { name: d.commanders, printingId: d.artPrintingId ?? "", art: d.art, colors: d.colors } : undefined;

/** Seat colours, in seat order (Figma: You blue, then gold, purple, red). */
export const SEAT_COLORS = ["blue", "gold", "purple", "red"] as const;
/** "Yuriko" from "Yuriko, the Tiger's Shadow". */
export const shortName = (name: string) => name.split(" // ")[0].split(",")[0];
