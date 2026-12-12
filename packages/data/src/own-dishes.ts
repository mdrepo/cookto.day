import type { Recipe, RecipeFood } from "@cookto/engine";
import type { Changes } from "./changes.js";
import type { RecordStore } from "./record-store.js";
import { created, deleted, type SyncRecord } from "./records.js";

// The household's own dishes (specs/303): each one a sync-ready record, so
// every phone in the household has it, and nobody else. One that's removed
// stays readable, for the days it was planned or cooked.

export const OWN_DISHES = "own-dishes";

/** The pack they're read as (ADR 0036): never a cuisine, never loaded. */
export const OWN_PACK = "own";

/** A household's own dish: its recipe, and the id plans know it by. */
export type OwnDish = Recipe & { id: string };
type Stored = Recipe & SyncRecord;

export interface OwnDishes {
  dishes: OwnDish[];
  /** Removed: never offered again, still named in old plans. */
  removed: OwnDish[];
}

export interface OwnDishesReader {
  all(signal?: AbortSignal): Promise<OwnDishes>;
}

export interface OwnDishesWriter {
  /** Adds it; with an id that's there already, nothing changes. */
  add(recipe: Recipe, id?: string): Promise<string>;
  /** The whole recipe as it is now: what's left out is gone. */
  change(id: string, recipe: Recipe): Promise<void>;
  remove(id: string): Promise<void>;
}

/**
 * A record that's a whole recipe. Sync takes what any phone sends, so one
 * that isn't is left out here, rather than stopping the plan it's read for.
 */
const isWhole = (r: Partial<Stored>) =>
  typeof r.name === "string" &&
  typeof r.serves === "number" &&
  r.serves > 0 &&
  Array.isArray(r.meals) &&
  Array.isArray(r.steps) &&
  r.steps.every((s) => typeof s === "string") &&
  Array.isArray(r.ingredients) &&
  r.ingredients.every(
    (i) => typeof (i as RecipeFood | null)?.name === "string",
  );

/** The dish without what sync keeps about it. */
const dishOf = (r: Stored): OwnDish => ({
  id: r.id,
  name: r.name,
  serves: r.serves,
  meals: r.meals,
  ingredients: r.ingredients,
  steps: r.steps,
  ...(r.link !== undefined && { link: r.link }),
  ...(r.for !== undefined && { for: r.for }),
});

export function createOwnDishes(
  store: RecordStore,
  {
    changes,
    now = () => new Date().toISOString(),
  }: { changes: Changes; now?: () => string },
): { reader: OwnDishesReader; writer: OwnDishesWriter } {
  const save = async (record: Stored) => {
    await store.put(OWN_DISHES, [record]);
    changes.announce(OWN_DISHES);
  };
  const live = async (id: string) => {
    const record = await store.get<Stored>(OWN_DISHES, id);
    return record?.deletedAt === null ? record : null;
  };
  return {
    reader: {
      async all(signal) {
        const all = (await store.all<Stored>(OWN_DISHES, signal)).filter(
          isWhole,
        );
        return {
          dishes: all.filter((r) => r.deletedAt === null).map(dishOf),
          removed: all.filter((r) => r.deletedAt !== null).map(dishOf),
        };
      },
    },
    writer: {
      async add(recipe, id) {
        if (id !== undefined && (await store.get(OWN_DISHES, id))) return id;
        const made = created(recipe, now());
        const record = id === undefined ? made : { ...made, id };
        await save(record);
        return record.id;
      },
      async change(id, recipe) {
        const record = await live(id);
        if (!record) return;
        await save({
          ...recipe,
          id,
          version: record.version + 1,
          updatedAt: now(),
          deletedAt: null,
        });
      },
      async remove(id) {
        const record = await live(id);
        if (record) await save(deleted(record, now()));
      },
    },
  };
}
