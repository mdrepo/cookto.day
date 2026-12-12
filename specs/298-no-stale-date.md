# #298: The page doesn't show the day of the last deploy

- **Issue:** #298
- **Approval:** the owner's "ok spec" on the PR that adds this file ([ADR 0035](../docs/adr/0035-spec-first-in-one-pr.md)). Write no tests or code until then.
- **Where it lives:** `apps/web/src/features/home/useHomeScreen.ts`: the date above Today's title is left out when there's no browser (the prerender, as `platform.ts` already tells with `typeof location === "undefined"`). `apps/web/scripts/build.ts` is unchanged.

## Why

The build draws the app once into `index.html`, so the page shows something before its script runs. That drawing includes Today's date, so it shows the day of the last deploy. The live page says "Saturday, December 12" until the script loads, and will say it tomorrow too. On a slow connection, or inside Telegram's browser, a wrong date is the first thing a new household reads, and it makes the app look broken.

## Decisions

- **The first drawing has no date.** The line above "cookto.day" is empty until the script runs, then shows today, as now. It keeps its height, so nothing below it moves when the date appears.
- **Only the date changes.** The first drawing still shows the empty-kitchen home for a moment before setup or someone's own kitchen. Fixing that needs a design for the first moment, so it's a separate question, not this issue.

## Acceptance criteria

### 1. the built page carries no date

A test of the built page (`apps/web/test/dom/`).

- **Given** the site was built
- **When** `index.html` is read before any script runs
- **Then** the line above Today's title is empty, and no weekday or month name appears in the app's first drawing

### 2. the date shows once the app runs

An e2e test, on an Android phone, an iPhone and a desktop (ADR 0002, 0003, 0021).

- **Given** a household that has set up, and the phone's clock says Sunday 13 December 2026
- **When** they open cookto.day
- **Then** Today shows "Sunday, December 13" above the title

## Words

None change.
