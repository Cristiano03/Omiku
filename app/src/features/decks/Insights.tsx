import { useState, type CSSProperties } from "react";
import { ManaSymbol, manaVar } from "../../components/mana/ManaSymbol";
import { PillTabs } from "../../components/ui/PillTabs";
import { isEmptyPlan, readPlan, readTags, type Deck } from "../../services/omiku/decks";
import { BRACKET_NAMES, colorBalance, colorNames, manaCurve, ROLE_TARGETS, roleCounts, type estimateBracket, type Role } from "./deckStats";
import { countCards, groupByType } from "./sections";
import styles from "./Insights.module.css";

const ROLE_LABEL: Record<Role, string> = { ramp: "Ramp", draw: "Card draw", interaction: "Interaction", wipes: "Board wipes", lands: "Lands" };
const DIFFICULTY = { beginner: "Beginner", intermediate: "Intermediate", complex: "Complex" } as const;
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Deck page › Insights: game plan, mana curve, colour balance, roles, bracket. */
export function Insights({ deck, estimate, onDeclare }: { deck: Deck; estimate: ReturnType<typeof estimateBracket> | null; onDeclare: () => void }) {
  const plan = readPlan(deck.gamePlan);
  const tags = readTags(deck.playstyle);
  const [type, setType] = useState("All");
  const groups = groupByType(deck.rows).filter((g) => g.label !== "Lands");
  const curve = manaCurve(type === "All" ? deck.rows : (groups.find((g) => g.label === type)?.rows ?? []));
  const peak = Math.max(1, ...curve.bars);
  const balance = colorBalance(deck.rows, deck.colors);
  const roles = roleCounts(deck.rows);
  const nameOf = (s: string) => s.split(" // ")[0];

  return (
    <div className={styles.insights}>
      {(!isEmptyPlan(plan) || tags.length > 0) && (
        <section className={styles.panel}>
          <h2 className="t-title-s">Game plan</h2>
          <div className={styles.tagLine}>
            {tags.map((t) => (
              <span key={t} className={`${styles.tag} t-caption`}>
                {t}
              </span>
            ))}
            {plan.difficulty && <span className={`${styles.difficulty} t-caption`}>{DIFFICULTY[plan.difficulty]}</span>}
          </div>
          {(["early", "mid", "close"] as const)
            .filter((k) => plan[k])
            .map((k) => (
              <p key={k} className={`${styles.phase} t-body-s`}>
                <span className={styles.muted}>{k === "early" ? "Early" : k === "mid" ? "Mid" : "Close"}</span>
                <span>{plan[k]}</span>
              </p>
            ))}
          {plan.wins.length > 0 && (
            <>
              <h3 className={`${styles.muted} t-body-s`}>Win conditions</h3>
              {plan.wins.map((w, i) => (
                <div key={i} className={styles.win}>
                  <span className="t-subtitle-m">{w.name}</span>
                  {w.cards.length > 0 && (
                    <div className={styles.tagLine}>
                      {w.cards.map((c) => (
                        <span key={c} className={`${styles.tag} t-caption`}>
                          {nameOf(c)}
                        </span>
                      ))}
                    </div>
                  )}
                  {w.text && <p className={`${styles.muted} t-body-s`}>{w.text}</p>}
                </div>
              ))}
            </>
          )}
          {plan.keys.length > 0 && (
            <>
              <h3 className={`${styles.muted} t-body-s`}>Key cards</h3>
              <div className={styles.tagLine}>
                {plan.keys.map((c) => (
                  <span key={c} className={`${styles.tag} t-caption`}>
                    {nameOf(c)}
                  </span>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      <section className={styles.panel}>
        <div className={styles.head}>
          <h2 className="t-title-s">Mana curve</h2>
          <span className={`${styles.muted} t-body-s`}>Avg {curve.average.toFixed(1)}</span>
        </div>
        <div className={styles.pills}>
          <PillTabs
            label="Card type"
            options={[{ label: "All", value: "All" }, ...groups.map((g) => ({ label: `${g.label} ${countCards(g.rows)}`, value: g.label }))]}
            value={groups.some((g) => g.label === type) ? type : "All"}
            onChange={setType}
          />
        </div>
        <div className={styles.curve} role="img" aria-label={`Mana curve: ${curve.bars.map((n, i) => `${n} at ${i === 7 ? "7 or more" : i}`).join(", ")}`}>
          {curve.bars.map((n, i) => (
            <span key={i} className={styles.column}>
              <span className="t-caption">{n}</span>
              <span className={styles.bar} style={{ height: `${(n / peak) * 72}%` }} />
              <span className={`${styles.muted} t-caption`}>{i === 7 ? "7+" : i}</span>
            </span>
          ))}
        </div>
      </section>

      {deck.colors.length > 0 && (
        <section className={styles.panel}>
          <div className={styles.head}>
            <h2 className="t-title-s">Color balance</h2>
            <span className={`${styles.muted} t-body-s`}>{balance.off ? `Low on ${colorNames([balance.off])}` : "Balanced"}</span>
          </div>
          {balance.list.map((x) => (
            <div key={x.color} className={styles.color} style={{ "--fill": `var(--mana-${manaVar[x.color]})` } as CSSProperties}>
              <span className={`${styles.colorName} t-subtitle-m`}>
                <ManaSymbol symbol={x.color} size={16} /> {colorNames([x.color])}
              </span>
              <Meter label="Costs" value={x.costs} text={pct(x.costs)} />
              <Meter label="Sources" value={x.sources} text={pct(x.sources)} />
            </div>
          ))}
          <p className={`${styles.muted} t-caption`}>
            Costs: mana symbols in your spells. Sources: lands and rocks that make that color.
            {balance.off && ` Add a few more ${colorNames([balance.off])} sources.`}
          </p>
        </section>
      )}

      <section className={styles.panel}>
        <div className={styles.head}>
          <h2 className="t-title-s">Roles</h2>
          <span className={`${styles.muted} t-body-s`}>vs. a typical Commander deck</span>
        </div>
        {(Object.keys(ROLE_TARGETS) as Role[]).map((r) => (
          <Meter key={r} label={ROLE_LABEL[r]} value={roles[r] / ROLE_TARGETS[r]} text={`${roles[r]} / ${ROLE_TARGETS[r]}`} low={roles[r] < ROLE_TARGETS[r] * 0.8} />
        ))}
      </section>

      {estimate && (
        <section className={styles.panel}>
          <div className={styles.head}>
            <h2 className="t-title-s">
              Bracket {estimate.bracket} · {BRACKET_NAMES[estimate.bracket]}
            </h2>
            <span className={`${styles.muted} t-body-s`}>Estimated</span>
          </div>
          <p className="t-body-s">
            {estimate.gameChangers.length
              ? `${estimate.gameChangers.length} Game ${estimate.gameChangers.length === 1 ? "Changer" : "Changers"}: ${estimate.gameChangers.join(", ")}`
              : "No Game Changers"}
          </p>
          <p className={`${styles.muted} t-body-s`}>
            {[
              estimate.landDenial.length ? `Mass land denial: ${estimate.landDenial.join(", ")}` : "No mass land denial",
              estimate.extraTurns.length ? `extra turns: ${estimate.extraTurns.join(", ")}` : "no extra turns",
            ].join(", ")}
            . Two-card combos are not checked yet.
          </p>
          <button type="button" className={`${styles.declared} t-body-m`} onClick={onDeclare}>
            <span className={styles.muted}>Declared bracket</span>
            <span>{deck.bracket ? (deck.bracket === estimate.bracket ? "Same as estimate" : `Bracket ${deck.bracket}`) : "Declare"}</span>
          </button>
        </section>
      )}
    </div>
  );
}

function Meter({ label, value, text, low }: { label: string; value: number; text: string; low?: boolean }) {
  return (
    <div className={`${styles.meter} t-body-s`}>
      <span className={styles.muted}>{label}</span>
      <span className={styles.track}>
        <span className={low ? styles.low : undefined} style={{ transform: `scaleX(${Math.min(1, value)})` }} />
      </span>
      <span className={styles.value}>{text}</span>
    </div>
  );
}
