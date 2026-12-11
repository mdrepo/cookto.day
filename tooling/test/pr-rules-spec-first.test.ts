import { describe, expect, test } from "bun:test";
import { checkApprovedSpec, type Commit } from "../scripts/pr-rules.js";

// ADR 0035: the spec can come in the same PR, as its own commit before the
// tests and the code. The owner reads it there and says "ok spec" first.
// Each test pairs what passes with what fails, so that it can fail on main,
// where every spec in the PR itself fails.
describe("checkApprovedSpec, spec first in the same PR", () => {
  const spec: Commit = {
    subject: "docs: spec for #12, spinach first",
    files: ["specs/12-spinach-first.md"],
  };
  const red: Commit = {
    subject: "test: #12 spinach comes first",
    files: ["packages/engine/test/rank.test.ts"],
  };
  const green: Commit = {
    subject: "feat: #12 spinach comes first",
    files: ["packages/engine/src/rank.ts"],
  };
  const changed = [...spec.files, ...red.files, ...green.files];
  const check = (commits: Commit[], issue = 12) =>
    checkApprovedSpec(changed, null, issue, [], commits);

  test("the spec passes as its own commit before the tests and the code, not after them", () => {
    expect(check([spec, red, green])).toEqual([]);
    expect(check([red, spec, green])[0]).toContain("No approved spec for #12");
    expect(check([green, spec])).toHaveLength(1);
  });

  test("a second spec commit before the tests passes; a spec commit that isn't only the issue's spec, as docs:, fails", () => {
    const tweak = { ...spec, subject: "docs: #12 the spec's tests" };
    expect(check([spec, tweak, red, green])).toEqual([]);
    const mixed = { ...spec, files: [...spec.files, ...green.files] };
    expect(check([mixed, red, green])).toHaveLength(1);
    expect(
      check([{ ...spec, subject: "feat: spec" }, red, green]),
    ).toHaveLength(1);
    expect(check([spec, red, green], 13)).toHaveLength(1);
  });

  test("the failure says both ways to get a spec approved", () => {
    const [problem] = check([red, green]);
    expect(problem).toContain("its own docs: commit");
    expect(problem).toContain("ADR 0035");
  });
});
