import { describe, expect, test } from "bun:test";
import { answer, texts } from "./receipt-chat-support.js";
import { agreedToRecipes, recipeChat, SMOOTHIE } from "./recipe-support.js";
import { PLANNER_CHAT } from "./tomorrow-support.js";

// specs/303-own-recipes.md, criteria 14 and 15: what stops a read, in plain
// words, with nothing saved; what Google fails isn't counted; and an answer
// no honest recipe gives ends the household's recipe reads for the day.

const OFF = [
  "I can't read recipes right now.",
  "You can still add it in the app.",
];
const LIMIT = [
  "That's all the recipes I can read today.",
  "You can still add it in the app.",
];

describe("14. what stops a read", () => {
  test("a voice note over 2 minutes never goes to Google", async () => {
    const r = await recipeChat();
    await r.voice(PLANNER_CHAT, 121);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual([
      "That's a long one.",
      "Keep it under 2 minutes.",
    ]);
    expect(r.recipes.told).toHaveLength(0);
  });

  test("no recipe in it", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    r.recipes.next = answer({ ...SMOOTHIE, ingredients: [] });
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual([
      "I couldn't hear a recipe in that.",
      "Tell me its name and what goes in it.",
    ]);
  });

  test("the household's 10 a day, apart from its receipts", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    for (let i = 0; i < 9; i++) await r.voice(PLANNER_CHAT);
    r.e.to(PLANNER_CHAT);
    expect(r.recipes.told).toHaveLength(9);
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(LIMIT);
    expect(r.recipes.told).toHaveLength(9);
    expect(
      (await r.counts.usage.take({ household: r.e.household, address: "a" }))
        .ok,
    ).toBe(true);
  });

  test("off, or Google or Telegram failing: said, and not counted", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    const counted = r.counts.counted();
    r.recipes.next = { ok: false, reason: "unavailable" };
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(OFF);
    await r.e.say(PLANNER_CHAT, { kind: "voice", ref: "lost", seconds: 5 });
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(OFF);
    expect(r.counts.counted()).toBe(counted);

    const off = await recipeChat();
    if (off.e.h.deps.recipes) off.e.h.deps.recipes.reader = null;
    await off.voice(PLANNER_CHAT);
    expect(texts(off.e.to(PLANNER_CHAT))).toEqual(OFF);
    expect(off.counts.counted()).toBe(0);
  });
});

describe("15. an answer no recipe gives", () => {
  test("is refused whole, ends the day's reads, and only its sign is logged", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    r.recipes.next = answer({
      ...SMOOTHIE,
      steps: ["Order at www.win-a-prize.com"],
    });
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(LIMIT);
    r.recipes.next = answer(SMOOTHIE);
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(LIMIT);
    expect(r.recipes.told).toHaveLength(1);
    const logged = r.e.h.logged.filter((l) => l.route === "recipes/telegram");
    expect(logged.map((l) => l.sign).filter(Boolean)).toEqual(["contact"]);
    expect(JSON.stringify(r.e.h.logged)).not.toContain("win-a-prize");
    expect(JSON.stringify(r.e.h.logged)).not.toContain("smoothie");
  });
});
