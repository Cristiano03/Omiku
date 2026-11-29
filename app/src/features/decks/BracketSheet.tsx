import { useState } from "react";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import type { estimateBracket } from "./deckStats";
import styles from "./BracketSheet.module.css";

type Estimate = ReturnType<typeof estimateBracket>;

/** Why the minimum is what it is (Figma: "Minimum 3: this deck has 2 Game Changers (…)"). */
export function bracketReason(e: Estimate) {
  if (e.landDenial.length) return `Minimum 4: mass land denial (${e.landDenial.join(", ")}).`;
  const n = e.gameChangers.length;
  if (n > 3) return `Minimum 4: this deck has ${n} Game Changers.`;
  if (n) return `Minimum 3: this deck has ${n} Game ${n === 1 ? "Changer" : "Changers"} (${e.gameChangers.join(", ")}). Declare 4 or 5 if you play it harder.`;
  return "No Game Changers: any bracket fits. Declare how strong it plays at the table.";
}

/** ⧉ Declare bracket: 1–5, brackets below the minimum disabled. Opened with the declared value (or the estimate). */
export function BracketSheet(p: { open: boolean; onClose: () => void; estimate: Estimate; declared: number | null; media?: React.ReactNode; onSave: (b: number) => void; busy?: boolean }) {
  const [value, setValue] = useState(Math.max(p.declared ?? p.estimate.bracket, p.estimate.minimum));
  return (
    <Sheet open={p.open} onClose={p.onClose} closeButton title="Bracket" subtitle={`Estimated ${p.estimate.bracket} from your cards`} media={p.media}>
      <div className={styles.body}>
        <h3 className="t-subtitle-m">Declare how you play it</h3>
        <div className={styles.options} role="radiogroup" aria-label="Bracket">
          {[1, 2, 3, 4, 5].map((b) => (
            <button
              key={b}
              type="button"
              role="radio"
              aria-checked={b === value}
              disabled={b < p.estimate.minimum}
              className={`${styles.option} t-body-m`}
              onClick={() => setValue(b)}
            >
              {b}
            </button>
          ))}
        </div>
        <p className={`${styles.muted} t-caption`}>{bracketReason(p.estimate)}</p>
        <Button state={p.busy ? "loading" : "default"} onPress={() => p.onSave(value)}>
          Save
        </Button>
      </div>
    </Sheet>
  );
}
