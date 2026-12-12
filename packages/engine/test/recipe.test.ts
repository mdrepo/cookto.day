import { describe, expect, test } from "bun:test";
import { nameIndex } from "../src/names.js";
import { foodNamed, recipeNeeds } from "../src/recipe.js";

// specs/303-own-recipes.md: what makes a household's own recipe complete,
// what's still to ask, in the order the bot asks it, and which food an
// ingredient's name is.

const SMOOTHIE = {
  name: "Banana smoothie",
  serves: 2,
  meals: ["breakfast" as const],
  ingredients: [{ name: "banana", amount: 1, unit: "pieces" as const }],
  steps: [],
};

describe("what a recipe still needs", () => {
  test("nothing once it has a name, an ingredient, how many and a meal", () => {
    expect(recipeNeeds(SMOOTHIE)).toEqual([]);
  });

  test("each thing it doesn't have, the name first", () => {
    expect(recipeNeeds({})).toEqual(["name", "ingredients", "serves", "meals"]);
    expect(
      recipeNeeds({ ...SMOOTHIE, name: "  ", serves: 0, meals: [] }),
    ).toEqual(["name", "serves", "meals"]);
  });

  test("an ingredient with no name doesn't count; one with no amount does", () => {
    expect(recipeNeeds({ ...SMOOTHIE, ingredients: [{ name: " " }] })).toEqual([
      "ingredients",
    ]);
    expect(
      recipeNeeds({ ...SMOOTHIE, ingredients: [{ name: "coriander" }] }),
    ).toEqual([]);
  });
});

describe("the food an ingredient names", () => {
  const index = nameIndex(
    [
      { id: "Q503", names: ["banana", "kela"] },
      { id: "Q34172", names: ["butter"] },
    ],
    { chilli: ["green-chilli", "red-chilli"] },
  );

  test("its whole name, in any language, one or many", () => {
    expect(foodNamed("Bananas", index, {})).toBe("Q503");
    expect(foodNamed("kela", index, {})).toBe("Q503");
  });

  test("never a food inside another's name: peanut butter isn't butter", () => {
    expect(foodNamed("peanut butter", index, {})).toBeNull();
  });

  test("a word that could be two foods is the one the household said before", () => {
    expect(foodNamed("chilli", index, {})).toBeNull();
    expect(
      foodNamed("Chilli", index, { chilli: { food: "green-chilli" } }),
    ).toBe("green-chilli");
  });
});
