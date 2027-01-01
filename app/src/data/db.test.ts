import { expect, test, vi } from "vitest";
import { AppError } from "../services/errors";
import { withSnapshot } from "./db";

const saved = new Map<string, { key: string; value: unknown }>();
vi.mock("dexie", () => ({
  Dexie: class {
    version = () => ({ stores: () => undefined });
    table = () => ({ put: async (s: { key: string; value: unknown }) => void saved.set(s.key, s), get: async (k: string) => saved.get(k) });
  },
}));

test("the saved copy stands in only when the server can't be reached", async () => {
  await withSnapshot("k", async () => "cards");
  await vi.waitFor(() => expect(saved.has("k")).toBe(true));
  const failing = (kind: string) => withSnapshot("k", () => Promise.reject(new AppError("OMIKU", kind)));
  expect(await failing("OFFLINE")).toBe("cards");
  expect(await failing("SERVER")).toBe("cards");
  await expect(failing("SIGNED_OUT")).rejects.toThrow();
  await expect(withSnapshot("k", () => Promise.reject(new TypeError("wrong shape")))).rejects.toThrow("wrong shape");
});
