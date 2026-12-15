# #308: The dinner check and the day's wrap-up stop talking over each other

- **Issue:** #308
- **Approval:** a code owner saying "ok spec" on the PR that adds this file. Write no tests or code until then.
- **Where it lives:** `apps/api/src/workflows/checks.ts`: `startChecks` decides when the wrap-up comes, `endDay` what it asks. `packages/workflows`: nothing new; a one-meal wrap-up is the `meal_again` question that "Some of them" already asks. `packages/templates`: no new words. No migration.

## Why

An hour after dinner the cook gets "Did you make dinner?" with Yes and No. One hour later the day's wrap-up arrives: "Not answered today: lunch, dinner." with Made them all, Some of them, None of them. Two questions about the same dinner sit in the chat, in two vocabularies, and the wrap-up has quietly closed the first one — its Yes now answers "That's done already". Being asked twice in an hour feels like being policed, which is exactly what specs/242 didn't want.

The wrap-up also lands at the same hour as the 10 pm plan question, so the chat's busiest minute asks about yesterday's cooking and tomorrow's at once.

## Decisions

- **A question gets two hours before it's re-asked.** The wrap-up comes two hours after the day's last meal check, not one — still never past 23:59, still expiring unanswered at 6 am as now. With dinner's check at 9 pm, the wrap-up moves from 10 pm to 11 pm, clear of the plan question.
- **One unanswered meal is asked as itself.** A wrap-up over a single meal repeats that meal's own question — "Did you make dinner?" and its dishes, Yes and No — not "Not answered today: dinner." with three buttons that make no sense for one meal. It's the same question "Some of them" already asks, so answering it works the same way.
- **Two or more unanswered meals wrap up as now.** "Not answered today: lunch, dinner." with Made them all, Some of them, None of them.
- **Swept buttons still answer honestly.** The wrap-up closes the checks it gathers, and their old buttons keep saying "That's done already". The bot doesn't edit sent messages (ADR 0034: flows must work on WhatsApp later), so the fix is fewer collisions, not vanishing buttons.

## Acceptance criteria

API tests in `apps/api/test/`, with the fake messenger and a fixed clock, as the bot has no page. Lunch is at 1 pm (its check at 2 pm) and dinner at 8 pm (its check at 9 pm) throughout.

### 1. The wrap-up doesn't come an hour after the dinner check

- **Given** lunch's and dinner's checks both unanswered
- **When** the clock reaches 10 pm
- **Then** no wrap-up comes

### 2. Two unanswered meals wrap up at 11 pm

- **When** the clock reaches 11 pm
- **Then** "Not answered today: lunch, dinner." with Made them all, Some of them, None of them

### 3. One unanswered meal is asked as itself

- **Given** lunch answered Yes at 2 pm, and dinner's check unanswered
- **When** the clock reaches 11 pm
- **Then** "Did you make dinner?" and its dishes, with Yes and No — no "Not answered today"

### 4. Answering the re-asked meal counts

- **When** she presses Yes
- **Then** dinner counts as cooked, and its amounts come off the pantry, as a check's Yes does

## Words

None new. The one-meal wrap-up reuses "Did you make {meal}?" and the rest stays as it is.

## Tests that change

In `apps/api/test/checks.test.ts`: the test that expects "Not answered today: lunch." for a single meal now expects lunch's own question, and the tests that reach the wrap-up by advancing one hour past the last check now advance two. They change in the `test:` commit.

## Out of scope

- Editing dead buttons off sent messages.
- Letting a swept check's old Yes still count. The fresh question is at the bottom of the chat.
- Moving the checks themselves, or making their hour configurable.
