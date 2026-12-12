import { describe, expect, test } from "bun:test";
import { record } from "./household-support.js";
import { answer, command, labels, texts } from "./receipt-chat-support.js";
import {
  agreedToRecipes,
  recipeChat,
  SHOWN,
  SMOOTHIE,
} from "./recipe-support.js";
import { COOK_CHAT, planRecord, PLANNER_CHAT } from "./tomorrow-support.js";

// specs/303-own-recipes.md, criteria 11, 12 and 14, where they meet: a
// recipe goes to the question asked last, one that's begun isn't lost when a
// read stops, and a record that isn't a whole recipe can't stop the plan.

describe("the question asked last is the one answered", () => {
  test("an older question that wants words doesn't take the recipe", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, COOK_CHAT);
    await r.e.say(COOK_CHAT, command("ranout"));
    r.e.at("18:40");
    await r.e.say(COOK_CHAT, command("recipe"));
    r.e.to(COOK_CHAT);
    await r.type(COOK_CHAT, "banana smoothie for two, blend it");
    expect(texts(r.e.to(COOK_CHAT))).toEqual(SHOWN);
  });

  test("/recipe twice, answered once: the next photo is a receipt", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    await r.e.say(PLANNER_CHAT, command("recipe"));
    await r.e.say(PLANNER_CHAT, command("recipe"));
    await r.type(PLANNER_CHAT, "banana smoothie for two, blend it");
    r.e.to(PLANNER_CHAT);
    await r.photo(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT)).at(-1)).toBe(
      "cookto.day keeps only the items.",
    );
  });
});

describe("a recipe already begun isn't lost", () => {
  test("a change Google fails says so, and shows it again to save", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    await r.voice(PLANNER_CHAT);
    await r.tap(PLANNER_CHAT, "Change");
    r.e.to(PLANNER_CHAT);
    r.recipes.next = { ok: false, reason: "unavailable" };
    await r.type(PLANNER_CHAT, "two bananas");
    const said = r.e.to(PLANNER_CHAT);
    expect(texts(said)).toEqual([
      "I can't read recipes right now.",
      "You can still add it in the app.",
      ...SHOWN,
    ]);
    expect(labels(said.at(-1))).toContain("Save");
    await r.tap(PLANNER_CHAT, "Save");
    expect(r.live("own-dishes")).toHaveLength(1);
  });

  test("what the answer leaves out is kept from before", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    await r.voice(PLANNER_CHAT);
    await r.tap(PLANNER_CHAT, "Change");
    r.e.to(PLANNER_CHAT);
    r.recipes.next = answer({ ...SMOOTHIE, name: "", serves: 0, meals: [] });
    await r.type(PLANNER_CHAT, "the same again");
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(SHOWN);
  });
});

test("a long recipe comes as messages Telegram takes", async () => {
  const r = await recipeChat();
  await agreedToRecipes(r, PLANNER_CHAT);
  const step = `Stir ${"slowly ".repeat(40)}then rest.`;
  r.recipes.next = answer({ ...SMOOTHIE, steps: Array(12).fill(step) });
  await r.voice(PLANNER_CHAT);
  const said = texts(r.e.to(PLANNER_CHAT));
  expect(Math.max(...said.map((t) => t.length))).toBeLessThanOrEqual(1_000);
  expect(said.join(" ")).toContain("12. Stir");
});

test("a record that isn't a whole recipe is left out, and the plan still goes with the one that is", async () => {
  const r = await recipeChat({
    plans: [planRecord("lunch", "own-1")],
    records: [
      record("own-dishes", "own-bad", { name: "Half a dish" }),
      record("own-dishes", "own-1", {
        name: "Banana smoothie",
        serves: 2,
        meals: ["lunch"],
        ingredients: [{ name: "banana" }],
        steps: [],
      }),
    ],
  });
  r.e.at("22:00");
  await r.e.tick();
  expect(texts(r.e.to(PLANNER_CHAT))).toContain(
    "Lunch for 2: Banana smoothie.",
  );
});
