import { describe, expect, test } from "bun:test";
import {
  createChanges,
  createOwnDishes,
  createPacks,
  createPantry,
  createSettings,
  createShopping,
  memoryKeyValue,
  memoryRecordStore,
} from "@cookto/data";
import { addFood } from "../src/kitchen.js";
import {
  addOwnDish,
  changeOwnDish,
  ownPack,
  removeOwnDish,
} from "../src/own-dishes.js";
import { addToList, bought } from "../src/shopping.js";

// specs/303-own-recipes.md: a household's own dishes, read as one more pack,
// so the plan, the list and the bot treat them as any other dish.

const BANANA = "Q503";
const BUTTER = "Q34172";
const SMOOTHIE = {
  name: " Banana smoothie ",
  serves: 2,
  meals: ["breakfast" as const],
  ingredients: [
    { name: "Bananas", amount: 1, unit: "pieces" as const },
    { name: "milk", amount: 1, unit: "glass" as const },
    { name: "peanut butter" },
    { name: " " },
  ],
  steps: ["Blend it.", ""],
};

const packs = createPacks();

function kitchen(cuisines: string[] = ["our-kitchen"]) {
  const store = memoryRecordStore();
  const changes = createChanges();
  const settings = createSettings(memoryKeyValue(), {
    languages: ["en"],
    fallback: "en",
    countries: ["SG"],
    fallbackCountry: "SG",
  });
  settings.writer.setKitchen({ cuisines, skip: [], sample: null });
  return {
    pantry: createPantry(store, { changes }),
    shopping: createShopping(store, { changes }),
    own: createOwnDishes(store, { changes }),
    settings: settings.writer,
    packs,
  };
}

const ownOf = async (k: ReturnType<typeof kitchen>) =>
  ownPack(
    await k.own.reader.all(),
    await Promise.all(
      k.settings.kitchen().cuisines.map((id) => k.packs.load(id)),
    ),
    {},
  );

describe("a household's own dish", () => {
  test("is saved tidy: no blank ingredients or steps, no spaces around", async () => {
    const k = kitchen();
    await addOwnDish(k, SMOOTHIE);
    const [dish] = (await k.own.reader.all()).dishes;
    expect(dish?.name).toBe("Banana smoothie");
    expect(dish?.ingredients.map((i) => i.name)).toEqual([
      "Bananas",
      "milk",
      "peanut butter",
    ]);
    expect(dish?.steps).toEqual(["Blend it."]);
  });

  test("isn't saved while it needs something", async () => {
    const k = kitchen();
    expect(await addOwnDish(k, { ...SMOOTHIE, name: "" })).toEqual({
      needs: ["name"],
    });
    expect((await k.own.reader.all()).dishes).toEqual([]);
  });

  test("only keeps a link that opens a web page", async () => {
    const k = kitchen();
    await addOwnDish(k, { ...SMOOTHIE, link: "javascript:alert(1)" });
    await addOwnDish(k, { ...SMOOTHIE, link: "https://a.test/smoothie" });
    expect((await k.own.reader.all()).dishes.map((d) => d.link)).toEqual([
      undefined,
      "https://a.test/smoothie",
    ]);
  });

  test("is a pack's dish: foods we know by id, amounts for one person", async () => {
    const k = kitchen();
    await addOwnDish(k, SMOOTHIE);
    const pack = await ownOf(k);
    const [dish] = pack.dishes;
    expect(pack.id).toBe("own");
    expect(dish?.slots).toEqual(["breakfast"]);
    expect(dish?.ingredients).toEqual([BANANA, "Q8495", "peanut butter"]);
    // A glass isn't the pantry's unit: it's shown, not taken from the milk.
    expect(dish?.amounts).toEqual([[0.5, "pieces"], null, null]);
    expect(dish?.measures).toEqual([[0.5, "pieces"], [0.5, "glass"], null]);
    expect(pack.words.en?.dishes[dish?.id ?? ""]).toBe("Banana smoothie");
    expect(pack.words.en?.ingredients["peanut butter"]).toBe("Peanut butter");
  });

  test("a cuisine loaded later names its foods", async () => {
    const k = kitchen([]);
    await addOwnDish(k, SMOOTHIE);
    expect((await ownOf(k)).dishes[0]?.ingredients[0]).toBe("Bananas");
    k.settings.setKitchen({
      cuisines: ["our-kitchen"],
      skip: [],
      sample: null,
    });
    expect((await ownOf(k)).dishes[0]?.ingredients[0]).toBe(BANANA);
  });

  test("changed and removed; a removed one keeps its name", async () => {
    const k = kitchen();
    const saved = await addOwnDish(k, SMOOTHIE);
    const id = "id" in saved ? saved.id : "";
    await changeOwnDish(k, id, { ...SMOOTHIE, name: "Date smoothie" });
    expect((await k.own.reader.all()).dishes[0]?.name).toBe("Date smoothie");
    await removeOwnDish(k, id);
    const pack = await ownOf(k);
    expect(pack.dishes).toEqual([]);
    expect(pack.removed?.map((d) => d.id)).toEqual([id]);
    expect(pack.words.en?.dishes[id]).toBe("Date smoothie");
  });

  test("its own foods are one food in the fridge: peanut butter, never butter", async () => {
    const k = kitchen();
    await addOwnDish(k, SMOOTHIE);
    await addToList(k, ["peanut butter"]);
    const [item] = await k.shopping.reader.items();
    if (!item) throw new Error("nothing on the list");
    await bought(k, item, "2026-10-21", "en");
    await addFood(
      k,
      { name: "Peanut Butter 500g", boughtOn: "2026-10-21" },
      "en",
    );
    await addFood(k, { name: "Butter", boughtOn: "2026-10-21" }, "en");
    expect((await k.pantry.reader.items()).map((i) => i.ingredient)).toEqual([
      "peanut butter",
      "peanut butter",
      BUTTER,
    ]);
  });
});
