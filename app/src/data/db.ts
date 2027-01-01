// Local database (IndexedDB via Dexie): the last copy of the player's lists, so they still show offline.
import type { Table } from "dexie";
import { AppError } from "../services/errors";

type Snapshot = { key: string; value: unknown; savedAt: number };

let opened: Promise<Table<Snapshot, string>> | null = null;
/** Dexie is fetched on first use: the app starts without it. */
const snapshots = () =>
  (opened ??= import("dexie").then(
    ({ Dexie }) => {
      const db = new Dexie("omiku");
      db.version(1).stores({ snapshots: "key" });
      return db.table<Snapshot, string>("snapshots");
    },
    (e) => {
      opened = null; // try again next time
      throw e;
    },
  ));

/** Run the online read; save what it returns. When offline (or the server can't be reached), return the last saved copy. Other errors are shown. */
export async function withSnapshot<T>(key: string, read: () => Promise<T>): Promise<T> {
  try {
    const value = await read();
    // The screen doesn't wait for the copy, and a full disk must not break it.
    void snapshots().then((t) => t.put({ key, value, savedAt: Date.now() })).catch(() => undefined);
    return value;
  } catch (e) {
    if (!(e instanceof AppError && /_(OFFLINE|TIMEOUT|SERVER)$/.test(e.code))) throw e;
    const saved = await snapshots().then((t) => t.get(key)).catch(() => undefined);
    if (saved) return saved.value as T;
    throw e;
  }
}

export const clearSnapshots = async () => (await snapshots()).clear();
