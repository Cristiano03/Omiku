// Local database (IndexedDB via Dexie): the last copy of the player's lists, so they still show offline.
import Dexie, { type Table } from "dexie";

type Snapshot = { key: string; value: unknown; savedAt: number };

class OmikuDb extends Dexie {
  snapshots!: Table<Snapshot, string>;
  constructor() {
    super("omiku");
    this.version(1).stores({ snapshots: "key" });
  }
}

export const db = new OmikuDb();

/** Run the online read; save what it returns. When offline (or the server can't be reached), return the last saved copy. */
export async function withSnapshot<T>(key: string, read: () => Promise<T>): Promise<T> {
  try {
    const value = await read();
    await db.snapshots.put({ key, value, savedAt: Date.now() }).catch(() => undefined); // a full disk must not break the screen
    return value;
  } catch (e) {
    const saved = await db.snapshots.get(key).catch(() => undefined);
    if (saved) return saved.value as T;
    throw e;
  }
}

export const clearSnapshots = () => db.snapshots.clear();
