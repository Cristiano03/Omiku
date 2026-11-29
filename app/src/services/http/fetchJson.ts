import type { ZodType } from "zod";
import { AppError, type ErrorSource } from "../errors";

type Options = { source: ErrorSource; headers?: Record<string, string>; timeoutMs?: number; signal?: AbortSignal };

const RETRIES = 2;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The only fetch() in the app: timeout, retries on network errors / 429 / 5xx (GET only), schema check, named errors. */
export async function fetchJson<T>(url: string, schema: ZodType<T>, opts: Options): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const timeout = AbortSignal.timeout(opts.timeoutMs ?? 10_000);
    const signal = opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout;
    let res: Response;
    try {
      res = await fetch(url, { headers: opts.headers, signal });
    } catch (cause) {
      if (opts.signal?.aborted) throw cause; // the caller cancelled (e.g. a newer search): not an error to show
      if (attempt < RETRIES && navigator.onLine) {
        await sleep(300 * 2 ** attempt);
        continue;
      }
      throw new AppError(opts.source, timeout.aborted ? "TIMEOUT" : navigator.onLine ? "SERVER" : "OFFLINE", { url, cause });
    }
    if (res.ok) {
      const parsed = schema.safeParse(await res.json().catch(() => undefined));
      if (!parsed.success) throw new AppError(opts.source, "BAD_SHAPE", { status: res.status, url, cause: parsed.error });
      return parsed.data;
    }
    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < RETRIES) {
      const after = Number(res.headers.get("Retry-After"));
      await sleep(after > 0 ? after * 1000 : 300 * 2 ** attempt);
      continue;
    }
    const kind = res.status === 404 ? "NOT_FOUND" : res.status === 429 ? "RATE_LIMIT" : "SERVER";
    throw new AppError(opts.source, kind, { status: res.status, url });
  }
}
