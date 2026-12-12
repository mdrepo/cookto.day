# #300: The bot calls the cook by name, not "she"

- **Issue:** #300
- **Approval:** a code owner saying "ok spec" on the PR that adds this file. Write no tests or code until then.
- **Where it lives:** `packages/templates`: the words in `en-commands.ts` and `en-tomorrow.ts`, and a check in its tests that no template calls a person he or she. `apps/api`: `command-days.ts` passes the cook's name to the seen line.

## Why

Four of the bot's messages to the planner call the cook "she". Not every cook is a woman, and a planner whose cook is Ramesh, reading "I've told her", stops trusting what the bot says. The bot already knows the cook's name, or says "the cook" when there isn't one, so it uses that.

## Acceptance criteria

These are API tests in `apps/api/test/` (the bot has no page), and one template test in `packages/templates/test/`.

### 1. /tomorrow says the cook saw the plan, by name

- **Given** the cook is Sunita, and she pressed "Got it" on tomorrow's plan
- **When** the planner sends /tomorrow
- **Then** the last line is "Sunita has seen it ✓" (it was "She's seen it ✓")

### 2. /tomorrow says the cook hasn't seen it yet, by name

- **Given** the cook is Sunita, and tomorrow's plan went to her but she hasn't pressed "Got it"
- **When** the planner sends /tomorrow
- **Then** the last line is "Sunita hasn't seen it yet."

### 3. /off says who was told

- **Given** the cook is Sunita
- **When** the planner sends /off and picks "Day after" (a Friday)
- **Then** they get "Got it." and "I've told Sunita: no cooking on Friday." (it was "Sunita is off on Friday. I've told her.")

### 4. "No cooking" asks to tell the cook, by name

- **Given** the cook has no name in the app
- **When** the planner presses "No cooking" at 10 pm
- **Then** the buttons are "Yes, tell the cook" and "Back" (it was "Yes, tell her"), and pressing "Yes, tell the cook" gives the cook the day off, as before

### 5. No message calls a person he or she

- **Given** every English template the bot sends
- **When** the template check reads them
- **Then** none says she, her, he, him or his

## Words

All in the bot's English templates. The bot speaks English until a native speaker reviews the other languages (ADR 0034), so there are no Hindi, Marathi or Arabic words to add.

- `cmd_seen`: "{Cook} has seen it ✓"
- `cmd_not_seen`: "{Cook} hasn't seen it yet."
- `off_done`: "Got it.\nI've told {cook}: no cooking on {day}."
- `no_cooking_ask`: the button "Yes, tell {cook}"

## Tests that change

Three existing tests quote the old words and change with this spec, in the `test:` commit:

- `apps/api/test/commands.test.ts`: "sent and seen" expects "Sunita has seen it ✓"; "/off" expects the new `off_done` lines.
- `apps/api/test/tomorrow.test.ts`: "no cooking" expects and presses "Yes, tell the cook".

## Out of scope

- Comments in the code that say "she" about the cook. They aren't sent to anyone; they can change on their own later.
- WhatsApp's 20-character limit on a button. A cook's name longer than 10 letters makes "Yes, tell {cook}" longer than that. Telegram has no such limit, and the bot is only on Telegram.
- The specs that quote the old words (#241, #270). They record what was decided then.
