import { describe, expect, it } from "vitest";
import { qrPath } from "./QrCode";

describe("QR code", () => {
  it("makes a square code with the three finder patterns", () => {
    const { d, size } = qrPath("https://omiku.app/join/123e4567-e89b-12d3-a456-426614174000");
    expect(size % 4).toBe(1); // QR sizes are 17 + 4 × version
    // Top-left, top-right and bottom-left corners are dark (finder patterns).
    for (const [c, r] of [[0, 0], [size - 1, 0], [0, size - 1]]) expect(d).toContain(`M${c} ${r}h1v1h-1z`);
  });
});
