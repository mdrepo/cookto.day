import {
  type Draft,
  type MealSlot,
  type Measure,
  MEASURES,
  type Recipe,
} from "@cookto/engine";
import type { Messages } from "../../i18n/en.js";

// The own dish's form as it's typed (specs/303): words in boxes, and the
// recipe they make. The rules about a recipe are the engine's.

export interface Row {
  key: number;
  name: string;
  amount: string;
  unit: Measure;
}

export interface Typed {
  name: string;
  madeFor: string;
  foods: Row[];
  meals: MealSlot[];
  children: boolean;
  steps: string;
  link: string;
}

const row = (key: number): Row => ({ key, name: "", amount: "", unit: "g" });

/** An empty form, for as many people as are at home. */
export const emptyForm = (people: number): Typed => ({
  name: "",
  madeFor: String(people),
  foods: [row(0)],
  meals: [],
  children: false,
  steps: "",
  link: "",
});

/** One more ingredient, under a key no row has had. */
export const oneMore = (foods: readonly Row[]): Row[] => [
  ...foods,
  row(Math.max(-1, ...foods.map((f) => f.key)) + 1),
];

/** The form with a recipe in it; what the recipe doesn't say stays. */
export function filled(form: Typed, r: Draft): Typed {
  return {
    name: r.name ?? form.name,
    madeFor: r.serves === undefined ? form.madeFor : String(r.serves),
    foods: r.ingredients?.length
      ? r.ingredients.map((i, key) => ({
          key,
          name: i.name,
          amount: i.amount === undefined ? "" : String(i.amount),
          unit: i.unit ?? "g",
        }))
      : form.foods,
    meals: r.meals?.length ? r.meals : form.meals,
    children: r.for ? r.for.includes("child") : form.children,
    steps: r.steps?.length ? r.steps.join("\n") : form.steps,
    link: r.link ?? form.link,
  };
}

/** "0.5" or "0,5". */
const numberOf = (typed: string) => Number(typed.trim().replace(",", "."));

/** "example.com/dal" is a web page too. */
const webPage = (typed: string) =>
  typed === "" || /^[a-z]+:/i.test(typed) ? typed : `https://${typed}`;

/** The recipe the form says; made for `people` when its box is empty. */
export function recipeOf(form: Typed, people: number): Recipe {
  const serves = Math.round(numberOf(form.madeFor));
  return {
    name: form.name,
    serves: serves >= 1 ? serves : people,
    meals: form.meals,
    ingredients: form.foods.map(({ name, amount, unit }) => {
      const n = numberOf(amount);
      return n > 0 ? { name, amount: n, unit } : { name };
    }),
    steps: form.steps.split("\n"),
    link: webPage(form.link.trim()),
    ...(form.children ? { for: ["child"] } : {}),
  };
}

/** The units to choose from, in the page's language. */
export function unitChoices(t: Messages): { value: Measure; label: string }[] {
  const words: Record<Measure, string> = {
    g: "g",
    ml: "ml",
    pieces: t.piecesUnit,
    cup: t.cupUnit,
    glass: t.glassUnit,
    tbsp: t.tbspUnit,
    tsp: t.tspUnit,
  };
  return MEASURES.map((value) => ({ value, label: words[value] }));
}
