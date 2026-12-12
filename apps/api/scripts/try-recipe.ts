import { readFileSync } from "node:fs";
import { MAX_PHOTO_BYTES } from "../src/receipts/photo.js";
import { recipeFile } from "../src/recipes/file.js";
import { geminiRecipes } from "../src/recipes/gemini.js";
import { checkRecipe, recipeSign } from "../src/recipes/recipe.js";

// docs/runbooks/recipes.md, step 1: read one voice note or photo exactly as
// the API does (the same instruction, shape, limits and checks) and print the
// recipe, so a model is checked before it's switched on. Run by a person with
// the key; never by a test (ADR 0036).

const USAGE =
  "Usage: GEMINI_API_KEY=... bun apps/api/scripts/try-recipe.ts <note.ogg|photo.jpg|photo.webp> <model>";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const [path, model] = process.argv.slice(2);
const key = process.env["GEMINI_API_KEY"];
if (!path || !model || !key) fail(USAGE);

const bytes = new Uint8Array(readFileSync(path));
if (bytes.length > MAX_PHOTO_BYTES) fail(`${path} is over 1.5 MB.`);
const said = recipeFile(bytes);
if (said === null) fail(`${path} isn't an Ogg voice note, a JPEG or a WebP.`);

const started = Date.now();
const read = await geminiRecipes({ key, model }).read({ said });
const seconds = ((Date.now() - started) / 1000).toFixed(1);
if (!read.ok) fail(`${model}: ${read.reason}, after ${seconds} s`);

console.log(
  `${model}: ${seconds} s, ${read.tokensIn} tokens in, ${read.tokensOut} out`,
);
const sign = recipeSign(read.output);
if (sign !== undefined) fail(`Refused as no honest recipe: ${sign} (ADR 0036)`);
const recipe = checkRecipe(read.output);
console.log(`Name: ${recipe.name ?? "(not said)"}`);
console.log(`Made for: ${recipe.serves ?? "(not said)"}`);
console.log(`Meals: ${recipe.meals?.join(", ") || "(not said)"}`);
for (const { name, amount, unit } of recipe.ingredients)
  console.log(
    `  ${name}: ${amount === undefined ? "(no amount said)" : `${amount} ${unit ?? ""}`}`,
  );
for (const [i, step] of (recipe.steps ?? []).entries())
  console.log(`  ${i + 1}. ${step}`);
