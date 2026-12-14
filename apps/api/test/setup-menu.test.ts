import { describe, expect, test } from "bun:test";
import { REPLIES } from "./fixed-replies.js";
import {
  ASHA_CHAT,
  setup,
  SUNITA,
  SUNITA_CHAT,
  toWhoCooks,
} from "./setup-support.js";

// specs/305, criteria 6 and 7: setup ends with tomorrow's menu, asked now;
// a cook who joins later gets an approved menu right after "Connected."

const texts = (said: { text: string }[]) => said.map((s) => s.text);
const labels = (s: { buttons: { label: string }[] } | undefined) =>
  (s?.buttons ?? []).map((b) => b.label);

const LUNCH = expect.stringMatching(/^Lunch for 1: .+\.$/) as string;
const DINNER = expect.stringMatching(/^Dinner for 1: .+\.$/) as string;

describe("6. I cook: tomorrow's menu, straight away", () => {
  test("the menu at 11 am on Sunday, and 10 pm doesn't ask again", async () => {
    const c = setup();
    await toWhoCooks(c);
    await c.press(ASHA_CHAT, "I cook");
    const said = c.to(ASHA_CHAT);
    // The same question the 10 pm one is (specs/305), tonight's prep too.
    expect(texts(said)).toEqual([
      "Your kitchen is ready.",
      "Hi Asha, here's tomorrow, Monday.",
      LUNCH,
      DINNER,
      expect.stringMatching(/^Tonight: .+\.$/) as string,
      "Does this look right?",
    ]);
    expect(labels(said.at(-1))).toEqual([
      "Looks good",
      "Change",
      "No cooking",
      "Recipes",
    ]);

    c.at("22:30");
    await c.tick();
    expect(c.to(ASHA_CHAT)).toEqual([]);
  });
});

describe("7. someone else cooks: the link, then the menu", () => {
  test("approved first: the cook connects 5 hours later and gets the plan", async () => {
    const c = setup();
    await toWhoCooks(c);
    await c.press(ASHA_CHAT, "Someone else");
    const said = c.to(ASHA_CHAT);
    expect(texts(said).slice(0, 2)).toEqual([
      "Send this to your cook.",
      "It works once, for the next 24 hours.",
    ]);
    expect(texts(said).at(-1)).toBe("Does this look right?");
    const code = c.linkCode(ASHA_CHAT);
    await c.press(ASHA_CHAT, "Looks good");
    c.to(ASHA_CHAT);

    c.at("16:00");
    await c.start(SUNITA_CHAT, SUNITA, code);
    const cook = c.to(SUNITA_CHAT);
    expect(texts(cook)).toEqual([
      ...REPLIES.connected,
      "Hi Sunita, here's tomorrow, Monday, from Asha.",
      LUNCH,
      DINNER,
      "Tap Got it once you've seen it.",
    ]);
    expect(labels(cook.at(-1))).toEqual(["Got it", "Recipes"]);
    expect(texts(c.to(ASHA_CHAT))).toContain("Sent to Sunita.");
  });

  test("not approved yet: the cook gets the plan when they approve", async () => {
    const c = setup();
    await toWhoCooks(c);
    await c.press(ASHA_CHAT, "Someone else");
    const code = c.linkCode(ASHA_CHAT);
    c.to(ASHA_CHAT);

    c.at("16:00");
    await c.start(SUNITA_CHAT, SUNITA, code);
    expect(texts(c.to(SUNITA_CHAT))).toEqual([...REPLIES.connected]);

    await c.press(ASHA_CHAT, "Looks good");
    const cook = c.to(SUNITA_CHAT);
    expect(texts(cook)).toEqual([
      "Hi Sunita, here's tomorrow, Monday, from Asha.",
      LUNCH,
      DINNER,
      "Tap Got it once you've seen it.",
    ]);
    expect(labels(cook.at(-1))).toEqual(["Got it", "Recipes"]);
  });
});
