// #293: at most 10 labels, the near and important ones. Every label the
// page could show (block names, gate and road signs, house names, the
// people's tags) is a candidate; each scores its importance divided by its
// distance from the camera, and the highest that don't cover one another
// show. city.ts writes pickLabels' own code into the page, so it must not
// use anything outside its body.

export type LabelKind = "house" | "block" | "gate" | "road" | "person";

export interface LabelCandidate {
  id: string;
  kind: LabelKind;
  /** From the camera, in the world's units. */
  distance: number;
  /** Where it would sit on the screen: x, y, width, height in pixels. */
  box: [number, number, number, number];
  /** Picked, under the finger or mouse, or a gate whose card is open. */
  always?: boolean;
  /** Lit by the trace showing now. */
  lit?: boolean;
  /** A gate or road over a wall. */
  wrong?: boolean;
  /** A feature's main screen. */
  main?: boolean;
  /** How many files use this house's file. */
  users?: number;
}

export function pickLabels(
  candidates: LabelCandidate[],
  showing: ReadonlySet<string> = new Set(),
  budget = 10,
): string[] {
  // Importance, highest first: lit in a trace, block names, over a wall,
  // a feature's main screen, gates and people, then houses by use.
  const weight = (c: LabelCandidate): number =>
    c.lit
      ? 7
      : c.kind === "block"
        ? 6
        : c.wrong
          ? 5
          : c.main
            ? 4
            : c.kind === "house"
              ? 1 + Math.min(1, (c.users ?? 0) / 20)
              : 3;
  // A label showing keeps a head start, so a small move doesn't swap it.
  const score = (c: LabelCandidate): number =>
    c.always
      ? Infinity
      : (weight(c) / Math.max(c.distance, 0.5)) * (showing.has(c.id) ? 1.1 : 1);
  const order = candidates
    .map((c) => ({ c, s: score(c) }))
    .sort((a, b) => b.s - a.s || (a.c.id < b.c.id ? -1 : 1));
  const chosen: LabelCandidate[] = [];
  const covers = (a: LabelCandidate["box"], b: LabelCandidate["box"]) =>
    a[0] < b[0] + b[2] &&
    a[0] + a[2] > b[0] &&
    a[1] < b[1] + b[3] &&
    a[1] + a[3] > b[1];
  for (const { c } of order) {
    if (chosen.length >= budget) break;
    if (!c.always && chosen.some((o) => covers(o.box, c.box))) continue;
    chosen.push(c);
  }
  return chosen.map((c) => c.id);
}
