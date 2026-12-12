// Where people live (ADR 0026): it sets the currency and the shops whose
// bills we read. Singapore and India are open (specs/65, specs/296); the UAE
// is coming soon.

export const COUNTRIES = {
  SG: {
    currency: "S$",
    shops: [
      "RedMart",
      "GrabMart",
      "foodpanda mart",
      "Cold Storage",
      "Sheng Siong",
    ],
    soon: false,
  },
  IN: { currency: "₹", shops: ["Blinkit", "Zepto", "BigBasket"], soon: false },
  AE: {
    currency: "AED",
    shops: ["Carrefour", "noon Minutes", "talabat mart"],
    soon: true,
  },
} as const satisfies Record<
  string,
  { currency: string; shops: readonly string[]; soon: boolean }
>;

export type Country = keyof typeof COUNTRIES;

/** The countries people can choose today, in the order they're shown. */
export function openCountries(): Country[] {
  return (Object.keys(COUNTRIES) as Country[]).filter(
    (code) => !COUNTRIES[code].soon,
  );
}
