import type { Received } from "@cookto/messenger";
import { type InChat, word } from "../receipts/chat.js";
import type { MessengerDeps } from "./deps.js";
import { tell, withApp } from "./words.js";

// Who sent a photo, a file or a voice note that no question was waiting for
// (specs/277, specs/303). Someone with no household is welcomed, as a
// command is; with the bot off, it says so.

type Who = InChat | "stranger" | "off";

export async function whoSent(d: MessengerDeps, got: Received): Promise<Who> {
  const c = got.conversation;
  const member = c?.owner.kind === "member" ? c.owner.id : null;
  const who = member && (await d.households.whose(member).catch(() => null));
  if (!member || !who) return "stranger";
  const home = (await d.households.list()).find((h) => h.id === who.household);
  if (!d.workflows || d.workflows.off || home?.botOff) return "off";
  const seed = got.message?.id ?? String(d.now());
  return { d, household: who.household, member, seed };
}

/** Said at once, outside any run: the bot is off, or they're a stranger. */
export async function turnedAway(
  d: MessengerDeps,
  got: Received,
  who: "stranger" | "off",
) {
  if (who === "off" && got.conversation) {
    const text = word(d, "cmd_switched_off");
    await d.messenger.send(got.conversation.id, { kind: "text", text });
    d.after(d.messenger.drain());
    return "off";
  }
  await tell(d, got.chat, withApp("welcome"));
  return "stranger";
}
