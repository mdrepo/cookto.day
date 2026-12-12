import type { Draft } from "@cookto/engine";
import type { Call } from "./network.js";

// Reading a recipe someone wrote as they'd say it (specs/303): the words go
// to our API, and what comes back is its checked recipe, with what wasn't
// said left out. A refusal is an ApiError, as a receipt photo's is.

export interface RecipesApi {
  readRecipe(text: string): Promise<Draft>;
}

export const recipesApi = (call: Call): RecipesApi => ({
  readRecipe: (text) =>
    call("POST", "/api/recipes/read", undefined, { text }) as Promise<Draft>,
});
