import { Button, Cluster, Section, Stack } from "@cookto/ui";
import { FoodRow } from "./FoodRow.js";
import { MealPicker } from "./MealPicker.js";
import { TextField } from "./TextField.js";
import type { useOwnDishScreen } from "./useOwnDishScreen.js";

/** How many steps show at once. */
const STEPS = 4;

/** The dish: its name, what goes in it, when it's eaten and how it's made. */
export function DishForm({ s }: { s: ReturnType<typeof useOwnDishScreen> }) {
  const t = s.words;
  return (
    <form
      aria-label={s.title}
      onSubmit={(e) => {
        e.preventDefault();
        void s.save();
      }}
    >
      <Stack gap={6}>
        <Stack gap={3}>
          <TextField
            id="dish-name"
            label={t.name}
            problem={s.problems.name}
            value={s.form.name}
            change={(name) => {
              s.change({ name });
            }}
          />
          <TextField
            id="dish-made-for"
            label={t.madeFor}
            inputMode="numeric"
            value={s.form.madeFor}
            change={(madeFor) => {
              s.change({ madeFor });
            }}
          />
        </Stack>
        <Section title={t.ingredients}>
          <Stack gap={6}>
            {s.foods.map((food, i) => (
              <FoodRow
                key={food.key}
                food={food}
                units={s.units}
                words={t}
                problem={i === 0 ? s.problems.foods : undefined}
              />
            ))}
            <Cluster>
              <Button kind="quiet" icon="plus" onClick={s.addFood}>
                {t.addAnother}
              </Button>
            </Cluster>
          </Stack>
        </Section>
        <MealPicker s={s} />
        <Method s={s} />
        <Cluster>
          <Button type="submit">{t.save}</Button>
          {s.remove && (
            <Button kind="danger" onClick={s.remove.run}>
              {s.remove.label}
            </Button>
          )}
        </Cluster>
      </Stack>
    </form>
  );
}

/** How it's made: its steps, and the page it came from. */
function Method({ s }: { s: ReturnType<typeof useOwnDishScreen> }) {
  return (
    <Stack gap={3}>
      <TextField
        id="dish-steps"
        label={s.words.stepsEachLine}
        lines={STEPS}
        value={s.form.steps}
        change={(steps) => {
          s.change({ steps });
        }}
      />
      <TextField
        id="dish-link"
        label={s.words.recipeLink}
        inputMode="url"
        value={s.form.link}
        change={(link) => {
          s.change({ link });
        }}
      />
    </Stack>
  );
}
