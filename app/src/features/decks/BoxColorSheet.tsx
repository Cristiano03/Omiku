import { useState, type CSSProperties, type ReactNode } from "react";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import { DECK_COLORS, type DeckColor } from "../../services/omiku/decks";
import styles from "./BoxColorSheet.module.css";

/** ⧉ Box color: eight deck colours (Color Swatch), the suggested one preselected. */
export function BoxColorSheet(p: {
  open: boolean;
  onClose: () => void;
  initial: DeckColor;
  subtitle: string;
  media?: ReactNode;
  action: string;
  busy?: boolean;
  onPick: (c: DeckColor) => void;
}) {
  const [color, setColor] = useState(p.initial);
  return (
    <Sheet open={p.open} onClose={p.onClose} closeButton title="Pick a box color" subtitle={p.subtitle} media={p.media}>
      <div className={styles.body}>
        <div className={styles.swatches} role="radiogroup" aria-label="Box color">
          {DECK_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === color}
              aria-label={c}
              className={styles.swatch}
              style={{ "--deck": `var(--deck-${c})` } as CSSProperties}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
        <Button state={p.busy ? "loading" : "default"} onPress={() => p.onPick(color)}>
          {p.action}
        </Button>
      </div>
    </Sheet>
  );
}
