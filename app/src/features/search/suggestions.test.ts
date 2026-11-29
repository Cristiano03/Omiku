import { describe, expect, it } from "vitest";
import { toQuery } from "./suggestions";

describe("search text → Scryfall query", () => {
  it("maps a Try chip label to its query", () => {
    expect(toQuery("removal")).toEqual({ q: "otag:removal", order: undefined });
    expect(toQuery("New releases")).toEqual({ q: "game:paper", order: "released" });
  });
  it("passes typed text through", () => {
    expect(toQuery("sol ring")).toEqual({ q: "sol ring" });
  });
});
