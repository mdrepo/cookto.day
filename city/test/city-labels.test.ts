import { describe, expect, test } from "bun:test";
import {
  pickLabels,
  type LabelCandidate,
  type LabelKind,
} from "../scripts/city-labels-lib.js";

// #293: at most 10 labels, the near and important ones. Criterion 4 of
// specs/293-city-phone-first.md. A label's box is where it would sit on the
// screen: x, y, width, height in pixels.

let spot = 0;
// Each label gets its own place on the screen unless a box is given.
const label = (
  id: string,
  kind: LabelKind,
  distance: number,
  extra: Partial<LabelCandidate> = {},
): LabelCandidate => {
  spot++;
  return {
    id,
    kind,
    distance,
    box: [(spot % 8) * 120, Math.floor(spot / 8) * 40, 100, 20],
    ...extra,
  };
};

describe("which labels show", () => {
  test("4. at most 10 of 40, and the picked, pointed-at and open ones always", () => {
    const kinds: LabelKind[] = ["house", "block", "gate", "road", "person"];
    const many = Array.from({ length: 37 }, (_, k) =>
      label(`l${k}`, kinds[k % kinds.length]!, 5 + k),
    );
    const picked = label("picked", "house", 900, { always: true }),
      under = label("under", "house", 800, { always: true }),
      gate = label("open gate", "gate", 700, { always: true });
    const chosen = pickLabels([...many, picked, under, gate]);
    expect(chosen.length).toBeLessThanOrEqual(10);
    expect(chosen).toContain("picked");
    expect(chosen).toContain("under");
    expect(chosen).toContain("open gate");
  });

  test("4. a block name before a house name at the same distance", () => {
    const chosen = pickLabels(
      [label("a house", "house", 20), label("Today", "block", 20)],
      new Set(),
      1,
    );
    expect(chosen).toEqual(["Today"]);
  });

  test("4. a house right in front before a block name ten times as far", () => {
    const chosen = pickLabels(
      [label("Engine", "block", 40), label("a house", "house", 4)],
      new Set(),
      1,
    );
    expect(chosen).toEqual(["a house"]);
  });

  test("4. a more used house before a less used one at the same distance", () => {
    const chosen = pickLabels(
      [
        label("used by one", "house", 10, { users: 1 }),
        label("used by thirty", "house", 10, { users: 30 }),
      ],
      new Set(),
      1,
    );
    expect(chosen).toEqual(["used by thirty"]);
  });

  test("4. in a trace, a house it lights before one it doesn't", () => {
    const chosen = pickLabels(
      [label("dark", "house", 10), label("lit", "house", 10, { lit: true })],
      new Set(),
      1,
    );
    expect(chosen).toEqual(["lit"]);
  });

  test("4. no label covers another: the next in line takes the free place", () => {
    const chosen = pickLabels(
      [
        label("Today", "block", 10, { box: [100, 100, 120, 20] }),
        label("under it", "house", 10, { box: [150, 110, 80, 20] }),
        label("elsewhere", "house", 30, { box: [400, 300, 80, 20] }),
      ],
      new Set(),
      2,
    );
    expect(chosen).toEqual(["Today", "elsewhere"]);
  });

  test("4. a label showing stays against an equal one slightly nearer", () => {
    const chosen = pickLabels(
      [label("new", "house", 10), label("showing", "house", 10.5)],
      new Set(["showing"]),
      1,
    );
    expect(chosen).toEqual(["showing"]);
  });
});
