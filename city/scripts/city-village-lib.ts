import type { NoticeItem } from "./city-gaps-lib.js";
import type { CityEdge, CityNode } from "./city-graph-lib.js";
import { ownTests } from "./city-works-lib.js";

// The city as a model village on a table (#291): each block a garden plot,
// each code file a house in rows facing a lane, each dish a market stall and
// each food a crate. Pure: the page draws what this lays out. Coordinates
// are in the page's units, local to the plot, with the street side at z = 0
// (the page flips z so the street is nearest the viewer). Unit tests in
// test/city-village.test.ts.

/** Each feature folder's name in the city, in street order. */
export const FEATURES: Record<string, string> = {
  onboarding: "Getting started",
  home: "Today",
  pantry: "The fridge",
  dishes: "Dishes",
  dish: "A dish",
  cuisines: "Cuisines",
  staples: "Staples",
  shopping: "Shopping list",
  saving: "Saving",
  settings: "Settings",
  more: "More",
  tabs: "Tabs",
  "app shell": "App shell",
};

export type Size = "cottage" | "house" | "tall";
export interface House {
  id: string;
  x: number;
  z: number;
  /** The footprint: the model is fitted inside it. */
  w: number;
  d: number;
  row: number;
  /** Turn about y: the door looks along (sin, cos). π faces the street side. */
  facing: number;
  size: Size;
  lit: boolean;
  /** The feature's main screen, on the front wall. */
  picture?: { src: string; name: string };
}
export interface Stall {
  id: string;
  kind: "stall" | "crate";
  x: number;
  z: number;
  w: number;
  d: number;
  row: number;
  facing: number;
}
export interface Lane {
  z: number;
  x0: number;
  x1: number;
  width: number;
}
export interface Plot {
  /** The page's block id: feat:<folder>, shell, or the layer. */
  id: string;
  w: number;
  d: number;
  lanes: Lane[];
  houses: House[];
  stalls: Stall[];
}
export interface Road {
  from: string;
  to: string;
  /** How many imports it carries. */
  files: number;
  /** One of them runs over a wall, as the notice board says. */
  wrong: boolean;
}
export interface Village {
  plots: Plot[];
  roads: Road[];
}
export interface VillageFacts {
  files: string[];
  /** Feature folder to its main screen's picture (city-pictures). */
  pictures: Record<string, string>;
  /** The notice board's roads over a wall: each item's ids are [from, to]. */
  over: NoticeItem[];
}

const PAD = 0.9, // the hedge and the plot's edge
  COL = 3.4,
  LANE = 1.0,
  FRONT = 0.7, // fence and front garden between the lane and the door
  DEEP = 2.8,
  BACK = 0.6;
const FOOT: Record<Size, number> = { cottage: 2.3, house: 2.6, tall: 2.2 };
const MARKET = { col: 2.4, deep: 1.7, kind: { stall: 1.7, crate: 1.0 } };

/** The block a building stands in, as the page names it. */
export function plotOf(n: CityNode): string {
  if (n.layer === "screens" || n.layer === "hooks")
    return n.group === "app shell" ? "shell" : `feat:${n.group}`;
  return n.layer;
}

const mainScreen = (n: CityNode) =>
  n.layer === "screens" &&
  n.label.toLowerCase() === `${n.group.replace(/[^a-z]/g, "")}screen`;

export function sizeOf(users: number): Size {
  return users >= 10 ? "tall" : users >= 3 ? "house" : "cottage";
}

/** Rows of `cols` along x, each with its lane on the street side. */
function rows<T>(
  items: T[],
  cols: number,
  col: number,
  deep: number,
  put: (item: T, x: number, z: number, row: number) => void,
) {
  const pitch = LANE + FRONT + deep + BACK;
  items.forEach((item, k) => {
    const r = Math.floor(k / cols);
    put(
      item,
      PAD + ((k % cols) + 0.5) * col,
      PAD + r * pitch + LANE + FRONT + deep / 2,
      r,
    );
  });
  const n = Math.ceil(items.length / cols);
  const w = 2 * PAD + cols * col;
  return {
    w,
    d: 2 * PAD + n * pitch,
    lanes: Array.from({ length: n }, (_, r) => ({
      z: PAD + r * pitch + LANE / 2,
      x0: PAD * 0.4,
      x1: w - PAD * 0.4,
      width: LANE,
    })),
  };
}

export function village(
  graph: { nodes: CityNode[]; edges: CityEdge[] },
  facts: VillageFacts,
): Village {
  const known = new Set(graph.nodes.map((n) => n.id));
  const imports = graph.edges.filter(
    (e) => e.k === "import" && e.s !== e.t && known.has(e.s) && known.has(e.t),
  );
  const users = new Map<string, Set<string>>();
  for (const e of imports)
    users.set(e.t, (users.get(e.t) ?? new Set()).add(e.s));
  const tested = ownTests(facts.files, true);
  const lit = (n: CityNode) =>
    ((n.info.walks as string[] | undefined)?.length ?? 0) > 0 ||
    tested(n.id) === true;

  const byPlot = new Map<string, CityNode[]>();
  for (const n of graph.nodes)
    byPlot.set(plotOf(n), [...(byPlot.get(plotOf(n)) ?? []), n]);

  const plots: Plot[] = [];
  for (const [id, all] of byPlot) {
    const market = all.filter(
      (n) => n.layer === "dishes" || n.layer === "ingredients",
    );
    const code = all.filter((n) => !market.includes(n));
    // On a feature's plot the screens stand on the street, their code behind.
    code.sort(
      (a, b) =>
        Number(b.layer === "screens") - Number(a.layer === "screens") ||
        a.label.localeCompare(b.label),
    );
    const wide = id === "ui" || market.length > 0;
    const count = code.length + market.length;
    const cols = Math.max(2, Math.ceil(Math.sqrt(count * (wide ? 2.2 : 1.2))));
    const houses: House[] = [];
    const stalls: Stall[] = [];
    const laid = code.length
      ? rows(code, cols, COL, DEEP, (n, x, z, row) => {
          const size = sizeOf(users.get(n.id)?.size ?? 0);
          const pic = mainScreen(n) ? facts.pictures[n.group] : undefined;
          houses.push({
            id: n.id,
            x,
            z,
            w: FOOT[size],
            d: FOOT[size],
            row,
            facing: Math.PI,
            size,
            lit: lit(n),
            ...(pic
              ? { picture: { src: pic, name: FEATURES[n.group] ?? n.group } }
              : {}),
          });
        })
      : rows(market, cols, MARKET.col, MARKET.deep, (n, x, z, row) => {
          const kind = n.layer === "dishes" ? "stall" : "crate";
          const f = MARKET.kind[kind];
          stalls.push({
            id: n.id,
            kind,
            x,
            z,
            w: f,
            d: f,
            row,
            facing: Math.PI,
          });
        });
    plots.push({ id, ...laid, houses, stalls });
  }
  return { plots, roads: roadsOf(graph.nodes, imports, facts.over) };
}

// A road per pair of plots, from the importing plot to the imported one:
// how many imports it carries, and whether one goes over a wall.
function roadsOf(
  nodes: CityNode[],
  imports: CityEdge[],
  over: NoticeItem[],
): Road[] {
  const wrong = new Set(over.map((o) => (o.ids ?? []).slice(0, 2).join(">")));
  const roads = new Map<string, Road>();
  const at = new Map(nodes.map((n) => [n.id, plotOf(n)]));
  for (const e of imports) {
    const from = at.get(e.s),
      to = at.get(e.t);
    if (!from || !to || from === to) continue;
    const key = `${from}>${to}`;
    const r = roads.get(key) ?? { from, to, files: 0, wrong: false };
    r.files += 1;
    r.wrong ||= wrong.has(`${e.s}>${e.t}`);
    roads.set(key, r);
  }
  return [...roads.values()];
}
