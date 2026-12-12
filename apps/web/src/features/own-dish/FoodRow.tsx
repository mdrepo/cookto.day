import { Cluster, Field, Select, Stack } from "@cookto/ui";
import type { Messages } from "../../i18n/en.js";
import type { Row } from "./form.js";
import { TextField } from "./TextField.js";

/** One ingredient: what it is, and how much if they know. */
export function FoodRow({
  food,
  units,
  words: t,
  problem,
}: {
  food: Row & { change: (part: Partial<Row>) => void };
  units: readonly { value: Row["unit"]; label: string }[];
  words: Messages;
  problem?: string | undefined;
}) {
  const id = `food-${food.key}`;
  return (
    <Stack gap={3}>
      <TextField
        id={`${id}-name`}
        label={t.name}
        problem={problem}
        value={food.name}
        change={(name) => {
          food.change({ name });
        }}
      />
      <Cluster gap={3}>
        <TextField
          id={`${id}-amount`}
          label={t.amount}
          inputMode="decimal"
          value={food.amount}
          change={(amount) => {
            food.change({ amount });
          }}
        />
        <Field label={t.unit} id={`${id}-unit`}>
          {(control) => (
            <Select
              {...control}
              value={food.unit}
              onChange={(e) => {
                const at = e.currentTarget.value;
                const unit = units.find((u) => u.value === at);
                if (unit) food.change({ unit: unit.value });
              }}
            >
              {units.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </Cluster>
    </Stack>
  );
}
