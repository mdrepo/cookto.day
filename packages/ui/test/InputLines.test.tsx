import { expect, test } from "bun:test";
import { Field, Input } from "../src/index.js";
import { render } from "./render.js";

// specs/303-own-recipes.md: a recipe's steps, and "Tell us your recipe",
// take several lines. The same box, taller, still named by its Field.

test("with lines, it's a taller box named by its Field's label", () => {
  const doc = render(
    <Field label="Steps" id="steps">
      {(control) => <Input {...control} lines={4} defaultValue="Blend it." />}
    </Field>,
  );
  expect(doc.querySelector("input")).toBeNull();
  const box = doc.querySelector("textarea");
  expect(box?.getAttribute("rows")).toBe("4");
  expect(box?.textContent).toBe("Blend it.");
  expect(doc.querySelector(`label[for="${box?.id ?? ""}"]`)?.textContent).toBe(
    "Steps",
  );
});
