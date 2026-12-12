import type { Delivery } from "@cookto/messenger";

// The bot's fixed replies as people get them (specs/276): one sentence a
// message, in order, and only the first makes a sound.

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
  welcome: [
    "Hello! I'm here so nobody has to ask \"what's for dinner?\" again.",
    "Setting up takes a minute.",
  ],
};

const quiet = (i: number) => (i > 0 ? { silent: true } : {});

/** What the channel delivers to `chat` for a reply's sentences. */
export const said = (chat: string, sentences: string[]): Delivery[] =>
  sentences.map((text, i) => ({
    chat,
    message: { kind: "text", text, ...quiet(i) },
    edits: undefined,
  }));

/** The welcome: its button sits under its last sentence. */
export const welcomed = (chat: string): Delivery[] =>
  REPLIES.welcome.map((text, i, all) => ({
    chat,
    edits: undefined,
    message:
      i === all.length - 1
        ? {
            kind: "buttons",
            text,
            buttons: [
              [
                {
                  label: "Set up your kitchen",
                  app: "https://cookto.day/?from=telegram",
                },
              ],
            ],
            ...quiet(i),
          }
        : { kind: "text", text, ...quiet(i) },
  }));
