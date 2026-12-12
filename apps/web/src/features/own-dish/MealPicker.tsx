import { Chip, Cluster, Reasons, Section, Stack } from "@cookto/ui";
import type { useOwnDishScreen } from "./useOwnDishScreen.js";

/** Which meals it's for, and whether it's the children's. */
export function MealPicker({ s }: { s: ReturnType<typeof useOwnDishScreen> }) {
  const problem = s.problems.meals;
  return (
    <Section title={s.words.whichMeals}>
      <Stack gap={3}>
        <Cluster gap={2}>
          {s.meals.map((m) => (
            <Chip key={m.slot} pressed={m.pressed} onClick={m.toggle}>
              {m.label}
            </Chip>
          ))}
        </Cluster>
        {problem && (
          <Reasons items={[{ key: "meals", text: problem, tone: "warm" }]} />
        )}
        <Cluster>
          <Chip
            pressed={s.form.children}
            onClick={() => {
              s.change({ children: !s.form.children });
            }}
          >
            {s.words.forTheChildren}
          </Chip>
        </Cluster>
      </Stack>
    </Section>
  );
}
