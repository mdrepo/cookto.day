import { expect, test } from "./support/test.js";
import { at, evening, planner } from "./support/cook.js";
import {
  fakeHouseholdApi,
  household,
  householdServer,
  signIn,
} from "./support/household.js";
import {
  breakfastHousehold,
  fakeRecipes,
  OwnDishes,
} from "./support/own-dishes.js";

// specs/303-own-recipes.md, criteria 1 to 7: a household's own dishes, typed
// into a form or told to it, planned and shopped for like any other.

test.describe("Your own dishes", () => {
  test("a name and ingredients are enough", async ({ page, context }) => {
    const k = await breakfastHousehold(page);
    const own = new OwnDishes(page, k);
    await own.openForm();
    // Offline and signed out: the form is already open.
    await context.setOffline(true);
    await own.write({
      name: "Banana smoothie",
      foods: [{ name: "banana" }, { name: "milk" }],
      meals: ["Breakfast"],
    });
    await expect(own.row("Banana smoothie")).toContainText("Yours");
    await context.setOffline(false);
    await page.reload();
    await expect(own.row("Banana smoothie")).toContainText("Yours");
  });

  test("it's planned and shopped for", async ({ page }) => {
    const k = await breakfastHousehold(page);
    const own = new OwnDishes(page, k);
    await own.addSmoothie();
    await k.tabs().getByRole("button", { name: "Fridge", exact: true }).click();
    await k.add("Banana");
    await k.openDish("Banana smoothie");
    await expect(k.dishList("You have")).toContainText("Banana");
    await expect(k.dishList("You need")).toContainText("Milk");
    await k.press("Add to my list");
    await own.today();
    expect(await k.pickedDish("Breakfast")).toBe("Banana smoothie");
    await k.tabs().getByRole("button", { name: "Fridge", exact: true }).click();
    await page.getByRole("button", { name: /^Shopping list/ }).click();
    await expect(
      page.getByRole("list", { name: "Shopping list" }),
    ).toContainText("Milk");
  });

  test("amounts follow the people eating", async ({ page }) => {
    const k = await breakfastHousehold(page, { adults: 4 });
    const own = new OwnDishes(page, k);
    await own.openForm();
    await own.write({
      name: "Banana smoothie",
      madeFor: "2",
      foods: [
        { name: "banana", amount: "1", unit: "pieces" },
        { name: "milk", amount: "300", unit: "ml" },
        { name: "honey", amount: "1", unit: "tsp" },
      ],
      meals: ["Breakfast"],
      steps: "Peel the banana.\nBlend it all.",
    });
    await k.openDish("Banana smoothie");
    await expect(page.getByRole("main")).toContainText("For 4 people");
    await expect(k.ingredient("Banana")).toContainText("2 pieces");
    await expect(k.ingredient("Milk")).toContainText("600 ml");
    await expect(k.ingredient("Honey")).toContainText("2 tsp");
    await expect(
      page.getByRole("list", { name: "Steps" }).getByRole("listitem"),
    ).toHaveText([/Peel the banana\.$/, /Blend it all\.$/]);
  });

  test("changing and removing it", async ({ page }) => {
    await planner(page);
    const k = await breakfastHousehold(page, { time: "2026-10-19T19:00" });
    const own = new OwnDishes(page, k);
    await own.addSmoothie();
    // The evening keeps it as tomorrow's breakfast.
    await k.home();
    await expect(page.getByRole("region", { name: "Tomorrow" })).toContainText(
      "Banana smoothie",
    );
    await at(page, "2026-10-20T07:00");
    await page.reload();
    expect(await k.pickedDish("Breakfast")).toBe("Banana smoothie");

    await k.openDish("Banana smoothie");
    await k.press("Edit");
    await own.fillFood(2, { name: "dates" });
    await own.save();
    await expect(k.title()).toHaveText("Banana smoothie");
    await expect(k.dishList("You need")).toContainText("Dates");

    await k.press("Edit");
    await k.press("Remove this dish");
    await expect(k.title()).toHaveText("My dishes");
    await expect(page.getByText("Banana smoothie")).toHaveCount(0);
    await k.home();
    expect(await k.pickedDish("Breakfast")).toBe("Banana smoothie");
    // Nothing is planned from it again.
    await at(page, "2026-10-21T07:00");
    await page.reload();
    await expect(k.title()).toHaveText("cookto.day");
    await expect(page.getByText("Banana smoothie")).toHaveCount(0);
  });

  test("something's missing", async ({ page }) => {
    const k = await breakfastHousehold(page);
    const own = new OwnDishes(page, k);
    await own.openForm();
    await own.save();
    await expect(own.name()).toHaveAccessibleDescription("Give it a name");
    await expect(own.food(0).name).toHaveAccessibleDescription(
      "Add at least one ingredient",
    );
    await expect(own.form()).toContainText("Pick at least one meal");
    await own.name().fill("Banana smoothie");
    await own.fillFood(0, { name: "banana" });
    await own.save();
    await expect(own.name()).toHaveAccessibleDescription("");
    await expect(own.form()).toContainText("Pick at least one meal");
    await own.myDishes();
    await expect(page.getByText("Banana smoothie")).toHaveCount(0);
  });

  test("tell us your recipe", async ({ page, context }) => {
    const s = householdServer();
    await fakeHouseholdApi(page, s);
    const reads = await fakeRecipes(page);
    const k = await breakfastHousehold(page);
    const own = new OwnDishes(page, k);
    await own.openForm();
    // Signed out: the form works, the box isn't offered.
    await expect(own.name()).toBeVisible();
    await expect(own.tellUs()).toHaveCount(0);

    await k.settings();
    await signIn(page, s, "Mayur");
    await own.openForm();
    await own.tellUs().click();
    await expect(
      page.getByText(
        "Your words go to Google's Gemini to be read. Google keeps them a short while only to check for abuse, and never trains on them.",
      ),
    ).toBeVisible();
    await expect(own.box()).toHaveCount(0);
    await k.press("Read it");
    const words =
      "banana smoothie for two, 1 banana, a glass of milk, 2 dates, blend it";
    reads.next = { status: 422, body: { error: "not-a-recipe" } };
    await own.box().fill(words);
    await k.press("Fill it in");
    await expect(
      page.getByText("We couldn't find a recipe in that."),
    ).toBeVisible();
    reads.next = {
      status: 200,
      body: {
        name: "Banana smoothie",
        serves: 2,
        meals: ["breakfast"],
        ingredients: [
          { name: "banana", amount: 1, unit: "pieces" },
          { name: "milk", amount: 1, unit: "glass" },
          { name: "dates", amount: 2, unit: "pieces" },
        ],
        steps: ["Blend it."],
      },
    };
    await k.press("Fill it in");
    await expect(own.name()).toHaveValue("Banana smoothie");
    await expect(own.madeFor()).toHaveValue("2");
    for (const [n, name, amount, unit] of [
      [0, "banana", "1", "pieces"],
      [1, "milk", "1", "glass"],
      [2, "dates", "2", "pieces"],
    ] as const) {
      await expect(own.food(n).name).toHaveValue(name);
      await expect(own.food(n).amount).toHaveValue(amount);
      await expect(own.food(n).unit).toHaveValue(unit);
    }
    await expect(own.meal("Breakfast")).toHaveAttribute("aria-pressed", "true");
    await expect(own.steps()).toHaveValue("Blend it.");
    expect(reads.asked).toEqual([{ text: words }, { text: words }]);
    expect(s.recordsOf("own-dishes")).toHaveLength(0);
    await own.save();
    await expect(own.row("Banana smoothie")).toContainText("Yours");

    // Agreed once; offline, the box isn't offered.
    await own.openForm();
    await own.tellUs().click();
    await expect(own.box()).toBeVisible();
    await context.setOffline(true);
    await expect(own.box()).toHaveCount(0);
    await expect(own.tellUs()).toHaveCount(0);
    await expect(own.name()).toBeVisible();
    await context.setOffline(false);
  });

  test("the other phone has it", async ({ page, browser }) => {
    // Two phones, each signed in through the bot: slower than one.
    test.slow();
    const s = householdServer();
    await fakeHouseholdApi(page, s);
    const k = await breakfastHousehold(page);
    await k.settings();
    await signIn(page, s, "Mayur");
    await expect(household(page).getByText("Mayur, plans")).toBeVisible();
    await new OwnDishes(page, k).addSmoothie();
    await expect
      .poll(() => s.recordsOf("own-dishes").length, { timeout: 10_000 })
      .toBe(1);

    const second = await browser.newContext();
    const other = await second.newPage();
    await fakeHouseholdApi(other, s);
    s.inHousehold.add("Priya");
    await planner(other);
    const p = await evening(other);
    await p.settings();
    await signIn(other, s, "Priya");
    await p.press("Replace");
    await p.home();
    const theirs = new OwnDishes(other, p);
    await theirs.myDishes();
    await expect(theirs.row("Banana smoothie")).toContainText("Yours", {
      timeout: 10_000,
    });
    await second.close();
  });
});
