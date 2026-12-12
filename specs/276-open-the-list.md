# #276: "Open the list" opens the list, and every fixed reply is one sentence a message

- **Issue:** #276
- **Approval:** a code owner saying "ok spec" on the PR that adds this file. Write no tests or code until then.
- **Where it lives:** `apps/api`: `messenger/commands.ts` links the list's button to the list, and `messenger/words.ts` splits the fixed replies into messages. `apps/web`: `features/telegram/useTelegramOpen.ts` opens the page the link asks for. `packages/templates`: line breaks in `en.ts` and `en-start.ts`.

## Why

A planner in the shop sends /list and presses "Open the list", and the app opens on Today. The button doesn't do what it says, at the moment they need it.

And #270 decided that the bot writes one sentence a message, the way a person does. The questions and plans do. The fixed replies, the first things anyone reads from the bot, still come as one block.

## Acceptance criteria

1 and 2 are e2e tests in `apps/web/e2e/`. 3 to 5 are API tests in `apps/api/test/`, as the bot has no page.

### 1. "Open the list" opens the shopping list

- **Given** Mayur has a household with paneer on its shopping list
- **When** he opens the link behind "Open the list" inside Telegram
- **Then** he sees the shopping list, with paneer on it, and not Today

### 2. The link opens only pages it knows

- **Given** Mayur has a household
- **When** he opens a link from Telegram that asks for a page the app doesn't offer there
- **Then** he sees Today, as "Change" shows now

### 3. /list links to the list

- **Given** the planner's list has something on it, or nothing
- **When** they send /list
- **Then** the "Open the list" button's link asks for the list; "Change", "Open the app" and "Open cookto.day" keep the link they have

### 4. A cook who connects gets one sentence a message

- **Given** a cook with the planner's link
- **When** they press Start
- **Then** they get four messages, in this order: "Connected.", "I'll send you tomorrow's plan each evening.", "What we send each other is kept for 90 days.", "Send /stop any time to stop, and it's all deleted."; only the first makes a sound

### 5. The other fixed replies do the same

- **Given** someone new to the bot
- **When** they press Start
- **Then** they get "Hello! I'm here so nobody has to ask "what's for dinner?" again.", then "Setting up takes a minute." with the button "Set up your kitchen" under it
- **And** a code that didn't work, signing in, joining a household, being removed and /stop are each sent one sentence a message, in order

## Words

No new words. The same sentences are sent as separate messages: `connected`, `bad_code`, `signed_in`, `joined`, `removed`, `stopped` and `welcome` get line breaks between sentences.

"Hello!" stays with the sentence after it: a greeting alone would be a message that says nothing.

## Tests that change

Tests that expect one of these replies as a single block now expect its sentences in order. They are in `apps/api/test/`: `auth-telegram`, `first-hi`, `household-members`, `messenger-links`, `start-in-telegram`, `warm-voice`, `words` and `workflows`, wherever they quote a reply above. The words they check stay the same. They change in the `test:` commit.

## Out of scope

- Opening other pages from the bot. The link can name a page, but only the list uses it now.
- Someone with no household who opens the list's link still gets setup, as now.
- New words, and Hindi, Marathi and Arabic for the bot (ADR 0034: English until a native speaker reviews them).
