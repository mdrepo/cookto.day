import type { Conversation, Message, Received } from "@cookto/messenger";
import { render } from "@cookto/templates";
import { json, problem } from "../http.js";
import { type Heard, told } from "../recipes/chat.js";
import { setupPressed, setupRun, setupWelcome } from "../setup/begin.js";
import { answered, pressed, resend } from "../workflows/engine.js";
import { sendApprovedPlan } from "../workflows/tomorrow.js";
import { commanded } from "./commands.js";
import { iso, type MessengerDeps } from "./deps.js";
import { turnedAway, whoSent } from "./in-chat.js";
import { setMenus, setPlannerMenu } from "./menus.js";
import { receiptFile, receiptPhoto } from "./receipt-photo.js";
import {
  GREETED,
  greeting,
  NOT_UNDERSTOOD,
  tell,
  withApp,
  WORDS,
} from "./words.js";

// POST /api/messenger/telegram (spec #207): what the cook sends. The
// messenger verifies and records; this decides. Start with a code signs the
// planner in (spec #216), joins the household by an invite (spec #217), or
// connects the cook to a phone's link; Start with no code opens the app's
// setup in the chat (specs/260); /stop deletes everything. Then the
// router's order (ADR 0034): another command is answered beside any open
// step; a run's button goes to its run; text or a photo goes to her open
// step if it takes it; anything else is kept for the planner and answered
// with the one line we have. A chat without a conversation gets a plain
// reply through the channel, with nothing kept.

const text = (t: string): Message => ({ kind: "text", text: t });

/** Reply within a conversation: recorded, queued, sent after the answer. */
async function reply(d: MessengerDeps, conversation: string, says: Message[]) {
  for (const m of says) await d.messenger.send(conversation, m);
  d.after(d.messenger.drain());
}

/** A planner's household, from their Telegram account; null: none yet. */
async function homeOf(d: MessengerDeps, got: Received) {
  const account =
    got.from === undefined
      ? null
      : await d.auth.accountOf(d.messenger.channel.name, got.from.id);
  return account === null ? null : d.households.get(account);
}

/**
 * A chat that connected gets its menu (specs/270): the household's chats
 * all, once there's a household; a planner's alone before that.
 */
async function menus(d: MessengerDeps, got: Received, member?: string) {
  const whose = member
    ? await d.households.whose(member).catch(() => null)
    : null;
  const household = whose?.household ?? (await homeOf(d, got))?.id;
  if (household) await setMenus(d, household);
  else await setPlannerMenu(d, got.chat);
}

/**
 * Start with no code (specs/305): setup's first question, in the chat; the
 * question someone halfway through stopped at; the app again for a planner
 * whose kitchen is set up; the cook hears she's connected.
 */
async function welcomed(d: MessengerDeps, got: Received): Promise<string> {
  const { chat, conversation } = got;
  const home = await homeOf(d, got);
  if (home !== null) {
    if (await resend(d, setupRun(home.id))) return "setup-resumed";
    await tell(d, chat, withApp("welcome_back"));
    await setMenus(d, home.id);
    return "welcome-back";
  }
  if (conversation?.owner.kind === "member") {
    await reply(d, conversation.id, WORDS.connected);
    return "connected-again";
  }
  await tell(d, chat, setupWelcome());
  return "welcome";
}

/** Start with a code: a sign-in's, an invite's, or a cook's link's. */
async function started(
  d: MessengerDeps,
  got: Received,
  code: string,
  now: string,
): Promise<string> {
  const { chat } = got;
  const name = d.messenger.channel.name;
  if (code === "") return welcomed(d, got);
  if (got.from !== undefined) {
    const signIn = await d.auth.start(code, name, got.from, now);
    if (signIn.ok) {
      await tell(d, chat, WORDS.signedIn);
      await menus(d, got);
      return "signed-in";
    }
    if (signIn.reason === "bad") {
      await tell(d, chat, WORDS.badCode);
      return "bad-code";
    }
  }
  const invited = await d.households.startInvite(
    code,
    name,
    chat,
    got.from ?? null,
    now,
  );
  if (invited.ok) {
    if (invited.role === "cook") {
      await reply(d, invited.conversation.id, WORDS.connected);
      const { owner } = invited.conversation;
      const member = owner.kind === "member" ? owner.id : undefined;
      await menus(d, got, member);
      // Her name, and an approved menu she joined after (specs/305).
      if (member !== undefined) {
        if (got.from)
          await d.households
            .nameCook(member, got.from.name)
            .catch(() => undefined);
        const whose = await d.households.whose(member).catch(() => null);
        if (whose) await sendApprovedPlan(d, whose.household);
      }
      return "joined-cook";
    }
    await tell(d, chat, WORDS.joined);
    await menus(d, got);
    return "joined";
  }
  if (invited.reason === "bad") {
    await tell(d, chat, WORDS.badCode);
    return "bad-code";
  }
  const connected = await d.links.connect(code, name, chat, now);
  if (!connected.ok) {
    await tell(d, chat, WORDS.badCode);
    return "bad-code";
  }
  await reply(d, connected.conversation.id, WORDS.connected);
  return "connected";
}

/** A voice note, as a recipe told by a member of a household. */
async function recipeVoice(d: MessengerDeps, got: Received, heard: Heard) {
  const c = await whoSent(d, got);
  if (typeof c === "string") return `recipe-${await turnedAway(d, got, c)}`;
  return told(c, { heard });
}

/** A run's button, or her words, photo or voice: null if not taken. */
async function toRuns(
  d: MessengerDeps,
  conversation: Conversation,
  event: Received["event"],
): Promise<string | null> {
  if (event.kind === "button") {
    const press = await pressed(d, conversation, event.value);
    if (press === null) return null;
    if (press.doneAlready && d.workflows) {
      const done = render(d.workflows.templates, "en", "done_already");
      await reply(d, conversation.id, [text(done.text)]);
    }
    return `run-${press.result}`;
  }
  if (event.kind !== "text" && event.kind !== "photo" && event.kind !== "voice")
    return null;
  if (event.kind === "text" && event.text.startsWith("/")) return null;
  const answer = await answered(
    d,
    conversation,
    event.kind === "photo" ? { kind: "photo", ref: event.ref } : event,
  );
  return answer === null ? null : `run-${answer}`;
}

async function handle(d: MessengerDeps, got: Received): Promise<string> {
  const { event, chat, conversation } = got;
  const now = iso(d.now());
  if (event.kind === "started") return started(d, got, event.code, now);
  // Setup's first question has no run yet (specs/305): its own values.
  if (event.kind === "button" && event.value.startsWith("su:"))
    return setupPressed(d, got, event.value);
  if (event.kind === "stopped") {
    if (conversation === null) return "stranger";
    // The goodbye goes first: deleting the conversation takes its outbox.
    await tell(d, chat, WORDS.stopped);
    if (conversation.owner.kind === "link")
      await d.links.remove(conversation.owner.id);
    else await d.messenger.store.remove(conversation.id);
    return "stopped";
  }
  if (event.kind === "command") return commanded(d, got, event.name);
  // Someone new who writes before Start gets what Start gives (specs/284).
  if (conversation === null) {
    await welcomed(d, got);
    return "stranger";
  }
  // The cook's name, from her tap or her words (specs/270); a planner's
  // comes from their sign-in, and before migration 0011 there's nowhere.
  if (conversation.owner.kind === "member" && got.from)
    await d.households
      .nameCook(conversation.owner.id, got.from.name)
      .catch(() => undefined);
  const run = await toRuns(d, conversation, event);
  if (run !== null) return run;
  // A member's photo no question took is a receipt, and files aren't read
  // (specs/277); a phone's own link, or no reader at all, keeps it as before.
  const receipts = conversation.owner.kind === "member" && d.receipts;
  if (receipts && event.kind === "photo")
    return receiptPhoto(d, got, event.ref);
  if (receipts && event.kind === "file") return receiptFile(d, got);
  // A voice note no question took is a recipe (specs/303).
  if (
    event.kind === "voice" &&
    conversation.owner.kind === "member" &&
    d.recipes
  )
    return recipeVoice(d, got, event);
  // A plain greeting gets greeted back (specs/309).
  if (event.kind === "text" && greeting(event.text)) {
    await reply(d, conversation.id, GREETED);
    return "greeted";
  }
  await reply(d, conversation.id, NOT_UNDERSTOOD.map(text));
  return "kept";
}

export async function webhook(
  request: Request,
  d: MessengerDeps,
): Promise<Response> {
  const started = d.now();
  const got = await d.messenger.receive(await request.text(), request.headers);
  const entry = { route: "messenger/telegram", ms: 0 };
  if (got === null) {
    d.log({ ...entry, status: 401, error: "secret", ms: d.now() - started });
    return problem(401, "secret");
  }
  const outcome = got.duplicate ? "duplicate" : await handle(d, got);
  d.log({
    ...entry,
    status: 200,
    kind: got.event.kind,
    outcome,
    ms: d.now() - started,
  });
  return json(200, { ok: true });
}
