// What comes back from the AI, and how we check it (ADR 0028, 0036): its
// answer is never trusted, whether it read a receipt or a recipe.

/**
 * - `unavailable`: the provider refused, failed or didn't answer in time.
 *   No answer came back, so the read is given back.
 * - `cut-off`: it answered, and billed for it, up to the length cap.
 * - `unreadable`: it answered, and billed for it, but blocked or not JSON.
 * The last two still count, and are signs of abuse (spec #129, rule 8).
 */
export type ReaderResult =
  | { ok: true; output: unknown; tokensIn: number; tokensOut: number }
  | { ok: false; reason: "unavailable" }
  | {
      ok: false;
      reason: "cut-off" | "unreadable";
      tokensIn: number;
      tokensOut: number;
    };

type Fields = Record<string, unknown>;

export const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Printable text, one line, within a length; anything else is dropped. */
export function text(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const clean = value.replace(/\p{C}/gu, " ").replace(/\s+/g, " ").trim();
  return clean.length > 0 && clean.length <= max ? clean : undefined;
}

/**
 * A link, an email address, or a long number such as a phone or card
 * number: what an injected instruction would want someone to see.
 */
export function contact(value: string): boolean {
  return (
    /:\/\/|www\.|\.(com|net|org|io|sg)\b/i.test(value) ||
    /[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(value) ||
    /\d{8,}/.test(value.replace(/[\s()+-]/g, ""))
  );
}
