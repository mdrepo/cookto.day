import { addDays } from "@cookto/engine";
import { render } from "@cookto/templates";
import { planTomorrow } from "../household/plan-keeper.js";
import { live } from "../household/tomorrow-plan.js";
import { clockOf, schedule } from "../household/schedule.js";
import { iso, type MessengerDeps } from "../messenger/deps.js";
import { COOK_LINK_HOURS } from "../messenger/links.js";
import { addressKey } from "../usage/address.js";
import type { Action } from "../workflows/deps.js";
import { begin } from "../workflows/engine.js";
import {
  askTomorrow,
  runId,
  startRun,
  tomorrowRun,
} from "../workflows/tomorrow.js";
import { memberRecord } from "./begin.js";

// The setup run's actions (specs/305): each answer becomes the household's
// records, the way the app saves them; the ending plans tomorrow and asks
// the menu question, so setup ends with a menu instead of a promise.

/** The bot's name on Telegram, as the app writes its links. */
const BOT = "cookto_day_bot";

/** Each cuisine button's pack, in the order the buttons show. */
const CUISINES: Record<string, string> = {
  ni: "north-indian",
  mh: "maharashtrian",
  own: "our-kitchen",
};

/** Who "Who's at the table?" adds beside the first adult. */
const TABLE: Record<string, { adults: number; children: number }> = {
  me: { adults: 0, children: 0 },
  a2: { adults: 1, children: 0 },
  a2c1: { adults: 1, children: 1 },
  a2c2: { adults: 1, children: 2 },
};

/** A child in the chat eats three meals, not five (specs/305). */
const CHILD_MEALS = ["breakfast", "lunch", "dinner"];

/**
 * Setup's ending: tomorrow planned as the phone would, then its own
 * question, asked now with "Your kitchen is ready." first, standing at
 * 11 pm as the 10 pm one does.
 */
async function endWithMenu(d: MessengerDeps, household: string) {
  const w = d.workflows;
  if (!w) return;
  const s = await schedule(d.households, household);
  const clock = clockOf(s, iso(d.now()));
  if (!clock) return;
  if (await w.runs.get(tomorrowRun(household, addDays(clock.day, 1)))) return;
  await planTomorrow(d.households, household, clock.day, iso(d.now()));
  const ready = render(w.templates, "en", "set_up").text.split("\n")[0] ?? "";
  const asked = await askTomorrow(d, household, s, clock, ready);
  if (asked) await begin(d, asked);
}

const settingsOf = async (d: MessengerDeps, household: string) => {
  const rows = await d.households.records(household, "household-settings");
  return rows.filter(live)[0] ?? null;
};

export const SETUP_ACTIONS: Record<string, Action> = {
  /** Who's at the table: the people, as the app's page saves them. */
  tableAnswered: async ({ run, input, d }) => {
    if (input.kind !== "button") return;
    const add = TABLE[input.key];
    if (!add) return;
    const now = iso(d.now());
    const records = [
      ...Array.from({ length: add.adults }, () =>
        memberRecord("adult", ["lunch", "dinner"], now),
      ),
      ...Array.from({ length: add.children }, () =>
        memberRecord("child", CHILD_MEALS, now),
      ),
    ];
    if (records.length > 0) await d.households.put(run.household, records, now);
  },

  /** A cuisine picked: saved, and only the ones left are offered. */
  cuisineAdded: async ({ run, input, d }) => {
    if (input.kind !== "button") return {};
    const settings = await settingsOf(d, run.household);
    if (!settings) return {};
    const kitchen = (settings.kitchen ?? {}) as { cuisines?: unknown };
    const cuisines = Array.isArray(kitchen.cuisines)
      ? kitchen.cuisines.map(String)
      : [];
    const picked = CUISINES[input.key];
    const now = iso(d.now());
    if (picked !== undefined && !cuisines.includes(picked)) {
      cuisines.push(picked);
      await d.households.put(
        run.household,
        [
          {
            collection: "household-settings",
            record: {
              ...settings,
              id: "household",
              version: settings.version + 1,
              kitchen: { ...kitchen, cuisines },
              updatedAt: now,
            },
          },
        ],
        now,
      );
    }
    const left = Object.entries(CUISINES)
      .filter(([, id]) => !cuisines.includes(id))
      .map(([key]) => key);
    return { buttons: [...left, "all"] };
  },

  /** I cook: nothing to hand over; straight to the menu. */
  setupDone: ({ run, d }) => endWithMenu(d, run.household),

  /** Someone else cooks: her link said first, then the menu. */
  cookLinkThenDone: async ({ run, d }) => {
    const now = iso(d.now());
    const made = await d.households.invite(
      String(run.about.account),
      "cook",
      await addressKey(d.addressSecret, `setup:${run.household}`),
      now,
    );
    if (made.ok) {
      const link = `https://t.me/${BOT}?start=${made.code}`;
      await startRun(d, run.household, runId(`${run.id}:link-said`), {
        workflow: "setup_link_said",
        audience: "planners",
        about: {
          share: `https://t.me/share/url?url=${encodeURIComponent(link)}`,
          hours: COOK_LINK_HOURS,
        },
      });
    }
    await endWithMenu(d, run.household);
  },
};
