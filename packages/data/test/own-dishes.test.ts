import { describe, expect, test } from "bun:test";
import { createChanges } from "../src/changes.js";
import { createOwnDishes, OWN_DISHES } from "../src/own-dishes.js";
import { memoryRecordStore } from "../src/record-store.js";
import { SYNC_TOPICS } from "../src/sync-topics.js";

// specs/303-own-recipes.md: the household's own dishes, as sync-ready
// records. One removed is kept apart, for the days it was cooked or planned.

const SMOOTHIE = {
  name: "Banana smoothie",
  serves: 2,
  meals: ["breakfast" as const],
  ingredients: [
    { name: "banana", amount: 1, unit: "pieces" as const },
    { name: "milk", amount: 1, unit: "glass" as const },
  ],
  steps: ["Blend it."],
};

function setUp() {
  const changes = createChanges();
  const announced: string[] = [];
  changes.subscribe((topic) => {
    announced.push(topic);
  });
  const store = memoryRecordStore();
  return { own: createOwnDishes(store, { changes }), store, announced };
}

describe("the household's own dishes", () => {
  test("one added is kept whole, and says so", async () => {
    const { own, announced } = setUp();
    const id = await own.writer.add(SMOOTHIE);
    expect((await own.reader.all()).dishes).toEqual([{ id, ...SMOOTHIE }]);
    expect(announced).toEqual(["own-dishes"]);
  });

  test("added twice with one id, it's there once", async () => {
    const { own } = setUp();
    await own.writer.add(SMOOTHIE, "from-a-run");
    await own.writer.add(SMOOTHIE, "from-a-run");
    expect((await own.reader.all()).dishes.map((d) => d.id)).toEqual([
      "from-a-run",
    ]);
  });

  test("changed, it's the same dish, a version up, without what was cleared", async () => {
    const { own, store } = setUp();
    const id = await own.writer.add({ ...SMOOTHIE, link: "https://a.test/b" });
    await own.writer.change(id, { ...SMOOTHIE, serves: 4 });
    expect((await own.reader.all()).dishes).toEqual([
      { id, ...SMOOTHIE, serves: 4 },
    ]);
    const record = await store.get<{ version: number }>(OWN_DISHES, id);
    expect(record?.version).toBe(2);
  });

  test("removed, it's no longer a dish, and is kept for the days it was planned", async () => {
    const { own } = setUp();
    const id = await own.writer.add(SMOOTHIE);
    await own.writer.remove(id);
    expect(await own.reader.all()).toEqual({
      dishes: [],
      removed: [{ id, ...SMOOTHIE }],
    });
  });

  test("it's shared with the household's other phones", () => {
    expect(SYNC_TOPICS[OWN_DISHES]).toBe("own-dishes");
  });
});
