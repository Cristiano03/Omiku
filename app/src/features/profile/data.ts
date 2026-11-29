import { useQuery } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { queryClient } from "../../app/queryClient";
import { getProfile, saveProfile, type Profile } from "../../services/omiku/profile";
import { accountId, useAccount } from "../auth/account";

export function useProfile() {
  const a = useAccount();
  const uid = a.status === "account" ? a.session.user.id : null;
  const email = a.status === "account" ? (a.session.user.email ?? "") : "";
  return useQuery({ queryKey: ["profile", uid], queryFn: () => getProfile(uid!, email), enabled: !!uid, staleTime: 5 * 60_000 });
}

export async function updateProfile(p: Profile) {
  const uid = accountId();
  if (!uid) return;
  await saveProfile(uid, p);
  queryClient.setQueryData(["profile", uid], p);
}

// Device preferences (Settings › App and Sound). They stay on this device.
export type Prefs = { theme: "profile" | "neutral"; sounds: boolean; music: boolean; haptics: boolean };
const KEY = "omiku.prefs";
const DEFAULTS: Prefs = { theme: "profile", sounds: true, music: true, haptics: true };
let prefs: Prefs = (() => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
})();
const listeners = new Set<() => void>();
export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch };
  localStorage.setItem(KEY, JSON.stringify(prefs));
  listeners.forEach((l) => l());
}
export const usePrefs = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => prefs,
  );

/** The app follows the player's card colour (HANDOFF › Theme is personal), unless they chose Neutral. */
export function useAppTheme() {
  const profile = useProfile();
  const { theme } = usePrefs();
  const color = theme === "profile" ? profile.data?.cardColor : null;
  useEffect(() => {
    if (color) document.documentElement.dataset.theme = color;
    else delete document.documentElement.dataset.theme;
  }, [color]);
}
