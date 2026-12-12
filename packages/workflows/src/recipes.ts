import { workflow } from "./workflow.js";

// A household's own dish told to the bot (specs/303): agreed to once per
// person, only what's missing asked, one question at a time, then shown with
// Save, Change and Cancel. Each answer leads to the next as a run of its
// own, carrying the recipe so far. The ones that wait for words hold the
// person's floor, so they're made with an end.

/** /recipe: whatever comes next is the recipe. */
export const RECIPE_TELL = workflow("recipe_tell", {
  first: "ask",
  steps: {
    ask: { sends: "recipe_tell", text: "told", photo: "told", voice: "told" },
    told: { action: "recipeTold", then: "end" },
  },
});

/** Before the first goes to Google: read it, or don't. */
export const RECIPE_ASK = workflow("recipe_ask", {
  first: "ask",
  steps: {
    ask: { sends: "recipe_ask", on: { read: "read", dont: "dont" } },
    read: { action: "agreeAndReadRecipe", then: "end" },
    dont: { sends: "recipe_declined", then: "end" },
  },
});

/** That a member agreed: kept, nothing said. */
export const RECIPES_AGREED = workflow("recipes_agreed", {
  first: "kept",
  steps: { kept: { then: "end" } },
});

const ANSWERED = { answered: { action: "recipeAnswered", then: "end" } };

export const RECIPE_NAME = workflow("recipe_name", {
  first: "ask",
  steps: {
    ask: { sends: "recipe_name", text: "answered", voice: "answered" },
    ...ANSWERED,
  },
});

export const RECIPE_SERVES = workflow("recipe_serves", {
  first: "ask",
  steps: {
    ask: {
      sends: "recipe_serves",
      on: { s1: "answered", s2: "answered", s3: "answered", s4: "answered" },
      text: "answered",
      voice: "answered",
    },
    ...ANSWERED,
  },
});

export const RECIPE_MEALS = workflow("recipe_meals", {
  first: "ask",
  steps: {
    ask: {
      sends: "recipe_meals",
      on: {
        breakfast: "answered",
        main: "answered",
        snack: "answered",
        any: "answered",
      },
      text: "answered",
      voice: "answered",
    },
    ...ANSWERED,
  },
});

/** Everything it understood, before anything is saved. */
export const RECIPE_SHOWN = workflow("recipe_shown", {
  first: "shown",
  steps: {
    shown: {
      sends: "recipe_shown",
      on: { save: "save", change: "change", cancel: "cancel" },
    },
    save: { action: "saveRecipe", sends: "recipe_saved", then: "end" },
    change: { action: "changeRecipe", then: "end" },
    cancel: { sends: "recipe_cancelled", then: "end" },
  },
});

export const RECIPE_CHANGE = workflow("recipe_change", {
  first: "ask",
  steps: {
    ask: { sends: "recipe_change", text: "told", voice: "told" },
    told: { action: "recipeTold", then: "end" },
  },
});

/** To the cook: the recipe of the household's own dish in the plan. */
export const RECIPE_TO_COOK = workflow("recipe_to_cook", {
  first: "said",
  steps: { said: { sends: "recipe_to_cook", then: "end" } },
});
