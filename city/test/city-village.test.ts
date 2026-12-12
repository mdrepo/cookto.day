import { describe, expect, test } from "bun:test";
import { basename } from "node:path";
import type { CityEdge, CityNode } from "../scripts/city-graph-lib.js";
import {
  village,
  type House,
  type Plot,
  type Village,
} from "../scripts/city-village-lib.js";

// #291: the city as a model village. A made-up town: the home feature's
// screens and hooks, a cook screen, three use cases, two engine files and
// the imports between them. Criteria 1 to 6 of specs/291-city-village.md.

const node = (
  id: string,
  layer: string,
  group: string,
  info: Record<string, unknown> = {},
): CityNode => ({
  id,
  label: basename(id).replace(/\.tsx?$/, ""),
  layer,
  group,
  lines: 40,
  added: 0,
  churn: 1,
  last: 0,
  info: { path: id, ...info },
});

const F = "apps/web/src/features/";
const HOME = `${F}home/HomeScreen.tsx`,
  TOMORROW = `${F}home/Tomorrow.tsx`,
  USE_HOME = `${F}home/useHome.ts`,
  COOK = `${F}cook/CookScreen.tsx`,
  SAVE = "packages/usecases/src/saveDish.ts",
  PLAN = "packages/usecases/src/planWeek.ts",
  MARK = "packages/usecases/src/markCooked.ts",
  RANK = "packages/engine/src/rank.ts",
  DATES = "packages/engine/src/dates.ts";

const nodes: CityNode[] = [
  node(HOME, "screens", "home"),
  node(TOMORROW, "screens", "home"),
  node(USE_HOME, "hooks", "home"),
  node(COOK, "screens", "cook", { walks: ["cook now"] }),
  node(SAVE, "usecases", "use cases"),
  node(PLAN, "usecases", "use cases"),
  node(MARK, "usecases", "use cases"),
  node(RANK, "engine", "engine"),
  node(DATES, "engine", "engine"),
];

const imp = (s: string, t: string): CityEdge => ({ s, t, k: "import" });
const edges: CityEdge[] = [
  imp(HOME, USE_HOME),
  imp(TOMORROW, USE_HOME),
  imp(USE_HOME, SAVE),
  imp(USE_HOME, PLAN),
  imp(COOK, PLAN),
  imp(SAVE, DATES),
  imp(PLAN, DATES),
  imp(MARK, DATES),
  imp(COOK, DATES),
  imp(RANK, SAVE), // the engine reaching back up to a use case
];

const facts = {
  files: [
    ...nodes.map((n) => n.id),
    "packages/engine/test/rank.test.ts",
    "packages/engine/test/dates.test.ts",
  ],
  pictures: { home: "data:image/jpeg;base64,SE9NRQ==" },
  over: [
    {
      text: "rank → saveDish: runs back up the layers",
      ids: [RANK, SAVE],
    },
  ],
};

const town: Village = village({ nodes, edges }, facts);
const plot = (v: Village, id: string): Plot => {
  const p = v.plots.find((x) => x.id === id);
  if (!p) throw new Error(`no plot ${id}`);
  return p;
};
const house = (v: Village, id: string): House => {
  const h = v.plots.flatMap((p) => p.houses).find((x) => x.id === id);
  if (!h) throw new Error(`no house for ${id}`);
  return h;
};
const apart = (a: House, b: House) =>
  a.x + a.w / 2 <= b.x - b.w / 2 ||
  b.x + b.w / 2 <= a.x - a.w / 2 ||
  a.z + a.d / 2 <= b.z - b.d / 2 ||
  b.z + b.d / 2 <= a.z - a.d / 2;

describe("#291 the city as a model village", () => {
  test("1. a house per file, in its block's plot", () => {
    expect(
      plot(town, "feat:home")
        .houses.map((h) => h.id)
        .sort(),
    ).toEqual([HOME, TOMORROW, USE_HOME].sort());
    expect(
      plot(town, "engine")
        .houses.map((h) => h.id)
        .sort(),
    ).toEqual([DATES, RANK].sort());
    for (const p of town.plots) {
      for (const h of p.houses) {
        expect(h.x - h.w / 2).toBeGreaterThanOrEqual(0);
        expect(h.x + h.w / 2).toBeLessThanOrEqual(p.w);
        expect(h.z - h.d / 2).toBeGreaterThanOrEqual(0);
        expect(h.z + h.d / 2).toBeLessThanOrEqual(p.d);
      }
      for (const [i, a] of p.houses.entries())
        for (const b of p.houses.slice(i + 1)) expect(apart(a, b)).toBe(true);
    }
  });

  test("2. houses face their lane", () => {
    const five = village(
      {
        nodes: [1, 2, 3, 4, 5].map((k) =>
          node(`packages/engine/src/rule${k}.ts`, "engine", "engine"),
        ),
        edges: [],
      },
      { ...facts, over: [] },
    );
    const p = plot(five, "engine");
    expect(p.houses).toHaveLength(5);
    expect(new Set(p.houses.map((h) => h.row)).size).toBeGreaterThan(1);
    for (const h of p.houses) {
      const lane = p.lanes[h.row];
      if (!lane) throw new Error(`row ${h.row} has no lane`);
      const ahead = Math.sign(lane.z - h.z);
      // the door looks straight down the plot, at the lane in front of the row
      expect(Math.round(Math.cos(h.facing))).toBe(ahead);
      expect(Math.abs(Math.sin(h.facing))).toBeLessThan(0.01);
      // the lane runs past the front, not through the house
      expect(Math.abs(lane.z - h.z)).toBeGreaterThanOrEqual(
        h.d / 2 + lane.width / 2,
      );
      expect(lane.x0).toBeLessThanOrEqual(h.x - h.w / 2);
      expect(lane.x1).toBeGreaterThanOrEqual(h.x + h.w / 2);
    }
  });

  test("3. storeys from how many files use it", () => {
    // MARK: no file uses it. PLAN: 2 more, 4 files. DATES: 8 more, 12 files.
    const users = [
      ...[1, 2].map((k) => `${F}home/Extra${k}.tsx`),
      ...[1, 2, 3, 4, 5, 6].map((k) => `${F}home/More${k}.tsx`),
    ];
    const town3 = village(
      {
        nodes: [...nodes, ...users.map((u) => node(u, "screens", "home"))],
        edges: [
          ...edges,
          ...users.slice(0, 2).map((u) => imp(u, PLAN)),
          ...users.map((u) => imp(u, DATES)),
        ],
      },
      { ...facts, files: [...facts.files, ...users] },
    );
    expect(house(town3, MARK).size).toBe("cottage");
    expect(house(town3, PLAN).size).toBe("house");
    expect(house(town3, DATES).size).toBe("tall");
    // the edges of each size
    expect(house(town, USE_HOME).size).toBe("cottage"); // 2 users
    expect(house(town, DATES).size).toBe("house"); // 4 users
  });

  test("4. lit windows mean tested", () => {
    expect(house(town, RANK).lit).toBe(true); // engine/test/rank.test.ts
    expect(house(town, COOK).lit).toBe(true); // the "cook now" walk
    expect(house(town, MARK).lit).toBe(false); // neither
  });

  test("5. roads with arrows the way the import runs", () => {
    const road = (from: string, to: string) =>
      town.roads.find((r) => r.from === from && r.to === to);
    expect(road("feat:home", "usecases")).toMatchObject({ wrong: false });
    expect(road("usecases", "engine")).toMatchObject({ wrong: false });
    expect(road("engine", "usecases")).toMatchObject({ wrong: true });
    // one road per pair and direction, none inside a plot
    const keys = town.roads.map((r) => `${r.from}>${r.to}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(town.roads.every((r) => r.from !== r.to)).toBe(true);
  });

  test("6. each feature's screen hangs on its house", () => {
    expect(house(town, HOME).picture).toEqual({
      src: facts.pictures.home,
      name: "Today",
    });
    expect(house(town, TOMORROW).picture).toBeUndefined();
    expect(house(town, COOK).picture).toBeUndefined(); // no picture of it
    const bare = village({ nodes, edges }, { ...facts, pictures: {} });
    expect(
      bare.plots.flatMap((p) => p.houses).filter((h) => h.picture),
    ).toEqual([]);
  });
});
