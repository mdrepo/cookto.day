import type { Draft } from "@cookto/engine";
import { loadOwnDishes } from "@cookto/usecases";
import { useState, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import { useWords } from "../../i18n/useWords.js";
import { api, settings } from "../../platform.js";

// "Tell us your recipe" (specs/303): what they write, read by our API, fills
// in the form. Asked about once on this phone; needs the internet and an
// account, so it's offered only with both.

function subscribe(onChange: () => void): () => void {
  addEventListener("online", onChange);
  addEventListener("offline", onChange);
  return () => {
    removeEventListener("online", onChange);
    removeEventListener("offline", onChange);
  };
}

/** Whether it can be offered: signed in, and online right now. */
export function useCanTell(): boolean {
  const signedIn = useStore(settings.store, (s) => s.signedIn !== null);
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => false,
  );
  return signedIn && online;
}

export function useTellRecipe(fill: (recipe: Draft) => void) {
  const { t } = useWords();
  const agreed = useStore(settings.store, (s) => s.recipesAgreed);
  const [open, setOpen] = useState(false);
  const [words, setWords] = useState("");
  const [reading, setReading] = useState(false);
  const [stopped, setStopped] = useState<string>();
  return {
    title: t.tellUs,
    how: t.tellUsHow,
    at: !open
      ? ("closed" as const)
      : agreed
        ? ("box" as const)
        : ("ask" as const),
    open: () => {
      setOpen(true);
    },
    ask: {
      text: t.recipeConsent,
      label: t.readIt,
      run: () => {
        void loadOwnDishes().then((use) => {
          use.agreeToRecipes(settings.writer);
        });
      },
    },
    words,
    type: setWords,
    stopped,
    reading,
    fillLabel: t.fillItIn,
    fill: async () => {
      const text = words.trim();
      if (text === "") return;
      setReading(true);
      setStopped(undefined);
      const got = await Promise.all([loadOwnDishes(), api()]).then(
        ([use, a]) => use.readRecipe(a, text),
        () => ({ ok: false, why: "unavailable" }) as const,
      );
      setReading(false);
      if (got.ok) fill(got.recipe);
      else
        setStopped(
          {
            "not-a-recipe": t.noRecipeInThat,
            limit: t.recipesToday,
            unavailable: t.recipesNotWorking,
          }[got.why],
        );
    },
  };
}
