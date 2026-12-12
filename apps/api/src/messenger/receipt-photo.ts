import type { Received } from "@cookto/messenger";
import { agreedRun, readInChat, say, word } from "../receipts/chat.js";
import { runId, startRun } from "../workflows/tomorrow.js";
import type { MessengerDeps } from "./deps.js";
import { turnedAway, whoSent } from "./in-chat.js";

// A photo no question was waiting for is a receipt (specs/277): asked once
// per member before it goes to Google, then read. A file gets "photos only,
// for now".

export async function receiptPhoto(
  d: MessengerDeps,
  got: Received,
  ref: string,
): Promise<string> {
  const c = await whoSent(d, got);
  if (typeof c === "string") return `receipt-${await turnedAway(d, got, c)}`;
  if (!d.receipts?.reader) {
    await say(c, "off", word(d, "receipt_not_working"));
    return "receipt-switched-off";
  }
  if (!(await d.workflows?.runs.get(agreedRun(c.member)))) {
    await startRun(d, c.household, runId(`${c.seed}:receipt-ask`), {
      workflow: "receipt_ask",
      audience: c.member,
      about: { ref },
    });
    return "receipt-ask";
  }
  return readInChat(c, ref);
}

export async function receiptFile(
  d: MessengerDeps,
  got: Received,
): Promise<string> {
  const c = await whoSent(d, got);
  if (typeof c === "string") return `receipt-${await turnedAway(d, got, c)}`;
  await say(c, "file", word(d, "receipt_file"));
  return "receipt-file";
}
