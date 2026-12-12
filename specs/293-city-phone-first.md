# #293: The city's first minute on a phone

- **Issue:** #293
- **Approval:** the owner says "ok spec" on the PR this file opens. No tests or code until then (ADR 0035).
- **Where it lives:**
  - `city/scripts/city-intro-lib.ts`, pure: `startAt(village)` says which house the city starts from, and `INTRO` holds the introduction's words. Unit tests in `city/test/city-intro.test.ts`.
  - `city/scripts/city-labels-lib.ts`, pure: `pickLabels(...)` chooses which labels show. Unit tests in `city/test/city-labels.test.ts`. `city.ts` writes the function's own code into the page, so the code the tests check is the code that runs.
  - `city/page/`: the introduction is plain HTML in the page, so it shows before the 3D has loaded. The camera opens from the house `startAt` gives, and every label goes through `pickLabels`.

## Why

Most people will open the city on a phone first, from a link someone sent them. Today they get the whole board from far away: the houses are too small to see, about 14 "ADR 0022"-style tags crowd the view, and nothing says what cookto.day is or what they're looking at.

**The job:** someone who has never seen the code understands in about 20 seconds what cookto.day is and what a house, a road and a lit window mean, then taps one thing.

**How we'll know:** the owner hands a phone to two people who haven't seen the city. After the introduction, each can say what the app does and what a house is.

## Decisions

### The opening

- **The city opens high, from the Today end of the board** (the owner chose it from four rendered openings). The village recedes down the board to the table's edge: Today and the fridge in front, the other blocks layered behind. You see a model village on a table, and where things sit. "Whole city" still shows the whole board from above.
- **"Show me around" flies down to the Today house first**, its screen readable on the wall, then runs the tour. The screen is the bridge from an app people recognise to the code behind it.

### At most 10 labels

- **No more than 10 labels show at once** (the owner's rule), on a phone and a computer, at rest and in a trace. Today each kind has its own allowance and together they bury the village.
- **What counts as a label:** block names, gate signs, road signs, house names and the people's tags. The toolbar, the panels and a house's card don't count.
- **Which 10:** each label scores its importance divided by its distance from the camera, and the highest show. So something important far away can lose to something ordinary right in front of you. In order of importance:
  1. the house picked, the house under the finger or mouse, and the gate whose card is open: these always show;
  2. in a trace, the houses it lights;
  3. block names;
  4. a gate or road over a wall (red);
  5. each feature's main screen;
  6. the other gates, and the people;
  7. the other houses, more used before less used.
- **No label covers another.** One that would overlap a label already chosen is skipped, and the next in line takes its place.
- **Labels don't flicker.** A label already showing keeps a small head start, so moving the camera a little doesn't swap labels back and forth.

### The introduction

- **It is a sheet at the bottom**, within thumb reach, over the village, taking at most a third of a phone's screen so the village shows above it. It is not a page before the city:
  - a title, three short sentences and two buttons;
  - "Show me around" flies to the Today house, then runs the existing tour "What the Today screen rests on"; no new tour;
  - "Look around myself" closes it;
  - a "?" button in the toolbar opens it again.
- **It is in the page's HTML**, so it shows within a second, while the page's 3.4 MB and three.js are still loading. It is the loading screen too.
- **It shows on the first visit only.** The browser remembers that it was closed (localStorage). Nothing leaves the browser.
- **The words.** Draft, the owner may rewrite them:
  - **This is cookto.day's code, as a village**
  - cookto.day is a free app that suggests what to cook from what's in your fridge.
  - Each house is one file of its code; the more files use it, the taller it stands. Roads run from a file to the files it uses, and lit windows have a test.
  - Drag to move, pinch to zoom, tap a house to open it.
- **The hint that floats up today** ("Tap anything to open it · drag to move · pinch or scroll to zoom") goes. Its words are the introduction's last line.
- **The same on a computer**, with the sheet at the bottom centre, not full width.
- **English only**, as the rest of the city is.

## Acceptance criteria

Criteria 1 to 4 are unit tests on made-up data. Criteria 5 to 9 are checked by hand on the built page in Chromium: a phone at 390×844 and a computer at 1440×900, with screenshots in the PR.

### 1. the city starts from the Today house

- **Given** a village whose `home` plot holds the Today screen's house, with its picture, and other houses
- **When** `startAt` is asked which house the city starts from (the front of the opening, and where "Show me around" lands)
- **Then** it gives the Today screen's house

### 2. it still starts somewhere sensible

- **Given** a village built with `--no-pictures`
- **When** `startAt` is asked
- **Then** it still gives the Today screen's house
- **And given** a village with no `home` plot, it gives the first house of the first plot that has houses

### 3. the introduction is short and says what matters

- **Given** the introduction's words
- **Then** it has a title, the two buttons "Show me around" and "Look around myself", and at most 70 words in all
- **And** it says what cookto.day is, and what a house, a road and a lit window mean

### 4. at most 10 labels, the near and important ones

- **Given** 40 labels of every kind, none overlapping
- **When** `pickLabels` chooses
- **Then** it gives at most 10
- **And** the picked house, the house under the finger and the open gate are among them, even when far away
- **And given** a block name and a house name at the same distance, the block name is chosen first
- **And given** a house name right in front of the camera and a block name ten times as far, the house name is chosen first
- **And given** a trace, the houses it lights are chosen before houses it doesn't light at the same distance
- **And given** two labels that overlap on screen, only the more important one is chosen, and the next label in line takes the free place
- **And given** two equal labels where the one showing is slightly further away, the one showing stays

### 5. a first visit on a phone (by hand)

- **Given** a phone that has never opened the city
- **When** it opens the page
- **Then** the introduction shows within a second, before the village has loaded
- **And** it covers at most the bottom third of the screen
- **And** once the village has loaded, the view above the sheet looks down the board from the Today end: the Today block nearest, the village receding to the table's edge
- **And** at most 10 labels show, none covering another
- **When** the person zooms in on a block
- **Then** the labels change to that block's nearest houses, still at most 10

### 6. the two ways in (by hand)

- **Given** the introduction is showing
- **When** the person taps "Show me around"
- **Then** the sheet closes, the view flies to the Today house with its screen readable on the wall, and the tour "What the Today screen rests on" runs, with at most 10 labels
- **When** the person taps "Look around myself" instead
- **Then** the sheet closes and the view stays where it is

### 7. a second visit (by hand)

- **Given** the introduction was closed once
- **When** the page opens again
- **Then** no sheet shows, and the city opens on the same view from the Today end
- **When** the person taps "?"
- **Then** the introduction shows again

### 8. on a computer (by hand)

- **Given** a first visit at 1440×900
- **Then** the same introduction shows at the bottom centre, the city opens on the view from the Today end, and at most 10 labels show

### 9. nothing else changes (by hand)

- **Given** the introduction is closed
- **Then** the page has no console errors
- **And** tapping a house opens its card, and search, tours, the notice board, a gate, the town hall and the workshop still work
- **And** "Whole city" still shows the whole board

## Out of scope

Each is its own issue:

- making the village light enough for a phone (#294: 9.1 million triangles a frame today);
- the toolbar in one row on a phone;
- the zoom levels (village, neighbourhood, a house).
