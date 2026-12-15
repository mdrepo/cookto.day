import { describe, expect, test } from "bun:test";
import { live, theDay, TOOR } from "./checks-support.js";
import { COOK_CHAT } from "./tomorrow-support.js";

// specs/308-day-end-wrap-up.md, criteria 3 and 4: a wrap-up over a single
// meal repeats that meal's own question — the one "Some of them" already
// asks — and answering it counts like a check's answer. Lunch at 13:00
// (check 14:00) and dinner at 20:00 (check 21:00), as in checks-support.

const labels = (b: { label: string }[]) => b.map((x) => x.label);
const texts = (s: { text: string }[]) => s.map((x) => x.text);

describe("one unanswered meal is asked as itself", () => {
  test("lunch's own question at 23:00, and Yes counts it cooked", async () => {
    const e = await theDay();
    for (const t of ["14:00", "21:00"]) {
      e.at(t);
      await e.tick();
    }
    // Dinner was answered; lunch wasn't.
    await e.press(COOK_CHAT, "Yes");
    e.to(COOK_CHAT);
    e.at("23:00");
    await e.tick();
    const again = e.to(COOK_CHAT);
    // Not "Not answered today: lunch." with three buttons for one meal.
    expect(texts(again)).toEqual(["Did you make lunch?", "Dal tadka"]);
    expect(labels(again.at(-1)?.buttons ?? [])).toEqual(["Yes", "No"]);
    await e.press(COOK_CHAT, "Yes");
    expect(
      live(e, "cooked")
        .map((c) => c.dish)
        .sort(),
    ).toEqual(["dal-tadka", "palak-paneer"]);
    // Dal tadka's 160 g of toor dal came off the pantry, as a check's Yes.
    expect(live(e, "pantry").find((p) => p.ingredient === TOOR)).toMatchObject({
      amount: 340,
      unit: "g",
    });
  });
});
