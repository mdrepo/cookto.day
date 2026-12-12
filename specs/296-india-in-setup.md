# #296: Households in India can choose India in setup

- **Issue:** #296
- **Approval:** the owner's "ok spec" on the PR that adds this file ([ADR 0035](../docs/adr/0035-spec-first-in-one-pr.md)). Write no tests or code until then.
- **Where it lives:** `packages/engine/src/places.ts`: India's `soon` turns to `false`, so `openCountries()` gives Singapore and India. `apps/web/src/i18n/*.ts`: `whereBody` in all four languages. Nothing else changes: the setup card, the settings store and sync already handle any open country.

## Why

The soft launch is for households who cook Indian food, and every dish in the app is Indian. But step 1 of setup lets a household choose only Singapore: India shows "Coming soon". A family in Mumbai has to say they live in Singapore and see S$ and RedMart.

The country sets only the currency and the shop names on the setup card. The bot, the API and the dishes don't read it. So India can be turned on now, with no other change.

The line under "Where do you live?" says "We use your currency, and read the bills your shops send." Reading a shop's bill isn't built for any country yet (#127), and a receipt photo is read whichever shop it comes from. The line should say only what's true.

## Decisions

- **India opens; the UAE stays coming soon.** Its shops stay as listed: Blinkit, Zepto, BigBasket. Its currency is ₹.
- **Singapore stays chosen at first, and first in the list.** Choosing India is one tap. Someone who already set up as Singapore can change it in step 1, as today.
- **English only, as now.** Hindi and Marathi stay coming soon until a native speaker reviews them ([specs/65](65-onboarding.md), criterion 2).
- **The line becomes "It sets your currency."** Short, and true for every country.
- **Tests that expect India to be coming soon change.** `packages/engine/test/places.test.ts` ("India and the United Arab Emirates are coming soon", "only the open countries can be chosen") and `apps/web/e2e/onboarding.spec.ts` (criterion 1 of specs/65, India disabled) check the old rule. Approving this spec approves changing those lines, in the change's `test:` commit.

## Acceptance criteria

Criteria 1 and 2 are e2e tests, on an Android phone, an iPhone and a desktop (ADR 0002, 0003, 0021). Criterion 3 is the engine's unit test.

### 1. India can be chosen in step 1

- **Given** someone who has never used cookto.day
- **When** they open it and choose India
- **Then** India is chosen, its card shows "₹ · Blinkit · Zepto · BigBasket", and nothing says "Coming soon" on it
- **And** the United Arab Emirates is still "Coming soon", and can't be chosen

### 2. India is remembered

- **Given** a household chose India in step 1 and finished setup
- **When** they open cookto.day again
- **Then** their settings say India, and they aren't asked again

### 3. the open countries are Singapore and India

- **Given** the list of countries
- **Then** the countries people can choose are Singapore, then India
- **And** India's currency is ₹, and its shops are Blinkit, Zepto and BigBasket

## Words

Changed, in every language:

- `whereBody`: "It sets your currency." (was "We use your currency, and read the bills your shops send.")
  - hi: "इससे आपकी मुद्रा तय होती है।"
  - mr: "यावरून तुमचे चलन ठरते."
  - ar: "يحدد هذا عملتك."

## Out of scope

- The UAE (it needs its own look at shops and Arabic).
- Reading shops' bills (#127, #278).
- Prices: nothing in the app shows one yet.
