import type { MealSlot, Measure, Prep } from "@cookto/engine";
import catalog from "./packs/catalog.js";

// Cuisine packs, as the app loads them (ADR 0015, 0027): written from packs/
// by `bun run packs:bundle`. A pack's file loads only when a household picks
// its cuisine, so it never weighs on the first page.

export const STAPLE_GROUPS = ["grains-and-dals", "spices", "basics"] as const;
export type StapleGroup = (typeof STAPLE_GROUPS)[number];

export interface PackWords {
  dishes: Record<string, string>;
  /** By Wikidata id. */
  ingredients: Record<string, string>;
  parts: Record<string, string>;
}

export interface DishPhoto {
  author: string;
  licence: string;
  /** Its page on Wikimedia Commons, where its licence is. */
  source: string;
  /** 800 by 600 at most, and 160 by 160. */
  large: string;
  small: string;
}

export interface AppPack {
  id: string;
  dishes: {
    id: string;
    slots: MealSlot[];
    /** Wikidata ids, as the pantry keys them. */
    ingredients: string[];
    /**
     * For one person, in the same order as `ingredients` (specs/95). Every
     * bundled pack has them; a test's dish may not. None (null) for an
     * ingredient of a household's own dish with no amount (specs/303).
     */
    amounts?: ([number, "g" | "ml" | "pieces"] | null)[];
    /**
     * A household's own dish (specs/303): its amounts as it measures them,
     * a glass or a spoon among them, and its steps.
     */
    measures?: ([number, Measure] | null)[];
    steps?: string[];
    servedWith?: string[];
    /** What to do hours before, its food by Wikidata id (specs/144). */
    prep?: Prep[];
    /** A dish of the child's own (specs/145). */
    for?: "child"[];
    /** Its optional extras: Wikidata id and the amount for one child. */
    addIns?: [string, number, "g" | "ml" | "pieces"][];
    /** Small round fruit: a toddler has it cut in half. */
    cut?: boolean;
    /** Where the recipe is: the app links to it, it doesn't copy it. */
    source?: string;
    /** A free photo of it, credited, and the addresses of its files (specs/118). */
    photo?: DishPhoto;
  }[];
  /**
   * The household's own dishes it removed (specs/303): never offered, kept
   * for the days they were planned.
   */
  removed?: AppPack["dishes"];
  /** Every name of its foods, tidied, to its Wikidata id (specs/148). */
  names?: Record<string, string>;
  /** Words that could be several foods: their Wikidata ids. */
  ask?: Record<string, string[]>;
  /** Fresh food: Wikidata id to the days it keeps. */
  fresh: Record<string, number>;
  /** Food also bought frozen: Wikidata id to its days frozen (specs/149). */
  frozen?: Record<string, number>;
  staples: Record<StapleGroup, string[]>;
  sample: {
    ingredient: string;
    amount?: number;
    unit?: "g" | "ml" | "pieces";
  }[];
  words: Record<string, PackWords | undefined>;
}

export interface Cuisine {
  id: string;
  dishes: number;
  /** Coming soon: it needs a pack, and a cook to review it. */
  soon: boolean;
}

export interface PackLoader {
  cuisines(): Cuisine[];
  load(id: string): Promise<AppPack>;
  /** Each dish's steps, by dish id: loaded when a dish opens (specs/149). */
  steps(id: string): Promise<Record<string, string[]>>;
}

/** Every cuisine people see, in this order; only the ones with a pack open. */
const CUISINES = [
  "north-indian",
  "maharashtrian",
  "our-kitchen",
  "south-indian",
  "european",
  "sri-lankan",
];

type Photos = Record<string, readonly [string, string]>;

/**
 * Each pack's photos' addresses (specs/118), by cuisine: the web app's,
 * from @cookto/data/photos. The server loads packs without them, as its
 * bundler loads no images.
 */
export type PackPhotos = Record<string, () => Promise<{ default: Photos }>>;

/** A pack's file. */
const LOADERS: Record<string, () => Promise<{ default: string }>> = {
  "north-indian": () => import("./packs/north-indian.js"),
  maharashtrian: () => import("./packs/maharashtrian.js"),
  "our-kitchen": () => import("./packs/our-kitchen.js"),
};

/** A pack's steps: their own file, so Today never waits for them (#149). */
const STEPS: Record<string, () => Promise<{ default: string }>> = {
  "north-indian": () => import("./packs/north-indian.steps.js"),
  maharashtrian: () => import("./packs/maharashtrian.steps.js"),
  "our-kitchen": () => import("./packs/our-kitchen.steps.js"),
};

/** Each credited dish gets its photo's files. */
function withPhotos(pack: AppPack, photos: Photos): AppPack {
  for (const dish of pack.dishes) {
    const files = photos[dish.id];
    if (dish.photo && files) [dish.photo.large, dish.photo.small] = files;
    else delete dish.photo;
  }
  return pack;
}

export function createPacks(photos: PackPhotos = {}): PackLoader {
  const dishes = JSON.parse(catalog) as Record<string, number>;
  return {
    cuisines: () =>
      CUISINES.map((id) => ({
        id,
        dishes: dishes[id] ?? 0,
        soon: !(id in LOADERS),
      })),
    async load(id) {
      const loader = LOADERS[id];
      if (!loader) throw new Error(`No pack "${id}" to load yet.`);
      const [pack, files] = await Promise.all([
        loader(),
        photos[id]?.() ?? { default: {} },
      ]);
      return withPhotos(JSON.parse(pack.default) as AppPack, files.default);
    },
    async steps(id) {
      const loader = STEPS[id];
      if (!loader) throw new Error(`No pack "${id}" to load yet.`);
      const file = await loader();
      return JSON.parse(file.default) as Record<string, string[]>;
    },
  };
}
