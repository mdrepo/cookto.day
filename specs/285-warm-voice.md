# #285: The app and the bot sound like a cheerful helper, not a form

- **Issue:** #285
- **Approval:** the owner approved this change in chat on 11 Dec 2026 and asked for the spec, tests and code in one PR; merging that PR is the approval.
- **Where it lives:**
  - `apps/web/src/i18n/en.ts`, `en-schedule.ts`, `en-receipt.ts`: the app's English words.
  - `packages/templates/src/`: the bot's English words.
  - `apps/api/src/messenger/command-days.ts`: `/tomorrow`'s "seen" line gets the cook's name.
  - `DESIGN.md`: "Plain words" becomes "Warm, plain words", with the voice rules below.

## Why

The owner, on 11 Dec 2026: cookto.day should feel witty and fun, made for families, with the feel of an enthusiastic assistant, and no emoji. Today every line is correct but reads like a form ("Your kitchen is empty", "Thanks.", "Nothing to buy."). The bot also calls the cook "she" and "her", though a cook can be anyone.

## Decisions

### The voice

1. **A cheerful helper who has done the thinking.** Pleased to have sorted dinner, never pleased with itself. One light touch per message at most, at its end.
2. **Light touches go where things went well:** the welcome, setup, an empty list, a day off. Never in an error, a limit or a privacy line: those stay plain and kind, and say what to do next.
3. **The cook gets the plainest words.** The cook may read English as a second language, and their messages are instructions.
4. **Food, family and home are the jokes.** Nothing about diets, bodies or who in the family does the work.
5. **No emoji.** One "!" in a greeting at most. The tick ✓ stays: it's a mark, not an emoji.
6. **The cook by name.** Never "she" or "her": the cook's name, or "the cook" until we know it.

Hindi, Marathi and Arabic keep their words for now: a native speaker rewrites them to these rules, in their own language's light touches, not word for word (ADR 0012).

## Acceptance criteria

### 1. Setup greets a family

- **Given** a new phone
- **When** they go through setup
- **Then** step 1 asks "First, where's your kitchen?" under "It sets your currency." (#296's line, approved after this spec was written, stays); step 2 asks "Who's at the table?" under "Tick the meals each person eats at home, and we'll plan exactly those."; with nobody left it says "Add at least one hungry person."; "What do you cook?" says "Tick what your family loves to eat. You can change your mind later." and, with nothing ticked, "Pick at least one, so we have something to suggest."; "Who cooks?" says "Every kitchen has a planner and a cook. Who's holding this phone? You can change this in Settings.", with "This phone shows today's dishes and how to make them" and "This phone decides tomorrow's menu"; the last step is "Your kitchen is ready", says "We'll plan … Leave the thinking to us.", and its button is "Let's see what's cooking".

### 2. Empty pages invite, not report

- **Given** a kitchen with nothing in it
- **When** they open Today, the fridge, My dishes and the shopping list
- **Then** Today says "Your fridge is feeling a little lonely" and "Tell us what you cook and what you've got, and the ideas start rolling in."; setting up says "Three quick steps, then dinner ideas are on us."; the fridge says "Add today's shopping, and we'll find dishes that use it before it wilts."; My dishes says "Pick a cuisine and its dishes move in here."; the empty shopping list says "Nothing to buy. The shelves are happy."; the sample kitchen says "Pretend food, so you can poke around. Nobody has to eat it."

### 3. Dishes say it like a friend

- **Given** dishes they can cook and dishes a few things short
- **When** they look at My dishes and a dish
- **Then** the groups are "Ready to cook" and "Just a few things short", and a dish with everything says "You have everything".

### 4. The cook's Telegram, warmly

- **Given** they connect the cook's Telegram
- **When** they wait, send the plan, or a send fails
- **Then** they see "Waiting for the cook to say hello", "We'll check tomorrow's menu with you at 10 pm.", and on a failed send "That didn't send. Give it another go."

### 5. Errors stay plain and kind

- **Given** a save fails
- **Then** it says "That didn't save. Give it another go."

### 6. The bot's hello and setup

- **Given** a new planner presses Start
- **Then** the bot says "Hello! I'm here so nobody has to ask "what's for dinner?" again. Setting up takes a minute."; once set up, "Your kitchen is ready." then "Every night at 10, I'll bring you tomorrow's menu to check."; pressing Start again, "Welcome back, your kitchen's just where you left it."; a code that didn't work, "That code didn't work. Ask the app for a fresh one."; signed in, "You're signed in. Head back to the app."; joining, "You're in, welcome to the family kitchen. Sign in on your phone to see the plan."

### 7. The bot's replies

- **Given** the planner talks to the bot
- **Then** a stray message gets "I didn't catch that. Type / to see what I can do."; an unknown command gets "That one's new to me." then "Type / to see everything I can do."; a tap on a finished question, "Already done, you're one step ahead of me."; an empty list, "Nothing to buy. The fridge is winning."; no cooking when the planner cooks, "Got it." then "The kitchen's closed tomorrow."; "Add a receipt", "Send me a photo of the bill." then "Crumpled is fine."; Undo on a receipt, "Undone, as if it never happened."

### 8. The bot names the cook

- **Given** a cook called Sunita
- **When** the planner says no cooking, sets her day off, or asks /tomorrow after the plan went
- **Then** the button is "Yes, tell Sunita", the bot says "I've let Sunita know.", and "Sunita has seen it ✓" or "Sunita hasn't seen it yet."

## Words

Every line above is English. Hindi, Marathi and Arabic keep their current words until a native speaker rewrites them; the bot is English only (ADR 0031).

## Out of scope

Dish photos on Today, illustrations, the cook's own messages beyond their name, and the other languages' rewrites.
