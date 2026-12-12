// #293: the city's first minute on a phone. Where it starts from, and the
// introduction that says what it is. The page shows INTRO before the 3D
// has loaded (20-body.html is filled from it by city.ts).
import type { Village } from "./city-village-lib.js";

// The house the city starts from: the front of the opening view, and
// where "Show me around" lands. The Today screen's house when there is
// one: an app people know, then the code behind it.
export function startAt(v: Village): string | undefined {
  const home = v.plots.find((p) => p.id === "feat:home");
  const today =
    home?.houses.find((h) => /\/HomeScreen\.tsx$/.test(h.id)) ??
    home?.houses.find((h) => h.picture);
  return today?.id ?? v.plots.find((p) => p.houses.length)?.houses[0]?.id;
}

export const INTRO = {
  title: "This is cookto.day's code, as a village",
  lines: [
    "cookto.day is a free app that suggests what to cook from your fridge.",
    "Each house is one file of its code: the more files use it, the taller it is. Roads run from a file to those it uses; lit windows have a test.",
    "Drag to move, pinch to zoom, tap a house to open it.",
  ],
  buttons: ["Show me around", "Look around myself"],
} as const;

const esc = (s: string) =>
  s.replace(
    /[&<>"]/g,
    (c) => `&${{ "&": "amp", "<": "lt", ">": "gt", '"': "quot" }[c]};`,
  );

// The introduction as the page's HTML, so it shows before any script runs.
export function introHtml(intro: typeof INTRO = INTRO): string {
  const [tour, look] = intro.buttons;
  return [
    `<h2 id="intro-t">${esc(intro.title)}</h2>`,
    ...intro.lines.map((l) => `<p>${esc(l)}</p>`),
    `<div class="intro-go">`,
    `<button type="button" class="btn go" id="intro-tour">${esc(tour)}</button>`,
    `<button type="button" class="btn" id="intro-look">${esc(look)}</button>`,
    `</div>`,
  ].join("\n");
}
