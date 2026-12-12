import { expect, test } from "./support/test.js";
import { Kitchen } from "./support/kitchen.js";

// specs/298-no-stale-date.md, criterion 2: the page as sent has no date, and
// the app shows the phone's today once it runs.

test.describe("Today's date", () => {
  test("the date shows once the app runs", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-13T09:00:00"));
    const kitchen = new Kitchen(page);
    expect(await kitchen.servedPage()).not.toMatch(
      /(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day, [A-Z][a-z]+ \d+/,
    );
    await kitchen.open();
    await expect(page.getByText("Sunday, December 13")).toBeVisible();
  });
});
