import type { RunRow } from "@cookto/db";
import { addDays } from "@cookto/engine";
import { cooksOn } from "@cookto/engine/schedule";
import { cookWords, kitchenOf, plannerHello } from "../household/people.js";
import { planTomorrow } from "../household/plan-keeper.js";
import { clockOf, type Schedule, schedule } from "../household/schedule.js";
import { dayOff, sortDay } from "../household/settings-write.js";
import { CHANGE, tomorrowOf } from "../household/tomorrow-plan.js";
import { iso, type MessengerDeps } from "../messenger/deps.js";
import type { Action, Starter } from "./deps.js";
import { dayOf, minutes, say, tomorrowRun } from "./runs.js";
import { sendToJoinedCook, sortAndSend } from "./to-cook.js";

// Tomorrow's plan in Telegram (specs/241): the starter that asks each
// household's planners at 10 pm their time, and the actions their answers
// run. The run names and the cook's half keep their homes next door.

export { runId, say, sentRun, startRun, tomorrowRun } from "./runs.js";
export { sendApprovedPlan, sendRecipes } from "./to-cook.js";

const ASK_FROM = "22:00";
const SEND_AT = "23:00";
/** The app plans tomorrow from 4 pm; the bot keeps its clock (specs/313). */
const PLAN_FROM = "16:00";

/** The planners hear about the cook's plan: seen, or not yet. */
export async function tellPlanners(
  d: MessengerDeps,
  run: RunRow,
  key: string,
  workflow: string,
) {
  const w = d.workflows;
  if (!w) return;
  const k = await kitchenOf(d.households, run.household);
  await d.households.reachPlanners(
    run.household,
    d.messenger.channel.name,
    iso(d.now()),
  );
  await say(d, run, key, workflow, "planners", cookWords(k, w.templates));
}

const sorted: Action = async ({ run, key, d }) => {
  await sortDay(d.households, run.household, dayOf(run), iso(d.now()));
  await sendToJoinedCook(d, run, key);
};

export const TOMORROW_ACTIONS: Record<string, Action> = {
  sendToCook: ({ run, d }) => sortAndSend(d, run),
  sorted,
  noCooking: async ({ run, key, d }) => {
    await dayOff(d.households, run.household, dayOf(run), iso(d.now()));
    await say(d, run, key, "to_cook_off", "cooks", { day: run.about.day });
  },
  dayOff: ({ run, d }) =>
    dayOff(d.households, run.household, dayOf(run), iso(d.now())),
  sendAsPlanned: async ({ run, key, d }) => {
    await sortAndSend(d, run);
    await say(d, run, key, "sent_as_planned", "planners", {
      cook: run.about.cook,
    });
  },
  seen: ({ run, key, d }) => tellPlanners(d, run, key, "seen_plan"),
  notSeen: ({ run, key, d }) => tellPlanners(d, run, key, "not_seen_plan"),
};

/**
 * Tomorrow's question for one household, made at 10 pm (specs/241) or when
 * a planner sends /tomorrow (specs/270), once a day; unanswered, it goes as
 * planned at 11 pm. Null when there's nothing to ask.
 */
export async function askTomorrow(
  d: MessengerDeps,
  household: string,
  s: Schedule,
  clock: { day: string; time: string },
  /** A line said before the hello (specs/305: "Your kitchen is ready."). */
  ready?: string,
): Promise<RunRow | null> {
  const w = d.workflows;
  if (!w) return null;
  const now = d.now();
  const day = addDays(clock.day, 1);
  const runIdOf = tomorrowRun(household, day);
  if (s.sorted === day || (await w.runs.get(runIdOf))) return null;
  const k = await kitchenOf(d.households, household);
  const cooking = cooksOn(day, s);
  // A day the planners don't cook: nothing to ask (specs/270).
  if (!cooking && !k.hasCook) return null;
  let t = await tomorrowOf(d.households, w.templates, household, day);
  // The phones wrote nothing: the bot plans tomorrow itself, with the
  // app's own rules, never on a day off (specs/313).
  if (!t && cooking && clock.time >= PLAN_FROM) {
    if (await planTomorrow(d.households, household, clock.day, iso(now)))
      t = await tomorrowOf(d.households, w.templates, household, day);
  }
  if (!t) return null;
  await d.households.reachPlanners(
    household,
    d.messenger.channel.name,
    iso(now),
  );
  const left = minutes(SEND_AT) - minutes(clock.time);
  const minute = now - (now % 60_000);
  return w.runs.create({
    id: runIdOf,
    household,
    audience: "planners",
    workflow: !cooking
      ? "tomorrow_off"
      : k.hasCook
        ? "tomorrow"
        : "tomorrow_self",
    about: {
      date: day,
      day: t.day,
      hello: [ready, plannerHello(k, w.templates, t.day)]
        .filter((line) => line !== undefined)
        .join("\n"),
      // The planners cook: tonight's prep is theirs.
      plan: k.hasCook ? t.plan : [t.plan, ...t.tonight].join("\n"),
      change: CHANGE,
      recipes: t.recipes,
      ...cookWords(k, w.templates),
    },
    dueAt: iso(now),
    expiresAt: left > 0 ? iso(minute + left * 60_000) : null,
    now: iso(now),
  });
}

/** Between 10 and 11 pm household time, tomorrow's question, once. */
export const startTomorrow: Starter = async (d) => {
  const w = d.workflows;
  if (!w || w.off) return;
  for (const { id, botOff } of await d.households.list()) {
    if (botOff) continue;
    const s = await schedule(d.households, id);
    const clock = clockOf(s, iso(d.now()));
    if (!clock || clock.time < ASK_FROM || clock.time >= SEND_AT) continue;
    await askTomorrow(d, id, s, clock);
  }
};
