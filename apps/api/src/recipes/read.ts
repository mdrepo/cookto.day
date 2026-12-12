import { logged } from "../ai/counted.js";
import type { Auth } from "../auth.js";
import { json, problem, readCapped } from "../http.js";
import type { LogEntry } from "../log.js";
import { ORIGIN } from "../receipts/read.js";
import { readRecipeCounted } from "./counted.js";
import type { Recipes } from "./reader.js";

// POST /api/recipes/read (ADR 0036, specs/303): what someone wrote in "Tell
// us your recipe", back as a recipe to fill the form in. Behind ADR 0028's
// five layers, cheapest first, as a receipt photo is.

const MAX_CHARACTERS = 4_000;
/** As JSON, a character can take six bytes. */
const MAX_BYTES = 32_000;

export interface RecipeDeps extends Recipes {
  auth: Auth;
  log: (entry: LogEntry) => void;
  /** Milliseconds since 1970. */
  now: () => number;
}

type Done = { response: Response } & Omit<LogEntry, "route" | "status" | "ms">;

const refuse = (
  status: number,
  error: string,
  details: Record<string, unknown> = {},
  headers: Record<string, string> = {},
): Done => ({ response: problem(status, error, details, headers), error });

/** The words sent, "" when there are none, or null when there are too many. */
async function wordsOf(request: Request): Promise<string | null> {
  if (request.body === null) return "";
  const bytes = await readCapped(request.body, MAX_BYTES);
  if (bytes === null) return null;
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes)) as {
      text?: unknown;
    } | null;
    const words = typeof body?.text === "string" ? body.text.trim() : "";
    return words.length > MAX_CHARACTERS ? null : words;
  } catch {
    return "";
  }
}

async function attempt(request: Request, deps: RecipeDeps): Promise<Done> {
  const { reader, usage, strikes } = deps;
  if (reader === null) return refuse(503, "off");
  if (request.headers.get("origin") !== ORIGIN) return refuse(403, "origin");
  const session = await deps.auth.session(request);
  if (session === null) return refuse(401, "signed-out");
  const words = await wordsOf(request);
  if (words === null) return refuse(413, "too-long");
  if (words === "") return refuse(400, "nothing");

  const read = await readRecipeCounted(
    { reader, usage, strikes },
    {
      household: session.household,
      // Cloudflare sets it on every request; a missing one shares one count.
      address: request.headers.get("cf-connecting-ip") ?? "unknown",
    },
    { said: { kind: "text", text: words } },
  );
  if (read.ok) return { response: json(200, read.value), ...logged(read) };
  if (read.status === 429) {
    const wait = Math.ceil((Date.parse(read.resetsAt) - deps.now()) / 1000);
    return refuse(
      429,
      "limit",
      { limit: read.limit, resetsAt: read.resetsAt },
      { "retry-after": String(Math.max(0, wait)) },
    );
  }
  return { ...refuse(read.status, read.error), ...logged(read) };
}

export async function readRecipe(
  request: Request,
  deps: RecipeDeps,
): Promise<Response> {
  const started = deps.now();
  let done: Done;
  try {
    done = await attempt(request, deps);
  } catch {
    // The counter or sign-in failed: refuse, in JSON, and call nothing more.
    done = refuse(500, "server");
  }
  const { response, ...details } = done;
  deps.log({
    route: "recipes/read",
    status: response.status,
    ms: deps.now() - started,
    ...details,
  });
  return response;
}
