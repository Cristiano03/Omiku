import { useParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { DetailRow } from "../../components/ui/DetailRow";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { userMessage } from "../../services/errors";
import type { Card, Legality } from "../../services/scryfall";
import { useCard, useRulings } from "./useCard";
import styles from "./RulesPage.module.css";

const FORMATS = [
  ["commander", "Commander"],
  ["oathbreaker", "Oathbreaker"],
  ["legacy", "Legacy"],
  ["vintage", "Vintage"],
  ["modern", "Modern"],
  ["pioneer", "Pioneer"],
  ["standard", "Standard"],
  ["pauper", "Pauper"],
] as const;

const LABEL: Record<Legality, string> = { legal: "Legal", not_legal: "Not legal", banned: "Banned", restricted: "Restricted" };

/** Card Detail · Legality and rules (/card/:id/rules). */
export function RulesPage() {
  const { id = "" } = useParams();
  const card = useCard(id);
  return (
    <Screen utility>
      <DetailHeader parent={`/card/${id}`} />
      {card.isPending ? (
        <div className={styles.loading} role="status" aria-label="Loading">
          <Spinner />
        </div>
      ) : card.isError ? (
        <EmptyState icon="alert" title="Can't open this card" text={userMessage(card.error)} primary={{ label: "Try again", onPress: () => card.refetch() }} />
      ) : (
        <Content card={card.data} />
      )}
    </Screen>
  );
}

function Content({ card }: { card: Card }) {
  const rulings = useRulings(card);
  const legal = FORMATS.filter(([key]) => card.legalities[key] === "legal").length;
  return (
    <div className={styles.content}>
      <div className={styles.title}>
        <h1 className="t-title-l">Legality and rules</h1>
        <p className={`${styles.muted} t-body-s`}>{card.name}</p>
      </div>
      <section className={styles.section}>
        <div className={styles.head}>
          <h2 className="t-title-s">Formats</h2>
          <p className={`${styles.muted} t-body-xs`}>
            Legal in {legal} of {FORMATS.length} formats
          </p>
        </div>
        <div className={styles.list}>
          {FORMATS.map(([key, name]) => {
            const value = card.legalities[key] ?? "not_legal";
            const label = key === "commander" && value === "legal" && card.canBeCommander ? "Legal · commander" : LABEL[value];
            return <DetailRow key={key} label={name} value={label} tone={value === "legal" ? "accent" : "muted"} />;
          })}
        </div>
      </section>
      <section className={styles.section}>
        <div className={styles.head}>
          <h2 className="t-title-s">Rules and rulings</h2>
          <p className={`${styles.muted} t-body-xs`}>Official rulings</p>
        </div>
        {rulings.isPending ? (
          <div className={styles.loading} role="status" aria-label="Loading rulings">
            <Spinner />
          </div>
        ) : rulings.isError ? (
          <p className={`${styles.muted} t-body-s`}>{userMessage(rulings.error)}</p>
        ) : rulings.data.length === 0 ? (
          <p className={`${styles.muted} t-body-s`}>No rulings for this card yet.</p>
        ) : (
          <div className={styles.list}>
            {rulings.data.map((r, i) => (
              <div key={i} className={styles.ruling}>
                <p className="t-body-s">{r.text}</p>
                <p className={`${styles.faint} t-caption`}>{r.official ? "Official ruling" : "Ruling"}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
