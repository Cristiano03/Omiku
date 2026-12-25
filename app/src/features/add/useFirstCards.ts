import { useNavigate } from "react-router";
import { DESKTOP, useWide } from "../../lib/useWide";
import { requireAccount } from "../auth/AccountNeeded";

/** Text and buttons of an empty collection: Scan first, except on desktop where there is no Scan. */
export function useFirstCards() {
  const navigate = useNavigate();
  const desktop = useWide(DESKTOP);
  const importList = { label: "Import list", icon: "swap" as const, onPress: () => requireAccount(() => navigate("/import")) };
  return desktop
    ? {
        text: "Import a list from Moxfield or a CSV file, or search cards by name.",
        primary: importList,
        secondary: { label: "Search cards", icon: "search" as const, onPress: () => navigate("/search") },
      }
    : {
        text: "Scan cards one at a time, or import a list from Moxfield or a CSV file.",
        primary: { label: "Scan a card", icon: "scan" as const, onPress: () => navigate("/scan") },
        secondary: importList,
      };
}
