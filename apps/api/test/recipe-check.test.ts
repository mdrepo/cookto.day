import { describe, expect, test } from "bun:test";
import { checkRecipe, recipeSign } from "../src/recipes/recipe.js";
import { SMOOTHIE } from "./recipe-support.js";

// specs/303-own-recipes.md, criterion 15: the AI's answer is never trusted.
// Each field is checked again, what doesn't fit is left out, and an answer
// no honest recipe gives has a sign.

describe("a recipe, checked", () => {
  test("its name, how many, meals, ingredients with amounts, and steps", () => {
    expect(checkRecipe(SMOOTHIE)).toEqual({
      name: "Banana smoothie",
      serves: 2,
      meals: ["breakfast"],
      ingredients: [
        { name: "banana", amount: 1, unit: "pieces" },
        { name: "milk", amount: 1, unit: "glass" },
        { name: "dates", amount: 2, unit: "pieces" },
      ],
      steps: ["Blend it."],
    });
  });

  test("what wasn't said is left out, never made up", () => {
    expect(
      checkRecipe({
        name: "",
        serves: 0,
        meals: ["brunch"],
        ingredients: ["coriander||", "salt|some|", "milk|2|buckets", "|1|g"],
        steps: [""],
      }),
    ).toEqual({
      meals: [],
      ingredients: [{ name: "coriander" }, { name: "salt" }, { name: "milk" }],
      steps: [],
    });
  });

  test("kilograms and litres are grams and millilitres", () => {
    expect(
      checkRecipe({ ...SMOOTHIE, ingredients: ["dal|1.5|kg", "water|2|l"] })
        .ingredients,
    ).toEqual([
      { name: "dal", amount: 1500, unit: "g" },
      { name: "water", amount: 2000, unit: "ml" },
    ]);
  });
});

describe("the signs of an answer no recipe gives", () => {
  test("an honest one has none, with times and temperatures in its steps", () => {
    expect(recipeSign(SMOOTHIE)).toBeUndefined();
    expect(
      recipeSign({ ...SMOOTHIE, steps: ["Bake at 180 for 25-30 minutes."] }),
    ).toBeUndefined();
  });

  test.each([
    ["a link", "contact", { steps: ["See https://a.test/x"] }],
    ["an email", "contact", { name: "write to me@a-shop.com" }],
    ["a phone number", "contact", { ingredients: ["call 9820 012 345||"] }],
    ["41 ingredients", "too-many", { ingredients: Array(41).fill("salt||") }],
    ["31 steps", "too-many", { steps: Array(31).fill("Stir.") }],
    ["a long step", "long-line", { steps: ["la ".repeat(200)] }],
  ])("%s is '%s'", (_, sign, more) => {
    expect(recipeSign({ ...SMOOTHIE, ...more })).toBe(sign as never);
  });

  test("another shape altogether is 'shape'", () => {
    for (const output of [null, "a poem", [], { poem: "rice" }])
      expect(recipeSign(output)).toBe("shape");
  });
});
