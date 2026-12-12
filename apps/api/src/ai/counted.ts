import type { LimitName, Subject } from "../usage/limits.js";
import type { Strikes, Usage, Who } from "../usage/usage.js";
import type { ReaderResult } from "./answer.js";

// One AI read within the limits (ADR 0028, 0036): counted before the AI is
// called, given back when it fails, and a sign of abuse ends the household's
// day. Receipts and recipes are both read this way.

export interface Counters {
  usage: Usage;
  strikes: Strikes;
}

interface Tokens {
  tokensIn: number;
  tokensOut: number;
}

/** Why a read gave nothing, with what its log line says. */
export type Stopped<Nothing extends string> =
  | {
      ok: false;
      status: 429;
      error: "limit";
      limit: LimitName;
      resetsAt: string;
    }
  | { ok: false; status: 502; error: "reader" }
  | ({
      ok: false;
      status: 422;
      error: "rejected" | Nothing;
      sign?: string;
    } & Tokens);

export interface Reading<T, Nothing extends string> {
  what: Subject;
  read: () => Promise<ReaderResult>;
  /** A sign no honest answer has, or undefined. */
  sign: (output: unknown) => string | undefined;
  /** What's kept of the answer, or null when there's nothing in it. */
  check: (output: unknown) => T | null;
  /** The error when there's nothing in it. */
  nothing: Nothing;
}

export async function counted<T, Nothing extends string>(
  c: Counters,
  who: Who,
  r: Reading<T, Nothing>,
): Promise<({ ok: true; value: T } & Tokens) | Stopped<Nothing>> {
  const verdict = await c.usage.take(who, r.what);
  if (!verdict.ok)
    return {
      ok: false,
      status: 429,
      error: "limit",
      limit: verdict.limit,
      resetsAt: verdict.resetsAt,
    };
  const read = await r.read();
  if (!read.ok && read.reason === "unavailable") {
    await c.usage.giveBack(verdict.ticket);
    return { ok: false, status: 502, error: "reader" };
  }
  const tokens = { tokensIn: read.tokensIn, tokensOut: read.tokensOut };
  // Rule 8: a sign of abuse refuses the answer whole, and ends the day.
  const sign = read.ok ? r.sign(read.output) : read.reason;
  if (!read.ok || sign !== undefined) {
    await c.strikes.strike(verdict.ticket);
    return {
      ok: false,
      status: 422,
      error: "rejected",
      ...(sign !== undefined && { sign }),
      ...tokens,
    };
  }
  const value = r.check(read.output);
  if (value === null)
    return { ok: false, status: 422, error: r.nothing, ...tokens };
  return { ok: true, value, ...tokens };
}

/** What a read's log line says of it: counts and codes, never content. */
export function logged(
  read: ({ ok: true } & Tokens) | Stopped<string>,
): Partial<Tokens> & { error?: string; sign?: string } {
  if (read.ok) return { tokensIn: read.tokensIn, tokensOut: read.tokensOut };
  return {
    error: read.error,
    ...(read.status === 422 && {
      ...(read.sign !== undefined && { sign: read.sign }),
      tokensIn: read.tokensIn,
      tokensOut: read.tokensOut,
    }),
  };
}
