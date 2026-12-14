import { describe, expect, test } from "bun:test";
import { push } from "../src/household/sync.js";
import { WELCOME } from "./fixed-replies.js";
import { as, signedInAs } from "./household-flow.js";
import { record } from "./household-support.js";
import { ASHA, ASHA_CHAT, setup, toWhoCooks } from "./setup-support.js";

// specs/305, criteria 1 to 5 and 8: Start asks the questions, each answer
// becomes the household's records, and setup picks up where it stopped.

const labels = (s: { buttons: { label: string }[] } | undefined) =>
  (s?.buttons ?? []).map((b) => b.label);

const texts = (said: { text: string }[]) => said.map((s) => s.text);

describe("1. Start asks where the kitchen is", () => {
  test("Start: the hello, what's kept, and the question; nothing made", async () => {
    const c = setup();
    await c.start(ASHA_CHAT, ASHA);
    const said = c.to(ASHA_CHAT);
    expect(texts(said)).toEqual(WELCOME);
    expect(labels(said.at(-1))).toEqual(["India", "Singapore"]);
    expect(c.h.auth.accounts.size).toBe(0);
    expect(c.h.households.rows.size).toBe(0);
  });

  test("writing anything first gets the same", async () => {
    const c = setup();
    await c.say(ASHA_CHAT, { kind: "text", text: "hello?" }, ASHA);
    const said = c.to(ASHA_CHAT);
    expect(texts(said)).toEqual(WELCOME);
    expect(labels(said.at(-1))).toEqual(["India", "Singapore"]);
    expect(c.h.households.rows.size).toBe(0);
  });
});

describe("2. the first answer starts the household", () => {
  test("India: rupees, India's time, one adult; asked again, done already", async () => {
    const c = setup();
    await c.start(ASHA_CHAT, ASHA);
    await c.press(ASHA_CHAT, "India");
    expect(c.h.auth.accounts.size).toBe(1);
    expect(c.h.households.rows.size).toBe(1);
    expect(c.records("household-settings")).toMatchObject([
      { country: "IN", timeZone: "Asia/Kolkata" },
    ]);
    expect(c.records("members")).toMatchObject([
      { kind: "adult", meals: ["lunch", "dinner"] },
    ]);
    expect(texts(c.to(ASHA_CHAT)).at(-1)).toBe("Who's at the table?");

    await c.press(ASHA_CHAT, "India");
    expect(texts(c.to(ASHA_CHAT))).toEqual([
      "Already done, you're one step ahead of me.",
    ]);
    expect(c.h.households.rows.size).toBe(1);
  });
});

describe("3. who's at the table", () => {
  test("2 adults, 1 child: the people, then what they cook", async () => {
    const c = setup();
    await c.start(ASHA_CHAT, ASHA);
    await c.press(ASHA_CHAT, "India");
    const table = c.to(ASHA_CHAT);
    expect(labels(table.at(-1))).toEqual([
      "Just me",
      "2 adults",
      "2 adults, 1 child",
      "2 adults, 2 children",
      "Something else",
    ]);
    await c.press(ASHA_CHAT, "2 adults, 1 child");
    const adults = c.records("members").filter((m) => m.kind === "adult") as {
      meals: string[];
    }[];
    expect(adults).toHaveLength(2);
    for (const a of adults) expect(a.meals).toEqual(["lunch", "dinner"]);
    expect(
      c.records("members").filter((m) => m.kind === "child"),
    ).toMatchObject([{ meals: ["breakfast", "lunch", "dinner"] }]);
    const cook = c.to(ASHA_CHAT);
    expect(texts(cook).at(-1)).toBe("What do you cook?");
    expect(labels(cook.at(-1))).toEqual([
      "North Indian",
      "Maharashtrian",
      "Our kitchen",
    ]);
  });
});

describe("4. a family the buttons don't fit", () => {
  test("Something else: the page, a toddler added there, then Done", async () => {
    const c = setup();
    await c.start(ASHA_CHAT, ASHA);
    await c.press(ASHA_CHAT, "India");
    c.to(ASHA_CHAT);
    await c.press(ASHA_CHAT, "Something else");
    const said = c.to(ASHA_CHAT);
    expect(texts(said)).toEqual([
      "Add everyone on this page, then come back and press Done.",
    ]);
    expect(labels(said.at(-1))).toEqual(["Open the page", "Done"]);
    const open = said.at(-1)?.buttons.find((b) => b.label === "Open the page");
    expect(open && "app" in open).toBe(true);
    const done = said.at(-1)?.buttons.find((b) => b.label === "Done");
    if (!done || !("value" in done)) throw new Error("no Done");

    // The page, signed in as her, adds the toddler (criterion 9 drives it).
    const session = await signedInAs(c.h, ASHA, ASHA_CHAT);
    c.to(ASHA_CHAT);
    await push(
      as(session, "POST", "/api/sync/push", {
        records: [
          record("members", "m-t1", { kind: "toddler", meals: ["lunch"] }),
        ],
      }),
      c.h.deps,
    );
    await c.say(
      ASHA_CHAT,
      { kind: "button", value: done.value, answers: null },
      ASHA,
    );
    expect(
      c.records("members").filter((m) => m.kind === "toddler"),
    ).toHaveLength(1);
    expect(texts(c.to(ASHA_CHAT)).at(-1)).toBe("What do you cook?");
  });
});

describe("5. what they cook", () => {
  test("one at a time, the ones left, then who cooks", async () => {
    const c = setup();
    await c.start(ASHA_CHAT, ASHA);
    await c.press(ASHA_CHAT, "India");
    await c.press(ASHA_CHAT, "Just me");
    await c.press(ASHA_CHAT, "North Indian");
    const more = c.to(ASHA_CHAT);
    expect(texts(more).at(-1)).toBe("Anything else?");
    expect(labels(more.at(-1))).toEqual([
      "Maharashtrian",
      "Our kitchen",
      "That's all",
    ]);
    await c.press(ASHA_CHAT, "Maharashtrian");
    expect(labels(c.to(ASHA_CHAT).at(-1))).toEqual([
      "Our kitchen",
      "That's all",
    ]);
    await c.press(ASHA_CHAT, "That's all");
    const [settings] = c.records("household-settings") as {
      kitchen: { cuisines: string[] };
    }[];
    expect(settings?.kitchen.cuisines).toEqual([
      "north-indian",
      "maharashtrian",
    ]);
    const who = c.to(ASHA_CHAT);
    expect(texts(who).at(-1)).toBe("Who cooks?");
    expect(labels(who.at(-1))).toEqual(["I cook", "Someone else"]);
  });
});

describe("8. stopping halfway", () => {
  test("Start again asks the question they hadn't answered, keeping answers", async () => {
    const c = setup();
    await c.start(ASHA_CHAT, ASHA);
    await c.press(ASHA_CHAT, "India");
    await c.press(ASHA_CHAT, "2 adults");
    c.to(ASHA_CHAT);
    await c.start(ASHA_CHAT, ASHA);
    expect(texts(c.to(ASHA_CHAT)).at(-1)).toBe("What do you cook?");
    expect(c.records("members")).toHaveLength(2);
  });

  test("setup finished: Start says welcome back, as now", async () => {
    const c = setup();
    await toWhoCooks(c);
    await c.press(ASHA_CHAT, "I cook");
    c.to(ASHA_CHAT);
    await c.start(ASHA_CHAT, ASHA);
    const said = c.to(ASHA_CHAT);
    expect(texts(said)).toEqual([
      "Welcome back, your kitchen's just where you left it.",
    ]);
    expect(labels(said.at(-1))).toEqual(["Open cookto.day"]);
  });
});
