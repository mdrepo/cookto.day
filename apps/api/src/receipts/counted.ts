import { counted, type Counters, type Stopped } from "../ai/counted.js";
import type { Who } from "../usage/usage.js";
import type { Photo, Reader } from "./reader.js";
import { checkReceipt, type Receipt, signOfAbuse } from "./receipt.js";

// A photo already judged small and real, read within the limits (ADR 0028).
// The API's route and the bot (specs/277) both read this way; each says the
// outcome in its own words.

export interface Reading extends Counters {
  reader: Reader;
}

/** How a read went, with what its log line says. */
export type Counted =
  | {
      ok: true;
      receipt: Receipt;
      lines: number;
      tokensIn: number;
      tokensOut: number;
    }
  | Stopped<"not-a-receipt">;

export async function readCounted(
  r: Reading,
  who: Who,
  photo: Photo,
): Promise<Counted> {
  const read = await counted(r, who, {
    what: "receipts",
    read: () => r.reader.read(photo),
    sign: signOfAbuse,
    check: (output) => {
      const receipt = checkReceipt(output);
      return receipt.lines.length === 0 ? null : receipt;
    },
    nothing: "not-a-receipt",
  });
  if (!read.ok) return read;
  const { value: receipt, tokensIn, tokensOut } = read;
  const lines = receipt.lines.length;
  return { ok: true, receipt, lines, tokensIn, tokensOut };
}
