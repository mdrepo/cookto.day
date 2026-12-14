import { fakeHouseholdApi, householdServer } from "./support/household.js";
import { People } from "./support/people.js";
import { fakeTelegramProof, fromTelegram } from "./support/telegram.js";
import { expect, test } from "./support/test.js";

// specs/305, criterion 9: the people page, from the chat. A household
// started in the chat has one adult; the page the bot links to shows
// "Who's at the table?" with that adult, no other step of setup, and a
// toddler added there reaches the household.

test.describe("The people page, from the chat", () => {
  test("shows the adult, no other step, and a toddler reaches the household", async ({
    page,
  }) => {
    const s = householdServer();
    // The household the chat's first answer started (specs/305).
    s.inHousehold.add("Asha");
    s.members.push({
      id: "m-1",
      role: "plan",
      kind: "account",
      name: "Asha",
      stopped: false,
      account: "Asha",
    });
    s.put("household-settings", {
      id: "household",
      version: 1,
      updatedAt: "2026-10-20T06:00:00.000Z",
      deletedAt: null,
      kitchen: { cuisines: [], skip: [], sample: null },
      country: "IN",
      beans: "dried",
      sorted: null,
      timeZone: "Asia/Kolkata",
      mealTimes: {
        breakfast: "08:00",
        "morning-snack": "11:00",
        lunch: "13:00",
        "evening-snack": "17:00",
        dinner: "20:00",
      },
      daysOff: { weekdays: [], dates: [] },
    });
    s.put("members", {
      id: "m-a1",
      version: 1,
      updatedAt: "2026-10-20T06:00:00.000Z",
      deletedAt: null,
      kind: "adult",
      meals: ["lunch", "dinner"],
    });
    await fakeHouseholdApi(page, s);
    await fakeTelegramProof(page, s, "Asha");
    const people = new People(page);

    await page.goto(fromTelegram("good", "people"));
    await expect(people.title()).toHaveText("Who's at the table?");
    await expect(people.people()).toHaveCount(1);
    await expect(people.person("Adult")).toBeVisible();
    await expect(people.step()).toHaveCount(0);

    await people.add("Toddler");
    await expect
      .poll(() => s.recordsOf("members").filter((m) => m.kind === "toddler"))
      .toHaveLength(1);
  });
});
