import type { RunRow } from "@cookto/db";
import { addDays } from "@cookto/engine";
import { cooksOn } from "@cookto/engine/schedule";
import { render } from "@cookto/templates";
import { type CookRecipe, cookRecipes } from "../household/own-dishes.js";
import { cookHello, cookWords, kitchenOf } from "../household/people.js";
import { clockOf, schedule, whenLocal } from "../household/schedule.js";
import { sortDay } from "../household/settings-write.js";
import { tomorrowOf } from "../household/tomorrow-plan.js";
import { iso, type MessengerDeps } from "../messenger/deps.js";
import type { Word } from "../recipes/words.js";
import { dayOf, minutes, runId, say, sentRun, startRun } from "./runs.js";

// The plan on its way to the cook (specs/241, 270, 303, 305): sorted and
// sent with "Got it" and her recipes, now, or when she joins the household
// after it was approved.

/** "07:00" from "08:00": when the planners hear the plan wasn't seen. */
const hourBefore = (hhmm: string) => {
  const t = Math.max(minutes(hhmm) - 60, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
};

/** The recipes of the household's own dishes, to the cook, one after another. */
export async function sendRecipes(
  d: MessengerDeps,
  household: string,
  seed: string,
  recipes: readonly CookRecipe[],
) {
  for (const [i, recipe] of recipes.entries())
    await startRun(d, household, runId(`${seed}:recipe:${String(i)}`), {
      workflow: "recipe_to_cook",
      audience: "cooks",
      about: { ...recipe },
    });
}

/**
 * Sorted, and the plan as it stands now goes to the cook, by name, with
 * "Got it", then the recipes of the household's own dishes (specs/303);
 * unseen an hour before the day's first meal, the planners hear.
 */
export async function sortAndSend(d: MessengerDeps, run: RunRow) {
  const w = d.workflows;
  if (!w) return;
  const day = dayOf(run);
  await sortDay(d.households, run.household, day, iso(d.now()));
  const t = await tomorrowOf(d.households, w.templates, run.household, day);
  if (!t) return;
  const k = await kitchenOf(d.households, run.household);
  const s = await schedule(d.households, run.household);
  const unseen = whenLocal(s, d.now(), day, hourBefore(s.mealTimes[t.first]));
  const about = {
    date: day,
    day: t.day,
    plan: t.cookPlan,
    recipes: t.recipes,
    hello: cookHello(k, w.templates, t.day),
    // What she has, to say later what changed, and when (specs/270).
    meals: t.meals,
    sentAt: iso(d.now()),
  };
  const later = unseen !== null && Date.parse(unseen) > d.now();
  const id = sentRun(run.household, day, 0);
  await startRun(
    d,
    run.household,
    id,
    { workflow: "to_cook", audience: "cooks", about },
    later ? unseen : null,
  );
  const word: Word = (key, slots) => render(w.templates, "en", key, slots).text;
  const own = await cookRecipes(d.households, run.household, t.meals, word);
  await sendRecipes(d, run.household, id, own);
}

/**
 * A cook joined while the question stood, or just after it was sorted
 * (specs/305): she gets the plan, and the planners hear it went.
 */
export async function sendToJoinedCook(
  d: MessengerDeps,
  run: RunRow,
  key: string,
) {
  const w = d.workflows;
  if (!w) return;
  const day = dayOf(run);
  if (await w.runs.get(sentRun(run.household, day, 0))) return;
  const k = await kitchenOf(d.households, run.household);
  if (!k.hasCook) return;
  const s = await schedule(d.households, run.household);
  if (!cooksOn(day, s)) return;
  await sortAndSend(d, run);
  await say(
    d,
    run,
    `${key}:joined`,
    "tomorrow_sent",
    "planners",
    cookWords(k, w.templates),
  );
}

/** The plan a cook joined after it was approved (specs/305), sent to her. */
export async function sendApprovedPlan(
  d: MessengerDeps,
  household: string,
): Promise<void> {
  const w = d.workflows;
  if (!w) return;
  const s = await schedule(d.households, household);
  const clock = clockOf(s, iso(d.now()));
  if (!clock) return;
  const day = addDays(clock.day, 1);
  if (s.sorted !== day) return;
  const run = { household, about: { date: day } } as unknown as RunRow;
  await sendToJoinedCook(d, run, `${sentRun(household, day, 0)}:join`);
}
