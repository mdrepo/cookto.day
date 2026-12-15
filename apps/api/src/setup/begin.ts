import { defaultMeals, MEAL_TIMES, type MemberKind } from "@cookto/engine";
import type { Message, Received } from "@cookto/messenger";
import { EN, render } from "@cookto/templates";
import { APP } from "../household/tomorrow-plan.js";
import { iso, type MessengerDeps } from "../messenger/deps.js";
import { setMenus } from "../messenger/menus.js";
import { tell } from "../messenger/words.js";
import { runId, startRun } from "../workflows/tomorrow.js";

// Setting up in the chat (specs/305): Start asks where the kitchen is,
// before any account exists, so its buttons carry their own values. The
// first answer makes the account and the household, and starts the setup
// run that asks the rest.

/** Where "Open the page" goes: the people page, inside Telegram. */
export const PEOPLE = `${APP}/?from=telegram&to=people`;

const COUNTRIES: Record<string, { country: string; timeZone: string }> = {
  in: { country: "IN", timeZone: "Asia/Kolkata" },
  sg: { country: "SG", timeZone: "Asia/Singapore" },
};

export const setupRun = (household: string) => runId(`${household}:setup`);

const quiet = (i: number) => (i > 0 ? { silent: true } : {});

/** The welcome: the hello, what's kept, and the first question's buttons. */
export function setupWelcome(): Message[] {
  const r = render({ en: EN }, "en", "welcome");
  const lines = r.text.split("\n");
  const buttons = [
    r.buttons.map((b) => ({ label: b.label, value: `su:${b.key}` })),
  ];
  return lines.map((text, i, all) =>
    i === all.length - 1
      ? { kind: "buttons", text, buttons, ...quiet(i) }
      : { kind: "text", text, ...quiet(i) },
  );
}

/** A person's record, as the app's "Who's at the table?" saves one. */
export function memberRecord(kind: MemberKind, meals: string[], now: string) {
  return {
    collection: "members",
    record: {
      id: `m-${crypto.randomUUID()}`,
      version: 1,
      kind,
      meals,
      updatedAt: now,
      deletedAt: null,
    },
  };
}

/** The settings the first answer sets: the clock, the money, no cuisines. */
const settingsRecord = (
  where: { country: string; timeZone: string },
  now: string,
) => ({
  collection: "household-settings",
  record: {
    id: "household",
    version: 1,
    kitchen: { cuisines: [], skip: [], sample: null },
    country: where.country,
    beans: "dried",
    sorted: null,
    timeZone: where.timeZone,
    mealTimes: { ...MEAL_TIMES },
    daysOff: { weekdays: [], dates: [] },
    updatedAt: now,
    deletedAt: null,
  },
});

/**
 * "India" or "Singapore" pressed (specs/305): the account, the household
 * with one adult, and the next question. Pressed again, it's done already.
 */
export async function setupPressed(
  d: MessengerDeps,
  got: Received,
  value: string,
): Promise<string> {
  const where = COUNTRIES[value.slice(3)];
  if (!where || got.from === undefined) return "setup-bad";
  const channel = d.messenger.channel.name;
  const now = iso(d.now());
  const had = await d.auth.accountOf(channel, got.from.id);
  if (had !== null && (await d.households.get(had)) !== null) {
    const done = render({ en: EN }, "en", "done_already");
    await tell(d, got.chat, [{ kind: "text", text: done.text }]);
    return "setup-done-already";
  }
  await d.auth.sessionFor(channel, got.from, now);
  const account = await d.auth.accountOf(channel, got.from.id);
  if (account === null) return "setup-bad";
  const made = await d.households.create(
    account,
    [
      settingsRecord(where, now),
      memberRecord("adult", defaultMeals("adult"), now),
    ],
    now,
  );
  if (!made.ok) return "setup-raced";
  await d.households.reachPlanners(made.household, channel, now);
  await setMenus(d, made.household);
  await startRun(d, made.household, setupRun(made.household), {
    workflow: "setup",
    audience: "planners",
    about: { account, page: PEOPLE },
  });
  return "setup-started";
}
