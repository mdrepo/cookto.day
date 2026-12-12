import type { ReactNode } from "react";
import { Button, Cluster, Screen } from "@cookto/ui";
import { DishForm } from "./DishForm.js";
import { TellRecipe } from "./TellRecipe.js";
import { useOwnDishScreen } from "./useOwnDishScreen.js";

/** A household's own dish (specs/303): typed, or told and then checked. */
export function OwnDishScreen({ bar }: { bar: ReactNode }) {
  const s = useOwnDishScreen();
  return (
    <Screen bar={bar} title={s.title}>
      <Cluster>
        <Button kind="plain" icon="arrow-left" onClick={s.back.run}>
          {s.back.label}
        </Button>
      </Cluster>
      {s.canTell && <TellRecipe fill={s.fill} />}
      <DishForm s={s} />
    </Screen>
  );
}
