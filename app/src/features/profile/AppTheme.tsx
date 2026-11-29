import { useAppTheme } from "./data";

/** Applies the player's theme to the whole app (mounted once at the root). */
export function AppTheme() {
  useAppTheme();
  return null;
}
