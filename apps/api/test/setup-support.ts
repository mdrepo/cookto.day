import type { Button, Event as Incoming, Message } from "@cookto/messenger";
import { webhook } from "../src/messenger/webhook.js";
import { tick } from "../src/workflows/engine.js";
import { incoming } from "./messenger-flow.js";
import { harness, type Harness } from "./messenger-support.js";
import { withWorkflows } from "./tomorrow-support.js";

// specs/305's kitchen: Asha, new to the bot, in her private chat (its id is
// her Telegram id), on a Sunday at 11 am in Kolkata, so the menu setup ends
// with is Monday's. The real workflows and a clock in her household's time.

export const ASHA = { id: "77", name: "Asha" };
export const ASHA_CHAT = "77";
export const SUNITA = { id: "55", name: "Sunita" };
export const SUNITA_CHAT = "55";

/** Sunday 25 October; the menu setup ends with is Monday the 26th's. */
export const SUNDAY = "2026-10-25";

/** Who each private chat belongs to: a press carries its person. */
const NAMES: Record<string, { id: string; name: string }> = {
  [ASHA.id]: ASHA,
  [SUNITA.id]: SUNITA,
};

export interface Said {
  text: string;
  buttons: Button[];
}

const said = (m: Message): Said => ({
  text: "text" in m ? (m.text ?? "") : m.kind,
  buttons: m.kind === "buttons" ? m.buttons.flat() : [],
});

export interface Chat {
  h: Harness;
  /** Start pressed from `chat`, with a link's code when one came. */
  start: (
    chat: string,
    from: { id: string; name: string },
    code?: string,
  ) => Promise<void>;
  say: (
    chat: string,
    event: Incoming,
    from?: { id: string; name: string },
  ) => Promise<void>;
  /** Presses `label` on the last message to `chat` that offers it. */
  press: (
    chat: string,
    label: string,
    from?: { id: string; name: string },
  ) => Promise<void>;
  /** What reached a chat since the last look. */
  to: (chat: string) => Said[];
  /** The household's clock, "22:30" on the Sunday or another day. */
  at: (hhmm: string, day?: string) => void;
  tick: () => Promise<void>;
  /** The server's records of a collection, across the one household. */
  records: (collection: string) => Record<string, unknown>[];
  /** The cook's link's code, from the last "Send the link" to `chat`. */
  linkCode: (chat: string) => string;
}

let updates = 0;

/** A fresh bot, nobody known, Sunday 11 am in Kolkata. */
export function setup(): Chat {
  const h = harness(
    new Date(Date.parse(`${SUNDAY}T11:00:00+05:30`)).toISOString(),
  );
  withWorkflows(h);
  const seen = new Map<string, number>();
  const say = async (
    chat: string,
    event: Incoming,
    from?: { id: string; name: string },
  ) => {
    const u = h.channel.update({
      id: `u-setup-${String(++updates)}`,
      chat,
      event,
      ...(from && { from }),
    });
    await webhook(incoming(u), h.deps);
    await h.settle();
  };
  return {
    h,
    say,
    start: (chat, from, code = "") =>
      say(chat, { kind: "started", code }, from),
    press: async (chat, label, from = NAMES[chat]) => {
      const has = h.channel.deliveries
        .filter((d) => d.chat === chat && d.message.kind === "buttons")
        .filter((d) => said(d.message).buttons.some((b) => b.label === label))
        .at(-1);
      const b = has
        ? said(has.message).buttons.find((x) => x.label === label)
        : undefined;
      if (!b || !("value" in b)) throw new Error(`no button "${label}"`);
      await say(chat, { kind: "button", value: b.value, answers: null }, from);
    },
    to: (chat) => {
      const all = h.channel.deliveries.filter((d) => d.chat === chat);
      // A helper (signedInAs) may clear the log: never look past its end.
      const from = Math.min(seen.get(chat) ?? 0, all.length);
      seen.set(chat, all.length);
      return all.slice(from).map((d) => said(d.message));
    },
    at: (hhmm, day = SUNDAY) => {
      h.clock.now = Date.parse(`${day}T${hhmm}:00+05:30`);
    },
    tick: async () => {
      await tick(h.deps);
      await h.settle();
    },
    records: (collection) =>
      h.households.records
        .filter((r) => r.collection === collection)
        .map((r) => r.record),
    linkCode: (chat) => {
      const carried = h.channel.deliveries
        .filter((d) => d.chat === chat)
        .map((d) => JSON.stringify(d.message))
        .filter((m) => m.includes("Send the link"))
        .at(-1);
      const code = /start(?:app)?(?:=|%3D)([A-Za-z0-9_-]+)/.exec(
        carried ?? "",
      )?.[1];
      if (!code) throw new Error("no cook's link to send");
      return code;
    },
  };
}

/** Through the first questions: where, who's at the table, what they cook. */
export async function toWhoCooks(c: Chat): Promise<void> {
  await c.start(ASHA_CHAT, ASHA);
  await c.press(ASHA_CHAT, "India");
  await c.press(ASHA_CHAT, "Just me");
  await c.press(ASHA_CHAT, "North Indian");
  await c.press(ASHA_CHAT, "That's all");
  c.to(ASHA_CHAT);
}
