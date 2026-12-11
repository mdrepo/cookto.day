import type { Session } from "@cookto/db";
import type { Auth } from "../auth.js";
import { iso, type MessengerDeps, sha256 } from "../messenger/deps.js";
import { sessionToken } from "./cookie.js";

// Who is asking (spec #216, #217): the session cookie, hashed, looked up.
// Null when there is no cookie or the session is gone or 30 days old.

export async function accountOf(
  request: Request,
  d: MessengerDeps,
): Promise<Session | null> {
  const token = sessionToken(request);
  if (token === null) return null;
  return d.auth.session(await sha256(token), iso(d.now()));
}

/**
 * The session as a route that counts by household asks for it (specs/281):
 * signed in, with the account's household; no household is signed out.
 */
export function sessionAuth(d: MessengerDeps): Auth {
  return {
    async session(request) {
      const who = await accountOf(request, d);
      if (who === null) return null;
      const home = await d.households.get(who.account);
      return home === null
        ? null
        : { account: who.account, household: home.id };
    },
  };
}
