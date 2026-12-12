import {
  type AppPack,
  OWN_PACK,
  type OwnDish,
  type OwnDishes,
  type RecipesApi,
} from "@cookto/data";
import type { OwnDishesReader, PantryReader } from "@cookto/data/read";
import type { OwnDishesWriter, RecipesAgreedWriter } from "@cookto/data/write";
import { ApiError } from "@cookto/data/network";
import {
  type Answer,
  type Draft,
  foodNamed,
  type Recipe,
  recipeNeeds,
  type RecipePart,
  tidy,
  tidyRecipe,
} from "@cookto/engine";

// A household's own dishes (specs/303): added, changed and removed, read as
// one more pack, so the plan, the list and the bot treat them as any other
// dish. Reached through `loadOwnDishes`, once there's a dish of their own.

export interface Own {
  own: { reader: OwnDishesReader; writer: OwnDishesWriter };
  /** What's in the fridge, so a food keeps the spelling it has there. */
  pantry?: { reader: PantryReader };
}

/** Saved under its id, or what it still needs. */
export type Saved = { id: string } | { needs: RecipePart[] };

/** A new dish; the same id twice adds it once. */
export async function addOwnDish(
  k: Own,
  recipe: Draft,
  id?: string,
): Promise<Saved> {
  const whole = await complete(k, recipe);
  if ("needs" in whole) return whole;
  return { id: await k.own.writer.add(whole.recipe, id) };
}

export async function changeOwnDish(
  k: Own,
  id: string,
  recipe: Draft,
): Promise<Saved> {
  const whole = await complete(k, recipe);
  if ("needs" in whole) return whole;
  await k.own.writer.change(id, whole.recipe);
  return { id };
}

export function removeOwnDish(k: Own, id: string): Promise<void> {
  return k.own.writer.remove(id);
}

/** The recipe as it's kept, its foods spelled as the fridge has them. */
async function complete(
  k: Own,
  r: Draft,
): Promise<{ recipe: Recipe } | { needs: RecipePart[] }> {
  const needs = recipeNeeds(r);
  const { name, serves, meals, ingredients, steps = [] } = r;
  if (needs.length > 0 || !name || !serves || !meals || !ingredients)
    return { needs };
  const spelled = new Map(
    (await k.pantry?.reader.items())?.map((i) => [
      tidy(i.ingredient),
      i.ingredient,
    ]),
  );
  const recipe = tidyRecipe({ ...r, name, serves, meals, ingredients, steps });
  return {
    recipe: {
      ...recipe,
      ingredients: recipe.ingredients.map((i) => ({
        ...i,
        name: spelled.get(tidy(i.name)) ?? i.name,
      })),
    },
  };
}

const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/**
 * The household's own dishes as a pack: each ingredient the food we know by
 * its name in any loaded cuisine, else its typed words, one id however it's
 * written. Amounts are for one person, as a pack's are.
 */
export function ownPack(
  own: OwnDishes,
  packs: readonly AppPack[],
  answers: Readonly<Record<string, Answer>>,
): AppPack {
  const index = {
    foods: new Map(packs.flatMap((p) => Object.entries(p.names ?? {}))),
    ask: new Map(packs.flatMap((p) => Object.entries(p.ask ?? {}))),
  };
  const typed: Record<string, string> = {};
  const idOf = (name: string) =>
    foodNamed(name, index, answers) ?? (typed[tidy(name)] ??= name);
  const dishOf = (d: OwnDish): AppPack["dishes"][number] => {
    const measures = d.ingredients.map(
      ({ amount, unit }): [number, NonNullable<typeof unit>] | null =>
        amount === undefined || unit === undefined
          ? null
          : [amount / d.serves, unit],
    );
    return {
      id: d.id,
      slots: d.meals,
      ingredients: d.ingredients.map((i) => idOf(i.name)),
      // Only the pantry's units come out of the pantry; a glass is shown.
      amounts: measures.map((m) =>
        m && (m[1] === "g" || m[1] === "ml" || m[1] === "pieces")
          ? [m[0], m[1]]
          : null,
      ),
      measures,
      steps: d.steps,
      ...(d.for && { for: d.for }),
      ...(d.link && { source: d.link }),
    };
  };
  const dishes = own.dishes.map(dishOf);
  const removed = own.removed.map(dishOf);
  return {
    id: OWN_PACK,
    dishes,
    removed,
    names: typed,
    fresh: {},
    staples: { "grains-and-dals": [], spices: [], basics: [] },
    sample: [],
    words: {
      en: {
        dishes: Object.fromEntries(
          [...own.removed, ...own.dishes].map((d) => [d.id, d.name]),
        ),
        ingredients: Object.fromEntries(
          Object.values(typed).map((name) => [name, capital(name)]),
        ),
        parts: {},
      },
    },
  };
}

/** A food only their own dishes have, by its whole name; null when none. */
export function ownFoodNamed(
  own: OwnDishes,
  packs: readonly AppPack[],
  name: string,
): string | null {
  const foods = new Map(Object.entries(ownPack(own, packs, {}).names ?? {}));
  return foodNamed(name, { foods, ask: new Map() }, {});
}

/** "Read it", the first time: this phone isn't asked again. */
export function agreeToRecipes(settings: RecipesAgreedWriter): void {
  settings.agreeToRecipes();
}

export type ReadRecipe =
  | { ok: true; recipe: Draft }
  | { ok: false; why: "not-a-recipe" | "limit" | "unavailable" };

/** What they wrote, read by our API; or what stopped it. */
export async function readRecipe(
  api: RecipesApi,
  text: string,
): Promise<ReadRecipe> {
  try {
    return { ok: true, recipe: await api.readRecipe(text) };
  } catch (error) {
    if (!(error instanceof ApiError)) return { ok: false, why: "unavailable" };
    if (error.code === "not-a-recipe")
      return { ok: false, why: "not-a-recipe" };
    // An answer that was refused ends the day's reads, as a limit does.
    if (error.status === 429 || error.code === "rejected")
      return { ok: false, why: "limit" };
    return { ok: false, why: "unavailable" };
  }
}
