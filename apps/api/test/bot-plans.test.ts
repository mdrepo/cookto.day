import { describe, expect, test } from "bun:test";
import type { Event } from "@cookto/messenger";
import { record } from "./household-support.js";
import {
  COOK_CHAT,
  evening,
  PLANNER_CHAT,
  TOMORROW,
} from "./tomorrow-support.js";

// specs/313-bot-plans-tomorrow.md, criteria 2 and 4 (1 and 3 live with
// their kin in tomorrow.test.ts and commands.test.ts): the bot's own plan
// follows the kitchen's rules, and it is the one everyone gets. The fake
// messenger, runs in memory and a fixed clock (ADR 0034). On the
// household's north-indian pack, two adults and an empty pantry, mealIdeas
// picks Aloo palak and Chole; with Aloo palak cooked today it picks Chole
// and Dal makhani.

const SUNITA = { id: "77", name: "Sunita" };
const command = (name: string) => ({ kind: "command", name }) as Event;
const texts = (s: { text: string }[]) => s.map((x) => x.text);
const labels = (s: { buttons: { label: string }[] } | undefined) =>
  (s?.buttons ?? []).map((b) => b.label);

describe("2. the menu follows the kitchen's rules", () => {
  test("Aloo palak cooked today: tomorrow's menu doesn't repeat it", async () => {
    const e = await evening({
      plans: false,
      records: [
        record("cooked", "c-1", { dish: "aloo-palak", on: "2026-10-21" }),
      ],
    });
    e.at("22:00");
    await e.tick();
    expect(texts(e.to(PLANNER_CHAT))).toEqual([
      "Hi Mayur, here's tomorrow, Thursday.",
      "Lunch for 2: Chole.",
      "Dinner for 2: Dal makhani.",
      "Shall I send it to the cook?",
    ]);
  });
});

describe("4. what the bot planned is what everyone gets", () => {
  test("/tomorrow shows the bot's menu, and Send it hands it to Sunita", async () => {
    const e = await evening({ cook: SUNITA, plans: false });
    e.at("22:00");
    await e.tick();
    expect(texts(e.to(PLANNER_CHAT)).at(-1)).toBe("Shall I send it to Sunita?");
    // The picks are the household's own records, as the app writes them.
    expect(e.server("plans", `plan:${TOMORROW}:lunch`)).toMatchObject({
      dish: "aloo-palak",
      version: 1,
    });
    e.at("22:15");
    await e.say(PLANNER_CHAT, command("tomorrow"));
    expect(texts(e.to(PLANNER_CHAT))).toEqual([
      "Hi Mayur, here's tomorrow, Thursday.",
      "Lunch for 2: Aloo palak.",
      "Dinner for 2: Chole.",
    ]);
    await e.press(PLANNER_CHAT, "Send it");
    const sent = e.to(COOK_CHAT);
    expect(texts(sent)).toEqual([
      "Hi Sunita, here's tomorrow, Thursday, from Mayur.",
      "Lunch for 2: Aloo palak.",
      "Dinner for 2: Chole.",
      "Tap Got it once you've seen it.",
    ]);
    expect(labels(sent.at(-1))).toEqual(["Got it", "Recipes"]);
  });
});
