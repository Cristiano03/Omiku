// Omiku backend = Supabase. The only file that talks to Supabase auth (ARCHITECTURE › services).
// The publishable key is meant to ship in the site: the real protection is the database RLS rules.
import { createClient, type Session } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = createClient(url || "http://missing-config.invalid", key || "x", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export type { Session };

/** Supabase auth error → one short sentence for the user (TONE-OF-VOICE: plain, no blame). */
export function authMessage(e: { message?: string; code?: string } | null | undefined): string {
  const msg = e?.message ?? "";
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/already registered|already exists/i.test(msg)) return "This email already has an account. Log in instead.";
  if (/email not confirmed/i.test(msg)) return "Confirm your email first: check your inbox.";
  if (/password/i.test(msg)) return "Use at least 8 characters.";
  if (/rate limit|too many/i.test(msg)) return "Too many tries. Wait a minute and try again.";
  if (/fetch|network|load failed/i.test(msg))
    return navigator.onLine ? "Can't reach Omiku right now. Try again in a minute." : "No connection. Try again when you're online.";
  return "Something went wrong. Try again.";
}
