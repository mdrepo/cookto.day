import { expect, test } from "bun:test";
import { SECRET_HEADER, telegram } from "../src/telegram.js";

// specs/303-own-recipes.md, criterion 8, at Telegram's edge: a voice note is
// an event of its own, its reference and how long it is, never the sound.

const SECRET = "made-up-secret";

test("a voice note: its reference and its length in seconds", () => {
  const parsed = telegram({
    token: "123456:made-up-token",
    secret: SECRET,
    send: () => Promise.reject(new Error("no network")),
  }).parse(
    JSON.stringify({
      update_id: 31,
      message: {
        message_id: 12,
        chat: { id: 123 },
        voice: { file_id: "v-1", duration: 34, mime_type: "audio/ogg" },
      },
    }),
    new Headers({ [SECRET_HEADER]: SECRET }),
  );
  expect(parsed?.event).toEqual({ kind: "voice", ref: "v-1", seconds: 34 });
});
