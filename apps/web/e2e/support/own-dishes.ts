import { expect, type Locator, type Page } from "@playwright/test";
import { at } from "./cook.js";
import { Cooking } from "./cooking.js";
import { Onboarding } from "./onboarding.js";

// A household's own dishes (specs/303), in the user's words: the form, what
// it says, and the API's reading of "Tell us your recipe", faked in the
// page. Made-up recipes only. Only this file knows the markup.

export interface Food {
  name: string;
  amount?: string;
  unit?: string;
}

/** 7 am on a day, so breakfast's ideas are today's and tomorrow isn't open. */
export const MORNING = "2026-10-20T07:00";

/** A household of so many adults that eats breakfast, its kitchen empty. */
export async function breakfastHousehold(
  page: Page,
  { adults = 1, time = MORNING } = {},
): Promise<Cooking> {
  await at(page, time);
  const start = new Onboarding(page);
  await start.open();
  await start.next();
  for (let n = 1; n < adults; n++) await start.add("Adult");
  // The person added last is the one whose card is open (#114).
  await start
    .people()
    .last()
    .getByRole("button", { name: "Breakfast" })
    .click();
  await start.next();
  const k = new Cooking(page);
  await expect(async () => {
    const go = k.button("Skip for now");
    if (await go.isVisible()) await go.click();
    await expect(k.title()).toHaveText("cookto.day", { timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  return k;
}

export class OwnDishes {
  constructor(
    private readonly page: Page,
    private readonly k: Cooking,
  ) {}

  /** From anywhere after setup: My dishes. */
  async myDishes(): Promise<void> {
    await this.k
      .tabs()
      .getByRole("button", { name: "My dishes", exact: true })
      .click();
    await expect(this.k.title()).toHaveText("My dishes");
  }

  /** Today, by its tab: a dish's "Back" goes to My dishes, not Today. */
  async today(): Promise<void> {
    await this.k.tabs().getByRole("button", { name: "Today" }).click();
    await expect(this.k.title()).toHaveText("cookto.day");
  }

  /** My dishes, then "Add your own dish". */
  async openForm(): Promise<void> {
    await this.myDishes();
    await this.k.press("Add your own dish");
    await expect(this.k.title()).toHaveText("Add your own dish");
  }

  form(): Locator {
    return this.page.getByRole("main").getByRole("form");
  }

  /** The dish's own name: the first box; each ingredient has one too. */
  name(): Locator {
    return this.form().getByRole("textbox", { name: "Name" }).first();
  }

  madeFor(): Locator {
    return this.form().getByRole("textbox", { name: "Made for" });
  }

  steps(): Locator {
    return this.form().getByRole("textbox", {
      name: "Steps, one on each line",
    });
  }

  private ingredients(): Locator {
    return this.form().getByRole("region", { name: "Ingredients" });
  }

  food(n: number): { name: Locator; amount: Locator; unit: Locator } {
    const rows = this.ingredients();
    return {
      name: rows.getByRole("textbox", { name: "Name" }).nth(n),
      amount: rows.getByRole("textbox", { name: "Amount" }).nth(n),
      unit: rows.getByRole("combobox", { name: "Unit" }).nth(n),
    };
  }

  foods(): Promise<number> {
    return this.ingredients().getByRole("textbox", { name: "Name" }).count();
  }

  /** Fills the `n`th ingredient, adding rows until there is one. */
  async fillFood(n: number, food: Food): Promise<void> {
    while ((await this.foods()) <= n) await this.k.press("Add another");
    const row = this.food(n);
    await row.name.fill(food.name);
    if (food.amount) await row.amount.fill(food.amount);
    if (food.unit) await row.unit.selectOption({ label: food.unit });
  }

  meal(name: string): Locator {
    return this.form().getByRole("button", { name, exact: true });
  }

  async save(): Promise<void> {
    await this.form()
      .getByRole("button", { name: "Save", exact: true })
      .click();
  }

  /** Writes a dish in the open form and saves it. */
  async write(dish: {
    name: string;
    foods: Food[];
    meals: string[];
    madeFor?: string;
    steps?: string;
  }): Promise<void> {
    await this.name().fill(dish.name);
    for (const [n, food] of dish.foods.entries()) await this.fillFood(n, food);
    for (const meal of dish.meals) await this.meal(meal).click();
    if (dish.madeFor) await this.madeFor().fill(dish.madeFor);
    if (dish.steps) await this.steps().fill(dish.steps);
    await this.save();
    await expect(this.k.title()).toHaveText("My dishes");
  }

  /** "Banana smoothie" for breakfast: banana and milk, no amounts. */
  async addSmoothie(): Promise<void> {
    await this.openForm();
    await this.write({
      name: "Banana smoothie",
      foods: [{ name: "banana" }, { name: "milk" }],
      meals: ["Breakfast"],
    });
  }

  /** A dish's row in My dishes. */
  row(name: string): Locator {
    return this.k.dishes().filter({ hasText: name });
  }

  /** "Tell us your recipe" as a button: shown only when it can be read. */
  tellUs(): Locator {
    return this.page.getByRole("button", {
      name: "Tell us your recipe",
      exact: true,
    });
  }

  box(): Locator {
    return this.page.getByRole("textbox", { name: "Tell us your recipe" });
  }
}

/** What the API answers for "Tell us your recipe": a recipe, or a refusal. */
export async function fakeRecipes(page: Page) {
  const state = {
    asked: [] as unknown[],
    next: { status: 200, body: {} as unknown },
  };
  await page.route("**/api/recipes/read", async (route) => {
    state.asked.push(route.request().postDataJSON());
    await route.fulfill({
      status: state.next.status,
      contentType: "application/json",
      body: JSON.stringify(state.next.body),
    });
  });
  return state;
}
