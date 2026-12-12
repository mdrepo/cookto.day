import type { ReaderResult } from "../ai/answer.js";

// What reads a receipt photo (ADR 0028). Gemini is one; another provider
// would be another file with the same shape.

export type { ReaderResult };

export type PhotoType = "image/jpeg" | "image/webp";

export interface Photo {
  bytes: Uint8Array;
  type: PhotoType;
}

export interface Reader {
  read(photo: Photo): Promise<ReaderResult>;
}
