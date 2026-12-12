// English, the household's schedule (specs/240): meal times, the time zone
// and the cook's days off; pages the bot opens inside Telegram (specs/241,
// 260); setup's cuisines (specs/263); receipt photos (specs/129, from
// en-receipt.ts); and a household's own dishes (specs/303). On its own so en.ts stays under its size; en.ts spreads
// it in, and the other languages have these keys too.

import { enOwnDish } from "./en-own-dish.js";
import { enReceipt } from "./en-receipt.js";

export const enSchedule = {
  ...enReceipt,
  ...enOwnDish,
  mealTimes: "Meal times",
  timeZoneIs: "Time zone: {zone}",
  mealMustBeAfter: "{meal} must be after {before}.",
  daysOff: "Days off",
  addADate: "Add a date",
  offDays: "Off {days}",
  sundays: "Sundays",
  mondays: "Mondays",
  tuesdays: "Tuesdays",
  wednesdays: "Wednesdays",
  thursdays: "Thursdays",
  fridays: "Fridays",
  saturdays: "Saturdays",
  recipe: "Recipe",
  openFromApp: "Open this from the app.",
  // Before the cook's invite link, in Telegram's picker (specs/260).
  getMealsHere: "Get the day's meals from me here:",
  // Setup's "What do you cook?" (specs/263).
  whatDoYouCook: "What do you cook?",
  whatDoYouCookBody:
    "Tick what your family loves to eat. You can change your mind later.",
  chooseAtLeastOne: "Pick at least one, so we have something to suggest.",
  // Tomorrow, after a change: the bot tells the cook (specs/270).
  cookGetsChange: "{cook} will get the change.",
};
