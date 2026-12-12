import { describe, expect, test } from "bun:test";
import { answer, command, labels, texts } from "./receipt-chat-support.js";
import {
  agreedToRecipes,
  recipeChat,
  SHOWN,
  SMOOTHIE,
} from "./recipe-support.js";
import { COOK_CHAT, PLANNER_CHAT } from "./tomorrow-support.js";

// specs/303-own-recipes.md, criteria 8 to 12: a voice note agreed to once,
// only what's missing asked, shown before it's saved, changed in words, and
// typed words or a photo after /recipe.

const CONSENT = [
  "Before I read it: your recipe goes to Google's Gemini.",
  "Google keeps it a short while only to check for abuse, and never trains on it.",
  "cookto.day keeps only the recipe.",
];

describe("8. a voice note, agreed to once", () => {
  test("nothing goes to Google until Read it; Don't sends nothing; agreed once", async () => {
    const r = await recipeChat();
    await r.voice(COOK_CHAT);
    const asked = r.e.to(COOK_CHAT);
    expect(texts(asked)).toEqual(CONSENT);
    expect(labels(asked.at(-1))).toEqual(["Read it", "Don't"]);
    await r.tap(COOK_CHAT, "Don't");
    expect(texts(r.e.to(COOK_CHAT))).toEqual(["Okay, I won't read it."]);
    expect(r.recipes.told).toHaveLength(0);
    expect(r.counts.counted()).toBe(0);

    await r.voice(COOK_CHAT);
    r.e.to(COOK_CHAT);
    await r.tap(COOK_CHAT, "Read it");
    expect(texts(r.e.to(COOK_CHAT))).toEqual(SHOWN);
    expect(r.recipes.told[0]?.said).toMatchObject({
      kind: "file",
      type: "audio/ogg",
    });
    await r.voice(COOK_CHAT);
    expect(texts(r.e.to(COOK_CHAT))).toEqual(SHOWN);
    // Each person agrees for themselves, and apart from receipts.
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(CONSENT);
  });
});

describe("9. it asks only for what's missing", () => {
  test("how many, then which meal, then it's shown", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    r.recipes.next = answer({ ...SMOOTHIE, serves: 0, meals: [] });
    await r.voice(PLANNER_CHAT);
    const serves = r.e.to(PLANNER_CHAT);
    expect(texts(serves)).toEqual(["How many people does that make?"]);
    expect(labels(serves[0])).toEqual(["1", "2", "3", "4"]);
    await r.tap(PLANNER_CHAT, "2");
    const meals = r.e.to(PLANNER_CHAT);
    expect(texts(meals)).toEqual(["Which meal is it for?"]);
    expect(labels(meals[0])).toEqual([
      "Breakfast",
      "Lunch or dinner",
      "Snack",
      "Any meal",
    ]);
    await r.tap(PLANNER_CHAT, "Breakfast");
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(SHOWN);
    expect(r.recipes.told).toHaveLength(1);
  });

  test("its name, typed; a family of six types its number", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    r.recipes.next = answer({ ...SMOOTHIE, name: "", serves: 0 });
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(["What do you call it?"]);
    await r.type(PLANNER_CHAT, "Monday smoothie");
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual([
      "How many people does that make?",
    ]);
    await r.type(PLANNER_CHAT, "6");
    expect(texts(r.e.to(PLANNER_CHAT))[0]).toBe(
      "Got it: Monday smoothie, for 6.",
    );
  });

  test("answered by voice, it's read with the recipe so far", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    r.recipes.next = answer({ ...SMOOTHIE, name: "" });
    await r.voice(PLANNER_CHAT);
    r.e.to(PLANNER_CHAT);
    r.recipes.next = answer(SMOOTHIE);
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(SHOWN);
    expect(r.recipes.told[1]?.soFar?.serves).toBe(2);
  });
});

describe("10. check, then save", () => {
  test("Save adds it for the household, once however often it's pressed", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, COOK_CHAT);
    await r.voice(COOK_CHAT);
    expect(labels(r.e.to(COOK_CHAT).at(-1))).toEqual([
      "Save",
      "Change",
      "Cancel",
    ]);
    expect(r.live("own-dishes")).toEqual([]);
    await r.tap(COOK_CHAT, "Save");
    expect(texts(r.e.to(COOK_CHAT))).toEqual([
      "Saved.",
      "Banana smoothie is in your dishes now.",
    ]);
    await r.tap(COOK_CHAT, "Save");
    expect(r.live("own-dishes")).toMatchObject([
      {
        name: "Banana smoothie",
        serves: 2,
        meals: ["breakfast"],
        ingredients: [
          { name: "banana", amount: 1, unit: "pieces" },
          { name: "milk", amount: 1, unit: "glass" },
          { name: "dates", amount: 2, unit: "pieces" },
        ],
        steps: ["Blend it."],
      },
    ]);
  });

  test("Cancel saves nothing", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    await r.voice(PLANNER_CHAT);
    r.e.to(PLANNER_CHAT);
    await r.tap(PLANNER_CHAT, "Cancel");
    expect(texts(r.e.to(PLANNER_CHAT))).toEqual(["Okay, not saved."]);
    expect(r.live("own-dishes")).toEqual([]);
  });

  test("an amount nobody said isn't made up, and steps are numbered", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    r.recipes.next = answer({
      ...SMOOTHIE,
      meals: ["lunch", "dinner"],
      ingredients: ["dal|150|g", "coriander||", "salt|0.5|tsp"],
      steps: ["Boil the dal.", "Add salt."],
    });
    await r.voice(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT)).slice(1)).toEqual([
      "For lunch and dinner.",
      "Dal (150 g), coriander, salt (0.5 tsp).",
      "1. Boil the dal. 2. Add salt.",
    ]);
  });
});

describe("11. change it in words", () => {
  test("the correction is read with the recipe so far, and shown again", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    await r.voice(PLANNER_CHAT);
    r.e.to(PLANNER_CHAT);
    for (const change of [
      () => r.type(PLANNER_CHAT, "two bananas, and no dates"),
      () => r.voice(PLANNER_CHAT),
    ]) {
      await r.tap(PLANNER_CHAT, "Change");
      expect(texts(r.e.to(PLANNER_CHAT))).toEqual(["What should I change?"]);
      r.recipes.next = answer({
        ...SMOOTHIE,
        ingredients: ["banana|2|pieces", "milk|1|glass"],
      });
      await change();
      expect(texts(r.e.to(PLANNER_CHAT))[2]).toBe(
        "Banana (2), milk (1 glass).",
      );
    }
    expect(r.recipes.told[1]).toMatchObject({
      soFar: { name: "Banana smoothie", serves: 2 },
      said: { kind: "text", text: "two bananas, and no dates" },
    });
    expect(r.live("own-dishes")).toEqual([]);
  });
});

describe("12. typed, or a photo", () => {
  test("/recipe is in every member's menu, and asks for the dish", async () => {
    const { e } = await recipeChat();
    for (const chat of [PLANNER_CHAT, COOK_CHAT]) {
      const menu = e.h.channel.menus.get(chat) ?? [];
      expect(menu.find((c) => c.command === "recipe")?.description).toBe(
        "Add a recipe",
      );
      await e.say(chat, command("recipe"));
      expect(texts(e.to(chat))).toEqual([
        "Tell me the dish.",
        "Type it, record it, or send a photo.",
      ]);
    }
  });

  test("after /recipe, typed words and a photo are read as a recipe", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    for (const tell of [
      () => r.type(PLANNER_CHAT, "banana smoothie for two, blend it"),
      () => r.photo(PLANNER_CHAT),
    ]) {
      await r.e.say(PLANNER_CHAT, command("recipe"));
      r.e.to(PLANNER_CHAT);
      await tell();
      expect(texts(r.e.to(PLANNER_CHAT))).toEqual(SHOWN);
    }
    expect(r.recipes.told.map((t) => t.said)).toMatchObject([
      { kind: "text", text: "banana smoothie for two, blend it" },
      { kind: "file", type: "image/jpeg" },
    ]);
    expect(r.ai.seen).toHaveLength(0);
  });

  test("without /recipe a photo is a receipt, and words aren't caught", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    await r.photo(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT)).at(-1)).toBe(
      "cookto.day keeps only the items.",
    );
    await r.type(PLANNER_CHAT, "banana smoothie for two");
    expect(texts(r.e.to(PLANNER_CHAT))[0]).toBe("I didn't catch that.");
    expect(r.recipes.told).toHaveLength(0);
  });

  test("half an hour after /recipe, it has stopped waiting", async () => {
    const r = await recipeChat();
    await agreedToRecipes(r, PLANNER_CHAT);
    await r.e.say(PLANNER_CHAT, command("recipe"));
    r.e.at("19:05");
    await r.e.tick();
    r.e.to(PLANNER_CHAT);
    await r.photo(PLANNER_CHAT);
    expect(texts(r.e.to(PLANNER_CHAT)).at(-1)).toBe(
      "cookto.day keeps only the items.",
    );
  });
});
