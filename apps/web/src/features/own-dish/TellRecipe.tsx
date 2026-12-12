import { Button, Card, Cluster, Stack } from "@cookto/ui";
import type { Draft } from "@cookto/engine";
import { TextField } from "./TextField.js";
import { useTellRecipe } from "./useTellRecipe.js";

/** How many lines of a recipe show at once. */
const LINES = 5;

/** "Tell us your recipe": asked about once, then a box that fills the form. */
export function TellRecipe({ fill }: { fill: (recipe: Draft) => void }) {
  const s = useTellRecipe(fill);
  if (s.at === "closed")
    return (
      <Cluster>
        <Button kind="quiet" onClick={s.open}>
          {s.title}
        </Button>
      </Cluster>
    );
  if (s.at === "ask")
    return (
      <Card title={s.title} level={2}>
        <Stack gap={3}>
          <p>{s.ask.text}</p>
          <Cluster>
            <Button onClick={s.ask.run}>{s.ask.label}</Button>
          </Cluster>
        </Stack>
      </Card>
    );
  return (
    <Card title={s.title} level={2}>
      <Stack gap={3}>
        <p>{s.how}</p>
        <TextField
          id="tell-recipe"
          label={s.title}
          problem={s.stopped}
          lines={LINES}
          value={s.words}
          change={s.type}
        />
        <Cluster>
          <Button kind="quiet" busy={s.reading} onClick={() => void s.fill()}>
            {s.fillLabel}
          </Button>
        </Cluster>
      </Stack>
    </Card>
  );
}
