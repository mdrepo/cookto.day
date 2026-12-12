import {
  MEAL_SLOTS,
  type MealSlot,
  type RecipeFood,
  shownAmount,
} from "@cookto/engine";

// A recipe as the bot says it (specs/303): its meals, its ingredients with
// their amounts for however many are eating, and its steps. Each line it
// gives is a message of its own.

/** The bot's words, by template id. */
export type Word = (id: string, slots?: Record<string, unknown>) => string;

/** A message people can read, well under what a channel takes. */
const MAX_MESSAGE = 1_000;

const round = (n: number) => Math.round(n * 100) / 100;

/** " (2 glasses)", " (150 g)", " (1)", or nothing when nobody said. */
function amountOf(i: RecipeFood, times: number, word: Word): string {
  if (i.amount === undefined || i.unit === undefined) return "";
  const n = round(i.amount * times);
  const { unit } = i;
  if (unit === "cup" || unit === "glass" || unit === "tbsp" || unit === "tsp")
    return ` (${word(`measure_${unit}`, { n })})`;
  const shown = shownAmount(n, unit);
  if (!shown) return "";
  const value = String(round(shown.value));
  return shown.unit === "pieces" ? ` (${value})` : ` (${value} ${shown.unit})`;
}

/** Parts joined into messages, a new one when the next wouldn't fit. */
function inMessages(parts: readonly string[], between: string): string {
  const messages: string[] = [];
  for (const part of parts) {
    const last = messages.at(-1);
    const joined = last === undefined ? part : `${last}${between}${part}`;
    if (last !== undefined && joined.length > MAX_MESSAGE) messages.push(part);
    else messages.splice(-1, 1, joined);
  }
  return messages.join("\n");
}

const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** "Banana (2), milk (2 glasses), dates.", `times` the recipe's amounts. */
export function ingredientWords(
  ingredients: readonly RecipeFood[],
  times: number,
  word: Word,
): string {
  const foods = ingredients.map((i) => `${i.name}${amountOf(i, times, word)}`);
  return `${capital(inMessages(foods, ", "))}.`;
}

/** "Blend it.", or "1. Boil the dal. 2. Add salt." */
export const stepWords = (steps: readonly string[]) =>
  inMessages(
    steps.length < 2
      ? steps
      : steps.map((step, i) => `${String(i + 1)}. ${step}`),
    " ",
  );

const LIST = new Intl.ListFormat("en-GB", { type: "conjunction" });
const SNACKS: readonly MealSlot[] = ["morning-snack", "evening-snack"];

/** "breakfast", "lunch and dinner", "breakfast and snacks", "any meal". */
export function mealWords(meals: readonly MealSlot[], word: Word): string {
  if (MEAL_SLOTS.every((m) => meals.includes(m)))
    return word("recipe_any_meal");
  const snacks = SNACKS.every((m) => meals.includes(m));
  const named = meals
    .filter((m) => !snacks || !SNACKS.includes(m))
    .map((m) => word(`meal_${m.replace("-", "_")}`).toLocaleLowerCase("en"));
  return LIST.format(snacks ? [...named, word("recipe_snacks")] : named);
}
