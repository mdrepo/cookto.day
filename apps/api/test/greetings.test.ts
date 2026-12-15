import { describe, expect, test } from "bun:test";
import { evening, PLANNER_CHAT } from "./tomorrow-support.js";

// specs/309-greetings.md, criterion 1: a plain greeting gets greeted back
// — a fixed word list, give or take case, punctuation and an emoji, not
// understanding. Everything else keeps "I didn't catch that."

const texts = (s: { text: string }[]) => s.map((x) => x.text);

describe("1. Hi gets a hello", () => {
  test('"Hi", "hello!" and "hey 👋" are greeted; a question is not', async () => {
    const e = await evening();
    e.at("15:00");
    for (const word of ["Hi", "hello!", "hey 👋"]) {
      await e.say(PLANNER_CHAT, { kind: "text", text: word });
      expect(texts(e.to(PLANNER_CHAT))).toEqual([
        "Hello!",
        "Type / when you need me.",
      ]);
    }
    await e.say(PLANNER_CHAT, { kind: "text", text: "what's for dinner" });
    expect(texts(e.to(PLANNER_CHAT))).toEqual([
      "I didn't catch that.",
      "Type / to see what I can do.",
    ]);
  });
});
