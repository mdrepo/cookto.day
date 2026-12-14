# #307: /today says when nothing is planned, instead of going quiet

- **Issue:** #307
- **Approval:** a code owner saying "ok spec" on the PR that adds this file. Write no tests or code until then.
- **Where it lives:** `apps/api/src/messenger/command-days.ts`: `today()` answers it. `packages/templates/src/en-commands.ts`: its words. No new rules in `packages/engine` or `packages/usecases`, no migration.

## Why

On a day with no planned meals, `/today` answers "Here's today, Sunday." and nothing else. It looks like the bot broke mid-sentence — and a day with no plan is exactly when someone asks `/today` to find out what's going on, for example the morning after a 10 pm question nobody answered.

`/tomorrow` already has an answer for this: "Tomorrow isn't planned yet." with "Open the app". `/today` gets its own.

## Decisions

- **One message replaces the hello.** When the day has no planned meals, `/today` doesn't say "Here's today, Sunday." at all. A greeting with nothing under it is the bug.
- **The planner gets the way out.** "Nothing's planned for today." with "Open the app", the same button `/tomorrow`'s "Tomorrow isn't planned yet." has, opening inside the chat.
- **The cook gets the sentence alone.** Planning is the planner's; the cook's page can't plan, so no button.
- **A planned day doesn't change.** The meals, made or not, as now.

## Acceptance criteria

API tests in `apps/api/test/`, with the fake messenger and a fixed clock, as the bot has no page.

### 1. A planner's /today on a day with no plan

- **Given** a household with no meals planned for today
- **When** a planner sends `/today`
- **Then** they get "Nothing's planned for today." with "Open the app"
- **And** no "Here's today" line

### 2. The cook's /today on a day with no plan

- **Given** the same household, with a cook on Telegram
- **When** the cook sends `/today`
- **Then** she gets "Nothing's planned for today.", with no button

## Words

The bot's, in English until a native speaker reviews the other languages ([ADR 0012](../docs/adr/0012-localisation.md), [0031](../docs/adr/0031-messenger.md)).

- "Nothing's planned for today.": "Open the app" (planners only)

## Tests that change

None. Days with a plan keep their tests (`commands.test.ts`'s "Here's today, Thursday." stands).

## Out of scope

- Saying *why* nothing is planned (the 10 pm question went unanswered, the cook's day off, a new household). One honest sentence first.
- Offering tomorrow's question from `/today`. `/tomorrow` does that.
