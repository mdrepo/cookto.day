# #305: Set up the kitchen in the Telegram chat, and end with tomorrow's menu

- **Issue:** #305
- **Approval:** a code owner saying "ok spec" on the PR that adds this file. Write no tests or code until then.
- **Where it lives:** `apps/api/src/messenger/webhook.ts`: Start asks the first question; a new `apps/api/src/setup/` turns each answer into the household's records. `packages/workflows`: the questions after the first. `packages/templates/src/en-start.ts`: their words. `packages/usecases` and `packages/engine`: no new rules; people, meals and cuisines are saved as the app saves them. `apps/web`: `features/telegram/useTelegramOpen.ts` opens the people page the bot links to. `db/migrations/0013`: an account made from the chat, and the cook's link lasting a day ([ADR 0032](../docs/adr/0032-sql-migrations.md)).

## Why

Most of a family's day with us happens in Telegram, and it's now the main way to use cookto.day; the website is the backup. But Start still opens the website's setup inside the chat ([#260](260-start-in-telegram.md)). For two adults, a child and a cook that's about 11 taps, and it ends with a promise: the first menu comes at 10 pm. Someone who joins in the morning sees nothing useful all day.

Setup should be a short chat that ends with tomorrow's menu.

## Decisions

- **Start asks the first question.** It replaces "Set up your kitchen" and its page. Nothing is saved until they answer it, as now.
- **The first answer starts the household.** It makes the account, the household with its time zone and currency, and one adult. Someone who stops halfway and presses Start again gets the question they hadn't answered.
- **Where they live sets the clock.** A chat can't see the phone's time zone, and the 10 pm question needs one: India is Asia/Kolkata, Singapore is Asia/Singapore. The UAE isn't offered until the app offers it.
- **Meals start small.** An adult has lunch and dinner, as in the app. A child has breakfast, lunch and dinner; the app's setup gives a child all five. The app changes them later.
- **Cuisines one at a time, not ticks.** "Anything else?" offers the ones left, until "That's all". It needs no message to be edited, so it works on WhatsApp later ([ADR 0034](../docs/adr/0034-workflows-and-templates.md)). Cuisines that are coming soon aren't shown.
- **Other families use one page.** "Something else" gives a button that opens "Who's at the table?" over the chat, and "Done" to carry on.
- **Setup ends with tomorrow's menu.** It's the same question the bot asks at 10 pm, asked now, so it isn't asked again that night. Unanswered, it stands at 11 pm as it does today.
- **The cook gets an approved menu on joining.** If tomorrow was approved before they pressed Start, it comes right after "Connected." and the planner hears it was sent.
- **The cook's link lasts 24 hours, on the website too.** It lasts 10 minutes now, so a cook who opens it after work gets "That code didn't work." It still works only once.
- **The website's setup doesn't change** for someone who starts there.

## Acceptance criteria

Criteria 1 to 8 are API tests in `apps/api/test/`, with the fake messenger and a fixed clock, as the bot has no page. Criterion 9 is an e2e test in `apps/web/e2e/`.

### 1. Start asks where the kitchen is

- **Given** someone new to the bot
- **When** they press Start, or write anything first
- **Then** they get the hello, the line about what's kept, and "Where's your kitchen?" with "India" and "Singapore"
- **And** no account or household is made yet

### 2. The first answer starts the household

- **When** they press "India"
- **Then** they have a household that counts in rupees, on India's time, with one adult who eats lunch and dinner
- **And** they get "Who's at the table?"
- **When** they press "India" again
- **Then** there's still one household, and they get "Already done, you're one step ahead of me."

### 3. Who's at the table

- **When** they press "2 adults, 1 child"
- **Then** the household has two adults who eat lunch and dinner, and a child who eats breakfast, lunch and dinner
- **And** they get "What do you cook?"

### 4. A family the buttons don't fit

- **When** they press "Something else"
- **Then** they get a button that opens the people page, and "Done"
- **Given** they added a toddler on that page
- **When** they press "Done"
- **Then** the toddler is in the household, and they get "What do you cook?"

### 5. What they cook

- **When** they press "North Indian"
- **Then** they get "Anything else?" with the cuisines left, and "That's all"
- **When** they press "Maharashtrian", then "That's all"
- **Then** the household cooks those two, and they get "Who cooks?"

### 6. I cook: tomorrow's menu, straight away

- **Given** it's 11 am on Sunday
- **When** they press "I cook"
- **Then** they get "Your kitchen is ready.", Monday's menu, and "Does this look right?" with the buttons the 10 pm question has
- **When** it's 10 pm that day
- **Then** the bot doesn't ask about Monday again

### 7. Someone else cooks: the link, then the menu

- **When** they press "Someone else"
- **Then** they get "Send the link", which opens Telegram's list of chats with the cook's link in it, and then tomorrow's menu as in 6
- **Given** they approved the menu
- **When** the cook presses Start from that link 5 hours later
- **Then** the cook gets "Connected." and its lines, then tomorrow's plan with "Got it"
- **And** the planner gets "Sent to Sunita."
- **Given** instead they haven't approved it yet
- **Then** the cook gets the plan when they do

### 8. Stopping halfway

- **Given** they answered who's at the table, and left
- **When** they press Start again
- **Then** they get "What do you cook?", and what they answered before is kept
- **Given** setup is finished
- **When** they press Start
- **Then** they get "Welcome back", as now

### 9. The people page, from the chat

- **Given** a household started in the chat, with one adult
- **When** its planner opens the page behind "Open the page" inside Telegram
- **Then** they see "Who's at the table?" with that adult, and no other step of setup
- **When** they add a toddler
- **Then** the household has the toddler

## Words

The bot's, in English until a native speaker reviews the other languages ([ADR 0012](../docs/adr/0012-localisation.md), [0031](../docs/adr/0031-messenger.md)). Each sentence is a message of its own ([#270](270-the-bot-talks-like-a-person.md)).

- "Hello! I'm here so nobody has to ask "what's for dinner?" again." (as now)
- "Once you answer, I keep your Telegram name, your kitchen, and this chat for 90 days."
- "Where's your kitchen?": "India", "Singapore"
- "Who's at the table?": "Just me", "2 adults", "2 adults, 1 child", "2 adults, 2 children", "Something else"
- "Add everyone on this page, then come back and press Done.": "Open the page", "Done"
- "What do you cook?": "North Indian", "Maharashtrian", "Our kitchen"
- "Anything else?": the ones left, and "That's all"
- "Who cooks?": "I cook", "Someone else"
- "Send this to your cook.", "It works once, for the next 24 hours.": "Send the link"
- "Your kitchen is ready." (as now), then tomorrow's menu

"Setting up takes a minute." and "Set up your kitchen" go. The app needs no new words: the people page has its own.

## Tests that change

In `apps/api/test/`, the tests that expect the old welcome and its button: `start-in-telegram`, `first-hi`, `telegram-app`, `warm-voice`, `messenger-send`, `commands` and `fixed-replies`, wherever they quote it. Tests that expect an invite to end after 10 minutes now expect 24 hours. They change in the `test:` commit.

## For the owner, before merging

Run migration 0013 with `db/scripts/migrate.sh up` ([the database runbook](../docs/runbooks/database.md)). Until it has run, Start has to keep opening the page as it does today, so the order can't break the bot.

## How we'll know it works

A new household sees its first menu within 2 minutes of pressing Start, and sends a plan to the cook on 4 of its first 7 days. Nothing measures this yet; with the first families, we ask and look.

## Out of scope

- "Never this one" on a dish, and choosing single dishes from a list.
- Understanding typed answers. The buttons are the answers; AI for messages comes with its own decision record.
- A clearer name for "Our kitchen", which a new family won't understand. It's on the website too, so it's a change of its own.
- Asking for names, meal times or days off. The app has them.
- A second planner, and WhatsApp.
