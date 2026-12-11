# 0035. Put the spec, the tests and the code in one PR, each in its own commit, and approve the spec before the tests

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** Mayur

## Context

[ADR 0002](0002-tdd-workflow.md) puts the spec in a PR of its own, and the owner's merging it is the approval. For a solo owner that's two PRs, two reviews and two merges per change. On 11 Dec 2026 agents started putting the spec in the same PR as the code instead. The rules check failed on every one of those PRs, and the spec was written and changed alongside the code, so the owner never saw it before the tests. He didn't feel in control of what was being built.

The approval step itself is what matters (0002: "No spec approval step: agents then decide the requirements themselves"). The separate PR is only one way to hold it.

## Decision

This replaces 0002's phase 0 gate. The other phases are unchanged.

- **One PR per change, with three kinds of commits in this order:** the spec as a `docs:` commit that changes only `specs/<issue>-<name>.md`, then the failing tests as `test:` commits, then the code.
- **The owner approves the spec before the tests.** The agent discusses the feature with the owner, pushes the spec commit and stops. It writes no tests until the owner says "ok spec". The spec can change in more `docs:` commits until then.
- **The rules check** (`checkApprovedSpec` in `tooling/scripts/pr-rules.ts`) passes when the issue's spec is already on the base branch, or when a `docs:` commit adding only that issue's spec comes before the PR's first test or code commit. Otherwise it fails.
- **A spec PR on its own still works.** If the spec is already on `main`, the code PR needs no spec commit.
- **Merging is still the owner's approval of the whole change.** The agent merges only after the owner says "ok <PR>".

## Alternatives

- **Keep 0002 as written (a spec PR, then a code PR):** the strongest gate, but doubles the round trips for every change.
- **One PR, with the chat discussion as the approval:** fastest, but the owner first sees the written spec in the finished PR, after the tests and code were built on it. That's what went wrong on 11 Dec.
- **One PR with no order rule:** the spec could then be written last, to match the code.

## Consequences

- One PR per change, and the rules check is green on it.
- The "ok spec" stop is a rule people follow, not a check: no script can see that the owner read the spec before the tests were pushed. The commit order shows it, and the owner reads it.
- A spec changed after the tests began shows in the PR's commits. The check doesn't flag it yet.
- Revisit if specs start changing after the tests: then make the check flag a spec commit after the first test commit, or go back to 0002's separate spec PR.
