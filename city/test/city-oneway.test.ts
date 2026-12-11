import { describe, expect, test } from "bun:test";
import {
  buildGraph,
  parseHistory,
  type Repo,
} from "../scripts/city-graph-lib.js";
import { board } from "../scripts/city-notices-lib.js";

// #286: the app shell's list of screens sits above the features and points
// down at them. A road from it to a screen runs the right way; a road from
// the engine back up to data still doesn't.

const files: Record<string, string> = {
  "AGENTS.md": `## Rules, and what enforces each\n\n## Stop and ask\n`,
  "dependency-allowlist.json": JSON.stringify({ dependencies: {} }),
  "apps/web/src/screens.ts": `import { lazy } from "react";\nexport const PantryScreen = lazy(() => import("./features/pantry/PantryScreen.js"));\nimport { PantryScreen as P } from "./features/pantry/PantryScreen.js";\n`,
  "apps/web/src/features/pantry/PantryScreen.tsx": `export function PantryScreen() { return null; }\n`,
  "packages/data/package.json": JSON.stringify({
    exports: { ".": "./src/index.ts" },
  }),
  "packages/data/src/index.ts": `export function read() {}\n`,
  "packages/engine/package.json": JSON.stringify({
    exports: { ".": "./src/index.ts" },
  }),
  "packages/engine/src/index.ts": `import { read } from "@cookto/data";\nexport function rank() {}\n`,
};
const repo: Repo = {
  files: Object.keys(files),
  read: (p) => files[p] ?? "",
  history: parseHistory("@@a1|2026-01-01|feat: all\n"),
};
const oneway = board(buildGraph(repo), repo).gates.find(
  (g) => g.id === "oneway",
);

describe("roads run one way (#286)", () => {
  test("the app shell's list of screens doesn't run back up", () => {
    const texts = (oneway?.over ?? []).map((i) => i.text);
    expect(texts.some((t) => t.startsWith("screens →"))).toBe(false);
  });
  test("the engine reaching back up to data still does", () => {
    expect((oneway?.over ?? []).map((i) => i.text)).toEqual([
      "index → index: runs back up the layers",
    ]);
  });
});
