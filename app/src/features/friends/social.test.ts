import { describe, expect, it } from "vitest";
import { ago } from "../../services/omiku/social";

describe("feed times", () => {
  it("says minutes, hours, days, then the date", () => {
    const now = Date.parse("2026-11-29T12:00:00Z");
    expect(ago("2026-11-29T11:58:00Z", now)).toBe("2m");
    expect(ago("2026-11-29T10:00:00Z", now)).toBe("2h");
    expect(ago("2026-11-28T12:00:00Z", now)).toBe("1d");
    expect(ago("2026-11-01T12:00:00Z", now)).toMatch(/1 Nov/);
  });
});
