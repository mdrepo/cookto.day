import { describe, expect, test } from "bun:test";
import { firstDrawing } from "../helpers/page.js";

// specs/298-no-stale-date.md, criterion 1: the build draws the app into
// index.html, and that drawing must not carry the day it was built.

const DAYS = /Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday/;
const MONTHS =
  /January|February|March|April|May|June|July|August|September|October|November|December/;

describe("the page before its script runs", () => {
  test("the built page carries no date", () => {
    const app = firstDrawing();
    expect(app).toContain("cookto.day");
    expect(app).not.toMatch(DAYS);
    expect(app).not.toMatch(MONTHS);
  });
});
