import { describe, expect, test } from "bun:test";
import { EN, render } from "@cookto/templates";

// specs/285-warm-voice.md, criteria 6 to 8: the bot's words that no flow
// test already reads, word for word. The flows that send them are tested
// in start-in-telegram, commands, tomorrow and receipt-chat.

const say = (id: string, slots = {}) => render({ en: EN }, "en", id, slots);

describe("6. the bot's hello and setup", () => {
  test("codes, signing in and joining", () => {
    expect(say("bad_code").text).toBe(
      "That code didn't work.\nAsk the app for a fresh one.",
    );
    expect(say("signed_in").text).toBe(
      "You're signed in.\nHead back to the app.",
    );
    expect(say("joined").text).toBe(
      "You're in, welcome to the family kitchen.\nSign in on your phone to see the plan.",
    );
  });
});

describe("7. the bot's replies", () => {
  test("an empty list and a planner's day off", () => {
    expect(say("list_empty").text).toBe(
      "Nothing to buy. The fridge is winning.",
    );
    expect(say("tomorrow_self_off").text).toBe(
      "Got it.\nThe kitchen's closed tomorrow.",
    );
  });
});

describe("8. the bot names the cook", () => {
  test("never she or her", () => {
    const sunita = { cook: "Sunita", Cook: "Sunita" };
    expect(say("no_cooking_ask", sunita).buttons.map((b) => b.label)).toEqual([
      "Yes, tell Sunita",
      "Back",
    ]);
    expect(say("cmd_not_seen", sunita).text).toBe("Sunita hasn't seen it yet.");
    for (const [id, t] of Object.entries(EN))
      expect(
        `${id}: ${t.body} ${Object.values(t.buttons ?? {}).join(" ")}`,
      ).not.toMatch(/\b(she|her|hers)\b/i);
  });
});
