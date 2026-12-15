import { useEffect, useState } from "react";
import { useWords } from "../../i18n/useWords.js";
import { api, householdSync, now, settings } from "../../platform.js";
import { enterTelegram } from "../../telegram.js";

// Tomorrow, opened by "Change" in the bot (specs/241): Telegram's window
// shares nothing with the phone's app, so the page signs in with the proof
// Telegram put after its #, joins the household, pulls it, and shows Today
// with Tomorrow. Opened by "Set up your kitchen" (specs/260) for someone
// with no household, it shows the app's setup, which starts one. A proof
// the API refuses shows only "Open this from the app."

/** The init data Telegram hands a page it opens, from after the #. */
const proof = () =>
  new URLSearchParams(location.hash.slice(1)).get("tgWebAppData") ?? "";

/**
 * "Open the list" asks for the shopping list (specs/276), "Open the page"
 * for the people page (specs/305); the rest, Today.
 */
const asked = () => {
  const to = new URLSearchParams(location.search).get("to");
  if (to === "list") return "/#/kitchen/list";
  if (to === "people") return "/#/start/people";
  return "/#/";
};

export function useTelegramOpen() {
  const { t } = useWords();
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    void Promise.all([
      api(),
      import("@cookto/usecases/signin"),
      import("@cookto/usecases/household-sync"),
    ]).then(async ([a, signin, household]) => {
      const signedIn = await signin.signInFromTelegram(
        { api: a, settings: settings.writer },
        proof(),
        now().toISOString(),
      );
      if (!signedIn) {
        setRefused(true);
        return;
      }
      enterTelegram();
      const opened = await household.openInTelegram(await householdSync(), {
        onboarded: settings.store.getState().onboarded,
        settings: settings.writer,
      });
      // The page asked for, or setup when there's no household yet
      // (specs/260), with the proof gone from the address.
      history.replaceState(
        null,
        "",
        opened === "setup" ? "/#/start/where" : asked(),
      );
      dispatchEvent(new HashChangeEvent("hashchange"));
    });
  }, []);
  return { title: t.tomorrow, message: refused ? t.openFromApp : null };
}
