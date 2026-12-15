import type { Households } from "@cookto/db";
import { addDays, type PantryItem } from "@cookto/engine";
import { mealIdeas } from "@cookto/usecases";
import { householdPacks, live, peopleOf } from "./tomorrow-plan.js";

// Tomorrow planned by the bot (specs/305): when it's time to ask and the
// phones wrote nothing, the server runs the same planner the phone runs
// (useMealPlans) and keeps each meal's top pick as the same records
// (useTomorrow's keepTomorrow), so sync, Change, the cook's copy and the
// checks see one plan. No rules of its own.

type Ideas = Parameters<typeof mealIdeas>[0];

/**
 * Tomorrow's picks written for `household`, as the phone would have:
 * false when it's planned already, or there's nothing to plan with.
 */
export async function planTomorrow(
  households: Households,
  household: string,
  /** The household's own date, "YYYY-MM-DD". */
  today: string,
  now: string,
): Promise<boolean> {
  const day = addDays(today, 1);
  const plans = (await households.records(household, "plans")).filter(live);
  if (plans.some((p) => p.on === day && !p.for)) return false;
  const [settings] = (
    await households.records(household, "household-settings")
  ).filter(live);
  const kitchen = (settings?.kitchen ?? {}) as { skip?: unknown };
  const packs = await householdPacks(households, household);
  const dishes = packs.flatMap((p) => p.dishes);
  if (dishes.length === 0) return false;
  const members = await peopleOf(households, household);
  if (members.length === 0) return false;
  const ideas = mealIdeas({
    packs,
    dishes,
    skip: Array.isArray(kitchen.skip) ? kitchen.skip.map(String) : [],
    beans: settings?.beans === "tinned" ? "tinned" : "dried",
    pantry: (await households.records(household, "pantry")).filter(
      live,
    ) as unknown as PantryItem[],
    members,
    history: (await households.records(household, "cooked")).filter(
      live,
    ) as unknown as Ideas["history"],
    plans: plans as unknown as Ideas["plans"],
    // The phone plans tomorrow from 4 pm, for tonight's prep; the bot
    // plans whenever it must ask (specs/305), so the clock reads evening.
    now: `${today}T16:00`,
  });
  const records = (ideas.tomorrow ?? []).flatMap(({ slot, suggestions }) => {
    const dish = suggestions[0]?.dish.id;
    if (dish === undefined) return [];
    return [
      {
        collection: "plans",
        record: {
          id: `plan:${day}:${slot}`,
          version: 1,
          on: day,
          slot,
          dish,
          prep: null,
          updatedAt: now,
          deletedAt: null,
        },
      },
    ];
  });
  if (records.length === 0) return false;
  await households.put(household, records, now);
  return true;
}
