import type { Catalogue } from "./template.js";

// A household's own dish told to the bot (specs/303), in English: asked
// once, only what's missing, shown before it's saved, what stops a read,
// and the recipe as the cook gets it. Each line of a body is a message of
// its own.

const measure = (one: string, other: string) =>
  ({ kind: "text", body: "{n}", plurals: { n: { one, other } } }) as const;

export const RECIPES: Catalogue = {
  menu_recipe: { kind: "text", body: "Add a recipe" },
  recipe_tell: {
    kind: "text",
    body: "Tell me the dish.\nType it, record it, or send a photo.",
  },
  recipe_ask: {
    kind: "buttons",
    body: "Before I read it: your recipe goes to Google's Gemini.\nGoogle keeps it a short while only to check for abuse, and never trains on it.\ncookto.day keeps only the recipe.",
    buttons: { read: "Read it", dont: "Don't" },
  },
  recipe_declined: { kind: "text", body: "Okay, I won't read it." },
  recipe_name: { kind: "text", body: "What do you call it?" },
  recipe_serves: {
    kind: "choices",
    body: "How many people does that make?",
    buttons: { s1: "1", s2: "2", s3: "3", s4: "4" },
  },
  recipe_meals: {
    kind: "choices",
    body: "Which meal is it for?",
    buttons: {
      breakfast: "Breakfast",
      main: "Lunch or dinner",
      snack: "Snack",
      any: "Any meal",
    },
  },
  recipe_shown: {
    kind: "buttons",
    body: "Got it: {dish}, for {n}.\nFor {meals}.\n{ingredients}\n{steps}",
    buttons: { save: "Save", change: "Change", cancel: "Cancel" },
  },
  recipe_any_meal: { kind: "text", body: "any meal" },
  recipe_snacks: { kind: "text", body: "snacks" },
  recipe_change: { kind: "text", body: "What should I change?" },
  recipe_saved: {
    kind: "text",
    body: "Saved.\n{dish} is in your dishes now.",
  },
  recipe_cancelled: { kind: "text", body: "Okay, not saved." },
  // What stops a read (criterion 14).
  recipe_none: {
    kind: "text",
    body: "I couldn't hear a recipe in that.\nTell me its name and what goes in it.",
  },
  recipe_too_long: {
    kind: "text",
    body: "That's a long one.\nKeep it under 2 minutes.",
  },
  recipe_limit: {
    kind: "text",
    body: "That's all the recipes I can read today.\nYou can still add it in the app.",
  },
  recipe_off: {
    kind: "text",
    body: "I can't read recipes right now.\nYou can still add it in the app.",
  },
  // To the cook, after the plan (criterion 13).
  recipe_to_cook: {
    kind: "text",
    body: "{dish}, for {n}:\n{ingredients}\n{steps}",
  },
  // An ingredient's amount, as people measure.
  measure_cup: measure("{n} cup", "{n} cups"),
  measure_glass: measure("{n} glass", "{n} glasses"),
  measure_tbsp: measure("{n} tbsp", "{n} tbsp"),
  measure_tsp: measure("{n} tsp", "{n} tsp"),
};
