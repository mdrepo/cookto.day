import { type Draft, recipeNeeds } from "@cookto/engine";
import { logged } from "../ai/counted.js";
import { iso, type MessengerDeps } from "../messenger/deps.js";
import { type InChat, say, word } from "../receipts/chat.js";
import { MAX_PHOTO_BYTES } from "../receipts/photo.js";
import { finish } from "../workflows/engine.js";
import { runId, startRun } from "../workflows/tomorrow.js";
import { readRecipeCounted } from "./counted.js";
import { recipeFile } from "./file.js";
import type { Said } from "./reader.js";
import { ingredientWords, mealWords, stepWords } from "./words.js";

// A recipe told in the chat (specs/303): a voice note, or after /recipe
// typed words or a photo. Agreed to once per person, read within the app's
// limits (the Telegram account in the network address's place), and then
// what's missing is asked, or all of it shown with Save. The recording and
// the photo are held in memory only; a run keeps Telegram's reference, and
// what was understood.

/** What a person told us, as the messenger has it. */
export type Heard =
  | { kind: "text"; text: string }
  | { kind: "photo"; ref: string }
  | { kind: "voice"; ref: string; seconds: number };

export interface Telling {
  heard: Heard;
  /** The recipe it changes, or answers a question about. */
  soFar?: Draft;
}

const MAX_SECONDS = 120;
/** How long a question waits for words before it lets them be. */
const WAIT_MS = 30 * 60_000;

/** That a member agreed to send recipes to Google: once, apart from receipts. */
export const recipesAgreedRun = (member: string) =>
  runId(`${member}:recipes-agreed`);

/** The questions that take a person's next words, photo or voice note. */
const WAITING = [
  "recipe_tell",
  "recipe_name",
  "recipe_serves",
  "recipe_meals",
  "recipe_change",
];

/** A question that waits for words: the only one about a recipe that does. */
async function ask(c: InChat, workflow: string, recipe?: Draft) {
  for (const run of (await c.d.workflows?.runs.open(c.member)) ?? [])
    if (WAITING.includes(run.workflow) && run.id !== c.seed)
      await finish(c.d, run.id);
  await startRun(
    c.d,
    c.household,
    runId(`${c.seed}:${workflow}`),
    { workflow, audience: c.member, about: recipe ? { recipe } : {} },
    iso(c.d.now() + WAIT_MS),
  );
}

/** "What should I change?", with the recipe as it is. */
export const askChange = (c: InChat, recipe: Draft) =>
  ask(c, "recipe_change", recipe);

/** What's missing, asked, one thing at a time; or all of it, shown. */
export async function nextOf(c: InChat, recipe: Draft): Promise<string> {
  const [missing] = recipeNeeds(recipe);
  const { name, serves = 1, meals = [], ingredients = [], steps = [] } = recipe;
  if (missing === "ingredients") return stop(c, "recipe_none");
  if (missing) {
    await ask(c, `recipe_${missing}`, recipe);
    return `recipe-${missing}`;
  }
  const words = (id: string, slots = {}) => word(c.d, id, slots);
  await startRun(c.d, c.household, runId(`${c.seed}:recipe_shown`), {
    workflow: "recipe_shown",
    audience: c.member,
    about: {
      recipe,
      dish: name,
      n: serves,
      meals: mealWords(meals, words),
      ingredients: ingredientWords(ingredients, 1, words),
      steps: stepWords(steps),
    },
  });
  return "recipe-shown";
}

/** Why it stopped; a recipe already begun goes on from where it was. */
async function stop(c: InChat, id: string, soFar?: Draft): Promise<string> {
  await say(c, "stopped", word(c.d, id));
  if (soFar) await nextOf(c, soFar);
  return id.replaceAll("_", "-");
}

/** /recipe: the next thing they send is the recipe. */
export async function tellRecipe(c: InChat): Promise<void> {
  if (c.d.recipes?.reader) await ask(c, "recipe_tell");
  else await stop(c, "recipe_off");
}

/** The words, or the file itself; null when it can't be fetched or read. */
async function saidOf(d: MessengerDeps, heard: Heard): Promise<Said | null> {
  if (heard.kind === "text") return { kind: "text", text: heard.text };
  const bytes = await d.messenger.channel.file?.(heard.ref, MAX_PHOTO_BYTES);
  return bytes ? recipeFile(bytes) : null;
}

/** A recipe read again keeps what the answer left out. */
const merged = (soFar: Draft | undefined, read: Draft): Draft => ({
  ...soFar,
  ...read,
  meals: read.meals?.length ? read.meals : (soFar?.meals ?? []),
});

/** Read, once they've agreed; its log line has counts and codes only. */
export async function readTold(c: InChat, t: Telling): Promise<string> {
  const { d } = c;
  const started = d.now();
  const route = "recipes/telegram";
  const said = await saidOf(d, t.heard);
  const { reader, usage, strikes } = d.recipes ?? {};
  if (!reader || !usage || !strikes || !said) {
    const error = reader ? "file" : "off";
    d.log({ route, status: 503, error, ms: d.now() - started });
    return stop(c, "recipe_off", t.soFar);
  }
  const read = await readRecipeCounted(
    { reader, usage, strikes },
    { household: c.household, address: `telegram:${c.member}` },
    { said, ...(t.soFar && { soFar: t.soFar }) },
  );
  d.log({
    route,
    status: read.ok ? 200 : read.status,
    ms: d.now() - started,
    ...logged(read),
  });
  if (read.ok) return nextOf(c, merged(t.soFar, read.value));
  if (read.status === 502) return stop(c, "recipe_off", t.soFar);
  if (read.status === 422 && read.error === "not-a-recipe")
    return stop(c, "recipe_none", t.soFar);
  // A limit, or an answer refused whole, which ends the day's reads too.
  return stop(c, "recipe_limit", t.soFar);
}

/** What they told us: too long or off is said first, then agreed to, then read. */
export async function told(c: InChat, t: Telling): Promise<string> {
  if (t.heard.kind === "voice" && t.heard.seconds > MAX_SECONDS)
    return stop(c, "recipe_too_long", t.soFar);
  if (!c.d.recipes?.reader) return stop(c, "recipe_off", t.soFar);
  if (await c.d.workflows?.runs.get(recipesAgreedRun(c.member)))
    return readTold(c, t);
  await startRun(c.d, c.household, runId(`${c.seed}:recipe-ask`), {
    workflow: "recipe_ask",
    audience: c.member,
    about: { ...t },
  });
  return "recipe-ask";
}
