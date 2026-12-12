// What the messenger sends (ADR 0031): one of a few kinds, open to more. A
// kind is added when a spec first sends it; the first four are text, photo,
// buttons and an edit of a message already sent.

/**
 * A button under a message: a value that comes back when pressed, a link,
 * or a page that opens inside the chat (specs/241: Telegram's web app; a
 * call-to-action link on WhatsApp).
 */
export type Button =
  | { label: string; value: string }
  | { label: string; url: string }
  | { label: string; app: string };

export type Message =
  | {
      kind: "text";
      text: string;
      /** Arrives without a sound (specs/270): a reply's later messages. */
      silent?: boolean;
    }
  | {
      kind: "photo";
      /** A link, or the channel's own reference to a file it already has. */
      photo: string;
      caption?: string;
    }
  | { kind: "buttons"; text: string; buttons: Button[][]; silent?: boolean }
  | {
      kind: "edit";
      /** Our id of the message to change. */
      of: string;
      text?: string;
      buttons?: Button[][];
    };

export type Kind = Message["kind"];

export const KINDS: readonly Kind[] = ["text", "photo", "buttons", "edit"];

/** What came in (ADR 0031): one event, the same for every channel. */
export type Event =
  | { kind: "started"; code: string }
  | { kind: "stopped" }
  /** A typed command other than those two: "/today" is "today" (specs/270). */
  | { kind: "command"; name: string }
  | { kind: "text"; text: string }
  | {
      kind: "button";
      value: string;
      /** The channel's id of the message whose button was pressed. */
      answers: string | null;
    }
  | {
      kind: "photo";
      /** The channel's reference to the file, never the file. */
      ref: string;
      caption: string | null;
    }
  /** A voice note (specs/303): its reference and its length, never the sound. */
  | { kind: "voice"; ref: string; seconds: number }
  /** Any other file, a PDF say (specs/277): its name, never read. */
  | { kind: "file"; name: string | null };
