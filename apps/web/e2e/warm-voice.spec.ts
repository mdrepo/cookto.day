import { expect, test } from "./support/test.js";
import { Cooking } from "./support/cooking.js";
import { Onboarding } from "./support/onboarding.js";

// specs/285-warm-voice.md: the app sounds like a cheerful helper, not a
// form. Criteria 1 to 3; the cook's Telegram (4) and errors (5) are in
// connect-the-cook, tomorrow-in-telegram and save-errors.

test.describe("A warm voice", () => {
  test("setup greets a family", async ({ page }) => {
    const start = new Onboarding(page);
    const main = page.getByRole("main");
    await start.open();
    await expect(start.title()).toHaveText("First, where's your kitchen?");
    await expect(main).toContainText(
      "So your prices and bills look like home.",
    );
    await start.next();
    await expect(start.title()).toHaveText("Who's at the table?");
    await expect(main).toContainText(
      "Tick the meals each person eats at home, and we'll plan exactly those.",
    );
    await start.next();
    await expect(main).toContainText(
      "Tick what your family loves to eat. You can change your mind later.",
    );
    await start.tick("North Indian");
    await start.next();
    await expect(main).toContainText(
      "Every kitchen has a planner and a cook. Who's holding this phone? You can change this in Settings.",
    );
    await expect(main).toContainText(
      "This phone shows today's dishes and how to make them",
    );
    await expect(main).toContainText("This phone decides tomorrow's menu");
    await start.next();
    await expect(start.title()).toHaveText("Your kitchen is ready");
    await expect(main).toContainText(
      "We'll plan 2 meals a day for 1 person. Leave the thinking to us.",
    );
    await expect(start.button("Let's see what's cooking")).toBeVisible();
  });

  test("empty pages invite, not report", async ({ page }) => {
    const k = new Cooking(page);
    const main = page.getByRole("main");
    await k.start();
    await expect(main).toContainText("Your fridge is feeling a little lonely");
    await k.press("Try a sample kitchen");
    await expect(main).toContainText(
      "Pretend food, so you can poke around. Nobody has to eat it.",
    );
    await k.press("Clear the sample");

    await k.tabs().getByRole("button", { name: "Fridge", exact: true }).click();
    await expect(main).toContainText(
      "Three quick steps, then dinner ideas are on us.",
    );
    await k
      .tabs()
      .getByRole("button", { name: "My dishes", exact: true })
      .click();
    await expect(main).toContainText(
      "Pick a cuisine and its dishes move in here.",
    );

    await k.loadNorthIndianWithStaples();
    await k.tabs().getByRole("button", { name: "Today", exact: true }).click();
    await expect(main).toContainText(
      "Add today's shopping, and we'll find dishes that use it before it wilts.",
    );
  });

  test("an empty shopping list", async ({ page }) => {
    const k = new Cooking(page);
    await k.start();
    await page.goto("/#/kitchen/list");
    await expect(page.getByRole("main")).toContainText(
      "Nothing to buy. The shelves are happy.",
    );
  });

  test("dishes say it like a friend", async ({ page }) => {
    const k = new Cooking(page);
    await k.start();
    await k.loadNorthIndianWithStaples();
    await k
      .tabs()
      .getByRole("button", { name: "My dishes", exact: true })
      .click();
    await expect(k.dishGroup("Ready to cook")).not.toHaveCount(0);
    await expect(k.dishGroup("Just a few things short")).not.toHaveCount(0);
    await expect(page.getByRole("main")).toContainText("You have everything");
  });
});
