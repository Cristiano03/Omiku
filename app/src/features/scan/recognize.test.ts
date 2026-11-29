import { describe, expect, it } from "vitest";
import { cleanOcrName, guideRect, nameCertain, nameSimilarity, parseFooter, pickPrinting } from "./recognize";

describe("scan recognition", () => {
  it("cleans the OCR of the name bar", () => {
    expect(cleanOcrName("Gluntch, the Bestower 1 G\nx")).toBe("Gluntch, the Bestower");
    expect(cleanOcrName("| ~ \n  ")).toBe("");
  });

  it("compares names ignoring accents and faces", () => {
    expect(nameSimilarity("Gluntch the Bestower", "Gluntch, the Bestower")).toBe(1);
    expect(nameSimilarity("Delver of Secrets", "Delver of Secrets // Insectile Aberration")).toBe(1);
    expect(nameSimilarity("Gluntc the Bestowr", "Gluntch, the Bestower")).toBeGreaterThan(0.85);
  });

  it("reads set, number and language from the bottom line", () => {
    expect(parseFooter("0275/0361 R\nCLB • EN")).toEqual({ number: "275", set: "clb", lang: "en" });
    expect(parseFooter("garbage")).toEqual({ number: undefined, set: undefined, lang: undefined });
  });

  it("picks the printing that matches set and number", () => {
    const prints = [
      { set: "c21", number: "263", lang: "en" },
      { set: "clb", number: "275", lang: "en" },
      { set: "clb", number: "500", lang: "en" },
    ];
    expect(pickPrinting(prints, { set: "clb", number: "275" })).toEqual({ printing: prints[1], certain: true });
    expect(pickPrinting(prints, { set: "clb" }).certain).toBe(false);
    expect(pickPrinting(prints, {})).toEqual({ printing: prints[0], certain: false });
  });

  it("keeps the guide inside the feed", () => {
    const g = guideRect(1920, 1080);
    expect(g.h).toBeCloseTo(0.92);
    expect(g.x).toBeGreaterThan(0);
    expect(nameCertain(0.9, 60)).toBe(true);
  });
});
