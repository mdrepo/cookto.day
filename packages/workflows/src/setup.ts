import { workflow } from "./workflow.js";

// Setting up the kitchen in the chat (specs/305). Start asked the first
// question before any run existed; this run asks the rest. Each answer
// becomes the household's records in its step's action; what's already
// answered lives in those records, so the run itself keeps no state. The
// menu that ends setup is tomorrow's own question, started once this run
// is done (the webhook starts it, so the link's words go out first).

export const SETUP = workflow("setup", {
  first: "table",
  steps: {
    table: {
      sends: "setup_table",
      on: {
        me: "people",
        a2: "people",
        a2c1: "people",
        a2c2: "people",
        other: "page",
      },
    },
    people: { action: "tableAnswered", then: "cuisines" },
    page: { sends: "setup_page", on: { done: "cuisines" } },
    cuisines: {
      sends: "setup_cuisines",
      on: { ni: "more", mh: "more", own: "more" },
    },
    more: {
      action: "cuisineAdded",
      sends: "setup_more",
      on: { ni: "more", mh: "more", own: "more", all: "who" },
    },
    who: { sends: "setup_who", on: { me: "ready", other: "link" } },
    // Each ending starts the menu itself, so its own words go out first.
    ready: { action: "setupDone", then: "end" },
    link: { action: "cookLinkThenDone", then: "end" },
  },
});

/** The cook's link, said on its own, before the menu (specs/305). */
export const SETUP_LINK_SAID = workflow("setup_link_said", {
  first: "said",
  steps: { said: { sends: "setup_link", then: "end" } },
});
