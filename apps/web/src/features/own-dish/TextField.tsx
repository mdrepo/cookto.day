import { Field, Input } from "@cookto/ui";

/** A named box of the form, with what's wrong under it, if anything. */
export function TextField({
  id,
  label,
  problem,
  value,
  change,
  inputMode,
  lines,
}: {
  id: string;
  label: string;
  problem?: string | undefined;
  value: string;
  change: (value: string) => void;
  /** The phone's keyboard: numbers, or a web address. */
  inputMode?: "numeric" | "decimal" | "url";
  /** Room for several lines. */
  lines?: number;
}) {
  return (
    <Field label={label} id={id} {...(problem ? { problem } : {})}>
      {(control) =>
        lines === undefined ? (
          <Input
            {...control}
            {...(inputMode ? { inputMode } : {})}
            value={value}
            onChange={(e) => {
              change(e.currentTarget.value);
            }}
          />
        ) : (
          <Input
            {...control}
            lines={lines}
            value={value}
            onChange={(e) => {
              change(e.currentTarget.value);
            }}
          />
        )
      }
    </Field>
  );
}
