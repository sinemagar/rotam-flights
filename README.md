# Rotam — Flight Explorer

**English** · [Türkçe](README.tr.md)

A React Native (Expo) + TypeScript app for comparing Istanbul → Antalya flights, filtering and
sorting them on the server, and saving favorites that survive an app restart.

The interface is in Turkish, as the case specifies; UI strings quoted below are followed by
their meaning where it matters.

| List                                      | Detail                                        | Favorites (empty)                                        | Error                                      | Empty result                                |
| ----------------------------------------- | --------------------------------------------- | -------------------------------------------------------- | ------------------------------------------ | ------------------------------------------- |
| ![Flight list](docs/screenshots/list.png) | ![Flight detail](docs/screenshots/detail.png) | ![Empty favorites](docs/screenshots/favorites-empty.png) | ![Error state](docs/screenshots/error.png) | ![Empty result](docs/screenshots/empty.png) |

| Android: filter and sort                                                | Android: favorites                                              |
| ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| ![Filtered list on Android](docs/screenshots/android-list-filtered.png) | ![Favorites on Android](docs/screenshots/android-favorites.png) |

## Contents

1. [Setup and running](#1-setup-and-running)
2. [Verified platforms](#2-verified-platforms)
3. [Tests](#3-tests)
4. [Architecture decisions](#4-architecture-decisions)
5. [Where each acceptance criterion is met](#5-where-each-acceptance-criterion-is-met)
6. [P1 — what was done and how it was verified](#6-p1--what-was-done-and-how-it-was-verified)
7. [Known gaps](#7-known-gaps)
8. [Security](#8-security)
9. [Time spent](#9-time-spent)
10. [Use of AI](#10-use-of-ai)

## 1. Setup and running

**Versions**

|              | Version                                   |
| ------------ | ----------------------------------------- |
| Node         | 24.2.0 (18+ is enough)                    |
| npm          | 11.3.0 — lockfile: `package-lock.json`    |
| Expo SDK     | 58 (`expo` 58.1.1, `expo-router` 58.0.34) |
| React Native | 0.88.1                                    |
| React        | 19.3.0                                    |
| TypeScript   | 6.0.3 (strict)                            |

**Steps**

```bash
npm install

# Terminal 1 — mock service (http://localhost:4000)
npm run mock

# Terminal 2 — the app
npm run ios        # iOS Simulator (Expo Go)
npm run android    # Android Emulator (Expo Go)
```

To check the mock service: `curl "http://localhost:4000/flights?page=1&limit=8&sort=price"`
must return `FL004`, `FL009`, `FL006` as the first three records.

**Service address.** No configuration is needed: the app looks for the mock service on the
machine that serves the JS bundle (the Expo dev server's host, port 4000). That address is
reachable from the iOS Simulator, the Android Emulator and a physical device on the same
network. To point at a different address:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.50:4000 npm run ios
```

**Trying the scenarios** (with the app open, from another terminal):

```bash
curl localhost:4000/debug/fail-once            # next request returns 500 → "Tekrar dene" (Retry)
curl "localhost:4000/debug/mode?value=slow"    # 3 s delay → loading states
curl "localhost:4000/debug/mode?value=race"    # out-of-order responses
curl "localhost:4000/debug/empty?value=on"     # empty result
curl localhost:4000/debug/reset
```

## 2. Verified platforms

| Platform | Device                                | How                        |
| -------- | ------------------------------------- | -------------------------- |
| iOS      | iPhone 16 Pro Max simulator, iOS 18.3 | Expo Go                    |
| iOS      | iPhone 17 Pro (physical device)       | Expo Go, on the same Wi-Fi |
| Android  | Pixel emulator, Android 15 (API 35)   | Expo Go 58.0.6             |

**On the Android emulator**, exercised by hand: the list and the total count; sorting and
"Yalnızca direkt" (direct only; 17 flights); scrolling to the last page ("Tüm uçuşlar
listelendi", all flights listed); filter, sort and scroll position preserved after opening a
detail and coming back; adding a favorite and seeing it in the Favorites tab; favorites still
there after the app is fully closed and reopened; the error screen and "Tekrar dene" with
`/debug/fail-once`; changing the filter rapidly under `/debug/mode?value=race` (the screen ended
on the last selection).

**On the physical iPhone:** the list loading from the mock service, **favorites preserved after
the app is fully closed and reopened**, and a VoiceOver pass (card, favorite button, sort
options, the "Yalnızca direkt" switch).

**On the iOS simulator:** list, detail (including FL024, which lands the next day), empty
favorites, error and empty-result screens, and a deep link with a malformed id.

The service address resolved without configuration on both platforms; Android needed no extra
setup for plain HTTP (Expo Go).

## 3. Tests

```bash
npm test             # 88 tests, 13 files
npm run check        # lint + typecheck + test
```

| Layer      | File                                                      | What it verifies                                                                                                              |
| ---------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Unit       | `src/api/flights-api.test.ts`                             | Filter/sort parameter generation, error body mapped to `ApiError`, cancellation, timeout, rejection of off-contract responses |
| Unit       | `src/features/flights/flight-list-filters.test.ts`        | Default filters and request parameters                                                                                        |
| Unit       | `src/features/flights/flight.test.ts`                     | Baggage `0` vs `null`, direct/connecting, next-day arrival                                                                    |
| Unit       | `src/features/flights/flight-list-state.test.ts`          | Deriving the loading / error / empty / content states                                                                         |
| Unit       | `src/utils/*.test.ts`                                     | Price, duration, time and date formatting; independence from the device time zone                                             |
| Unit       | `src/features/favorites/favorites-store.test.ts`          | Add/remove, restore after restart, saved favorites not wiped at startup                                                       |
| Screen     | `src/screens/flight-list/flight-list-screen.test.tsx`     | Pagination, single-request guarantee, reset on filter change, retry, empty state, out-of-order responses                      |
| Screen     | `src/screens/flight-detail/flight-detail-screen.test.tsx` | Dates, baggage wording, favorite, error and not-found states                                                                  |
| Screen     | `src/screens/favorites/favorites-screen.test.tsx`         | Empty state, removal, immediate consistency with the list, refreshing saved copies, storage failure message                   |
| Component  | `src/components/app-error-boundary.test.tsx`              | The error boundary hides the error text and offers a retry                                                                    |
| Navigation | `src/app-navigation.test.tsx`                             | With the real route tree: filter, sort and pages are preserved when returning from the detail                                 |

Screen tests replace `fetch` with a fake service that implements the `case-kit` contract in
memory, backed by the same `flights.json` (`src/test-utils/fake-flights-server.ts`). Hooks and
the API module are not mocked; a test sees the request parameters the app really sends. There
are no snapshot tests.

## 4. Architecture decisions

```
src/
  app/          Expo Router routes — route files only, no logic
  screens/      Screen bodies and components private to one screen
  components/   UI shared by more than one screen (FlightCard, Button, StateView)
  features/
    flights/    Flight model, filters, list and detail hooks
    favorites/  Favorites store, storage, favorite button
  api/          HTTP client, endpoints, wire types, error type
  utils/        Pure formatters
  theme/        Color, spacing and typography tokens
case-kit/       The provided mock service (verbatim)
```

Dependencies point one way: `app → screens → features → api`. Using `fetch` or the API client
directly under `src/app`, `src/screens` or `src/components` is an error enforced by an ESLint
rule.

**Expo + Expo Router.** The case needs no native module; with Expo Go the app runs on a
simulator and a device without a build. The detail route lives in the root stack _above_ the
tabs: it opens from both Flights and Favorites, and the list screen stays mounted underneath
while it is open. Preserving the filter, sort, loaded pages and scroll position on return is a
direct consequence of that.

**TanStack Query for server data.** Data that needs pagination, caching, cancellation and
loading/error state is server data; writing that by hand would produce a buggier copy of the
same thing. Three settings are deliberate:

- _Filters are part of the query key._ Each sort/filter combination keeps its pages in its own
  cache entry. When the selection changes, pagination starts from 1 by construction and an old
  result cannot mix into the new one; "forgot to reset" is not a bug that can exist.
- _`retry: false`._ A failure is shown to the user and "Tekrar dene" (Retry) is their decision;
  nothing is retried silently in the background.
- _`gcTime: 0` on the list query._ Pages of a combination are dropped once the user leaves it;
  returning to a selection seen before also starts from page 1.

**Never requesting the same page twice.** `onEndReached` can fire on scroll, on layout changes
and repeatedly. There are two layers: (1) the next page is requested only if there is one,
nothing is in flight and the previous attempt did not fail; (2)
`fetchNextPage({ cancelRefetch: false })`. The second one is necessary: if two events arrive
before React re-renders, both still see the old `isFetching = false`, and the default behaviour
cancels the in-flight request and sends it again. A test caught this during development.

**One value drives the states.** The list body renders exactly one of
`loading | error | empty | content` (`flight-list-state.ts`); overlapping states are
structurally impossible. Progress and errors for further pages are shown inline under the list;
loaded flights stay on screen and "Tekrar dene" requests only the page that failed.

**Zustand + AsyncStorage for favorites.** Favorites are a small piece of client state read by
three screens: one store, with selectors. Instead of the `persist` middleware there is an
explicit `hydrate()`, because the case's rule should be visible here: while `hydrated` is false
the store **never writes**. The empty initial state cannot reach storage at startup; if storage
cannot be read, nothing is written either ("could not read" is not the same as "empty").
Writes are queued.

**A favorite stores the whole flight** (not just its id). The favorites screen opens without
waiting for the network and needs no loading/error state of its own. The cost is that a saved
copy can go stale; two things soften that: when the favorites screen opens, the saved flights
are refreshed in a single request (`GET /flights?ids=`), and the detail screen shows the saved
copy immediately while fetching current data in the background. The refresh is best effort:
while it runs, and if it fails, the saved copy stays on screen and no error is shown.

**Wire type and screen model are separate.** `FlightDto` is the contract; screens work with
`Flight` (`toFlight`). Baggage is a three-case type (`included` / `not-included` / `unknown`),
so confusing `0` with `null` through an `if (!baggageKg)` is prevented at compile time.

**Time, date and price are formatted by hand.** Times are computed with a fixed UTC+3 offset
(Türkiye has not observed daylight saving since 2016), so the device time zone cannot affect the
result; the tests also pass under different `TZ` values. `Intl` output depends on the JS
engine's locale data, so it was not used in this single-language app.

**Styling.** `StyleSheet` plus a small theme file. Dark theme, animation and UI kits are out of
scope.

**Accessibility.** Sorting reports `radio` + `checked`, the filter is a native `Switch`, the
favorite reports `selected`. Selected states are also conveyed by shape or a mark, not by color
alone (check mark, filled/outlined heart). A card has a one-sentence accessible name; the
favorite button sits next to the card's pressable area rather than inside it, so it cannot
trigger navigation to the detail and a screen reader can reach it separately. Touch targets are
at least 44pt and errors are announced as `alert`.

## 5. Where each acceptance criterion is met

| Criterion                                 | Implementation                                      | Test                                                       |
| ----------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------- |
| 2.1 List, total count, opening the detail | `screens/flight-list`, `components/flight-card.tsx` | `flight-list-screen.test.tsx`                              |
| 2.1 Favorite does not open the detail     | `flight-card.tsx` (sibling element)                 | `favorites-screen.test.tsx`                                |
| 2.2 Pagination, single request, `hasMore` | `features/flights/use-flight-list.ts`               | `flight-list-screen.test.tsx`                              |
| 2.3 Server-side filter and sort           | `flight-list-filters.ts`, `api/flights-api.ts`      | `flights-api.test.ts`, `flight-list-filters.test.ts`       |
| 2.3 Pagination reset                      | `flight-query-keys.ts`                              | `flight-list-screen.test.tsx`                              |
| 2.3 Empty filtered result + clear         | `screens/flight-list/index.tsx`                     | `flight-list-screen.test.tsx`                              |
| 2.4 Dates, baggage `0` / `null`           | `screens/flight-detail`, `flight-labels.ts`         | `flight-detail-screen.test.tsx`, `flight.test.ts`          |
| 2.4 List preserved on return              | `app/_layout.tsx` (route structure)                 | `app-navigation.test.tsx`                                  |
| 2.5 Favorites, immediate consistency      | `features/favorites`                                | `favorites-screen.test.tsx`                                |
| 2.5 Persistence, no wipe at startup       | `favorites-store.ts`                                | `favorites-store.test.ts`                                  |
| 2.6 Loading / empty / error / retry       | `flight-list-state.ts`, `components/state-view.tsx` | `flight-list-state.test.ts`, `flight-list-screen.test.tsx` |
| 2.7 At least two behavior tests           | —                                                   | 88 tests                                                   |

## 6. P1 — what was done and how it was verified

Both items are done.

**1. A successful list after an error, through "Tekrar dene" (screen interaction test).**
`flight-list-screen.test.tsx` → _recovers from a failed first load with "Tekrar dene"_: the
first request returns 500, the error screen appears, the button is pressed, the list appears.
For a failing further page as well: loaded flights stay, nothing is retried on its own, and the
button requests only that page. The error screen was also seen on the simulator with
`/debug/fail-once`.

**2. Resilience to out-of-order responses.**
No separate mechanism was written; it follows from the design. A response is written to the
cache entry of the filter combination it belongs to, and the screen reads only the current
combination; the request that was left behind is cancelled through `AbortSignal`.
Test: _shows the latest selection even when an older response arrives last_ — three requests
are held, the responses are delivered **in reverse order**, and the screen ends on the result
of the last selection. The fake service deliberately ignores the abort signal, so the worst
case, where cancellation does not arrive in time, is what gets tested.
To confirm the test has teeth, the filters were temporarily removed from the query key: six
tests including this one failed, and passed again once the change was reverted.
By hand: on the Android emulator, after `curl "localhost:4000/debug/mode?value=race"`, the
filter and sort were changed five times in a row; the screen ended on the result of the last
selection (by price, 17 direct flights).

## 7. Known gaps

- **Favorites are refreshed once per session** (when the favorites screen first opens). A price
  that changes while the app is open looks stale until that flight's detail is opened or the
  app is restarted.
- **During hydration** (milliseconds) the favorite button is disabled; a tap in that window is
  not queued.
- **No pull-to-refresh.** The data is fixed, hence `staleTime: Infinity`; real price data would
  need a short freshness window and a refresh.
- **In screen tests**, because of `FlatList` virtualization, the requests sent and the footer
  state are asserted rather than the cards of the second page.
- **No end-to-end (E2E) tests.** On-device flows were verified by hand; the next step would be
  automating the "favorite → close → reopen" flow with Maestro.
- **No manual TalkBack pass**; on Android, accessibility roles and names are verified by tests
  only (VoiceOver was tried on iOS).
- **Android was tried on an emulator only**, not on a physical Android device.

Closed along the way: Android verification, refreshing saved favorites, a message and retry
when storage cannot be read, CI (`.github/workflows/ci.yml`: lint, typecheck, tests).

## 8. Security

The app has no sign-in, payment or personal data, so the attack surface is small. Still, the
three inputs outside the app's control (network response, device storage, deep link) are
validated at the boundary.

| Topic                       | Measure                                                                                                                                                                                        | Where                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Trusting the server         | The response body is validated against the contract at run time; an off-contract response does not crash a screen, it becomes an error that offers "Tekrar dene"                               | `api/flight-response-guards.ts`               |
| A server that never answers | Requests time out after 15 s; no screen waits forever                                                                                                                                          | `api/http-client.ts`                          |
| Trusting stored data        | Every favorite is fully validated when read; a corrupted or tampered entry is dropped. Otherwise a single bad entry would crash the app on every launch                                        | `features/favorites/favorites-storage.ts`     |
| Deep link parameter         | The id in `flight/[id]` is format-checked; a value that does not look like an id never reaches the network. Valid ids are written to the URL with `encodeURIComponent`                         | `features/flights/flight.ts`, `use-flight.ts` |
| Leaking error text          | Every error message shown to the user is written in the app; text from the server or from an exception is never displayed                                                                      | `api/api-error.ts`                            |
| Unexpected render error     | A root error boundary shows a neutral message and "Tekrar dene" instead of letting the app close                                                                                               | `components/app-error-boundary.tsx`           |
| Secrets                     | No key, password or token in the repo (history was scanned). `EXPO_PUBLIC_*` variables are embedded in the bundle, so they are used only for the non-secret service address; `.env` is ignored | `.gitignore`                                  |
| Stored data                 | Only favorite flights, in unencrypted AsyncStorage. Nothing sensitive, so secure storage (Keychain/Keystore) is not needed                                                                     | —                                             |

**Dependency audit.** `npm audit` reports no high or critical findings. All 22 moderate
findings come from `glob` / `minimatch` in build-time dependencies of the Expo CLI and Jest;
they do not ship in the app bundle. The suggested fix is downgrading Expo to SDK 52, so it was
not applied.

**Deliberately not done.** The mock service runs over plain HTTP; a real service must be
HTTPS-only and certificate pinning should be considered. Authentication, request signing and
root/jailbreak detection are outside the scope of the case.

## 9. Time spent

Reading, planning, setup, development, testing and the README, in total: **2 hours 15 minutes**
(under the 6-hour limit). Time was measured with a countdown timer kept open throughout the
work. AI assistance shortened the time spent writing code considerably.

## 10. Use of AI

I used **Claude Code** (Anthropic) during development.

**Where I used it**

- _Planning:_ breaking the case into its acceptance criteria, the phase plan, and comparing
  architecture options (TanStack Query vs. hand-written state, storing ids vs. full records).
- _Code:_ the screens, components, data layer and tests were written with AI.
- _Documentation:_ the draft of this README.

**What I did**

- I set the way of working and the scope: splitting the work into phases, a separate branch and
  pull request per phase, completing all of P0, writing tests inside each phase.
- I reviewed each phase's pull request before merging it (code review), and work moved to the
  next phase only with my approval.
- Changes in architecture and design that I directed: requiring a component-based structure and
  file layout from the start; a plain but careful interface; opening a separate security phase
  once the main functionality was complete (response validation, the timeout and the error
  boundary came out of that phase); closing the known gaps (Android verification, refreshing
  favorites, the storage failure message).
- At the end of each phase I tried the app on the iOS Simulator and on my own iPhone (iPhone 17
  Pro, Expo Go); I verified on the device that favorites survive closing and reopening the app.

**How I verified the output**

- Automated: `npm run check` in every phase (ESLint, strict TypeScript, 88 tests). The tests
  run against the real `case-kit/flights.json` data and a fake service that implements the
  contract.
- The tests themselves: the pagination test caught that the first version of the code requested
  the same page twice, and the code was fixed accordingly. For the out-of-order test, the code
  was broken on purpose to see the test fail.
- By hand: error, empty-result and out-of-order scenarios through the mock service's `/debug/*`
  endpoints; list, filter, detail and favorite flows on iOS and Android.
- Version differences: APIs that changed with Expo SDK 58 (e.g. tab and stack imports) were
  checked against the type definitions of the installed packages, not against the model's
  memory.
