import type { Catalogue } from "./template.js";

// Starting in Telegram (specs/260), in English: Start with no code opens the
// app's setup inside the chat, or the app again once there's a household;
// a household that starts is told when the bot will write.

export const START: Catalogue = {
  welcome: {
    kind: "buttons",
    body: "Hello! I'm here so nobody has to ask \"what's for dinner?\" again.\nSetting up takes a minute.",
    buttons: { setup: "Set up your kitchen" },
    links: { setup: "page" },
  },
  welcome_back: {
    kind: "buttons",
    body: "Welcome back, your kitchen's just where you left it.",
    buttons: { open: "Open cookto.day" },
    links: { open: "page" },
  },
  set_up: {
    kind: "text",
    body: "Your kitchen is ready.\nEvery night at 10, I'll bring you tomorrow's menu to check.",
  },
};
