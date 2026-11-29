import { describe, expect, it } from "vitest";
import { firstPlayer, gameReducer, isOut, newGame, rollAll, sourcesFor, winner, type Game } from "./gameReducer";

const seats = [{ name: "You", me: true }, { name: "Sara" }, { name: "Marco" }, { name: "Dario" }];
const run = (g: Game, ...actions: Parameters<typeof gameReducer>[1][]) => actions.reduce(gameReducer, g);

describe("game table", () => {
  it("starts everyone at the chosen life", () => {
    const g = newGame(seats, 40);
    expect(g.players.map((p) => p.life)).toEqual([40, 40, 40, 40]);
    expect(g.phase).toBe("table");
  });

  it("rolls again until one roll is the highest", () => {
    const dice = [20, 20, 3, 4, 20, 5, 3, 4];
    let i = 0;
    const rolls = rollAll(4, () => dice[i++]);
    expect(rolls).toEqual([20, 5, 3, 4]);
    expect(firstPlayer(rolls)).toBe(0);
    expect(firstPlayer([7, 7, 1])).toBeNull();
  });

  it("commander damage lowers life with Auto damage on, and kills at 21", () => {
    let g = run(newGame(seats, 40), { type: "DAMAGE_DEALT", seat: 0, from: "1:0", delta: 7 });
    expect(g.players[0]).toMatchObject({ life: 33, damage: { "1:0": 7 } });
    g = run(g, { type: "AUTO_DAMAGE_TOGGLED", seat: 0 }, { type: "DAMAGE_DEALT", seat: 0, from: "1:0", delta: 14 });
    expect(g.players[0].life).toBe(33);
    expect(isOut(g.players[0])).toBe(true);
    // Never below zero, and lowering damage gives the life back only while Auto damage is on.
    g = run(newGame(seats, 40), { type: "DAMAGE_DEALT", seat: 0, from: "1:0", delta: -3 });
    expect(g.players[0]).toMatchObject({ life: 40, damage: { "1:0": 0 } });
  });

  it("has one Monarch and one Initiative at a time, and Day/Night for everyone", () => {
    let g = run(newGame(seats, 40), { type: "MONARCH_TOGGLED", seat: 1 }, { type: "MONARCH_TOGGLED", seat: 2 });
    expect(g.monarch).toBe(2);
    g = run(g, { type: "DAY_TOGGLED" }, { type: "DAY_TOGGLED" });
    expect(g.day).toBe("night");
  });

  it("speed never goes down and stops at 4; poison kills at 10", () => {
    let g = newGame(seats, 40);
    for (let i = 0; i < 6; i++) g = gameReducer(g, { type: "SPEED_RAISED", seat: 0 });
    expect(g.players[0].speed).toBe(4);
    g = gameReducer(g, { type: "COUNTER_CHANGED", seat: 1, counter: "poison", delta: 10 });
    expect(isOut(g.players[1])).toBe(true);
  });

  it("a partner adds a damage source for the others", () => {
    const g = run(newGame(seats, 40), { type: "PARTNER_TOGGLED", seat: 1 });
    expect(sourcesFor(g, 0)).toEqual(["1:0", "1:1", "2:0", "3:0"]);
  });

  it("restart keeps the seats, the winner is the last one standing", () => {
    let g = run(newGame(seats, 40), { type: "LIFE_CHANGED", seat: 0, delta: -40 }, { type: "LIFE_CHANGED", seat: 2, delta: -40 }, { type: "LIFE_CHANGED", seat: 3, delta: -40 });
    expect(winner(g)).toBe(1);
    expect(winner(newGame(seats, 40))).toBeNull(); // nobody out, same life: no winner
    g = gameReducer(g, { type: "RESTARTED" });
    expect(g.players.map((p) => [p.name, p.life])).toEqual(seats.map((s) => [s.name, 40]));
  });
});

describe("start of the game", () => {
  it("Start → roll to start → goes first → play", () => {
    const g = run(newGame(seats, 40), { type: "READY", at: 1 }, { type: "ROLLED", rolls: [4, 19, 13, 7] }, { type: "STARTED", at: 2 });
    expect(g).toMatchObject({ phase: "play", first: 1, startedAt: 1 });
  });
});
