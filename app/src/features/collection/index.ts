// Public actions of the collection feature, used by Search, the card page and Home.
import { toast } from "../../components/feedback/Toast";
import { addWish, listWishlist, removeWish, setWishQuantity, type CopyGroup, type WishEntry } from "../../services/omiku/collection";
import type { Card } from "../../services/scryfall";
import { requireAccount } from "../auth/AccountNeeded";
import { save } from "./data";
import { setSheet } from "./sheetStore";

export { useCollection, useWishlist } from "./data";
export { CollectionSheets } from "./CollectionSheets";

/** Star: one more wanted copy, with Undo. */
export function addToWishlist(card: Card) {
  requireAccount(async () => {
    const ok = await save(() => addWish(card.id, card.oracleId));
    if (!ok) return;
    toast({
      label: "Added to wishlist",
      icon: "star",
      action: {
        label: "Undo",
        onPress: () =>
          void save(async () => {
            const wish = (await listWishlist()).find((w) => w.oracleId === card.oracleId);
            if (!wish) return;
            await (wish.qtyWanted > 1 ? setWishQuantity(wish.id, wish.qtyWanted - 1) : removeWish(wish.id));
          }),
      },
    });
  });
}

/** + / Add to collection / Add a copy: opens ⧉ Add copy. */
export function addToCollection(card: Card) {
  requireAccount(() => setSheet({ kind: "add", card }));
}

export const editCopies = (group: CopyGroup) => setSheet({ kind: "edit", group });
export const editWish = (entry: WishEntry) => setSheet({ kind: "wish", entry });
