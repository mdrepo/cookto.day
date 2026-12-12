import type { Draft } from "@cookto/engine";
import { counted, type Counters } from "../ai/counted.js";
import type { Who } from "../usage/usage.js";
import type { RecipeReader, Told } from "./reader.js";
import { checkRecipe, recipeSign } from "./recipe.js";

// A recipe read within its limits (ADR 0036). The website's route and the
// bot both read this way; each says the outcome in its own words.

export interface RecipeReading extends Counters {
  reader: RecipeReader;
}

export const readRecipeCounted = (r: RecipeReading, who: Who, told: Told) =>
  counted(r, who, {
    what: "recipes",
    read: () => r.reader.read(told),
    sign: recipeSign,
    // A dish with no ingredient isn't one we can plan or shop for.
    check: (output): Draft | null => {
      const recipe = checkRecipe(output);
      return recipe.ingredients.length === 0 ? null : recipe;
    },
    nothing: "not-a-recipe",
  });
