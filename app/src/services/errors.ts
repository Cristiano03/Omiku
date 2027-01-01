// One error type for everything that leaves the device (ARCHITECTURE › 4.4). Search the code for a code to find where it is thrown.
export type ErrorSource = "SCRYFALL" | "OMIKU" | "APP";

const messages: Record<string, string> = {
  OFFLINE: "You're offline. Connect and try again.",
  TIMEOUT: "This is taking too long. Try again.",
  RATE_LIMIT: "Too many searches at once. Wait a moment and try again.",
  NOT_FOUND: "We couldn't find this card.",
  BAD_SHAPE: "The card data looks wrong. Try again later.",
  SERVER: "Card data isn't available right now. Try again in a minute.",
  SIGNED_OUT: "Log in again to see your cards.",
  IN_DECK: "Some of these copies are in a deck. Take them out of the deck first.",
  SAVE_FAILED: "Couldn't save. Try again.",
  NOT_ACCEPTING: "This player isn't accepting friend requests.",
  CARDS_GONE: "Some cards have changed or left the collection. Cancel this exchange and make a new one.",
  NOT_NOW: "This exchange has changed. Go back and open it again.",
  GAME_CLOSED: "This game can no longer be joined. Games stay open for 7 days.",
  SEAT_TAKEN: "Someone already took that seat.",
};

export class AppError extends Error {
  readonly source: ErrorSource;
  readonly code: string;
  readonly status?: number;
  readonly userMessage: string;

  constructor(source: ErrorSource, kind: keyof typeof messages, opts: { status?: number; url?: string; cause?: unknown } = {}) {
    super(`${source}_${kind}${opts.url ? ` ${opts.url}` : ""}`, { cause: opts.cause });
    this.source = source;
    this.code = `${source}_${kind}`;
    this.status = opts.status;
    this.userMessage = messages[kind];
  }
}

export const userMessage = (e: unknown) => (e instanceof AppError ? e.userMessage : "Something went wrong. Try again.");
