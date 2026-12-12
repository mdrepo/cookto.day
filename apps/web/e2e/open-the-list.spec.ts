import type { Browser } from "@playwright/test";
import { expect, test } from "./support/test.js";
import {
  fakeHouseholdApi,
  type HouseholdServer,
  householdServer,
} from "./support/household.js";
import { mayur } from "./support/schedule.js";
import { fakeTelegramProof, fromTelegram } from "./support/telegram.js";

// specs/276-open-the-list.md, criteria 1 and 2: "Open the list", under the
// bot's /list, opens the shopping list inside Telegram, and a page the link
// doesn't know opens Today, as "Change" does. The API faked in each page
// (ADR 0025).

/** Telegram's own window on Mayur's household: no storage shared. */
async function inTelegram(browser: Browser, s: HouseholdServer, to: string) {
  const window = await browser.newContext();
  const page = await window.newPage();
  await fakeHouseholdApi(page, s);
  await fakeTelegramProof(page, s, "Mayur");
  await page.clock.setFixedTime(new Date("2026-10-19T18:05:00"));
  await page.goto(fromTelegram("good", to));
  return { page, window };
}

test.describe("Open the list, from Telegram", () => {
  test("the list's link opens the list, and a page it doesn't know opens Today", async ({
    page,
    browser,
  }) => {
    const s = householdServer();
    await mayur(page, s);
    s.put("shopping", {
      id: "s-paneer",
      version: 1,
      updatedAt: "2026-10-19T12:00:00.000Z",
      deletedAt: null,
      ingredient: "Q1139546",
      addedAt: "2026-10-19T12:00:00.000Z",
      place: 0,
    });

    const list = await inTelegram(browser, s, "list");
    await expect(list.page.getByRole("heading", { level: 1 })).toHaveText(
      "Shopping list",
      { timeout: 10_000 },
    );
    await expect(
      list.page
        .getByRole("list", { name: "Shopping list" })
        .getByRole("listitem"),
    ).toHaveText(["Paneer"]);
    await list.window.close();

    const other = await inTelegram(browser, s, "somewhere");
    await expect(
      other.page.getByRole("region", { name: "Tomorrow" }),
    ).toBeVisible({ timeout: 10_000 });
    await other.window.close();
  });
});
