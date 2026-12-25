import { expect, test } from "vitest";
import { previewPosition } from "./previewModel";

test("the hover card stays inside the window", () => {
  expect(previewPosition(300, 400, 1280, 800)).toEqual({ left: 320, top: 225.5 });
  expect(previewPosition(1200, 790, 1280, 800)).toEqual({ left: 930, top: 439 });
  expect(previewPosition(300, 5, 1280, 800).top).toBe(12);
});
