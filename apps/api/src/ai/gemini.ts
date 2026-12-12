import { network, type Send } from "../network.js";
import type { ReaderResult } from "./answer.js";

// The one call to Gemini (ADR 0028, 0036). The only file that sends the key;
// it reaches Google through network.ts, the API's one way out. What's asked,
// and the shape of the answer, are the receipts' and the recipes' own.

const API = "https://generativelanguage.googleapis.com/v1beta/models";

export interface GeminiOptions {
  key: string;
  /** RECEIPT_MODEL, such as gemini-2.5-flash-lite (ADR 0028). */
  model: string;
  /** The network; tests pass their own. */
  send?: Send;
  timeoutMs?: number;
}

/** One part of what's read: words, or a file. */
export type Part =
  { text: string } | { inlineData: { mimeType: string; data: string } };

export interface Ask {
  /** Our fixed instruction: never anything a person sent. */
  instruction: string;
  /** The only shape it may answer in (Gemini's OpenAPI subset). */
  schema: unknown;
  /** Bounds what it can be made to write, and cost. */
  maxOutputTokens: number;
  parts: Part[];
}

/** A file as a part, in base64, sliced so a big one never overflows the stack. */
export function filePart(file: { bytes: Uint8Array; type: string }): Part {
  let binary = "";
  for (let at = 0; at < file.bytes.length; at += 0x8000)
    binary += String.fromCharCode(...file.bytes.subarray(at, at + 0x8000));
  return { inlineData: { mimeType: file.type, data: btoa(binary) } };
}

const request = (ask: Ask) =>
  JSON.stringify({
    systemInstruction: { parts: [{ text: ask.instruction }] },
    contents: [{ role: "user", parts: ask.parts }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: ask.schema,
      temperature: 0,
      maxOutputTokens: ask.maxOutputTokens,
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

interface Answer {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    finishReason?: string;
  }[];
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
  };
}

/** Gemini's answer as our result: only a finished, JSON answer is read. */
function result(answer: Answer): ReaderResult {
  const usage = answer.usageMetadata ?? {};
  const tokens = {
    tokensIn: usage.promptTokenCount ?? 0,
    tokensOut:
      (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
  };
  const unreadable = { ok: false, reason: "unreadable", ...tokens } as const;
  const candidate = answer.candidates?.[0];
  if (candidate?.finishReason === "MAX_TOKENS")
    return { ok: false, reason: "cut-off", ...tokens };
  if (candidate?.finishReason !== "STOP") return unreadable;
  const text = (candidate.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("");
  try {
    return { ok: true, output: JSON.parse(text), ...tokens };
  } catch {
    return unreadable;
  }
}

export async function askGemini(
  options: GeminiOptions,
  ask: Ask,
): Promise<ReaderResult> {
  const send: Send = options.send ?? network;
  const timeoutMs = options.timeoutMs ?? 20_000;
  try {
    const response = await send(`${API}/${options.model}:generateContent`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": options.key,
      },
      body: request(ask),
      signal: AbortSignal.timeout(timeoutMs),
    });
    // A refusal (our key, our request, the file, Google busy or down) is
    // given back: Google doesn't bill a refused request.
    if (!response.ok) return { ok: false, reason: "unavailable" };
    const answer: Answer = await response.json();
    return result(answer);
  } catch {
    // Unreachable, too slow (the timeout), or not JSON at all.
    return { ok: false, reason: "unavailable" };
  }
}
