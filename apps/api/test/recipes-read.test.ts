import { describe, expect, test } from "bun:test";
import type { LogEntry } from "../src/log.js";
import type { ReaderResult } from "../src/receipts/reader.js";
import { readRecipe, type RecipeDeps } from "../src/recipes/read.js";
import type { Told } from "../src/recipes/reader.js";
import { answer } from "./receipt-chat-support.js";
import { SMOOTHIE } from "./recipe-support.js";
import { ADDRESS, ledger, ORIGIN, signedIn, signedOut } from "./support.js";

// specs/303-own-recipes.md, criteria 6, 14 and 16: POST /api/recipes/read,
// behind ADR 0028's layers, for the website's "Tell us your recipe".

const TEXT = "banana smoothie for two, 1 banana, a glass of milk, blend it";

function setUp(
  more: Partial<RecipeDeps> = {},
  next: ReaderResult = answer(SMOOTHIE),
) {
  const counts = ledger("2026-10-21T09:00:00Z");
  const told: Told[] = [];
  const logged: LogEntry[] = [];
  const deps: RecipeDeps = {
    reader: {
      read: (t) => {
        told.push(t);
        return Promise.resolve(next);
      },
    },
    auth: signedIn,
    usage: counts.usage,
    strikes: counts.strikes,
    log: (entry) => logged.push(entry),
    now: () => counts.clock.now.getTime(),
    ...more,
  };
  const read = (body: unknown = { text: TEXT }, origin = ORIGIN) =>
    readRecipe(
      new Request(`${ORIGIN}/api/recipes/read`, {
        method: "POST",
        headers: {
          origin,
          "content-type": "application/json",
          "cf-connecting-ip": ADDRESS,
        },
        body: JSON.stringify(body),
      }),
      deps,
    );
  return { read, told, logged, counts };
}

describe("POST /api/recipes/read", () => {
  test("the words read, checked, and back as a recipe", async () => {
    const s = setUp();
    const response = await s.read();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      name: "Banana smoothie",
      serves: 2,
      ingredients: [
        { name: "banana", amount: 1, unit: "pieces" },
        { name: "milk", amount: 1, unit: "glass" },
        { name: "dates", amount: 2, unit: "pieces" },
      ],
    });
    expect(s.told).toEqual([{ said: { kind: "text", text: TEXT } }]);
    expect(JSON.stringify(s.logged)).not.toContain("banana");
  });

  test("off, another site, signed out, or nothing to read: nothing is called or counted", async () => {
    const off = setUp({ reader: null });
    expect((await off.read()).status).toBe(503);
    const s = setUp();
    expect((await s.read(undefined, "https://evil.test")).status).toBe(403);
    expect((await setUp({ auth: signedOut }).read()).status).toBe(401);
    expect((await s.read({ text: "  " })).status).toBe(400);
    expect((await s.read({ text: "a".repeat(4_001) })).status).toBe(413);
    expect(s.told).toEqual([]);
    expect(s.counts.counted()).toBe(0);
  });

  test("the household's eleventh today is 429; receipts still have their own", async () => {
    const s = setUp();
    for (let i = 0; i < 10; i++) expect((await s.read()).status).toBe(200);
    const response = await s.read();
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ limit: "recipes-day" });
    expect(
      (await s.counts.usage.take({ household: "home-1", address: "a" })).ok,
    ).toBe(true);
  });

  test("no recipe is 422, and one Google fails is 502 and given back", async () => {
    const none = setUp({}, answer({ ...SMOOTHIE, ingredients: [] }));
    const response = await none.read();
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "not-a-recipe" });
    const failed = setUp({}, { ok: false, reason: "unavailable" });
    expect((await failed.read()).status).toBe(502);
    expect(failed.counts.counted()).toBe(0);
  });
});
