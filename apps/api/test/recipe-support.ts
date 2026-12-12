import type { ReaderResult } from "../src/receipts/reader.js";
import type { Told } from "../src/recipes/reader.js";
import {
  answer,
  receiptChat,
  type ReceiptChat,
} from "./receipt-chat-support.js";
import type { EveningOptions } from "./tomorrow-support.js";

// specs/303-own-recipes.md: Mayur plans and Sunita cooks, as in the receipts'
// tests, with Our kitchen loaded too, which knows banana and milk. The reader
// is faked at the AI's edge and the limits run for real. Made-up recipes.

/** The AI's answer for a recipe that says everything. */
export const SMOOTHIE = {
  name: "Banana smoothie",
  serves: 2,
  meals: ["breakfast"],
  ingredients: ["banana|1|pieces", "milk|1|glass", "dates|2|pieces"],
  steps: ["Blend it."],
};

/** The bot's words for it, before anything is saved. */
export const SHOWN = [
  "Got it: Banana smoothie, for 2.",
  "For breakfast.",
  "Banana (1), milk (1 glass), dates (2).",
  "Blend it.",
];

/** An Ogg file, as Telegram's voice notes are. */
export function ogg(size = 2_000): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(size);
  bytes.set(new TextEncoder().encode("OggS"));
  return bytes;
}

export interface RecipeChat extends ReceiptChat {
  /** What the recipe reader answers next, and all it was told. */
  recipes: { next: ReaderResult; told: Told[] };
  /** Sends a voice note of so many seconds. */
  voice: (chat: string, seconds?: number) => Promise<void>;
  /** Sends typed words. */
  type: (chat: string, text: string) => Promise<void>;
}

export async function recipeChat(
  more: EveningOptions = {},
): Promise<RecipeChat> {
  const r = await receiptChat({
    ...more,
    settings: {
      kitchen: {
        cuisines: ["north-indian", "our-kitchen"],
        skip: [],
        sample: null,
      },
      ...more.settings,
    },
  });
  const recipes = { next: answer(SMOOTHIE), told: [] as Told[] };
  r.e.h.deps.recipes = {
    reader: {
      read: (told) => {
        recipes.told.push(told);
        return Promise.resolve(recipes.next);
      },
    },
    usage: r.counts.usage,
    strikes: r.counts.strikes,
  };
  let n = 0;
  return {
    ...r,
    recipes,
    voice: async (chat, seconds = 20) => {
      const ref = `voice-${String(++n)}`;
      r.e.h.channel.files.set(ref, ogg());
      await r.e.say(chat, { kind: "voice", ref, seconds });
    },
    type: (chat, text) => r.e.say(chat, { kind: "text", text }),
  };
}

/** A voice note sent and agreed to: the next ones aren't asked about. */
export async function agreedToRecipes(r: RecipeChat, chat: string) {
  await r.voice(chat);
  await r.tap(chat, "Read it");
  await r.tap(chat, "Cancel");
  r.e.to(chat);
  r.recipes.told.length = 0;
}
