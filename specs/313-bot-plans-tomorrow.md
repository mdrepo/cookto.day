# #313: The bot plans tomorrow itself when nobody opened the app

- **Issue:** #313
- **Approval:** a code owner saying "ok spec" on the PR that adds this file. Write no tests or code until then.
- **Where it lives:** `apps/api/src/household/`: a plan keeper beside `settings-write.ts` that runs `mealIdeas` from `@cookto/usecases` on the household's records and keeps the picks the way the app's `keepTomorrow` does — the same `plans` records, so sync, Change, the cook's copy and the checks all work unchanged. `apps/api/src/workflows/tomorrow.ts`: `askTomorrow` plans before giving up. `packages/engine` and `packages/usecases`: **no new rules** — the bot runs the same use case the phone runs.

## Why

The 10 pm menu only comes if a planner opened the app after 4 pm that day, because only the phone plans tomorrow and the bot just reads what it wrote. A family that lives in Telegram — the main way to use cookto.day — gets quiet evenings, no plan for the cook, and no checks the next day, all for not doing homework in an app they were promised they wouldn't need.

## Decisions

- **The bot plans with the app's own rules.** When it's time to ask and nothing is planned for tomorrow, the server runs `mealIdeas` with the household's records (dishes, pantry, people, what was cooked, who's out) and keeps each meal's top pick as the records `keepTomorrow` writes. Then the question goes out as it always has. One planner, two places to run it.
- **The 4 pm rule stays.** The app plans tomorrow only from 4 pm, so tonight's prep can start; the bot keeps the same clock. A `/tomorrow` before 4 pm still answers "Tomorrow isn't planned yet." After 4 pm it asks the question, menu included. (#305's "menu at the end of setup", any hour, builds on this in its own PR.)
- **Nothing to cook, still quiet.** No dishes picked, or nobody cooks tomorrow: no menu is invented and no message comes, as now.
- **A partly planned day stays theirs.** If any meal is already planned for tomorrow, the bot asks about the plan as it stands, as now. Filling the gaps is a change of its own.
- **The records are the household's.** Written as the app writes them, so "newest wins" sync applies and the phone shows the same plan in the morning.

## Acceptance criteria

API tests in `apps/api/test/`, with the fake messenger and a fixed clock, as the bot has no page.

### 1. The quiet evening ends

- **Given** a household with dishes and people, where nobody opened the app today — no plans for tomorrow
- **When** 10 pm comes
- **Then** the planners get the question they'd get had the app planned: the hello, a line per meal, and its usual buttons
- **And** a household with no dishes picked still hears nothing

### 2. The menu follows the kitchen's rules

- **Given** Dal tadka was cooked today
- **When** the bot plans tomorrow
- **Then** tomorrow's menu doesn't repeat Dal tadka

### 3. /tomorrow after 4 pm plans too

- **Given** nothing planned for tomorrow, at 6 pm
- **When** a planner sends `/tomorrow`
- **Then** they get tomorrow's question with the menu, not "Tomorrow isn't planned yet."

### 4. What the bot planned is what everyone gets

- **Given** the 10 pm question came from the bot's own plan
- **When** the planner sends `/tomorrow` again, and then presses "Send it"
- **Then** `/tomorrow` showed that same menu, and the cook gets it with "Got it", as any plan

## Words

None new. The question, its buttons and the plan's lines stay exactly as they are.

## Tests that change

In `apps/api/test/`, in the `test:` commit:

- `tomorrow.test.ts` "no plan for tomorrow: no message" — the message now comes; the test becomes the no-dishes case or moves before 4 pm.
- `commands.test.ts` "nothing planned: says so, with the app" — moves from 6 pm to before 4 pm, where its words still hold.

## Out of scope

- Planning before 4 pm. #305 extends this for "setup ends with tomorrow's menu".
- Filling the unplanned meals of a partly planned day.
- The child's dishes: the planner picks those, as in the app.
- Any change to the question's words, buttons or timing.
