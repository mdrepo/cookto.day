import { describe, expect, test } from "bun:test";
import { INTRO, startAt } from "../scripts/city-intro-lib.js";
import type { House, Plot, Village } from "../scripts/city-village-lib.js";

// #293: the city's first minute on a phone. Where the city starts from,
// and the introduction's words. Criteria 1 to 3 of
// specs/293-city-phone-first.md.

const F = "apps/web/src/features/";
const HOME = `${F}home/HomeScreen.tsx`;

const house = (id: string, extra: Partial<House> = {}): House => ({
  id,
  x: 1,
  z: 1,
  w: 2,
  d: 2,
  row: 0,
  facing: Math.PI,
  size: "cottage",
  lit: false,
  ...extra,
});
const plot = (id: string, houses: House[]): Plot => ({
  id,
  w: 10,
  d: 10,
  lanes: [],
  houses,
  stalls: [],
});
const town = (plots: Plot[]): Village => ({ plots, roads: [] });

describe("where the city starts", () => {
  test("1. from the Today screen's house", () => {
    const v = town([
      plot("engine", [house("packages/engine/src/rank.ts")]),
      plot("feat:home", [
        house(`${F}home/useHome.ts`),
        house(HOME, { picture: { src: "screens/home", name: "Today" } }),
        house(`${F}home/Tomorrow.tsx`),
      ]),
    ]);
    expect(startAt(v)).toBe(HOME);
  });

  test("2. still from the Today screen's house when built without pictures", () => {
    const v = town([
      plot("engine", [house("packages/engine/src/rank.ts")]),
      plot("feat:home", [house(`${F}home/useHome.ts`), house(HOME)]),
    ]);
    expect(startAt(v)).toBe(HOME);
  });

  test("2. with no home plot, from the first house of the first plot that has houses", () => {
    const v = town([
      plot("dishes", []),
      plot("engine", [
        house("packages/engine/src/rank.ts"),
        house("packages/engine/src/dates.ts"),
      ]),
    ]);
    expect(startAt(v)).toBe("packages/engine/src/rank.ts");
  });
});

describe("the introduction", () => {
  const all = [INTRO.title, ...INTRO.lines, ...INTRO.buttons].join(" ");

  test("3. a title, the two ways in, and at most 70 words", () => {
    expect(INTRO.title.length).toBeGreaterThan(0);
    expect(INTRO.buttons).toEqual(["Show me around", "Look around myself"]);
    expect(all.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(70);
  });

  test("3. says what cookto.day is, and what a house, a road and a lit window mean", () => {
    const text = INTRO.lines.join(" ");
    expect(text).toMatch(/cookto\.day is a free app/);
    expect(text).toMatch(/cook/);
    expect(text).toMatch(/house is one file/i);
    expect(text).toMatch(/roads? run/i);
    expect(text).toMatch(/lit windows/i);
  });
});
