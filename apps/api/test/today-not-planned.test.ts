import { describe, expect, test } from "bun:test";
import type { Event } from "@cookto/messenger";
import { COOK_CHAT, evening, PLANNER_CHAT } from "./tomorrow-support.js";

// specs/307-today-not-planned.md: on a day with no planned meals, /today
// answers "Nothing's planned for today." instead of a greeting over
// nothing. The planner gets the way out; the cook gets the sentence
// alone. The fake messenger and a fixed clock (ADR 0034).

const SUNITA = { id: "77", name: "Sunita" };
const command = (name: string) => ({ kind: "command", name }) as Event;
const texts = (s: { text: string }[]) => s.map((x) => x.text);
const labels = (s: { buttons: { label: string }[] } | undefined) =>
  (s?.buttons ?? []).map((b) => b.label);

describe("1. a planner's /today on a day with no plan", () => {
  test("Nothing's planned for today, with Open the app", async () => {
    const e = await evening({ cook: SUNITA, plans: false });
    e.at("15:00");
    await e.say(PLANNER_CHAT, command("today"));
    const said = e.to(PLANNER_CHAT);
    expect(texts(said)).toEqual(["Nothing's planned for today."]);
    expect(labels(said.at(-1))).toEqual(["Open the app"]);
  });
});

describe("2. the cook's /today on a day with no plan", () => {
  test("the sentence alone, no button", async () => {
    const e = await evening({ cook: SUNITA, plans: false });
    e.at("15:00");
    await e.say(COOK_CHAT, command("today"));
    const said = e.to(COOK_CHAT);
    expect(texts(said)).toEqual(["Nothing's planned for today."]);
    expect(labels(said.at(-1))).toEqual([]);
  });
});
