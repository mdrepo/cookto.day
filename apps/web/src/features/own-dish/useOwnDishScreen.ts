import { newId } from "@cookto/data";
import { type Draft, MEAL_SLOTS, recipeNeeds } from "@cookto/engine";
import { loadOwnDishes } from "@cookto/usecases";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SLOT_WORDS } from "../../food.js";
import type { Messages } from "../../i18n/en.js";
import { useWords } from "../../i18n/useWords.js";
import {
  kitchen,
  membersQuery,
  ownRecipesQuery,
  queries,
} from "../../platform.js";
import { backToDishes, goBack, useOwnDishId } from "../../routes.js";
import {
  emptyForm,
  filled,
  oneMore,
  recipeOf,
  type Row,
  type Typed,
  unitChoices,
} from "./form.js";
import { useCanTell } from "./useTellRecipe.js";

/** What's missing, in words, for the box it belongs to. */
function problemsOf(
  recipe: Draft,
  t: Messages,
): { name?: string; foods?: string; meals?: string } {
  const needs = recipeNeeds(recipe);
  return {
    ...(needs.includes("name") && { name: t.giveItAName }),
    ...(needs.includes("ingredients") && { foods: t.addAnIngredient }),
    ...(needs.includes("meals") && { meals: t.pickAMeal }),
  };
}

/**
 * A household's own dish, new or being changed (specs/303): what's typed so
 * far, what's missing once they've tried to save, and saving it. What
 * "Tell us your recipe" understood goes in the form too, never straight in.
 */
export function useOwnDishScreen() {
  const { t } = useWords();
  const id = useOwnDishId();
  const canTell = useCanTell();
  const { data: own } = useQuery(ownRecipesQuery, queries);
  const { data: people = 1 } = useQuery(
    { ...membersQuery, select: (all) => Math.max(all.length, 1) },
    queries,
  );
  // One id for this form, so saving twice adds one dish.
  const [fresh] = useState(newId);
  const [typed, setTyped] = useState<Typed | null>(null);
  const [tried, setTried] = useState(false);

  const saved = own?.dishes.find((d) => d.id === id);
  const start = saved
    ? filled(emptyForm(saved.serves), saved)
    : emptyForm(people);
  const form = typed ?? start;
  const change = (part: Partial<Typed>) => {
    setTyped((now) => ({ ...(now ?? start), ...part }));
  };
  const changeFood = (key: number, part: Partial<Row>) => {
    change({
      foods: form.foods.map((f) => (f.key === key ? { ...f, ...part } : f)),
    });
  };
  const recipe = recipeOf(form, people);

  return {
    title: id ? t.edit : t.addOwnDish,
    back: { label: t.back, run: goBack },
    words: t,
    form,
    change,
    units: unitChoices(t),
    foods: form.foods.map((f) => ({
      ...f,
      change: (part: Partial<Row>) => {
        changeFood(f.key, part);
      },
    })),
    addFood: () => {
      change({ foods: oneMore(form.foods) });
    },
    meals: MEAL_SLOTS.map((slot) => ({
      slot,
      label: t[SLOT_WORDS[slot]],
      pressed: form.meals.includes(slot),
      toggle: () => {
        change({
          meals: form.meals.includes(slot)
            ? form.meals.filter((m) => m !== slot)
            : [...form.meals, slot],
        });
      },
    })),
    problems: tried ? problemsOf(recipe, t) : {},
    save: async () => {
      const use = await loadOwnDishes();
      const done = id
        ? await use.changeOwnDish(kitchen, id, recipe)
        : await use.addOwnDish(kitchen, recipe, fresh);
      if ("needs" in done) setTried(true);
      else if (id) goBack();
      else backToDishes();
    },
    remove: id
      ? {
          label: t.removeThisDish,
          run: () => {
            void loadOwnDishes()
              .then((use) => use.removeOwnDish(kitchen, id))
              .then(backToDishes);
          },
        }
      : null,
    /** "Tell us your recipe": only signed in, online, and for a new dish. */
    canTell: canTell && !id,
    fill: (r: Draft) => {
      setTyped(filled(form, r));
    },
  };
}
