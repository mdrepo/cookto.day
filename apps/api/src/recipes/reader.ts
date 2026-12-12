import type { Draft } from "@cookto/engine";
import type { ReaderResult } from "../ai/answer.js";
import type { Counters } from "../ai/counted.js";

// What reads a recipe someone told us (ADR 0036): typed words, a voice note
// or a photo, with the recipe so far when they're changing it.

export type Said =
  | { kind: "text"; text: string }
  | {
      kind: "file";
      type: "audio/ogg" | "image/jpeg" | "image/webp";
      bytes: Uint8Array;
    };

export interface Told {
  said: Said;
  /** What's known already: the answer is the whole recipe as it is now. */
  soFar?: Draft;
}

export interface RecipeReader {
  read(told: Told): Promise<ReaderResult>;
}

/** Recipe reading in the chat and on the website; no reader while it's off. */
export interface Recipes extends Counters {
  reader: RecipeReader | null;
}
