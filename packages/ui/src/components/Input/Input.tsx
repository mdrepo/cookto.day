import type { ComponentProps } from "react";
import styles from "./Input.module.css";

interface LineProps extends Omit<
  ComponentProps<"input">,
  "className" | "style" | "type"
> {
  /** Plain text by default; the others the browser has for words. */
  type?: "text" | "search" | "email";
  lines?: undefined;
}

interface LinesProps extends Omit<
  ComponentProps<"textarea">,
  "className" | "style" | "rows"
> {
  /** Room for several lines, like a recipe's steps: how many show (specs/303). */
  lines: number;
}

export type InputProps = LineProps | LinesProps;

/** The browser's own text box, 44px tall. Always inside a Field, which names it. */
export function Input(props: InputProps) {
  if (props.lines !== undefined) {
    const { lines, ...rest } = props;
    return (
      <textarea
        {...rest}
        rows={lines}
        className={`${styles.input} ${styles.lines}`}
      />
    );
  }
  const { type = "text", ...rest } = props;
  return <input {...rest} type={type} className={styles.input} />;
}
