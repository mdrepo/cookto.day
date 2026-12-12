import { photoType } from "../receipts/photo.js";
import type { Said } from "./reader.js";

/** "OggS", as every Ogg file starts: what Telegram's voice notes are. */
const OGG = [0x4f, 0x67, 0x67, 0x53];

/**
 * A voice note or a photo, judged by its first bytes, never by what it was
 * sent as (ADR 0036); null for anything else.
 */
export function recipeFile(
  bytes: Uint8Array,
): Extract<Said, { kind: "file" }> | null {
  const type = OGG.every((byte, i) => bytes[i] === byte)
    ? "audio/ogg"
    : photoType(bytes);
  return type && { kind: "file", type, bytes };
}
