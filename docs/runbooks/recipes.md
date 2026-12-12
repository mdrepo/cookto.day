# Runbook: recipes told to the bot

How to check, turn on and stop the AI that reads recipes ([ADR 0036](../adr/0036-recipes-ai.md), [spec #303](../../specs/303-own-recipes.md)). A code owner does these steps; an agent never holds the key.

It uses the Google project, the key and the spend cap that receipt photos have. If those aren't set up yet, do steps 1 and 2 of [receipt-photos.md](receipt-photos.md) first.

## 1. Try real recipes

Do this before turning it on, and before changing `RECEIPT_MODEL`.

Record a few voice notes to yourself in Telegram and save each one to the laptop (in Telegram Desktop: right-click the note, **Save as**; it's an `.ogg` file). Photos must be JPEG or WebP, at most 1.5 MB. Then, for each:

```sh
GEMINI_API_KEY=... bun apps/api/scripts/try-recipe.ts path/to/note.ogg gemini-2.5-flash-lite
```

It reads the file exactly as the API does (same instruction, shape, limits and checks) and prints the recipe, the time it took and the tokens used.

Try at least these six:

| What | What to look for |
|---|---|
| A recipe in English | Every ingredient, with the amounts you said |
| One in Hindi | The dish's name and the ingredients in the words you used |
| One in Marathi | The same |
| One mixing languages, as you'd really say it | The same |
| One with the kitchen on: a fan, a pressure cooker, someone talking | Nothing added that you didn't say |
| A photo of a handwritten recipe | Amounts read right |

**In one of them, leave out an amount and how many it's for.** Both must come back missing. If the model fills them in, don't turn it on.

Note the tokens of the longest one: ADR 0036 guesses about 3,800 in for 2 minutes. **Never commit the recordings or photos.**

If it hears badly, leave it off. The form works without it, and people can still type.

## 2. Turn it on

In a PR, set `"RECIPE_READING": "on"` in `apps/web/wrangler.jsonc`; merging it deploys it. Then send the bot one voice note, press **Read it**, and **Cancel**.

## Stop it now

In the Cloudflare dashboard, **Workers & Pages → cookto-day → Settings → Variables and Secrets**, set `RECIPE_READING` to `off`. It takes effect at once; receipts carry on. The next deploy puts back what `wrangler.jsonc` says, so set it to `off` there too, in a PR.

To stop receipts as well, delete the `GEMINI_API_KEY` secret, as [receipt-photos.md](receipt-photos.md) says.

## Limits

Per household 10 a day and 60 a month. Per person in the chat, or per network address on the website, 20 a day, and everyone 2,000 a day (UTC), both shared with receipts. They live in `apps/api/src/usage/limits.ts`; changing them is a PR, with the reason.
