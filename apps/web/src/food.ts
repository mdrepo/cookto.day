import type { AppPack, KitchenItem, Role } from "@cookto/data";
import type { KitchenSettings } from "@cookto/data/read";
import {
  assumedStaples,
  conditionOf,
  daysLeft,
  type MealSlot,
  type Measure,
  missing,
  type PantryItem,
  shownAmount,
} from "@cookto/engine";
import { packStaples } from "@cookto/usecases";
import { useQueries, useQuery } from "@tanstack/react-query";

// Every staple the loaded packs know: the use cases' rule (specs/270).
export { packStaples };
import { useStore } from "zustand";
import { count } from "./i18n/format.js";
import type { Messages } from "./i18n/en.js";
import { useWords } from "./i18n/useWords.js";
import {
  ownPackQuery,
  packQuery,
  queries,
  settings,
  takenOutQuery,
} from "./platform.js";

// What the kitchen's screens share (ADR 0022: below the features): the
// kitchen's settings, the loaded packs, and food's words. Food is named by
// the loaded packs in the page's language, then English, then as typed.

export const SLOT_WORDS = {
  breakfast: "breakfast",
  "morning-snack": "morningSnack",
  lunch: "lunch",
  "evening-snack": "eveningSnack",
  dinner: "dinner",
} as const satisfies Record<MealSlot, keyof Messages>;

export function useKitchenSettings(): KitchenSettings {
  return useStore(settings.store, (s) => s.kitchen);
}

/** Whose phone this is (specs/195): the cook's, or the planner's. */
export function useRole(): Role {
  return useStore(settings.store, (s) => s.role);
}

/**
 * The packs of the cuisines loaded, once each has been read, and after them
 * the household's own dishes as one more (specs/303).
 */
export function useLoadedPacks(): AppPack[] {
  const { cuisines } = useKitchenSettings();
  const loaded = useQueries(
    {
      queries: cuisines.map((id) => packQuery(id)),
      combine: (results) => results.flatMap((r) => (r.data ? [r.data] : [])),
    },
    queries,
  );
  const { data: own } = useQuery(ownPackQuery(cuisines), queries);
  return own ? [...loaded, own] : loaded;
}

/** Each dish's pack, the ones they removed too: an old plan opens them. */
export const packOfDish = (packs: readonly AppPack[]) =>
  new Map(
    packs.flatMap((p) =>
      [...(p.removed ?? []), ...p.dishes].map((d) => [d.id, p.id] as const),
    ),
  );

/**
 * My dishes (specs/175): the loaded packs, without the dishes taken out. Only
 * these are planned and listed; name food with the loaded packs.
 */
export function useMyPacks(): AppPack[] {
  const packs = useLoadedPacks();
  const { data: out = [] } = useQuery(takenOutQuery, queries);
  if (out.length === 0) return packs;
  const gone = new Set(out);
  return packs.map((p) => ({
    ...p,
    dishes: p.dishes.filter((d) => !gone.has(d.id)),
  }));
}

type Kind = "ingredients" | "dishes" | "parts";

/** A name for food, a dish or a part, from the loaded packs. */
export function namer(packs: readonly AppPack[], locale: string) {
  return (kind: Kind, id: string): string => {
    for (const lang of [locale, "en"])
      for (const pack of packs) {
        const word = pack.words[lang]?.[kind][id];
        if (word) return word;
      }
    return id;
  };
}

/** The staples to assume are in the kitchen (the engine's rule, ADR 0027). */
export function staplesToAssume(
  packs: readonly AppPack[],
  items: readonly KitchenItem[],
): Set<string> {
  return assumedStaples(packStaples(packs), items);
}

/** How people measure when they cook (specs/303), and its words. */
const SPOONS = {
  cup: "cups",
  glass: "glasses",
  tbsp: "tbsps",
  tsp: "tsps",
} as const;

/**
 * "250 g", "1.5 kg", "2 pieces", "2 glasses"; nothing when the amount isn't
 * known.
 */
export function useAmountWords() {
  const { locale, t } = useWords();
  return (item: { amount?: number; unit?: Measure }): string | null => {
    const { amount, unit } = item;
    if (unit === "cup" || unit === "glass" || unit === "tbsp" || unit === "tsp")
      return amount === undefined
        ? null
        : count(locale, t[SPOONS[unit]], Math.round(amount * 100) / 100);
    const shown = shownAmount(amount, unit);
    if (!shown) return null;
    if (shown.unit === "pieces") return count(locale, t.pieces, shown.value);
    const n = shown.value.toLocaleString(locale, { maximumFractionDigits: 2 });
    return `${n} ${shown.unit}`;
  };
}

/** "Spinach and Paneer", or with `or`: "Roti or Rice". */
export function listOf(
  locale: string,
  items: readonly string[],
  type: "conjunction" | "disjunction" = "conjunction",
): string {
  return new Intl.ListFormat(locale, { type }).format(items);
}

/** Each condition's word. */
export const CONDITION_WORDS = {
  good: "good",
  "use-soon": "useSoon",
  "past-its-best": "pastItsBest",
} as const;

/**
 * An item in words: its name, "250 g · use within 3 days", and the warning
 * when it needs using (DESIGN.md, the pantry list).
 */
export function useItemWords() {
  const { locale, t } = useWords();
  const name = namer(useLoadedPacks(), locale);
  const amountOf = useAmountWords();
  return (item: PantryItem, day: string) => {
    const condition = conditionOf(item, day);
    const left =
      item.shelfLifeDays === undefined
        ? null
        : daysLeft(item.boughtOn, item.shelfLifeDays, day);
    const useBy =
      left === null || left < 0
        ? null
        : left === 0
          ? t.useToday
          : left >= 60
            ? count(locale, t.useWithinMonths, Math.round(left / 30))
            : count(locale, t.useWithin, left);
    const amount = amountOf(item);
    return {
      name: name("ingredients", item.ingredient),
      amount,
      line: [amount, useBy].filter(Boolean).join(" · "),
      condition,
      warning: condition === "good" ? null : t[CONDITION_WORDS[condition]],
    };
  };
}

/**
 * Each loaded dish and how many things it needs that the kitchen doesn't
 * have; staples are assumed until the household adds its own (specs/72, 97).
 */
export function dishNeeds(
  packs: readonly AppPack[],
  items: readonly KitchenItem[],
): { pack: string; dish: AppPack["dishes"][number]; needs: number }[] {
  const have = new Set(items.map((i) => i.ingredient));
  const staples = staplesToAssume(packs, items);
  return packs.flatMap((pack) =>
    pack.dishes.map((dish) => ({
      pack: pack.id,
      dish,
      needs: missing(dish.ingredients, have, staples).length,
    })),
  );
}
