# #303: add your own dishes and recipes, typed or told to the bot

- **Issue:** #303
- **Approval:** the owner saying "ok spec" on this PR ([ADR 0035](../docs/adr/0035-spec-first-in-one-pr.md)). It also approves the three things under "What this approves beyond code".
- **Where it lives:**
  - `packages/engine`: what makes a recipe complete, what's still missing, and its amounts for any number of people.
  - `packages/data`: the household's own dishes, a new synced collection `own-dishes`, read as one more pack (`own`), so the plan, the list and the bot treat them as any other dish.
  - `packages/usecases`: add, change and remove a dish; match its foods.
  - `apps/web`: the form, and "Tell us your recipe". `packages/ui`: a taller `Input`.
  - `apps/api/src/recipes/`: the AI reader, its check and its limits; the route; the chat. `packages/messenger`: voice notes. `packages/workflows` and `packages/templates`: the questions and their words.

## Why

A household can only plan the dishes our packs have. Its own smoothie, or a grandparent's dal, never reaches the plan or the shopping list. And the person who knows the recipe is often the one least likely to fill in a form: telling the bot should be enough.

## Decisions

**The dish**

- **A name, at least one ingredient and at least one meal** make a dish. Amounts, steps and a link are optional.
- **Amounts are for the number of people it's made for,** and the app works out the rest. Units: g, ml, pieces, and how people cook: cup, glass, tbsp, tsp. An ingredient with no amount shows none.
- **It's for everyone or for the children,** as our dishes are (#145).
- **Ingredients are matched to the foods we know** by the names people use (#148), so the fridge and the list work. A word that could be two foods uses the household's earlier answer, if there is one. Anything else is kept as typed: it goes on the list, but we can't say when it goes off.
- **It belongs to the household.** Every phone in it sees the dish; nobody else does.
- **It's planned like any other dish,** so it isn't picked two days running. A dish someone has every day is the next issue.

**Told to the bot**

- **Anyone in the household with a chat can add one,** planners and the cook.
- **A voice note is always a recipe.** Typed words and photos are one only after `/recipe`; a photo on its own is still a receipt (#277).
- **The bot asks only for what's missing, one question at a time:** the name, how many it's made for, which meals. Never more than these three. It doesn't ask about amounts.
- **Nothing is made up.** The AI is told to leave out what wasn't said, and the bot shows everything it understood before saving.
- **Nothing is saved until "Save".** "Change" takes the correction in words or by voice, and reads it with the recipe so far.
- **The dish keeps the name it was given,** in the language it was said in. Ingredients are matched in any language the packs know.
- **Voice notes up to 2 minutes.**

**On the website**

- **The form works offline and signed out.**
- **"Tell us your recipe" fills in the form,** and the person checks and saves it there. It needs the internet and an account. A phone keyboard's own microphone works in it; there's no record button yet.

**The AI**

- **Gemini, through our API only, as receipts are** ([ADR 0028](../docs/adr/0028-receipt-photos-ai.md)): the same model, key and spend cap, a fixed instruction, an answer forced into a shape, and our own check of every field.
- **Asked once per person in the chat, and once per phone on the website,** apart from receipts, because a voice is more personal than a bill.
- **Our server never stores the recording or the photo,** and never logs them or the words. While the bot asks, the run holds Telegram's reference and what was understood.
- **Its own limits:** 10 a household a day and 60 a month; a "Change" counts as one. The 20 a day per person and 2,000 a day for everyone are shared with receipts, so the worst day stays capped.
- **Off until the owner turns it on:** a new switch, `RECIPE_READING`. The form works without it.

**The cook**

- **The Recipes page can't show a household's own dish:** it opens without signing in, so it has only our packs. Instead, the bot sends the cook the recipe itself, after the plan: its ingredients for the people eating, then its steps.

## What this approves beyond code

1. **A new ADR, 0036,** extending 0028 from receipt photos to recipes: voice notes, typed words and photos of recipes, with the consent, limits and switch above.
2. **One design addition:** `Input` gets `lines`, a taller box for several lines of text, with the same look. A row in `DESIGN.md` says so. The form itself uses only parts that exist.
3. **The owner's steps before it's on,** in `docs/runbooks/recipes.md`: try real voice notes in English, Hindi, Marathi and a mix, one with kitchen noise, and a photo of a handwritten recipe; check the cost of each; then turn on `RECIPE_READING`. If the model reads voices badly, it stays off and the form ships alone.

## Acceptance criteria

Criteria 1 to 7 are e2e tests. Criteria 8 to 16 are the API's own tests, with Telegram and Gemini faked at their edges. Made-up recipes only.

### 1. a name and ingredients are enough

- **Given** My dishes, offline and signed out
- **When** they press "Add your own dish", type "Banana smoothie", add "banana" and "milk", tick Breakfast and press "Save"
- **Then** "Banana smoothie" is in My dishes, marked "Yours"
- **And** it's still there after a reload

### 2. it's planned and shopped for

- **Given** "Banana smoothie" for breakfast, banana in the fridge and no milk
- **When** they open its page and press "Add to my list"
- **Then** "Milk" is on the shopping list
- **And** "Banana smoothie" is among breakfast's ideas on Today

### 3. amounts follow the people eating

- **Given** a smoothie made for 2 with 1 banana and 300 ml of milk, and 4 people at home
- **When** they open its page
- **Then** it says 2 bananas and 600 ml of milk, and shows its steps

### 4. changing and removing it

- **Given** "Banana smoothie", planned for today's breakfast
- **When** they press "Edit", add "dates" and save
- **Then** its page lists dates
- **When** they press "Edit", then "Remove this dish"
- **Then** it's no longer in My dishes or among the ideas
- **And** today's plan still calls it "Banana smoothie"

### 5. something's missing

- **Given** the form with no name, no ingredient or no meal ticked
- **When** they press "Save"
- **Then** nothing is saved, and the form says which one is needed, beside it

### 6. tell us your recipe

- **Given** someone signed in, online
- **When** they open "Tell us your recipe", agree to it being read, write "banana smoothie for two, 1 banana, a glass of milk, 2 dates, blend it" and press "Fill it in"
- **Then** the form has the name, made for 2, the three ingredients with their amounts, and the step
- **And** nothing is saved until they press "Save"
- **And** signed out or offline, the box isn't offered and the form still works

### 7. the other phone has it

- **Given** two phones in one household
- **When** one adds "Banana smoothie"
- **Then** the other shows it in My dishes after its next sync

### 8. a voice note, agreed to once

- **Given** a planner who has never sent one
- **When** they send a voice note
- **Then** the bot says where it goes and asks: **[Read it] [Don't]**
- **And** after "Read it" it's read, and their next one isn't asked about
- **And** after "Don't" nothing goes to Google

### 9. it asks only for what's missing

- **Given** a recipe with its ingredients, but no number of people and no meal
- **When** it's read
- **Then** the bot asks "How many people does that make?", with 1, 2, 3 and 4; then "Which meal is it for?"
- **And** a recipe that says all three goes straight to criterion 10

### 10. check, then save

- **Given** everything needed is known
- **When** the bot shows the name, how many it's for, the meals, the ingredients with their amounts, and the steps, with **[Save] [Change] [Cancel]**
- **Then** "Save" adds it to the household, and the phones get it at their next sync
- **And** "Cancel" saves nothing
- **And** pressing "Save" twice adds it once

### 11. change it in words

- **Given** the recipe shown, with 1 banana
- **When** they press "Change" and say or type "two bananas, and no dates"
- **Then** the bot shows it again with 2 bananas and no dates
- **And** nothing is saved yet

### 12. typed, or a photo

- **Given** someone in the household
- **When** they send `/recipe`, then type a recipe or send a photo of one
- **Then** it's read as a recipe
- **And** a photo without `/recipe` is still read as a receipt
- **And** typed words without `/recipe` still get "I didn't catch that."

### 13. the cook gets the recipe

- **Given** tomorrow's breakfast is the household's own smoothie, for 2
- **When** the plan goes to the cook
- **Then** the bot also sends the smoothie's ingredients for 2 and its steps
- **And** a plan with only our dishes is sent as it is today

### 14. what stops a read

- **Given** a voice note over 2 minutes, one with no recipe in it, a household past its limit, or Google not answering
- **When** it's sent
- **Then** the bot says which, in plain words, and nothing is saved
- **And** a read Google fails isn't counted
- **And** with `RECIPE_READING` off, the bot says it can't read recipes right now, and nothing goes to Google

### 15. what the AI can and can't do

- **Given** an answer with a link, an email address, a phone number, more than 40 ingredients or more than 30 steps, or text that isn't the shape asked for
- **When** it comes back
- **Then** the whole answer is refused, the household's recipe reads end for the day, and the log names the sign, never the content

### 16. only this household's

- **Given** two households
- **When** one adds a dish
- **Then** the other's phones, plan and bot never show it
- **And** the website's route refuses anyone signed out, and any other site

## Words

English now. In the app, the Hindi, Marathi and Arabic are written too, and stay preview-only until a native speaker reviews them (ADR 0012). The bot is English only, as now (ADR 0034).

**App:** Add your own dish · Yours · Name · Made for · Ingredients · Amount · Add another · Steps, one on each line · Link to the recipe · Which meals? · For the children · Save · Edit · Remove this dish · Give it a name · Add at least one ingredient · Pick at least one meal · cup · glass · tbsp · tsp

**App, "Tell us your recipe":** Tell us your recipe · Write it as you'd say it. We'll fill in the form for you to check. · Your words go to Google's Gemini to be read. Google keeps them a short while only to check for abuse, and never trains on them. · Fill it in · We couldn't find a recipe in that. · You've reached today's limit. You can still fill in the form.

**Bot:**

- Menu: "Add a recipe"
- `/recipe`: "Tell me the dish." / "Type it, record it, or send a photo."
- Before the first: "Before I read it: your recipe goes to Google's Gemini." / "Google keeps it a short while only to check for abuse, and never trains on it." / "cookto.day keeps only the recipe." **[Read it] [Don't]**
- "What do you call it?"
- "How many people does that make?" **[1] [2] [3] [4]**
- "Which meal is it for?" **[Breakfast] [Lunch or dinner] [Snack] [Any meal]**
- "Got it: {dish}, for {n}." / "{ingredients}" / "{steps}" **[Save] [Change] [Cancel]**
- "What should I change?"
- "Saved. {dish} is in your dishes now."
- "Okay, not saved."
- "I couldn't hear a recipe in that." / "Tell me its name and what goes in it."
- "That's a long one. Keep it under 2 minutes."
- "That's all the recipes I can read today." / "You can still add it in the app."
- "I can't read recipes right now." / "You can still add it in the app."
- To the cook: "{dish}, for {n}:" / "{ingredients}" / "{steps}"

## Out of scope

- **Each person's usual,** and a dish that's the same every day or different every time: the next issue.
- **A record button on the website,** and sending a photo of a recipe there.
- **Changing one of our dishes** into the household's own version.
- **Reading a recipe from a link.** The link is kept to open, never fetched.
- **A photo of the household's own dish,** prep the night before, and extras like "add egg".
- **Sharing a dish with another household.**
