// Scryfall asks for a User-Agent and Accept header and ≤ 10 requests/s (https://scryfall.com/docs/api).
import type { ZodType } from "zod";
import { fetchJson } from "../http/fetchJson";

export const BASE = "https://api.scryfall.com";
const GAP_MS = 100;
let last = 0;

/** Every Scryfall call goes through here: requests are spaced at least 100 ms apart. */
export async function scryfall<T>(pathOrUrl: string, schema: ZodType<T>, signal?: AbortSignal, body?: unknown): Promise<T> {
  const wait = Math.max(0, last + GAP_MS - Date.now());
  last = Date.now() + wait;
  if (wait) await new Promise((r) => setTimeout(r, wait));
  const url = pathOrUrl.startsWith("http") ? pathOrUrl : BASE + pathOrUrl;
  // Browsers don't let pages set User-Agent; Scryfall accepts the browser's own for client-side apps.
  return fetchJson(url, schema, { source: "SCRYFALL", headers: { Accept: "application/json" }, signal, body, idempotent: true });
}
