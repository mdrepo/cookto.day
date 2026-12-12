import { describe, expect, test } from "bun:test";
import { COUNTRIES, openCountries } from "../src/places.js";

// specs/65-onboarding.md, criterion 1: where people live sets the currency and
// the shops. specs/296-india-in-setup.md, criterion 3: Singapore and India
// are open; the UAE is coming soon.

describe("where people live", () => {
  test("Singapore is open, in S$, with the shops people there use", () => {
    expect(COUNTRIES.SG.soon).toBe(false);
    expect(COUNTRIES.SG.currency).toBe("S$");
    expect(COUNTRIES.SG.shops).toEqual([
      "RedMart",
      "GrabMart",
      "foodpanda mart",
      "Cold Storage",
      "Sheng Siong",
    ]);
  });

  test("India is open, in ₹, with Blinkit, Zepto and BigBasket", () => {
    expect(COUNTRIES.IN.soon).toBe(false);
    expect(COUNTRIES.IN.currency).toBe("₹");
    expect(COUNTRIES.IN.shops).toEqual(["Blinkit", "Zepto", "BigBasket"]);
  });

  test("the United Arab Emirates is coming soon", () => {
    expect(COUNTRIES.AE.soon).toBe(true);
  });

  test("the open countries are Singapore, then India", () => {
    expect(openCountries()).toEqual(["SG", "IN"]);
  });
});
