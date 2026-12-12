import { expect, test } from "bun:test";
import { accepts, advance, checkWorkflows, workflow } from "../src/index.js";

// specs/303-own-recipes.md: a step can take a voice note, as it takes text
// or a photo (ADR 0034), and it holds the person's floor while it waits.

const TELL = workflow("test_tell", {
  first: "ask",
  steps: { ask: { voice: "heard" }, heard: { action: "hear", then: "end" } },
});
const VOICE = { kind: "voice", ref: "v-1", seconds: 34 } as const;

test("a step that waits for a voice note takes one, and only there", () => {
  expect(accepts(TELL, "ask").voice).toBe(true);
  const start = advance(TELL, null, { kind: "start" });
  expect(start).toMatchObject({ status: "waiting", floor: true });
  expect(advance(TELL, "ask", VOICE)).toMatchObject({
    actions: [{ name: "hear", input: VOICE }],
    status: "done",
  });
  expect(advance(TELL, "ask", { kind: "text", text: "hi" })).toEqual({
    refused: "not-accepted",
  });
});

test("the build check follows where a voice note leads", () => {
  const broken = workflow("test_broken", {
    first: "ask",
    steps: { ask: { voice: "nowhere" } },
  });
  expect(checkWorkflows([broken], {})).toEqual([
    "test_broken/ask: no step nowhere",
  ]);
});
