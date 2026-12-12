import {
  type AppPack,
  createChanges,
  createOwnDishes,
  createReceiptAnswers,
  OWN_PACK,
} from "@cookto/data";
import type { Households } from "@cookto/db";
import { loadOwnDishes, type PlanMeal } from "@cookto/usecases";
import { ingredientWords, stepWords, type Word } from "../recipes/words.js";
import { householdStore } from "./record-store.js";

// The household's own dishes on the server (specs/303): one more pack after
// its cuisines', read through the phones' own repositories, so the plan, the
// list and the ideas know them; and the recipe the cook gets, as the Recipes
// page opens without signing in and has only our packs.

const repositories = (households: Households, household: string) => {
  const now = () => new Date().toISOString();
  const store = householdStore(households, household, now);
  const o = { changes: createChanges(), now };
  return {
    own: createOwnDishes(store, o),
    kept: createReceiptAnswers(store, o),
  };
};

/** Their own dishes as a pack; none when they have none. */
export async function ownPacks(
  households: Households,
  household: string,
  packs: readonly AppPack[],
): Promise<AppPack[]> {
  const { own, kept } = repositories(households, household);
  const all = await own.reader.all();
  if (all.dishes.length + all.removed.length === 0) return [];
  const { ownPack } = await loadOwnDishes();
  return [ownPack(all, packs, await kept.reader.answers())];
}

/** Whether a dish is their own, removed since or not. */
export const isOwn = (packs: readonly AppPack[], dish: string) =>
  packs.some(
    (p) =>
      p.id === OWN_PACK &&
      [...p.dishes, ...(p.removed ?? [])].some((d) => d.id === dish),
  );

/** One recipe in words, for the people eating. */
export interface CookRecipe {
  dish: string;
  n: number;
  ingredients: string;
  steps: string;
}

/** The recipes of the household's own dishes among these meals, each once. */
export async function cookRecipes(
  households: Households,
  household: string,
  meals: readonly PlanMeal[],
  word: Word,
): Promise<CookRecipe[]> {
  if (meals.length === 0) return [];
  const all = await repositories(households, household).own.reader.all();
  const own = new Map([...all.removed, ...all.dishes].map((d) => [d.id, d]));
  const once = new Map(meals.map((m) => [`${m.id}:${String(m.n)}`, m]));
  return [...once.values()].flatMap(({ id, n }) => {
    const dish = own.get(id);
    if (!dish) return [];
    const ingredients = ingredientWords(
      dish.ingredients,
      n / dish.serves,
      word,
    );
    return [{ dish: dish.name, n, ingredients, steps: stepWords(dish.steps) }];
  });
}
