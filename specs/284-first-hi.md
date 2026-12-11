# #284: A first "hi" to the bot gets the welcome, not a dead end

- **Issue:** #284
- **Approval:** a code owner merging the PR that adds this file. Write no tests or code until it's merged.
- **Where it lives:** `apps/api/src/messenger/webhook.ts`: `handle()`, where a chat the API doesn't know sends text or a photo (`conversation === null`), answers as Start with no code does (`welcomed()`, [specs/260](260-start-in-telegram.md)); and where a member's text no question took gets the new `not_understood` reply in place of `cant_read`. `packages/templates/src/en.ts`: `not_understood`; `cant_read` goes once nothing sends it. `apps/api/src/messenger/words.ts`: the reply's name.

## Why

Most people who find the bot type "hi" before they notice the Start button. Today they read "I can't read replies yet. Tomorrow's plan comes from the app.": no button, no next step, and for someone who has no app yet, no sense. It's the first thing a new household sees, on the day of a launch. The same text answers a member whose message no question was waiting for, and it isn't true any more: the bot reads what ran out and photos of bills.

## Decisions

- **A stranger's message is a Start.** Text or a photo from a chat the API doesn't know gets exactly what Start with no code gets: the welcome with "Set up your kitchen", or "You're set up." with "Open cookto.day" when that Telegram user already has a household. Nothing is made or kept: no account, no conversation, and the photo isn't read.
- **A member hears what the bot can do.** A planner's or the cook's text that no question is waiting for gets "I didn't catch that." / "Type / to see what I can do.", two messages, one sentence each ([specs/270](270-the-bot-talks-like-a-person.md)). A phone's own link (no member) gets the same.
- **What already works stays.** A question waiting for an answer (what ran out, how many guests) still takes the text. A member's photo is still a receipt ([specs/277](277-receipt-photo-in-telegram.md)). Commands, Start with a code, and /stop are unchanged.
- **Tests that expect the old text change.** `apps/api/test/workflows.test.ts`, `words.test.ts`, `messenger-send.test.ts` (spec #207, criterion 15) and `messenger-links.test.ts` (an update seen twice) check for "I can't read replies yet." Approving this spec approves changing those lines to the new reply, in the change's `test:` commits.

## Acceptance criteria

All are the API's own tests in `apps/api/test/`, with the fake messenger and a fixed clock (ADR 0034).

### 1. "hi" from someone new gets the welcome

- **Given** a Telegram user the API has never seen
- **When** they send "hi"
- **Then** the bot replies "Hello! I help your family plan its meals, and send them to your cook. Setting up takes a minute." with one button, "Set up your kitchen"
- **And** no account, household or conversation is made

### 2. a photo from someone new gets the welcome too

- **Given** a Telegram user the API has never seen, and receipt photos on
- **When** they send a photo
- **Then** the bot replies with the same welcome, and nothing is sent to Gemini or counted

### 3. someone with a household who lost the chat gets "You're set up."

- **Given** Mayur has a household, and his chat with the bot was removed with /stop
- **When** he sends "hi"
- **Then** the bot replies "You're set up." with "Open cookto.day"

### 4. a member's stray message gets a way forward

- **Given** Sunita cooks and no question is waiting for her
- **When** she sends "ok thanks"
- **Then** the bot replies "I didn't catch that." then "Type / to see what I can do."
- **And** nobody else hears anything

### 5. an answer to a question is still an answer

- **Given** Sunita pressed "Ran out of something" and the bot asked "What ran out?"
- **When** she sends "onions"
- **Then** onion goes on the shopping list, as today, and she doesn't get "I didn't catch that."

## Words

New, the bot's (English only for now, ADR 0012 and 0034):

- `not_understood`: "I didn't catch that." / "Type / to see what I can do."

Gone: `cant_read`, "I can't read replies yet. Tomorrow's plan comes from the app."

## Out of scope

- Reading free text as a request ("what's for dinner?"). That's a feature of its own.
- The other fixed replies in one sentence a message ([#276](https://github.com/mdrepo/cookto.day/issues/276)).
