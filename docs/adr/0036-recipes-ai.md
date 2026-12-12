# 0036. Read recipes people tell us with the same Gemini, behind the same five layers

- **Status:** Accepted
- **Date:** 2026-12-13
- **Deciders:** Mayur

## Context

A household can add its own dishes ([spec #303](../../specs/303-own-recipes.md)). The person who knows the recipe is often the one least likely to fill in a form, so the bot takes a voice note, typed words or a photo of one, and the website takes typed words.

[0028](0028-receipt-photos-ai.md) lets one thing reach the AI: a receipt photo. "Nothing the phone sends but the photo reaches the AI." A recipe needs a person's own words, and their voice, which is more personal than a bill.

## Decision

**0028 is extended to recipes: voice notes, typed words and photos of recipes.** The same provider, model (`RECEIPT_MODEL`), billed project, key and spend cap. Everything in 0028 stands for receipts.

**The same five layers, with these differences:**

1. **Switch.** `RECIPE_READING`, apart from receipts', and off by default. Deleting the Gemini key stops both.
2. **Who.** A signed-in household from `https://cookto.day` (`POST /api/recipes/read`), or a member of a household in its own chat with the bot.
3. **What.** On the website, up to 4,000 characters. In the chat, the same words, a JPEG or WebP photo, or an Ogg voice note of up to 2 minutes: files judged by their first bytes, at most 1.5 MB.
4. **How many.** Per household, 10 a day and 60 a month, counted apart from its receipts; a correction is a read of its own. The 20 a day per network address (in the chat, per person) and the 2,000 a day for everyone are **shared with receipts**, so the number of calls in the worst day doesn't grow.
5. **The AI call.** Our fixed instruction, what the person said, and the recipe so far when they're changing one. The answer is forced into a shape: a name, a number of people, meals from a fixed list, rows of ingredients, and steps. At most 4,096 output tokens, as Hindi and Marathi take more for the same words.

**Nothing is made up, and nothing is saved until a person says so.** The instruction says to leave out what wasn't said; the bot then asks for it, and shows everything it understood before "Save". The website fills in the form, and the person saves it.

**We check the answer ourselves.** Units come from our list, amounts and lengths are capped, and what doesn't fit is left out. An answer with a link, an email address or a long number, more than 40 ingredients or 30 steps, a step over 500 characters, or another shape is refused whole; it ends the household's recipe reads for the day, and the log names the sign, never the content.

**Asked first, apart from receipts.** Once per person in the chat, and once per phone on the website: where it goes, that Google keeps it a short while only to check for abuse and never trains on it, and that we keep only the recipe.

**Nothing kept but the recipe.** The recording and the photo are held in memory while they're read, never stored or logged. A question waiting for an answer keeps Telegram's reference to the file, or the typed words, and the recipe so far. The chat's own messages are kept for 90 days, as they were ([0031](0031-messenger.md)).

## Alternatives

- **Turn speech into words first, then read the words:** two calls and two bills, and the second can't hear what the first got wrong.
- **The phone's own speech recognition:** in many browsers it sends the sound to the browser's maker, outside our API and our words about it.
- **One limit for receipts and recipes together:** three reads a day are gone after one recipe and two corrections.
- **Letting the AI fill in usual amounts:** a made-up amount looks like the family's own, and ends up on the shopping list.

## Consequences

- Google briefly hears people's voices. They're told first, and choose each for themselves.
- **The cost, estimated from Google's prices and not yet measured:** a 2-minute voice note is about 3,800 tokens in, about $0.001, and its answer far less. An answer run up to the cap costs about $0.002 more. With every limit reached that way, about $6 a day, so Google's $10 cap stops it in two days. [The runbook](../runbooks/recipes.md) measures it before the switch goes on.
- We don't know yet how well the model hears Hindi, Marathi or a mix over kitchen noise. If it hears badly, the switch stays off, and the form works without it.
- Revisit the limits when real families hit them.
