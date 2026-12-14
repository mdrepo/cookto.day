# #309: A greeting gets a greeting, and /today greets like /tomorrow

- **Issue:** #309
- **Approval:** a code owner saying "ok spec" on the PR that adds this file. Write no tests or code until then.
- **Where it lives:** `apps/api/src/messenger/webhook.ts`: a greeting is answered before "I didn't catch that." `apps/api/src/messenger/command-days.ts`: `today()` greets with the same helper `/tomorrow` uses (`household/people.ts`). `packages/templates/src/en.ts` and `en-commands.ts`: the words. No new rules in `packages/engine`, no migration.

## Why

Someone writes "Hi" to the warm, witty bot from #285 and gets "I didn't catch that." — a cold non-answer, working exactly as specs/284 wrote it, because that spec never imagined a greeting.

And the bot's own hellos disagree: `/tomorrow` opens "Hi Mayur, here's tomorrow, Monday." while `/today` opens "Here's today, Sunday.", nameless. One rule, everywhere.

## Decisions

- **A plain greeting gets greeted back.** When the whole message is a greeting — hi, hello, hey, namaste, good morning, good afternoon, good evening — give or take case, punctuation and an emoji, the bot answers "Hello!" then "Type / when you need me.", each sentence a message, only the first with a sound (specs/270). Everything else still gets "I didn't catch that."
- **A fixed list, not understanding.** The greetings are a word list, like the commands. Understanding typed answers is AI, which comes with its own decision record (as #305 ruled).
- **`/today` greets the way `/tomorrow` does.** "Hi Mayur, here's today, Sunday." when the name is known, "Here's today, Sunday." when it isn't — the same fallback rule `plannerHello` has. The cook's `/today` greets her by her name the same way.

## Acceptance criteria

API tests in `apps/api/test/`, with the fake messenger and a fixed clock, as the bot has no page.

### 1. Hi gets a hello

- **Given** a connected household
- **When** they write "Hi" (or "hello!", or "hey")
- **Then** they get "Hello!" and "Type / when you need me."
- **And** "what's for dinner" still gets "I didn't catch that."

### 2. The planner's /today opens with their name

- **Given** a planner named Mayur, with meals planned for today
- **When** they send `/today`
- **Then** the first line is "Hi Mayur, here's today, Thursday.", and the meals follow as now

### 3. The cook's /today opens with hers

- **Given** a cook named Sunita on Telegram
- **When** she sends `/today`
- **Then** the first line is "Hi Sunita, here's today, Thursday."

## Words

The bot's, in English until a native speaker reviews the other languages ([ADR 0012](../docs/adr/0012-localisation.md), [0031](../docs/adr/0031-messenger.md)).

- "Hello!" / "Type / when you need me."
- "Hi {name}, here's today, {day}." — the nameless "Here's today, {day}." stays as the fallback

## Tests that change

In `apps/api/test/commands.test.ts`: the test expecting "Here's today, Thursday." from a household whose planner is named now expects "Hi Mayur, here's today, Thursday." It changes in the `test:` commit. The tests quoting "I didn't catch that." for non-greetings (`words`, `first-hi`, `workflows`, `recipe-chat`) stand.

## Out of scope

- Understanding anything beyond the listed greetings, and greetings in other scripts, until the bot speaks those languages.
- A name that came in as a handle. The app's people page edits names; the fallback hides nothing worse than today.
- Greeting differently by time of day.
