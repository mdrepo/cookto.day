import { Screen } from "@cookto/ui";
import { lazy, Suspense } from "react";
import { useWords } from "../../i18n/useWords.js";

// The people page the bot opens inside Telegram (specs/305): "Who's at the
// table?" on its own, with no step counter and no Next, because the chat's
// own Done carries on. Saving works as the step's does, so what's added
// reaches the household.

const WhoStep = lazy(() =>
  import("./WhoStep.js").then((m) => ({ default: m.WhoStep })),
);

export function PeopleScreen() {
  const { t } = useWords();
  return (
    <Screen title={t.whoTitle} tagline={t.whoBody}>
      <Suspense fallback={null}>
        <WhoStep />
      </Suspense>
    </Screen>
  );
}
