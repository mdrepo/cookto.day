# #291: The city as a model village on a table at night

- **Issue:** #291
- **Approval:** the owner says "ok spec" on the PR this file opens. No tests or code until then (ADR 0035).
- **Where it lives:**
  - `city/scripts/city-village-lib.ts`: `village(graph, facts)`, pure. It lays out the plots, houses, lanes and roads, and says each house's size, lights and picture. Unit tests in `city/test/city-village.test.ts`.
  - `city/kit/`: the free models, each with its maker, source page and licence in `city/kit/SOURCES.md`. `city.ts` inlines them into the page as data URLs, so the page still opens straight from the folder.
  - `city/page/`: draws the layout `village()` gives. three.js moves from 0.147 to 0.170 and loads as modules from jsdelivr, as it already loads today.

## Why

The city is how the owner reads the codebase. Right now it is boxes on a dark plane, and it's hard to love and hard to read. A model village on a table looks like something worth looking at, and it reads at a glance: a house per file, a garden plot per block, and lit windows where there are tests.

## Decisions

- **The look the prototypes settled:**
  - a garden board on a wooden table, at night, lit by a desk lamp;
  - Quaternius's Medieval Village houses, with roofs in the block's layer colour;
  - houses in rows facing cobbled lanes, behind picket fences, with a gate at each door;
  - box hedges round each plot, trees and bushes in the gardens, lamps at the plot corners;
  - tilt-shift blur and a soft vignette, as a photo of a model would have.
- **The models are free (CC0)** and go in `city/kit/` at no more than 4 MB together, textures shrunk where needed. Adding outside art to the repo is the owner's call: this spec asks for it.
- **Dishes and foods aren't houses.** In their pack's plot, each dish is a market stall and each food a crate.
- **Everything else stays:** tapping a house opens its card, traces, search, tours, the notice board, gates and their soldiers, the town hall, the workshop and the rooms. The other people stay too until their own issue.

## Acceptance criteria

Criteria 1 to 6 are unit tests of `village()` on a made-up repo. Criteria 7 and 8 are checked by hand: the built page in Chromium at 1440×900 and 390×844, with screenshots in the PR.

### 1. a house per file, in its block's plot

- **Given** a repo whose `home` block has three screen and hook files, and whose engine block has two files
- **When** the village is laid out
- **Then** the home plot holds three houses and the engine plot two, one per file, each house carrying its file's id
- **And** every house stands inside its plot, and no two houses overlap

### 2. houses face their lane

- **Given** a plot with five houses
- **When** the village is laid out
- **Then** they stand in rows, each row with a lane along its front, and every house's door faces its row's lane

### 3. storeys from how many files use it

- **Given** three files: one imported by no file, one by 4 files, one by 12 files
- **When** the village is laid out
- **Then** the first is a cottage (one storey), the second a two-storey house, and the third a tall house
- **And** 0 to 2 users make a cottage, 3 to 9 a two-storey house, and 10 or more a tall house

### 4. lit windows mean tested

- **Given** an engine file with a test file of its own, a screen that a walk (e2e) reaches, and a use case with neither
- **When** the village is laid out
- **Then** the first two houses have their windows lit and the third's are dark, matching what their cards say

### 5. roads with arrows the way the import runs

- **Given** the home plot's hook imports a use case, and an engine file imports a use case (back up the layers)
- **When** the village is laid out
- **Then** a road joins each pair of plots, with its arrows running from the file that imports to the file it uses
- **And** the engine's road is red, as the notice board's "roads over a wall" says

### 6. each feature's screen hangs on its house

- **Given** the city was built with pictures, and the home feature's main screen is `apps/web/src/features/home/HomeScreen.tsx`
- **When** the village is laid out
- **Then** that file's house carries the home screen's picture on its front wall, with the feature's name on a board above it
- **And** built with `--no-pictures`, no house carries a picture

### 7. the page draws the village and keeps working

- **Given** `bun run city` built the page
- **When** it's opened from the folder in Chromium
- **Then** the village is drawn with no errors in the console
- **And** tapping a house opens its card, and search, a trace, the notice board, a gate, the town hall and a room each still work

### 8. the weight

- **Given** the built page
- **When** its size is measured
- **Then** the models add no more than 4 MB to it

## Words

The block signs keep their names. New words: none.

## Out of scope

- **The three zoom levels** (village, neighbourhood, card): the next issue.
- **Fewer people.** The doctor, sentry, truck driver and guard of honour going is an issue of its own.
- **The phone layout.** The long, thin village on a tall screen stays as it is today.
- **#286 (PR 287)**, stepping into a district, isn't needed for this. If it merges first, this branch is rebased onto it.
