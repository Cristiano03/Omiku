// The game table: one pure reducer with typed actions (ARCHITECTURE › Game). Rules: HANDOFF › Game table.
import type { ManaColor } from "../../components/mana/ManaSymbol";

export type Commander = { name: string; printingId: string; art: string | null; colors: ManaColor[] };
export type Seat = { name: string; me?: boolean; userId?: string; deckId?: number; deckName?: string; commander?: Commander };
export const COUNTERS = ["poison", "energy", "experience", "radiation", "tax"] as const;
export type Counter = (typeof COUNTERS)[number];

export type Player = Seat & {
  life: number;
  counters: Record<Counter, number>;
  /** Commander damage taken, keyed "seat:slot" of the source (slot 1 = partner). */
  damage: Record<string, number>;
  partner: boolean;
  blessing: boolean;
  ring: number;
  speed: number;
  autoDamage: boolean;
  roll: number | null;
};

export type Game = {
  phase: "table" | "roll" | "play" | "over";
  startingLife: number;
  players: Player[];
  first: number | null;
  monarch: number | null;
  initiative: number | null;
  day: "day" | "night" | null; // null until someone brings day/night into the game
  startedAt: number | null;
  endedAt: number | null;
  savedId?: string; // the saved game (QR), once saved
};

export type Action =
  | { type: "NEW_GAME"; seats: Seat[]; startingLife: number }
  | { type: "SEAT_CHANGED"; seat: number; patch: Partial<Seat> }
  | { type: "READY"; at: number }
  | { type: "ROLLED"; rolls: number[] }
  | { type: "STARTED"; at: number }
  | { type: "LIFE_CHANGED"; seat: number; delta: number }
  | { type: "DAMAGE_DEALT"; seat: number; from: string; delta: number }
  | { type: "COUNTER_CHANGED"; seat: number; counter: Counter; delta: number }
  | { type: "MONARCH_TOGGLED"; seat: number }
  | { type: "INITIATIVE_TOGGLED"; seat: number }
  | { type: "DAY_TOGGLED" }
  | { type: "PARTNER_TOGGLED"; seat: number }
  | { type: "BLESSING_TOGGLED"; seat: number }
  | { type: "AUTO_DAMAGE_TOGGLED"; seat: number }
  | { type: "RING_CHANGED"; seat: number; delta: number }
  | { type: "SPEED_RAISED"; seat: number }
  | { type: "RESTARTED" }
  | { type: "ENDED"; at: number }
  | { type: "SAVED"; id: string };

export const LETHAL_DAMAGE = 21;
export const LETHAL_POISON = 10;
export const MAX_SPEED = 4;

const player = (s: Seat, life: number): Player => ({
  ...s,
  life,
  counters: { poison: 0, energy: 0, experience: 0, radiation: 0, tax: 0 },
  damage: {},
  partner: false,
  blessing: false,
  ring: 0,
  speed: 0,
  autoDamage: true,
  roll: null,
});

export const newGame = (seats: Seat[], startingLife: number): Game => ({
  phase: "table",
  startingLife,
  players: seats.map((s) => player(s, startingLife)),
  first: null,
  monarch: null,
  initiative: null,
  day: null,
  startedAt: null,
  endedAt: null,
});

/** A player is out at 0 life, 10 poison or 21 damage from one commander. */
export const isOut = (p: Player) => p.life <= 0 || p.counters.poison >= LETHAL_POISON || Object.values(p.damage).some((d) => d >= LETHAL_DAMAGE);

/** Damage sources facing a player: every other player's commander, and their partner when they have one. */
export const sourcesFor = (g: Game, seat: number) =>
  g.players.flatMap((p, i) => (i === seat ? [] : [`${i}:0`, ...(p.partner ? [`${i}:1`] : [])]));

/** Highest roll goes first; ties are rolled again by the caller (rollAll). */
export function firstPlayer(rolls: number[]) {
  const top = Math.max(...rolls);
  return rolls.filter((r) => r === top).length === 1 ? rolls.indexOf(top) : null;
}

/** d20 for everyone, again until one roll is the highest. */
export function rollAll(n: number, d20 = () => 1 + Math.floor(Math.random() * 20)) {
  for (;;) {
    const rolls = Array.from({ length: n }, d20);
    if (firstPlayer(rolls) !== null) return rolls;
  }
}

const update = (g: Game, seat: number, f: (p: Player) => Player): Game => ({ ...g, players: g.players.map((p, i) => (i === seat ? f(p) : p)) });

export function gameReducer(g: Game, a: Action): Game {
  switch (a.type) {
    case "NEW_GAME":
      return newGame(a.seats, a.startingLife);
    case "SEAT_CHANGED":
      return update(g, a.seat, (p) => ({ ...p, ...a.patch }));
    case "READY":
      return { ...g, phase: "roll", first: null, players: g.players.map((p) => ({ ...p, roll: null })), startedAt: a.at };
    case "ROLLED":
      return { ...g, first: firstPlayer(a.rolls), players: g.players.map((p, i) => ({ ...p, roll: a.rolls[i] })) };
    case "STARTED":
      return { ...g, phase: "play", startedAt: g.startedAt ?? a.at };
    case "LIFE_CHANGED":
      return update(g, a.seat, (p) => ({ ...p, life: p.life + a.delta }));
    case "DAMAGE_DEALT":
      return update(g, a.seat, (p) => {
        const now = Math.max(0, (p.damage[a.from] ?? 0) + a.delta);
        const real = now - (p.damage[a.from] ?? 0);
        return { ...p, damage: { ...p.damage, [a.from]: now }, life: p.autoDamage ? p.life - real : p.life };
      });
    case "COUNTER_CHANGED":
      return update(g, a.seat, (p) => ({ ...p, counters: { ...p.counters, [a.counter]: Math.max(0, p.counters[a.counter] + a.delta) } }));
    case "MONARCH_TOGGLED":
      return { ...g, monarch: g.monarch === a.seat ? null : a.seat };
    case "INITIATIVE_TOGGLED":
      return { ...g, initiative: g.initiative === a.seat ? null : a.seat };
    case "DAY_TOGGLED":
      return { ...g, day: g.day === "day" ? "night" : "day" };
    case "PARTNER_TOGGLED":
      return update(g, a.seat, (p) => ({ ...p, partner: !p.partner }));
    case "BLESSING_TOGGLED":
      return update(g, a.seat, (p) => ({ ...p, blessing: !p.blessing }));
    case "AUTO_DAMAGE_TOGGLED":
      return update(g, a.seat, (p) => ({ ...p, autoDamage: !p.autoDamage }));
    case "RING_CHANGED":
      return update(g, a.seat, (p) => ({ ...p, ring: Math.max(0, p.ring + a.delta) }));
    case "SPEED_RAISED":
      return update(g, a.seat, (p) => ({ ...p, speed: Math.min(MAX_SPEED, p.speed + 1) }));
    case "RESTARTED":
      return newGame(
        g.players.map(({ name, me, userId, deckId, deckName, commander }) => ({ name, me, userId, deckId, deckName, commander })),
        g.startingLife,
      );
    case "ENDED":
      return { ...g, phase: "over", endedAt: a.at };
    case "SAVED":
      return { ...g, savedId: a.id };
  }
}

/** Winner: the only player still in, else the one with the most life. null on a tie. */
export function winner(g: Game): number | null {
  const alive = g.players.map((p, i) => ({ p, i })).filter((x) => !isOut(x.p));
  const pool = alive.length ? alive : g.players.map((p, i) => ({ p, i }));
  const top = Math.max(...pool.map((x) => x.p.life));
  const best = pool.filter((x) => x.p.life === top);
  return best.length === 1 ? best[0].i : null;
}

/** Random seating (Shuffle up). */
export function shuffle<T>(items: T[], random = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
