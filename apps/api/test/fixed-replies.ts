import { expect } from "bun:test";
import type { Delivery } from "@cookto/messenger";

// The bot's fixed replies as people get them (specs/276): one sentence a
// message, in order, and only the first makes a sound.

/** The welcome (specs/305): the hello, what's kept, the first question. */
export const WELCOME = [
  "Hello! I'm here so nobody has to ask \"what's for dinner?\" again.",
  "Once you answer, I keep your Telegram name, your kitchen, and this chat for 90 days.",
  "Where's your kitchen?",
];

export const REPLIES = {
  connected: [
    "Connected.",
    "I'll send you tomorrow's plan each evening.",
    "What we send each other is kept for 90 days.",
    "Send /stop any time to stop, and it's all deleted.",
  ],
  badCode: ["That code didn't work.", "Ask the app for a fresh one."],
  signedIn: ["You're signed in.", "Head back to the app."],
  joined: [
    "You're in, welcome to the family kitchen.",
    "Sign in on your phone to see the plan.",
  ],
  removed: ["You've been removed.", "Nothing more will come from me."],
  stopped: ["Stopped and deleted.", "Nothing more will come from me."],
  welcome: WELCOME,
};

const quiet = (i: number) => (i > 0 ? { silent: true } : {});

/** What the channel delivers to `chat` for a reply's sentences. */
export const said = (chat: string, sentences: string[]): Delivery[] =>
  sentences.map((text, i) => ({
    chat,
    message: { kind: "text", text, ...quiet(i) },
    edits: undefined,
  }));

/** The welcome: "Where's your kitchen?" carries India and Singapore. */
export const welcomed = (chat: string): Delivery[] =>
  REPLIES.welcome.map((text, i, all) => ({
    chat,
    edits: undefined,
    message:
      i === all.length - 1
        ? // The buttons' values are the bot's own; the words are checked.
          (expect.objectContaining({
            kind: "buttons",
            text,
            ...quiet(i),
          }) as unknown as Delivery["message"])
        : { kind: "text", text, ...quiet(i) },
  }));
