import { createChanges, createOwnDishes, createPantry } from "@cookto/data";
import { type Draft, MEAL_SLOTS, type MealSlot } from "@cookto/engine";
import { loadOwnDishes } from "@cookto/usecases";
import type { Event } from "@cookto/workflows";
import { text } from "../ai/answer.js";
import { householdStore } from "../household/record-store.js";
import { iso } from "../messenger/deps.js";
import type { InChat } from "../receipts/chat.js";
import {
  askChange,
  type Heard,
  nextOf,
  readTold,
  recipesAgreedRun,
  type Telling,
  told,
} from "../recipes/chat.js";
import type { Action } from "./deps.js";
import { startRun } from "./tomorrow.js";

// A recipe told in the chat (specs/303): what its buttons and answers do.
// "Read it" remembers the member agreed and reads; an answer fills in what
// was missing, or is read with the recipe so far; "Save" adds the dish for
// the household, once however often it's pressed.

type Acted = Parameters<Action>[0];

const inChat = ({ d, run }: Pick<Acted, "d" | "run">): InChat => ({
  d,
  household: run.household,
  member: run.audience,
  seed: run.id,
});

const soFarOf = (run: Acted["run"]) => run.about.recipe as Draft | undefined;

const heardOf = (input: Event): Heard | null =>
  input.kind === "text" || input.kind === "photo" || input.kind === "voice"
    ? input
    : null;

const MEALS: Record<string, readonly MealSlot[]> = {
  breakfast: ["breakfast"],
  main: ["lunch", "dinner"],
  snack: ["morning-snack", "evening-snack"],
  any: MEAL_SLOTS,
};

/** "4", or the button that says it; null when it's said another way. */
function servesIn(input: Event): number | null {
  const said =
    input.kind === "button"
      ? input.key.slice(1)
      : input.kind === "text"
        ? input.text.trim()
        : "";
  return /^[1-9]\d?$/.test(said) ? Number(said) : null;
}

/** What an answer fills in, or null when it needs reading. */
function filledIn(question: string, input: Event): Draft | null {
  if (question === "recipe_name") {
    const name = input.kind === "text" ? text(input.text, 80) : undefined;
    return name === undefined ? null : { name };
  }
  if (question === "recipe_serves") {
    const serves = servesIn(input);
    return serves === null ? null : { serves };
  }
  const meals = input.kind === "button" ? MEALS[input.key] : undefined;
  return meals ? { meals: [...meals] } : null;
}

export const RECIPE_ACTIONS: Record<string, Action> = {
  recipeTold: async ({ run, input, d }) => {
    const heard = heardOf(input);
    const soFar = soFarOf(run);
    if (heard)
      await told(inChat({ d, run }), { heard, ...(soFar && { soFar }) });
  },
  agreeAndReadRecipe: async ({ run, d }) => {
    await startRun(d, run.household, recipesAgreedRun(run.audience), {
      workflow: "recipes_agreed",
      audience: run.audience,
      about: {},
    });
    await readTold(inChat({ d, run }), run.about as unknown as Telling);
  },
  recipeAnswered: async ({ run, input, d }) => {
    const soFar = soFarOf(run) ?? {};
    const c = inChat({ d, run });
    const filled = filledIn(run.workflow, input);
    const heard = heardOf(input);
    if (filled) await nextOf(c, { ...soFar, ...filled });
    else if (heard) await told(c, { heard, soFar });
  },
  changeRecipe: async ({ run, d }) => {
    await askChange(inChat({ d, run }), soFarOf(run) ?? {});
  },
  saveRecipe: async ({ run, d }) => {
    const now = () => iso(d.now());
    const store = householdStore(d.households, run.household, now);
    const o = { changes: createChanges(), now };
    const k = {
      own: createOwnDishes(store, o),
      pantry: createPantry(store, o),
    };
    const use = await loadOwnDishes();
    await use.addOwnDish(k, soFarOf(run) ?? {}, `own-${run.id}`);
  },
};
