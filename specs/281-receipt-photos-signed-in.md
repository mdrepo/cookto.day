# #281: Receipt photos in the app work for someone signed in

- **Issue:** #281
- **Approval:** a code owner merging the PR that adds this file. Write no tests or code until it's merged.
- **Where it lives:** `apps/api/src/index.ts`: the `auth` that `POST /api/receipts/read` gets is the session sign-in made ([spec #216](216-sign-in-telegram.md)), read with `accountOf()` (`apps/api/src/auth/session.ts`), and its household from `households.get()`, in place of `noSignInYet`. `apps/api/src/auth.ts` keeps the `Auth` shape the route already uses (`account`, `household`). The route's five layers in `apps/api/src/receipts/read.ts` don't change. No app change.

## Why

"Add a receipt" is the second thing on Today, and right now it never works: the API's receipt route still asks a placeholder that says nobody is signed in, so a signed-in planner picks a photo and reads "Sign in to read receipt photos". With receipt photos on since #280, that's the first thing a new household tries and the first thing that fails.

## Decisions

- **A session with a household is signed in.** The route takes the session cookie the household routes take. The household it counts against is the account's own, the one `GET /api/household` answers.
- **No session, or a session with no household, is signed out.** Both answer 401 `signed-out` and count nothing, as today. A household is what the limits count, so an account without one can't read yet. It's rare: signing in on the website or in Telegram goes on to setup, which makes the household.
- **The limits are the household's.** A read in the app and a read in the chat count together toward the household's 3 a day and 30 a month ([specs/277](277-receipt-photo-in-telegram.md)), whichever phone or chat sent it.
- **Nothing else moves.** The order of the checks (off, origin, session, photo, limits) and every answer the app shows are as [specs/129](129-receipt-photos.md) says.

## Acceptance criteria

Criteria 1 to 3 are the API's own tests (`apps/api/test/`, with Gemini faked at its edge and a made-up receipt, never a real one), as #129's are. Criterion 4 is an e2e test, with the API faked in the browser.

### 1. signed in with a household, the photo is read

- **Given** receipt photos are on, and Mayur has signed in and set up his household
- **When** the app sends a receipt photo to `POST /api/receipts/read` with his session cookie, from cookto.day
- **Then** the API answers 200 with what it found
- **And** the read counts toward Mayur's household

### 2. the app and the chat share the household's limits

- **Given** Mayur's household has read 2 receipts today in the chat
- **When** he reads one in the app, then another
- **Then** the first is read, and the second answers 429 with the day's limit, 3

### 3. still refused when signed out

- **Given** receipt photos are on
- **When** a photo comes with no session cookie, with a session that has ended, or with the session of an account that has no household
- **Then** the API answers 401 `signed-out`, nothing is sent to Gemini, and nothing is counted

### 4. a signed-in planner adds a receipt from Today

- **Given** Mayur is signed in with a household, and has agreed once to photos going to Gemini
- **When** he presses "Add a receipt" on Today and chooses a photo of a receipt
- **Then** he sees "Found in your receipt", not "Sign in to read receipt photos"

## Words

None.

## Out of scope

- What a signed-out person sees before choosing a photo. Today they choose one and then read "Sign in to read receipt photos"; asking them to sign in first is a change of its own.
- The cook's phone when the cook has no account of their own.
