// Collection and wishlist data for every screen: queries, saves and the offline copy.
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "../../app/queryClient";
import { toast } from "../../components/feedback/Toast";
import { withSnapshot } from "../../data/db";
import { AppError, userMessage } from "../../services/errors";
import { listCollection, listWishlist } from "../../services/omiku/collection";
import { accountId, useAccount } from "../auth/account";

export function useCollection() {
  const account = useAccount();
  const uid = account.status === "account" ? account.session.user.id : null;
  return useQuery({
    queryKey: ["collection", uid],
    queryFn: () => withSnapshot(`${uid}:collection`, listCollection),
    enabled: !!uid,
    staleTime: 60_000,
  });
}

export function useWishlist() {
  const account = useAccount();
  const uid = account.status === "account" ? account.session.user.id : null;
  return useQuery({
    queryKey: ["wishlist", uid],
    queryFn: () => withSnapshot(`${uid}:wishlist`, listWishlist),
    enabled: !!uid,
    staleTime: 60_000,
  });
}

/**
 * Runs a save. Offline: says so and does nothing (the lists are read-only offline). Errors become a toast.
 * Afterwards both lists are read again. Returns false when the save failed.
 */
export async function save(run: () => Promise<unknown>): Promise<boolean> {
  if (!navigator.onLine) {
    toast({ label: "You're offline. Connect to save changes.", icon: "alert" });
    return false;
  }
  try {
    await run();
    return true;
  } catch (e) {
    if (!(e instanceof AppError)) console.error(e);
    toast({ label: userMessage(e), icon: "alert" });
    return false;
  } finally {
    const uid = accountId();
    await Promise.all([queryClient.invalidateQueries({ queryKey: ["collection", uid] }), queryClient.invalidateQueries({ queryKey: ["wishlist", uid] })]);
  }
}
