import { expect, test } from "vitest";
import { replaceInStack, stackOf } from "./cardStack";

const card = (n: number) => ({ printingId: `c${n}`, image: null });

test("the stack keeps the list order, each printing once, and skips rows without a printing", () => {
  const { stack } = stackOf([card(1), { printingId: null, image: null }, card(2), card(1)], "c2");
  expect(stack.map((c) => c.id)).toEqual(["c1", "c2"]);
});

test("a long list is cut around the tapped card", () => {
  const { stack } = stackOf(Array.from({ length: 500 }, (_, i) => card(i)), "c250");
  expect([stack[0].id, stack.at(-1)!.id]).toEqual(["c150", "c350"]);
});

test("a printing already in the stack moves to the place of the one shown", () => {
  const { stack } = stackOf([card(1), card(2), card(3)], "c1");
  const ids = (next: string) => replaceInStack(stack, "c1", { id: next, image: null }).map((c) => c.id);
  expect(ids("c3")).toEqual(["c3", "c2"]);
  expect(ids("c1")).toEqual(["c1", "c2", "c3"]);
  expect(ids("new")).toEqual(["new", "c2", "c3"]);
});
