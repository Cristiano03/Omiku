import { useState } from "react";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import { LongList } from "../../components/ui/LongList";
import { Spinner } from "../../components/ui/Spinner";
import type { Card } from "../../services/scryfall";
import { usePrints } from "../cards/useCard";
import { CardOption } from "../search/CardOption";
import { FindCard } from "../search/FindCardSheet";
import type { Issue } from "./resolve";
import styles from "./Import.module.css";

export type Fixing = { issue: Issue } | { printingOf: Card } | null;

/** ⧉ Did you mean, ⧉ Choose card, ⧉ Find card and ⧉ Choose printing, in one sheet. */
export function FixSheet({ fixing, onClose, onPick }: { fixing: Fixing; onClose: () => void; onPick: (card: Card) => void }) {
  const [finding, setFinding] = useState(false);
  const close = () => (setFinding(false), onClose());
  const pick = (c: Card) => (setFinding(false), onPick(c));
  const issue = fixing && "issue" in fixing ? fixing.issue : null;
  const find = finding || issue?.kind === "missing";
  const title = fixing && "printingOf" in fixing ? fixing.printingOf.name : find ? "Find a card" : `“${issue?.line.name ?? ""}”`;
  const subtitle = fixing && "printingOf" in fixing ? "Choose printing" : find ? undefined : issue?.kind === "choose" ? "Pick one" : "Did you mean";
  return (
    <Sheet open={!!fixing} onClose={close} title={title} subtitle={subtitle}>
      <div className={styles.sheet}>
        {fixing && "printingOf" in fixing ? (
          <Printings card={fixing.printingOf} onPick={pick} />
        ) : find ? (
          <FindCard initial={issue?.line.name ?? ""} onPick={pick} />
        ) : (
          issue && (
            <>
              <div className={styles.options}>
                {(issue.kind === "guess" ? [issue.card] : issue.kind === "choose" ? issue.cards : []).map((c) => (
                  <CardOption key={c.id} card={c} onPick={() => pick(c)} />
                ))}
              </div>
              <Button variant="secondary" icon="search" onPress={() => setFinding(true)}>
                Search by name
              </Button>
            </>
          )
        )}
      </div>
    </Sheet>
  );
}

function Printings({ card, onPick }: { card: Card; onPick: (c: Card) => void }) {
  const prints = usePrints(card);
  if (prints.isPending) return <Loading />;
  if (prints.isError) return <p className={`${styles.muted} t-body-s`}>Couldn't load the printings. Try again.</p>;
  return (
    <div className={styles.options}>
      <LongList name="fix-printing" items={prints.data}>
        {(p) => <CardOption key={p.id} card={p} selected={p.id === card.id} onPick={() => onPick(p)} />}
      </LongList>
    </div>
  );
}

function Loading() {
  return (
    <div className={styles.loading} role="status" aria-label="Loading">
      <Spinner />
    </div>
  );
}
