// Public actions of the collection feature, used by Search and the card page.
import { toast } from "../../components/feedback/Toast";
import type { Card } from "../../services/scryfall";
import { requireAccount } from "../auth/AccountNeeded";

// shortcut: collection and wishlist storage arrive in step 5; until then signed-in players only get a notice.
const notYet = () => toast({ label: "Saving cards arrives in the next update", icon: "alert" });

export function addToWishlist(_card: Card) {
  requireAccount(notYet);
}

export function addToCollection(_card: Card) {
  requireAccount(notYet);
}
