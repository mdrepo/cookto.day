import { describe, expect, test } from "bun:test";
import { ideasFor } from "../src/household/ideas.js";
import { record } from "./household-support.js";
import { texts } from "./receipt-chat-support.js";
import { recipeChat } from "./recipe-support.js";
import { COOK_CHAT, planRecord, PLANNER_CHAT } from "./tomorrow-support.js";

// specs/303-own-recipes.md, criteria 13 and 16: the cook gets the recipe of
// a household's own dish with the plan, as the Recipes page can't show it;
// and no other household ever has it.

const own = (more: Record<string, unknown> = {}) =>
  record("own-dishes", "own-1", {
    name: "Banana smoothie",
    serves: 1,
    meals: ["lunch"],
    ingredients: [
      { name: "banana", amount: 1, unit: "pieces" },
      { name: "milk", amount: 1, unit: "glass" },
      { name: "dates" },
    ],
    steps: ["Blend it."],
    ...more,
  });

const RECIPE = [
  "Banana smoothie, for 2:",
  "Banana (2), milk (2 glasses), dates.",
  "Blend it.",
];

describe("13. the cook gets the recipe", () => {
  test("after the plan, for the people eating", async () => {
    const r = await recipeChat({
      plans: [planRecord("lunch", "own-1"), planRecord("dinner", "dal-tadka")],
      records: [own()],
    });
    r.e.at("22:00");
    await r.e.tick();
    expect(texts(r.e.to(PLANNER_CHAT))).toContain(
      "Lunch for 2: Banana smoothie.",
    );
    await r.e.press(PLANNER_CHAT, "Send it");
    const said = r.e.to(COOK_CHAT);
    const plan = said.findIndex((s) => s.text.startsWith("Tap Got it"));
    expect(texts(said).slice(plan + 1)).toEqual(RECIPE);
    // The Recipes page knows only our packs' dishes.
    const page = said[plan]?.buttons.find((b) => b.label === "Recipes");
    expect(page && "app" in page ? page.app : "").toContain(
      "d=dinner.dal-tadka.2",
    );
  });

  test("a plan of only its own dishes has no Recipes page to open", async () => {
    const r = await recipeChat({
      plans: [planRecord("lunch", "own-1")],
      records: [own()],
    });
    r.e.at("22:00");
    await r.e.tick();
    await r.e.press(PLANNER_CHAT, "Send it");
    const said = r.e.to(COOK_CHAT);
    expect(said.flatMap((s) => s.buttons).map((b) => b.label)).toEqual([
      "Got it",
    ]);
    expect(texts(said).slice(-3)).toEqual(RECIPE);
  });

  test("a plan of our dishes is sent as it was", async () => {
    const r = await recipeChat();
    r.e.at("22:00");
    await r.e.tick();
    await r.e.press(PLANNER_CHAT, "Send it");
    expect(texts(r.e.to(COOK_CHAT)).at(-1)).toBe(
      "Tap Got it once you've seen it.",
    );
  });

  test("changed to its own dish after the plan went, the recipe goes too", async () => {
    const r = await recipeChat({ records: [own()] });
    r.e.at("22:00");
    await r.e.tick();
    await r.e.press(PLANNER_CHAT, "Send it");
    r.e.to(COOK_CHAT);
    await r.e.pushed(planRecord("lunch", "own-1", 2));
    r.e.at("22:03");
    await r.e.tick();
    expect(texts(r.e.to(COOK_CHAT)).slice(-3)).toEqual(RECIPE);
  });
});

describe("16. only this household's", () => {
  const ideas = async (r: Awaited<ReturnType<typeof recipeChat>>) =>
    (
      await ideasFor(
        r.e.h.deps.households,
        r.e.household,
        "2026-10-21",
        "lunch",
        () => new Date(r.e.h.clock.now).toISOString(),
      )
    ).ideas.map((i) => i.name);

  test("its own dish is among its ideas, and not another's", async () => {
    const pantry = ["Q503", "Q8495", "dates"].map((ingredient, i) =>
      record("pantry", `p-${String(i)}`, {
        ingredient,
        boughtOn: "2026-10-20",
      }),
    );
    const mine = await recipeChat({ records: [own(), ...pantry] });
    const theirs = await recipeChat({ records: pantry });
    expect(await ideas(mine)).toContain("Banana smoothie");
    expect(await ideas(theirs)).not.toContain("Banana smoothie");
  });
});
