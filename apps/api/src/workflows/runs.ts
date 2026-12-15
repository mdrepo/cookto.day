import type { RunRow } from "@cookto/db";
import { iso, type MessengerDeps } from "../messenger/deps.js";
import { begin } from "./engine.js";

// A run's names and starts (ADR 0034): each run's id comes from what it's
// for, so the cron making it twice, or an action run twice, makes it once.

/** 8 characters from a seed, the same every time (FNV-1a, base 36). */
export function runId(seed: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `t${h.toString(36).padStart(7, "0")}`;
}

/** The planners' run for one household's tomorrow. */
export const tomorrowRun = (household: string, day: string) =>
  runId(`${household}:tomorrow:${day}`);

/**
 * What went to the cook for a day (specs/270): the plan, then each change,
 * numbered from 0, so the latest says what she has.
 */
export const sentRun = (household: string, day: string, n: number) =>
  runId(`${household}:${day}:sent:${String(n)}`);

export const minutes = (hhmm: string) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

export const dayOf = (run: RunRow) => String(run.about.date);

/** A run with this id made and started now, once. */
export async function startRun(
  d: MessengerDeps,
  household: string,
  id: string,
  run: { workflow: string; audience: string; about: Record<string, unknown> },
  /** When a run that waits for an answer stops waiting (specs/270). */
  expiresAt: string | null = null,
): Promise<void> {
  const w = d.workflows;
  if (!w || (await w.runs.get(id))) return;
  const now = iso(d.now());
  const made = await w.runs.create({
    id,
    household,
    ...run,
    dueAt: now,
    expiresAt,
    now,
  });
  await begin(d, made);
}

/** A run made and started now, once for its seed. */
export async function say(
  d: MessengerDeps,
  run: RunRow,
  seed: string,
  workflow: string,
  audience: string,
  about: Record<string, unknown>,
  expiresAt: string | null = null,
): Promise<void> {
  const id = runId(`${seed}:${workflow}`);
  await startRun(
    d,
    run.household,
    id,
    { workflow, audience, about },
    expiresAt,
  );
}
