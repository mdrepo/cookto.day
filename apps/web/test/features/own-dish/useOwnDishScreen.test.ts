import { describe, expect, test } from "bun:test";
import { renderCount } from "@cookto/testing";
import { useOwnDishScreen } from "../../../src/features/own-dish/useOwnDishScreen.js";

// specs/303-own-recipes.md, criteria 1, 5 and 6: a new dish's form, drawn
// once, with one empty ingredient, nothing wrong yet, and no "Tell us your
// recipe" signed out. What it saves is the e2e test's (e2e/own-dish.spec.ts).
describe("useOwnDishScreen", () => {
  test("gives a new dish's empty form", () => {
    const hook = renderCount(() => useOwnDishScreen());
    try {
      expect(hook.renders()).toBe(1);
      const s = hook.value();
      expect(s.title).toBe("Add your own dish");
      expect(s.foods).toHaveLength(1);
      expect(s.units.map((u) => u.label)).toEqual([
        "g",
        "ml",
        "pieces",
        "cup",
        "glass",
        "tbsp",
        "tsp",
      ]);
      expect(s.problems).toEqual({});
      expect(s.remove).toBeNull();
      expect(s.canTell).toBe(false);
    } finally {
      hook.unmount();
    }
  });
});
