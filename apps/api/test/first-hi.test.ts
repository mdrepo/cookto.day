import { describe, expect, test } from "bun:test";
import { CHANGE } from "../src/household/tomorrow-plan.js";
import { webhook } from "../src/messenger/webhook.js";
import { home, MAYUR } from "./household-flow.js";
import { incoming } from "./messenger-flow.js";
import { type Harness, harness } from "./messenger-support.js";
import { receiptChat, texts } from "./receipt-chat-support.js";
import { COOK_CHAT, evening, PLANNER_CHAT } from "./tomorrow-support.js";

// specs/284-first-hi.md: a first message to the bot, before Start, gets the
// welcome Start gives; a member's message no question took gets a way
// forward. The fake messenger and a fixed clock, as specs/260's tests.

// The welcome and "set up" lines in #285's warm voice.
const WELCOME =
  "Hello! I'm here so nobody has to ask \"what's for dinner?\" again. Setting up takes a minute.";
const NOT_UNDERSTOOD = ["I didn't catch that.", "Type / to see what I can do."];

let updates = 0;

/** A message sent to the bot from `chat`, by `from`. */
async function send(
  h: Harness,
  chat: string,
  from: { id: string; name: string },
  event: { kind: "text"; text: string },
) {
  const u = h.channel.update({
    id: `u-hi-${String(++updates)}`,
    chat,
    event,
    from,
  });
  await webhook(incoming(u), h.deps);
  await h.settle();
}

const to = (h: Harness, chat: string) =>
  h.channel.deliveries
    .filter((d) => d.chat === chat)
    .map((d) => ({
      text: "text" in d.message ? d.message.text : d.message.kind,
      buttons: d.message.kind === "buttons" ? d.message.buttons.flat() : [],
    }));

describe("specs/284: a first hi", () => {
  test('1. "hi" from someone new gets the welcome, and nothing is made', async () => {
    const h = harness();
    await send(
      h,
      "99",
      { id: "99", name: "Asha" },
      { kind: "text", text: "hi" },
    );
    expect(to(h, "99")).toEqual([
      {
        text: WELCOME,
        buttons: [{ label: "Set up your kitchen", app: CHANGE }],
      },
    ]);
    expect(h.auth.accounts.size).toBe(0);
    expect(h.households.rows.size).toBe(0);
    expect(await h.deps.messenger.store.find("fake", "99")).toBeNull();
  });

  test("2. a photo from someone new gets the welcome too, and isn't read", async () => {
    const r = await receiptChat();
    await r.photo("99");
    expect(texts(r.e.to("99"))).toEqual([WELCOME]);
    expect(r.ai.seen).toHaveLength(0);
    expect(r.counts.counted()).toBe(0);
  });

  test('3. someone with a household who lost the chat gets "You\'re set up."', async () => {
    const h = harness();
    await home(h);
    h.channel.deliveries.length = 0;
    await send(h, "c-new", MAYUR, { kind: "text", text: "hi" });
    expect(to(h, "c-new")).toEqual([
      {
        text: "Welcome back, your kitchen's just where you left it.",
        buttons: [{ label: "Open cookto.day", app: CHANGE }],
      },
    ]);
  });

  test("4. a member's stray message gets a way forward, and nobody else hears", async () => {
    const e = await evening({ cook: { id: "77", name: "Sunita" } });
    e.to(COOK_CHAT);
    e.to(PLANNER_CHAT);
    await e.say(COOK_CHAT, { kind: "text", text: "ok thanks" });
    expect(texts(e.to(COOK_CHAT))).toEqual(NOT_UNDERSTOOD);
    expect(e.to(PLANNER_CHAT)).toEqual([]);
  });
});
