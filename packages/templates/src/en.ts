import { CHANGES } from "./en-changes.js";
import { CHECKS } from "./en-checks.js";
import { COMMANDS } from "./en-commands.js";
import { RECEIPTS } from "./en-receipts.js";
import { RECIPES } from "./en-recipes.js";
import { START } from "./en-start.js";
import { TOMORROW } from "./en-tomorrow.js";
import type { Catalogue } from "./template.js";

// The bot's words in English (ADR 0034): today's replies (specs #207, #216,
// #217), word for word, and the one the engine adds. Other languages come
// when a native speaker reviews them (ADR 0012, 0031).

export const EN: Catalogue = {
  connected: {
    kind: "text",
    body: "Connected.\nI'll send you tomorrow's plan each evening.\nWhat we send each other is kept for 90 days.\nSend /stop any time to stop, and it's all deleted.",
  },
  bad_code: {
    kind: "text",
    body: "That code didn't work.\nAsk the app for a fresh one.",
  },
  signed_in: { kind: "text", body: "You're signed in.\nHead back to the app." },
  joined: {
    kind: "text",
    body: "You're in, welcome to the family kitchen.\nSign in on your phone to see the plan.",
  },
  removed: {
    kind: "text",
    body: "You've been removed.\nNothing more will come from me.",
  },
  stopped: {
    kind: "text",
    body: "Stopped and deleted.\nNothing more will come from me.",
  },
  // A message no question took (specs/284): a way forward.
  not_understood: {
    kind: "text",
    body: "I didn't catch that.\nType / to see what I can do.",
  },
  // A plain greeting (specs/309): greeted back, with the way in.
  greeted: { kind: "text", body: "Hello!\nType / when you need me." },
  done_already: {
    kind: "text",
    body: "Already done, you're one step ahead of me.",
  },
  ...TOMORROW,
  ...CHECKS,
  ...START,
  ...CHANGES,
  ...COMMANDS,
  ...RECEIPTS,
  ...RECIPES,
};
