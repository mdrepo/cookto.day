import {
  type Draft,
  MEAL_SLOTS,
  type Measure,
  MEASURES,
  type RecipeFood,
} from "@cookto/engine";
import { contact, isFields, text } from "../ai/answer.js";

// specs/303-own-recipes.md, criterion 15: the AI's answer is never trusted.
// Each field is checked again here and what doesn't fit is left out, so
// nothing is made up and nothing else it says reaches anyone. An answer no
// honest recipe gives has a sign, and is refused whole.

const MAX_INGREDIENTS = 40;
const MAX_STEPS = 30;
const MAX_NAME = 80;
/** "name|amount|unit": a longer row isn't an ingredient. */
const MAX_ROW = 120;
/** A long sentence said aloud fits; an essay doesn't. */
const MAX_STEP = 500;
const MAX_SERVES = 50;
const MAX_AMOUNT = 100_000;

/** Units the AI may use, each as one of ours and how many of it. */
const UNIT = new Map<string, [Measure, number]>([
  ...MEASURES.map((unit): [string, [Measure, number]] => [unit, [unit, 1]]),
  ["kg", ["g", 1000]],
  ["l", ["ml", 1000]],
]);

/** "banana|1|pieces"; an amount nobody said, or we can't read, is left out. */
function ingredient(row: unknown): RecipeFood | undefined {
  if (typeof row !== "string") return undefined;
  const [named = "", counted = "", measured = ""] = row.split("|");
  const name = text(named, MAX_NAME);
  if (name === undefined) return undefined;
  const amount = /^\d{1,6}(\.\d{1,3})?$/.test(counted.trim())
    ? Number(counted)
    : 0;
  const unit = UNIT.get(measured.trim().toLowerCase());
  if (amount <= 0 || amount > MAX_AMOUNT || !unit) return { name };
  return {
    name,
    amount: Math.round(amount * unit[1] * 1000) / 1000,
    unit: unit[0],
  };
}

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** What was said, checked: no name or number of people when nobody said. */
export function checkRecipe(output: unknown): Draft & {
  ingredients: RecipeFood[];
} {
  const o = isFields(output) ? output : {};
  const name = text(o["name"], MAX_NAME);
  const serves = o["serves"];
  const meals = list(o["meals"]);
  return {
    ...(name !== undefined && { name }),
    ...(typeof serves === "number" &&
      serves >= 1 &&
      serves <= MAX_SERVES && { serves: Math.round(serves) }),
    meals: MEAL_SLOTS.filter((slot) => meals.includes(slot)),
    ingredients: list(o["ingredients"])
      .map(ingredient)
      .filter((i) => i !== undefined),
    steps: list(o["steps"])
      .map((s) => text(s, MAX_STEP))
      .filter((s) => s !== undefined),
  };
}

/** Why an answer is refused whole; the reader adds its own two. */
export type RecipeSign = "shape" | "too-many" | "long-line" | "contact";

const isWords = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((v) => typeof v === "string");

export function recipeSign(output: unknown): RecipeSign | undefined {
  if (!isFields(output)) return "shape";
  const { name = "", ingredients, steps = [] } = output;
  if (typeof name !== "string" || !isWords(ingredients) || !isWords(steps))
    return "shape";
  if (ingredients.length > MAX_INGREDIENTS || steps.length > MAX_STEPS)
    return "too-many";
  if (
    name.length > MAX_ROW ||
    ingredients.some((i) => i.length > MAX_ROW) ||
    steps.some((s) => s.length > MAX_STEP)
  )
    return "long-line";
  if ([name, ...ingredients, ...steps].some(contact)) return "contact";
  return undefined;
}
