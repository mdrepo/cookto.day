// What each collection's change announces, as its repository does (specs/217).
// On its own, so the sync engine (./sync) loads only when a phone syncs.
/** What each collection's change announces, as its repository does. */
export const SYNC_TOPICS: Record<string, string> = {
  cooked: "cooked",
  // Who's out and guests, set from the chat (specs/270).
  eating: "eating",
  "household-settings": "household-settings",
  members: "household",
  "my-dishes-out": "my-dishes",
  // The household's own dishes (specs/303).
  "own-dishes": "own-dishes",
  pantry: "pantry",
  plans: "plans",
  "receipt-answers": "receipt-answers",
  shopping: "shopping",
};
