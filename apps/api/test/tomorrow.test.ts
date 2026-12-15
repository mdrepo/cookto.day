import { describe, expect, test } from "bun:test";
import {
  COOK_CHAT,
  evening,
  PLANNER_CHAT,
  planRecord,
  settingsRecord,
  TOMORROW,
} from "./tomorrow-support.js";

// specs/241-tomorrow-in-telegram.md, criteria 1 to 8: at 10 pm household
// time the planner gets tomorrow's plan; "Looks good" sorts it and sends it
// to the cook with her recipes; "Change" opens the app inside Telegram;
// "No cooking" calls tomorrow off; silence is yes at 11 pm; the cook's day
// off; and the bot's switches. The fake messenger, runs in memory and a
// fixed clock (ADR 0034).

// The words are specs/270's: one sentence a message, the buttons on the
// last, and the cook unnamed here, so "the cook".
const PLAN = ["Lunch for 2: Dal tadka.", "Dinner for 2: Palak paneer."];
const ASK = [
  "Hi Mayur, here's tomorrow, Thursday.",
  ...PLAN,
  "Shall I send it to the cook?",
];
const labels = (b: { label: string }[]) => b.map((x) => x.label);
const texts = (s: { text: string }[]) => s.map((x) => x.text);

describe("1. the 10 pm question", () => {
  test("nothing at 21:59; the plan and three buttons at 22:00; nothing more at 22:01", async () => {
    const e = await evening();
    e.at("21:59");
    await e.tick();
    expect(e.to(PLANNER_CHAT)).toEqual([]);

    e.at("22:00");
    await e.tick();
    const said = e.to(PLANNER_CHAT);
    expect(texts(said)).toEqual(ASK);
    const ask = said.at(-1);
    expect(labels(ask?.buttons ?? [])).toEqual([
      "Send it",
      "Change",
      "No cooking",
    ]);
    // "Change" asks in the chat now (specs/270); "Open the app" there opens
    // Tomorrow inside Telegram.
    const change = ask?.buttons.find((b) => b.label === "Change");
    expect(change && "value" in change).toBe(true);
    expect(e.to(COOK_CHAT)).toEqual([]);

    e.at("22:01");
    await e.tick();
    expect(e.to(PLANNER_CHAT)).toEqual([]);
  });
});

describe("2. looks good", () => {
  test("tomorrow is sorted, the cook gets the plan with Recipes, the planner hears it went", async () => {
    const e = await evening();
    e.at("22:00");
    await e.tick();
    e.to(PLANNER_CHAT);
    e.at("22:04");
    await e.press(PLANNER_CHAT, "Send it");
    expect(e.server("household-settings", "household")).toMatchObject({
      sorted: TOMORROW,
      version: 2,
    });
    const sent = e.to(COOK_CHAT);
    expect(texts(sent)).toEqual([
      "Here's tomorrow, Thursday.",
      ...PLAN,
      "Tap Got it once you've seen it.",
    ]);
    const plan = sent.at(-1);
    const recipes = plan?.buttons.find((b) => b.label === "Recipes");
    expect(recipes && "app" in recipes ? recipes.app : "").toBe(
      `https://cookto.day/#/cook/${TOMORROW}?d=lunch.dal-tadka.2,dinner.palak-paneer.2&l=en`,
    );
    expect(e.to(PLANNER_CHAT).map((s) => s.text)).toEqual([
      "Sent to the cook.",
    ]);
  });
});

describe("3. already sorted", () => {
  test("sorted in the app at 19:00: nothing to anyone at 22:00", async () => {
    const e = await evening();
    e.at("19:00");
    await e.pushed(settingsRecord({ sorted: TOMORROW }, 2));
    e.at("22:00");
    await e.tick();
    expect(e.to(PLANNER_CHAT)).toEqual([]);
    expect(e.to(COOK_CHAT)).toEqual([]);
  });
});

describe("4. change, in the app", () => {
  test("the app's Looks good sends once and ends the run; its buttons are done already", async () => {
    const e = await evening();
    e.at("22:00");
    await e.tick();
    e.to(PLANNER_CHAT);
    // "Change" is a page: nothing reaches the server until the app acts.
    e.at("22:10");
    await e.pushed(planRecord("dinner", "rajma", 2));
    await e.appSends("Tomorrow\nLunch: Dal tadka\nDinner: Rajma");
    expect(e.to(COOK_CHAT).map((s) => s.text)).toEqual([
      "Tomorrow\nLunch: Dal tadka\nDinner: Rajma",
    ]);
    await e.press(PLANNER_CHAT, "Send it");
    expect(e.to(PLANNER_CHAT).map((s) => s.text)).toEqual([
      "Already done, you're one step ahead of me.",
    ]);
    e.at("23:00");
    await e.tick();
    expect(e.to(COOK_CHAT)).toEqual([]);
  });
});

describe("5. no cooking", () => {
  test("yes: tomorrow is a day off, the cook is told, and nothing goes at 11 pm", async () => {
    const e = await evening();
    e.at("22:00");
    await e.tick();
    e.to(PLANNER_CHAT);
    await e.press(PLANNER_CHAT, "No cooking");
    const sure = e.to(PLANNER_CHAT);
    expect(texts(sure)).toEqual([
      "No cooking tomorrow?",
      "The cook will be told.",
    ]);
    expect(labels(sure.at(-1)?.buttons ?? [])).toEqual([
      "Yes, tell the cook",
      "Back",
    ]);
    await e.press(PLANNER_CHAT, "Yes, tell the cook");
    expect(e.server("household-settings", "household")).toMatchObject({
      daysOff: { weekdays: [], dates: [TOMORROW] },
    });
    expect(e.to(COOK_CHAT).map((s) => s.text)).toEqual([
      "No cooking tomorrow, Thursday.",
      "Enjoy the day off.",
    ]);
    e.at("23:00");
    await e.tick();
    expect(e.to(COOK_CHAT)).toEqual([]);
  });

  test("back: the three buttons again, and nothing changed", async () => {
    const e = await evening();
    e.at("22:00");
    await e.tick();
    e.to(PLANNER_CHAT);
    await e.press(PLANNER_CHAT, "No cooking");
    e.to(PLANNER_CHAT);
    await e.press(PLANNER_CHAT, "Back");
    const again = e.to(PLANNER_CHAT);
    expect(texts(again)).toEqual(ASK);
    expect(labels(again.at(-1)?.buttons ?? [])).toEqual([
      "Send it",
      "Change",
      "No cooking",
    ]);
    expect(e.server("household-settings", "household")).toMatchObject({
      version: 1,
      daysOff: { weekdays: [], dates: [] },
    });
    expect(e.to(COOK_CHAT)).toEqual([]);
  });
});

describe("6. silence", () => {
  test("unanswered at 23:00: the plan as it stands goes, it's sorted, the planner is told", async () => {
    const e = await evening();
    e.at("22:00");
    await e.tick();
    e.to(PLANNER_CHAT);
    // A change from the app after the question: the plan as it stands goes.
    await e.pushed(planRecord("dinner", "rajma", 2));
    e.at("23:00");
    await e.tick();
    expect(e.to(COOK_CHAT).map((s) => s.text)).toEqual([
      "Here's tomorrow, Thursday.",
      "Lunch for 2: Dal tadka.",
      "Dinner for 2: Rajma.",
      "Tap Got it once you've seen it.",
    ]);
    expect(e.server("household-settings", "household")).toMatchObject({
      sorted: TOMORROW,
    });
    expect(e.to(PLANNER_CHAT).map((s) => s.text)).toEqual([
      "Sent to the cook as planned.",
    ]);
  });
});

describe("7. the cook's day off", () => {
  test("Sundays off, tomorrow a Sunday: asked without No cooking; Looks good sends her nothing", async () => {
    // Saturday 24 October: tomorrow is Sunday 25 October.
    const e = await evening({
      settings: { daysOff: { weekdays: [0], dates: [] } },
      plans: false,
    });
    await e.pushed(planRecord("lunch", "dal-tadka", 1, "2026-10-25"));
    e.at("22:00", "2026-10-24");
    await e.tick();
    const said = e.to(PLANNER_CHAT);
    expect(texts(said)).toEqual([
      "The cook is off tomorrow, Sunday.",
      "Lunch for 2: Dal tadka.",
      "Does this look right?",
    ]);
    expect(labels(said.at(-1)?.buttons ?? [])).toEqual([
      "Looks good",
      "Change",
    ]);
    await e.press(PLANNER_CHAT, "Looks good");
    expect(e.server("household-settings", "household")).toMatchObject({
      sorted: "2026-10-25",
    });
    e.at("23:00", "2026-10-24");
    await e.tick();
    expect(e.to(COOK_CHAT)).toEqual([]);
  });
});

describe("8. off switches", () => {
  test("the household's bot off: nothing at 22:00 or 23:00", async () => {
    const e = await evening();
    await e.botOff();
    e.at("22:00");
    await e.tick();
    e.at("23:00");
    await e.tick();
    expect(e.to(PLANNER_CHAT)).toEqual([]);
    expect(e.to(COOK_CHAT)).toEqual([]);
  });

  test("the bot off for everyone: nothing either", async () => {
    const e = await evening();
    e.w.off = true;
    e.at("22:00");
    await e.tick();
    e.at("23:00");
    await e.tick();
    expect(e.to(PLANNER_CHAT)).toEqual([]);
    expect(e.to(COOK_CHAT)).toEqual([]);
  });

  test("no plan for tomorrow: the bot plans and asks", async () => {
    // Nobody opened the app today: the bot plans with the app's own rules
    // (specs/313, criterion 1). On this household's north-indian pack, two
    // adults and an empty pantry, mealIdeas picks Aloo palak and Chole.
    const e = await evening({ plans: false });
    e.at("22:00");
    await e.tick();
    const said = e.to(PLANNER_CHAT);
    expect(texts(said)).toEqual([
      "Hi Mayur, here's tomorrow, Thursday.",
      "Lunch for 2: Aloo palak.",
      "Dinner for 2: Chole.",
      "Shall I send it to the cook?",
    ]);
    expect(labels(said.at(-1)?.buttons ?? [])).toEqual([
      "Send it",
      "Change",
      "No cooking",
    ]);
    // No dishes picked: nothing to plan with, so still no message.
    const quiet = await evening({
      plans: false,
      settings: { kitchen: { cuisines: [], skip: [], sample: null } },
    });
    quiet.at("22:00");
    await quiet.tick();
    expect(quiet.to(PLANNER_CHAT)).toEqual([]);
  });
});
