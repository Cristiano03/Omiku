import { expect, test } from "vitest";
import { AppError } from "../errors";
import { backend } from "./client";

const codeOf = (api: ReturnType<typeof backend>, e: { message?: string; code?: string }) => {
  try {
    api.fail(e);
  } catch (x) {
    return (x as AppError).code;
  }
};

test("database errors get a name the player can understand", () => {
  const plain = backend(), exchanges = backend({ P0002: "CARDS_GONE" });
  expect(codeOf(plain, { code: "PT409" })).toBe("OMIKU_IN_DECK");
  expect(codeOf(plain, { message: "JWT expired" })).toBe("OMIKU_SIGNED_OUT");
  expect(codeOf(plain, { message: "Failed to fetch" })).toBe("OMIKU_SERVER");
  expect(codeOf(plain, { code: "P0002" })).toBe("OMIKU_SAVE_FAILED");
  expect(codeOf(exchanges, { code: "P0002" })).toBe("OMIKU_CARDS_GONE");
});
