import { MEAL_SLOTS, type MealSlot } from "./household.js";
import { forms, type NameIndex, tidy } from "./names.js";
import { UNITS } from "./pantry.js";
import type { Answer } from "./receipt.js";

// A household's own recipe (specs/303): what makes it complete, what's
// still to ask, and which of the foods we know each ingredient is. Typed in
// a form or told to the bot, the same rules hold.

/** The pantry's units, and how people measure when they cook. */
export const MEASURES = [...UNITS, "cup", "glass", "tbsp", "tsp"] as const;
export type Measure = (typeof MEASURES)[number];

export interface RecipeFood {
  /** As it was typed or said, in any language. */
  name: string;
  /** For everyone it's made for; left out when nobody said. */
  amount?: number;
  unit?: Measure;
}

export interface Recipe {
  name: string;
  /** How many people the amounts are for. */
  serves: number;
  meals: MealSlot[];
  ingredients: RecipeFood[];
  steps: string[];
  /** Where it came from: opened, never fetched. */
  link?: string;
  /** For the children, or left out for everyone (specs/145). */
  for?: "child"[];
}

/** A recipe so far: the bot asks for what's missing. */
export type Draft = Partial<Recipe>;

export type RecipePart = "name" | "ingredients" | "serves" | "meals";

/** What a recipe still needs, in the order it's asked. */
export function recipeNeeds(r: Draft): RecipePart[] {
  const has: Record<RecipePart, boolean> = {
    name: (r.name ?? "").trim() !== "",
    ingredients: (r.ingredients ?? []).some((i) => i.name.trim() !== ""),
    serves: (r.serves ?? 0) >= 1,
    meals: (r.meals ?? []).length > 0,
  };
  return (Object.keys(has) as RecipePart[]).filter((part) => !has[part]);
}

/** Only a web page's address is kept: it becomes a link people tap. */
const isWebPage = (link: string) =>
  /^https?:\/\//i.test(link) && URL.canParse(link);

/** A recipe as it's kept: no blank ingredients or steps, no spaces around. */
export function tidyRecipe(r: Recipe): Recipe {
  const link = r.link?.trim();
  return {
    name: r.name.trim(),
    serves: Math.round(r.serves),
    meals: MEAL_SLOTS.filter((m) => r.meals.includes(m)),
    ingredients: r.ingredients
      .filter((i) => i.name.trim() !== "")
      .map(({ name, amount, unit }) =>
        amount !== undefined && amount > 0 && unit !== undefined
          ? { name: name.trim(), amount, unit }
          : { name: name.trim() },
      ),
    steps: r.steps.map((s) => s.trim()).filter(Boolean),
    ...(link && isWebPage(link) ? { link } : {}),
    ...(r.for?.length ? { for: r.for } : {}),
  };
}

/**
 * The food an ingredient names, by its whole name, so "peanut butter" isn't
 * butter (a receipt's line may hold other words, specs/148; an ingredient
 * is only its food). A word that could be two foods is the one the household
 * answered before (specs/129), else nobody's: it stays as typed.
 */
export function foodNamed(
  name: string,
  index: NameIndex,
  answers: Readonly<Record<string, Answer>>,
): string | null {
  const whole = tidy(name);
  const said = answers[whole];
  if (said && "food" in said) return said.food;
  for (const form of forms(whole)) {
    if (index.ask.has(form)) return null;
    const food = index.foods.get(form);
    if (food) return food;
  }
  return null;
}
