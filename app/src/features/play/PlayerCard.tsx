import { AnimatePresence, motion } from "motion/react";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "../../components/icons/Icon";
import { navLabel } from "../../design/motion";
import { COUNTERS, LETHAL_DAMAGE, MAX_SPEED, isOut, sourcesFor, type Counter, type Game, type Player } from "./gameReducer";
import { dispatch, SEAT_COLORS, shortName } from "./store";
import { CounterGlyph, type GlyphName } from "./Glyph";
import styles from "./PlayerCard.module.css";

const HOLD_MS = 450; // hold a life half: ±10, then again every HOLD_MS

/** The commander art behind a seat (cover), with a scrim so text stays readable. Seat colour when there's no art. */
export function PlayerFace({ player, index, dim, onPress, children }: { player: Player; index: number; dim?: boolean; onPress?: () => void; children: ReactNode }) {
  const style = { "--seat": `var(--deck-${SEAT_COLORS[index % SEAT_COLORS.length]})` } as CSSProperties;
  const body = (
    <>
      {player.commander?.art ? <img className={styles.art} src={player.commander.art} alt="" /> : <span className={styles.plain} />}
      <span className={styles.scrim} />
      <span className={styles.faceText}>{children}</span>
    </>
  );
  return onPress ? (
    <button type="button" className={`${styles.card} ${dim ? styles.dim : ""}`} style={style} onClick={onPress}>
      {body}
    </button>
  ) : (
    <div className={`${styles.card} ${dim ? styles.dim : ""}`} style={style}>
      {body}
    </div>
  );
}

type Mode = { kind: "life" } | { kind: "counters" } | { kind: "status" } | { kind: "damage"; from: string };
const NAV: Record<"life" | "counters" | "status", ["life" | "counters" | "status", "life" | "counters" | "status"]> = {
  life: ["counters", "status"],
  counters: ["life", "status"],
  status: ["life", "counters"],
};
const LABEL = { life: "Life", counters: "Counters", status: "Status" } as const;
const COUNTER: Record<Counter, string> = { poison: "Poison", energy: "Energy", experience: "Experience", radiation: "Radiation", tax: "Commander tax" };

/** Player Card in the game: Life (with commander damage chips), Damage, Counters, Status. */
export function GamePlayerCard({ game, index }: { game: Game; index: number }) {
  const p = game.players[index];
  const [mode, setMode] = useState<Mode>({ kind: "life" });
  const out = isOut(p);
  const sources = sourcesFor(game, index);
  const sourceName = (from: string) => {
    const [seat, slot] = from.split(":").map(Number);
    const q = game.players[seat];
    return slot ? `${q.name}'s partner` : q.commander ? shortName(q.commander.name) : q.name;
  };
  const page = mode.kind === "damage" ? "life" : mode.kind;

  return (
    <div className={`${styles.game} ${out ? styles.out : ""}`} style={{ "--seat": `var(--deck-${SEAT_COLORS[index % SEAT_COLORS.length]})` } as CSSProperties}>
      {mode.kind === "life" || mode.kind === "damage" ? (
        <div className={styles.lifePanel}>
          {p.commander?.art ? <img className={styles.art} src={p.commander.art} alt="" /> : <span className={styles.plain} />}
          <span className={styles.scrim} />
          <div className={styles.lifeBody}>
            <span className="t-body-m">
              {mode.kind === "damage" ? `Damage from ${sourceName(mode.from)}` : p.commander ? `${p.name} · ${shortName(p.commander.name)}` : p.name}
            </span>
            {mode.kind === "damage" ? (
              <Big
                value={p.damage[mode.from] ?? 0}
                label={`Commander damage to ${p.name} from ${sourceName(mode.from)}`}
                onChange={(d) => dispatch({ type: "DAMAGE_DEALT", seat: index, from: mode.from, delta: d })}
              />
            ) : (
              <Big value={p.life} label={`Life of ${p.name}`} onChange={(d) => dispatch({ type: "LIFE_CHANGED", seat: index, delta: d })} />
            )}
            <span className={styles.lifeBar}>
              <span
                style={{
                  transform: `scaleX(${Math.max(0, Math.min(1, mode.kind === "damage" ? (p.damage[mode.from] ?? 0) / LETHAL_DAMAGE : p.life / game.startingLife))})`,
                }}
              />
            </span>
            <span className={`${styles.soft} t-caption`}>{mode.kind === "damage" ? `Lethal at ${LETHAL_DAMAGE}` : out ? "Out of the game" : "Commander damage"}</span>
            <div className={styles.chips}>
              {sources.map((from) => {
                const [seat] = from.split(":").map(Number);
                const art = game.players[seat].commander?.art;
                const on = mode.kind === "damage" && mode.from === from;
                return (
                  <button
                    key={from}
                    type="button"
                    className={`${styles.chip} ${on ? styles.chipOn : ""} t-body-s`}
                    aria-pressed={on}
                    aria-label={`Damage from ${sourceName(from)}: ${p.damage[from] ?? 0}`}
                    onClick={() => setMode(on ? { kind: "life" } : { kind: "damage", from })}
                  >
                    {art ? <img src={art} alt="" /> : <span className={styles.chipDot} />}
                    {p.damage[from] ?? 0}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : mode.kind === "counters" ? (
        <div className={styles.tiles}>
          {COUNTERS.map((c) => (
            <div key={c} className={styles.tile} data-counter={c} data-state={p.counters[c] ? "on" : "off"}>
              <span className="t-caption">{COUNTER[c]}</span>
              <Stepper glyph={c} value={p.counters[c]} label={`${COUNTER[c]} of ${p.name}`} onChange={(d) => dispatch({ type: "COUNTER_CHANGED", seat: index, counter: c, delta: d })} />
            </div>
          ))}
        </div>
      ) : (
        <div className={`${styles.tiles} ${styles.status}`}>
          <Toggle counter={game.day === "night" ? "night" : "day"} on={!!game.day} label={game.day === "night" ? "Night" : "Day"} icon={game.day === "night" ? "night" : "day"} onPress={() => dispatch({ type: "DAY_TOGGLED" })} />
          <Toggle counter="partner" on={p.partner} label="Partner" icon="partner" onPress={() => dispatch({ type: "PARTNER_TOGGLED", seat: index })} />
          <Toggle counter="monarch" on={game.monarch === index} label="Monarch" icon="monarch" onPress={() => dispatch({ type: "MONARCH_TOGGLED", seat: index })} />
          <Toggle counter="initiative" on={game.initiative === index} label="Initiative" icon="initiative" onPress={() => dispatch({ type: "INITIATIVE_TOGGLED", seat: index })} />
          <div className={`${styles.tile} ${styles.wide}`} data-counter="ring" data-state={p.ring ? "on" : "off"}>
            <span className="t-caption">Ring tempts you</span>
            <Stepper glyph="ring" value={p.ring} label={`Ring tempts ${p.name}`} onChange={(d) => dispatch({ type: "RING_CHANGED", seat: index, delta: d })} />
          </div>
          <div className={`${styles.tile} ${styles.wide}`} data-counter="speed" data-state={p.speed ? "on" : "off"}>
            <span className="t-caption">Speed</span>
            {/* Speed never goes down: no minus. */}
            <Stepper glyph="speed" value={p.speed} label={`Speed of ${p.name}`} max={MAX_SPEED} up onChange={() => dispatch({ type: "SPEED_RAISED", seat: index })} />
          </div>
          <Toggle counter="blessing" on={p.blessing} label="City's Blessing" icon="blessing" onPress={() => dispatch({ type: "BLESSING_TOGGLED", seat: index })} />
          <Toggle counter="auto" on={p.autoDamage} label="Auto damage" icon="auto" onPress={() => dispatch({ type: "AUTO_DAMAGE_TOGGLED", seat: index })} />
        </div>
      )}

      <div className={styles.nav}>
        {mode.kind === "damage" ? (
          <button type="button" className={`${styles.navButton} t-body-s`} onClick={() => setMode({ kind: "life" })}>
            Done
          </button>
        ) : (
          NAV[page].map((k) => (
            <button key={k} type="button" className={`${styles.navButton} t-body-s`} onClick={() => setMode({ kind: k })}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={`${page}:${k}`} variants={navLabel} initial="initial" animate="animate" exit="exit">
                  {LABEL[k]}
                </motion.span>
              </AnimatePresence>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

/** Life Counter: left half −1, right half +1; hold for ±10. */
function Big({ value, label, onChange }: { value: number; label: string; onChange: (delta: number) => void }) {
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  const start = (step: number) => {
    held.current = false;
    const tick = () => {
      held.current = true;
      onChange(step * 10);
      timer.current = window.setTimeout(tick, HOLD_MS);
    };
    timer.current = window.setTimeout(tick, HOLD_MS);
  };
  const stop = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const half = (step: number, name: string) => (
    <button
      type="button"
      className={styles.half}
      aria-label={`${name} 1 (hold for 10)`}
      onPointerDown={() => start(step)}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={() => (held.current ? (held.current = false) : onChange(step))}
    >
      <Icon name={step < 0 ? "minus" : "plus"} className={styles.halfIcon} />
    </button>
  );
  return (
    <div className={styles.big} role="group" aria-label={label}>
      {half(-1, "Minus")}
      <output className={`${styles.number} t-counter-life`} aria-live="polite">
        {value}
      </output>
      {half(1, "Plus")}
    </div>
  );
}

function Stepper({ glyph, value, label, onChange, max, up }: { glyph: GlyphName; value: number; label: string; onChange: (d: number) => void; max?: number; up?: boolean }) {
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      {up ? <span className={styles.stepSpace} /> : (
        <button type="button" className={styles.step} aria-label="Decrease" disabled={value <= 0} onClick={() => onChange(-1)}>
          <Icon name="minus" />
        </button>
      )}
      <span className={styles.value}>
        <CounterGlyph name={glyph} className={styles.glyph} />
        <output className="t-title-s">{value}</output>
      </span>
      <button type="button" className={styles.step} aria-label="Increase" disabled={max !== undefined && value >= max} onClick={() => onChange(1)}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

function Toggle({ counter, on, label, icon, onPress }: { counter: string; on: boolean; label: string; icon: GlyphName; onPress: () => void }) {
  return (
    <button type="button" className={styles.tile} data-counter={counter} data-state={on ? "on" : "off"} aria-pressed={on} onClick={onPress}>
      <span className="t-caption">{label}</span>
      <CounterGlyph name={icon} className={styles.toggleIcon} />
    </button>
  );
}
