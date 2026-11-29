import { describe, expect, it } from "vitest";
import { needsMe, type Exchange } from "../../services/omiku/exchanges";

const ex = (p: Partial<Exchange>): Exchange => ({
  id: 1, kind: "trade", status: "open", started: true, myTurn: false, iSwapped: false, theySwapped: false, dueDate: null, updatedAt: "",
  other: { id: "x", name: "Kevin", cardColor: null }, items: [], ...p,
});

describe("exchanges waiting for me", () => {
  it("counts trades on my turn, gifts and loans sent to me, agreed trades I haven't swapped", () => {
    expect(needsMe(ex({ myTurn: true }))).toBe(true);
    expect(needsMe(ex({ myTurn: false }))).toBe(false);
    expect(needsMe(ex({ kind: "gift", started: false }))).toBe(true);
    expect(needsMe(ex({ kind: "gift", started: true }))).toBe(false);
    expect(needsMe(ex({ status: "agreed" }))).toBe(true);
    expect(needsMe(ex({ status: "agreed", iSwapped: true }))).toBe(false);
    expect(needsMe(ex({ status: "done", myTurn: true }))).toBe(false);
  });
});
