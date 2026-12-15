import type { Message } from "@cookto/messenger";
import { EN, render } from "@cookto/templates";
import { CHANGE } from "../household/tomorrow-plan.js";
import type { MessengerDeps } from "./deps.js";

// What the bot says (spec #207), from its templates now (ADR 0034, specs/234),
// word for word, in English until a native speaker reviews other words (ADR
// 0012, 0031). The plan's own text comes from the app. A template's lines are
// a message each, and only the first makes a sound (specs/270, 276).

type Text = Extract<Message, { kind: "text" }>;

const linesOf = (text: string): Text[] =>
  text.split("\n").map((line, i) => ({
    kind: "text",
    text: line,
    ...(i > 0 && { silent: true }),
  }));

const say = (id: string) => linesOf(render({ en: EN }, "en", id).text);

export const WORDS = {
  connected: say("connected"),
  badCode: say("bad_code"),
  signedIn: say("signed_in"),
  joined: say("joined"),
  removed: say("removed"),
  stopped: say("stopped"),
} as const;

/** A message no question took (specs/284): one sentence a message. */
export const NOT_UNDERSTOOD = say("not_understood").map((m) => m.text);

// A plain greeting (specs/309): a fixed word list, like the commands, not
// understanding; case, punctuation and an emoji don't change it.
const GREETINGS = new Set([
  "hi",
  "hello",
  "hey",
  "namaste",
  "good morning",
  "good afternoon",
  "good evening",
]);

/** Whether the whole message is a greeting from the list. */
export const greeting = (said: string) =>
  GREETINGS.has(
    said
      .toLowerCase()
      .replace(/[\p{P}\p{S}]/gu, "")
      .replace(/\s+/g, " ")
      .trim(),
  );

/** The greeting's answer, one sentence a message. */
export const GREETED = say("greeted");

/**
 * A reply whose one button opens the app inside the chat, signing in there
 * (specs/260): "Set up your kitchen", or "Open cookto.day" again. The button
 * is under its last sentence.
 */
export function withApp(id: "welcome" | "welcome_back"): Message[] {
  const r = render({ en: EN }, "en", id, { page: CHANGE });
  const buttons = [r.buttons.map((b) => ({ label: b.label, app: CHANGE }))];
  return linesOf(r.text).map((m, i, all) =>
    i === all.length - 1 ? { ...m, kind: "buttons", buttons } : m,
  );
}

/**
 * Says it to a chat with no conversation: sent in order, not recorded. One
 * that doesn't arrive ends it, as the rest would make no sense alone.
 */
export async function tell(
  d: MessengerDeps,
  chat: string,
  messages: Message[],
): Promise<void> {
  try {
    for (const m of messages) await d.messenger.channel.deliver(chat, m);
  } catch {
    // Nobody to tell: they blocked the bot, or the channel is down.
  }
}
