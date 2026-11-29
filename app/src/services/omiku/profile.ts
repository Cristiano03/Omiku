// The player's own profile (table profiles: supabase/aggiorna-omiku-profili.sql). One row per account.
import { z } from "zod";
import type { ManaColor } from "../../components/mana/ManaSymbol";
import { AppError } from "../errors";
import { ensureInCatalog } from "./collection";
import { supabase } from "./client";

export const THEMES = ["white", "blue", "black", "red", "green"] as const;
export type Theme = (typeof THEMES)[number];
export type Privacy = "public" | "friends" | "only_me";
export type FriendRequests = "anyone" | "friends_of_friends" | "nobody";

export type Profile = {
  displayName: string;
  username: string | null;
  bio: string | null;
  colors: ManaColor[];
  cardColor: Theme | null;
  petPrintingId: string | null;
  petNote: string | null;
  spotlight: number[];
  privacy: Privacy;
  friendRequests: FriendRequests;
};

const row = z.object({
  display_name: z.string(),
  username: z.string().nullable(),
  bio: z.string().nullable(),
  color_identity: z.array(z.enum(["W", "U", "B", "R", "G"])),
  card_color: z.enum(THEMES).nullable(),
  pet_printing_id: z.string().nullable(),
  pet_note: z.string().nullable(),
  spotlight: z.array(z.number()),
  privacy: z.enum(["public", "friends", "only_me"]),
  friend_requests: z.enum(["anyone", "friends_of_friends", "nobody"]),
});

function fail(e: { message?: string; code?: string }): never {
  if (/fetch|network|load failed/i.test(e.message ?? "")) throw new AppError("OMIKU", navigator.onLine ? "SERVER" : "OFFLINE", { cause: e });
  throw new AppError("OMIKU", "SAVE_FAILED", { cause: e });
}

/** A first guess for someone without a profile yet: the part of the email before @. */
const defaults = (email: string): Profile => ({
  displayName: email.split("@")[0].slice(0, 40),
  username: null,
  bio: null,
  colors: [],
  cardColor: null,
  petPrintingId: null,
  petNote: null,
  spotlight: [],
  privacy: "friends",
  friendRequests: "anyone",
});

export async function getProfile(uid: string, email: string): Promise<Profile> {
  const res = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  // 42P01 / PGRST205: the table isn't there yet (migration not applied): show the defaults.
  if (res.error && /42P01|PGRST205/.test(res.error.code ?? "")) return defaults(email);
  if (res.error) fail(res.error);
  if (!res.data) return defaults(email);
  const r = row.parse(res.data);
  return {
    displayName: r.display_name,
    username: r.username,
    bio: r.bio,
    colors: r.color_identity,
    cardColor: r.card_color,
    petPrintingId: r.pet_printing_id,
    petNote: r.pet_note,
    spotlight: r.spotlight,
    privacy: r.privacy,
    friendRequests: r.friend_requests,
  };
}

/** Thrown when someone else already has that username. */
export class UsernameTaken extends Error {}

export async function saveProfile(uid: string, p: Profile) {
  if (p.petPrintingId) await ensureInCatalog(p.petPrintingId);
  const res = await supabase.from("profiles").upsert({
    id: uid,
    display_name: p.displayName.trim().slice(0, 40),
    username: p.username?.trim().toLowerCase() || null,
    bio: p.bio?.trim() || null,
    color_identity: p.colors.filter((c) => c !== "C"),
    card_color: p.cardColor,
    pet_printing_id: p.petPrintingId,
    pet_note: p.petNote?.trim() || null,
    spotlight: p.spotlight.slice(0, 3),
    privacy: p.privacy,
    friend_requests: p.friendRequests,
    updated_at: new Date().toISOString(),
  });
  if (res.error?.code === "23505") throw new UsernameTaken();
  if (res.error) fail(res.error);
}

export const USERNAME = /^[a-z0-9_.]{3,20}$/;
