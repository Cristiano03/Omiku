import { expect, it } from "vitest";
import { formatPrice } from "./formatPrice";

it("formats euros the English way and shows a dash when unknown", () => {
  expect(formatPrice(4.2)).toBe("€4.20");
  expect(formatPrice(1234.5)).toBe("€1,234.50");
  expect(formatPrice(null)).toBe("–");
});
