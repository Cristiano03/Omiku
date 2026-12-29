import { useSyncExternalStore } from "react";
import { clearSnapshots } from "../../data/db";
import { supabase, type Session } from "../../services/omiku/client";

/** "new" = first run (no account, never chose guest) · "loading" = reading the saved session. */
type AccountState =
  | { status: "loading" }
  | { status: "new" }
  | { status: "guest" }
  | { status: "account"; session: Session };

const GUEST_KEY = "omiku.guest";
let state: AccountState = { status: "loading" };
const listeners = new Set<() => void>();

function set(session: Session | null) {
  state = session ? { status: "account", session } : localStorage.getItem(GUEST_KEY) ? { status: "guest" } : { status: "new" };
  listeners.forEach((l) => l());
}

// Fires once with the saved session (INITIAL_SESSION), then on every sign-in / sign-out / refresh.
supabase.auth.onAuthStateChange((_event, session) => set(session));

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
export const useAccount = () => useSyncExternalStore(subscribe, () => state);
export const getAccount = () => state;
/** Signed-in player id, or null. */
export const accountId = () => (state.status === "account" ? state.session.user.id : null);

/** The same, for components: follows sign-in and sign-out. */
export const useAccountId = () => useSyncExternalStore(subscribe, accountId);

/** "Continue without an account": remembered, so the app opens on Home · Guest next time. */
export function continueAsGuest() {
  localStorage.setItem(GUEST_KEY, "1");
  set(null);
}

export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  // No session = the project asks to confirm the email first.
  return { needsConfirmation: !data.session };
}

export async function logIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** The link in the email signs the player in and opens the "new password" screen. */
export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/new-password` });
  if (error) throw error;
}

export async function setNewPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function logOut() {
  await supabase.auth.signOut();
  await clearSnapshots(); // the next player on this device must not see these cards
}
