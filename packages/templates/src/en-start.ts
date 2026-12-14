import type { Catalogue } from "./template.js";

// Starting in Telegram (specs/260, specs/305), in English: Start asks the
// setup's questions in the chat, one answer at a time, or opens the app
// again once there's a household; a household that starts on the website
// is told when the bot will write.

export const START: Catalogue = {
  welcome: {
    kind: "buttons",
    body: "Hello! I'm here so nobody has to ask \"what's for dinner?\" again.\nOnce you answer, I keep your Telegram name, your kitchen, and this chat for 90 days.\nWhere's your kitchen?",
    buttons: { in: "India", sg: "Singapore" },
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
  // The chat's questions after the first (specs/305).
  setup_table: {
    kind: "choices",
    body: "Who's at the table?",
    buttons: {
      me: "Just me",
      a2: "2 adults",
      a2c1: "2 adults, 1 child",
      a2c2: "2 adults, 2 children",
      other: "Something else",
    },
  },
  setup_page: {
    kind: "buttons",
    body: "Add everyone on this page, then come back and press Done.",
    buttons: { open: "Open the page", done: "Done" },
    links: { open: "page" },
  },
  setup_cuisines: {
    kind: "choices",
    body: "What do you cook?",
    buttons: {
      ni: "North Indian",
      mh: "Maharashtrian",
      own: "Our kitchen",
    },
  },
  setup_more: {
    kind: "choices",
    body: "Anything else?",
    buttons: {
      ni: "North Indian",
      mh: "Maharashtrian",
      own: "Our kitchen",
      all: "That's all",
    },
  },
  setup_who: {
    kind: "choices",
    body: "Who cooks?",
    buttons: { me: "I cook", other: "Someone else" },
  },
  setup_link: {
    kind: "buttons",
    body: "Send this to your cook.\nIt works once, for the next {hours} hours.",
    buttons: { send: "Send the link" },
    urls: { send: "share" },
  },
};
