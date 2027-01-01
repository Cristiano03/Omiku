// Omiku backend = Supabase. The only file that talks to Supabase auth (ARCHITECTURE › services).
// The publishable key is meant to ship in the site: the real protection is the database RLS rules.
import { createClient, type Session } from "@supabase/supabase-js";
import { AppError } from "../errors";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = createClient(url || "http://missing-config.invalid", key || "x", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export type { Session };

type DbError = { message?: string; code?: string };
export type Fail = (e: DbError) => never;

const PAGE = 1000; // Supabase returns at most this many rows per request, without saying it cut the rest

/**
 * Database calls with named errors. The functions raise PTnnn codes (nnn = HTTP status); `codes` adds what
 * a code means for one service ({ "42501": "NOT_ACCEPTING" }).
 */
export function backend(codes: Record<string, string> = {}) {
  const fail: Fail = (cause) => {
    const code = cause.code ?? "", message = cause.message ?? "";
    if (/fetch|network|load failed/i.test(message)) throw new AppError("OMIKU", navigator.onLine ? "SERVER" : "OFFLINE", { cause });
    if (codes[code]) throw new AppError("OMIKU", codes[code], { cause });
    if (code === "PT409") throw new AppError("OMIKU", "IN_DECK", { status: 409, cause });
    if (code === "PT404") throw new AppError("OMIKU", "NOT_FOUND", { status: 404, cause });
    if (code === "PT429") throw new AppError("OMIKU", "RATE_LIMIT", { status: 429, cause });
    if (/JWT|PGRST30/.test(code + message)) throw new AppError("OMIKU", "SIGNED_OUT", { status: 401, cause });
    throw new AppError("OMIKU", "SAVE_FAILED", { cause });
  };
  async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) fail(error);
    return data as T;
  }
  /** Every row of a query that can have more than one page. The query needs a fixed order. */
  async function all(page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: DbError | null }>): Promise<unknown[]> {
    const rows: unknown[] = [];
    for (;;) {
      const { data, error } = await page(rows.length, rows.length + PAGE - 1);
      if (error) fail(error);
      rows.push(...(data ?? []));
      if ((data?.length ?? 0) < PAGE) return rows;
    }
  }
  return { fail, rpc, all };
}

/** Supabase auth error → one short sentence for the user (TONE-OF-VOICE: plain, no blame). */
export function authMessage(e: { message?: string; code?: string } | null | undefined): string {
  const msg = e?.message ?? "";
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/already registered|already exists/i.test(msg)) return "This email already has an account. Log in instead.";
  if (/email not confirmed/i.test(msg)) return "Confirm your email first: check your inbox.";
  if (/different from the old/i.test(msg)) return "Choose a password different from the old one.";
  if (/password/i.test(msg)) return "Use at least 8 characters.";
  if (/rate limit|too many/i.test(msg)) return "Too many tries. Wait a minute and try again.";
  if (/fetch|network|load failed/i.test(msg))
    return navigator.onLine ? "Can't reach Omiku right now. Try again in a minute." : "No connection. Try again when you're online.";
  return "Something went wrong. Try again.";
}
