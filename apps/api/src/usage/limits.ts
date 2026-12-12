// ADR 0028 and 0036: how much the AI reads, of receipts and of recipes.
// Changing a number is a PR that says why (docs/runbooks/receipt-photos.md,
// recipes.md). Checked in this order, so a family hears about its own limit
// before anyone else's.

/** Counted together for receipts and recipes, so the worst day stays capped. */
const SHARED = [
  { name: "address-day", per: "address", period: "day", max: 20 },
  { name: "everyone-day", per: "everyone", period: "day", max: 2000 },
] as const;

export const LIMITS = [
  { name: "household-day", per: "household", period: "day", max: 3 },
  { name: "household-month", per: "household", period: "month", max: 30 },
  ...SHARED,
] as const;

/** A recipe's "Change" is a read of its own, so a household has more. */
export const RECIPE_LIMITS = [
  { name: "recipes-day", per: "household", period: "day", max: 10 },
  { name: "recipes-month", per: "household", period: "month", max: 60 },
  ...SHARED,
] as const;

export const LIMITS_OF = {
  receipts: LIMITS,
  recipes: RECIPE_LIMITS,
} as const;

/** What is read. */
export type Subject = keyof typeof LIMITS_OF;
export type Limit = (typeof LIMITS_OF)[Subject][number];
export type LimitName = Limit["name"];
