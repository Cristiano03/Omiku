import type { ManaColor } from "../components/mana/ManaSymbol";

export const WUBRG: ManaColor[] = ["W", "U", "B", "R", "G"];
/** Colours in the order players expect, whatever order they were stored in. */
export const sortColors = (ci: string[] | null | undefined) => WUBRG.filter((c) => ci?.includes(c));
