import { beforeEach, describe, expect, test } from "bun:test";
import { noSignInYet } from "../src/auth.js";
import { route } from "../src/router.js";
import { withCookie } from "./auth-support.js";
import { home, signedInAs } from "./household-flow.js";
import { type Harness, harness } from "./messenger-support.js";
import { fakeReader, jpeg, ledger, MINIMART, post } from "./support.js";

// specs/281-receipt-photos-signed-in.md: POST /api/receipts/read, through
// the API's router, takes the session sign-in made and counts against that
// account's household. Sign-in's and households' stores are the fakes the
// household tests use; Gemini is faked at its edge.

const DAY = 86_400_000;

let h: Harness;
beforeEach(() => {
  h = harness();
});

function api() {
  const counts = ledger();
  const ai = fakeReader({
    ok: true,
    output: MINIMART,
    tokensIn: 1,
    tokensOut: 1,
  });
  const deps = {
    reader: ai.reader,
    auth: noSignInYet,
    usage: counts.usage,
    strikes: counts.strikes,
    log: () => undefined,
    now: () => counts.clock.now.getTime(),
    keys: () =>
      Promise.resolve({
        telegram: { state: "missing" as const },
        supabase: { state: "missing" as const },
        gemini: { state: "missing" as const },
      }),
    messenger: h.deps,
  };
  const read = (session?: string) => {
    const request = post(jpeg());
    return route(
      session === undefined ? request : withCookie(request, session),
      deps,
    );
  };
  return { read, ai, counts };
}

describe("specs/281: receipt photos in the app, for someone signed in", () => {
  // Criterion 3 rides along: on main every read is refused, so a test of
  // the refusals alone couldn't fail there (tdd:verify).
  test("1 and 3. signed in with a household, the photo is read and counted; signed out, with no household, or once the session has ended, it's refused", async () => {
    const { session, id } = await home(h);
    const alone = await signedInAs(h, { id: "7", name: "Priya" }, "c-7");
    const { read, ai, counts } = api();

    const nobody = await read();
    expect(nobody.status).toBe(401);
    expect(await nobody.json()).toEqual({ error: "signed-out" });
    const noHousehold = await read(alone);
    expect(noHousehold.status).toBe(401);
    expect(await noHousehold.json()).toEqual({ error: "signed-out" });
    expect(ai.seen).toHaveLength(0);
    expect(counts.counted()).toBe(0);

    const response = await read(session);
    expect(response.status).toBe(200);
    expect(ai.seen).toHaveLength(1);
    // The household's day now holds this read: two more, then the limit.
    for (let i = 0; i < 2; i++)
      expect(
        (await counts.usage.take({ household: id, address: "elsewhere" })).ok,
      ).toBe(true);
    expect(
      await counts.usage.take({ household: id, address: "elsewhere" }),
    ).toMatchObject({ ok: false, limit: "household-day" });

    h.clock.now += 31 * DAY;
    const ended = await read(session);
    expect(ended.status).toBe(401);
    expect(await ended.json()).toEqual({ error: "signed-out" });
    expect(ai.seen).toHaveLength(1);
  });

  test("2. the app and the chat share the household's limits", async () => {
    const { session, id } = await home(h);
    const { read, counts } = api();
    for (let i = 0; i < 2; i++)
      expect(
        (
          await counts.usage.take({
            household: id,
            address: "telegram:member-1",
          })
        ).ok,
      ).toBe(true);
    expect((await read(session)).status).toBe(200);
    const fourth = await read(session);
    expect(fourth.status).toBe(429);
    expect(await fourth.json()).toMatchObject({
      error: "limit",
      limit: "household-day",
    });
  });
});
