# Porting Insulin Buddy to the iPhone

The plan for turning the web app into a real iPhone app, and everything already in the repo that makes it quicker. For personal
use only (installed from Xcode, never the App Store). Read with `docs/PLATFORM.md`, `docs/DATA-CONTRACT.md` and
`docs/CONFORMANCE.md`.

## What is ready (as of 2.109.0)

| Piece | Where | What it gives the port |
|---|---|---|
| The iPhone app shell | `native/` | Capacitor 9 config, the Apple Health plugin in Swift, the view controller that registers it. |
| The native platform | `js/core/platform-capacitor.js` | Notifications that fire with the app closed, share sheet for exports, haptics, clipboard, Safari view for links, Apple Health. Picked automatically inside the app; the web is untouched. Unit-tested against a fake bridge. |
| Apple Health sync | `js/core/health-target.js` + app.js | Inside the app every meal, correction and basal dose goes to Apple Health through the same offline-safe outbox as Nightscout. Edits replace, deletes remove. The Shortcut is switched off there so nothing goes twice. |
| The app's file list | `tools/make-www.mjs` | Copies exactly the files the app needs (sw.js's list) into `native/www`; a test checks no module is missing. |
| The maths, as a test suite | `tests/conformance/*.json` | 660 cases with exact results for dosing, glucose, merge/sync, Nightscout payloads, pens, sensors, supplies, calories and more. A Swift port is correct when it gives every one. Same results in any time zone from UTC-10 to UTC+11. |
| The data, in words | `docs/DATA-CONTRACT.md` | Every field the app saves, every device key, and which must survive. |
| The look | `design/DesignTokens.swift` | Colours (light and dark), type sizes, spacing, radius, generated from the same `design/tokens.json` as the web. |
| Device storage behind one object | `js/core/storage.js` | A native store (SQLite, Keychain) only needs four methods. |

## Three routes

**A. Wrap the web app (Capacitor).** The same code runs inside a real iPhone app. Days, not months. Gets Apple Health written
directly, reminders that fire with the app closed, the share sheet. Feels like the home-screen app does today.

**B. Rebuild natively (SwiftUI).** Truly iPhone in feel, and opens the door to widgets, the Watch and Live Activities. About two to
three months of steady sessions: roughly 7,400 lines of pure logic to port (checked by the conformance files), then the screens.
Two apps to keep going afterwards unless the web app is retired.

**C. A then B, a piece at a time.** Ship A, then add native pieces next to it (a widget, a Watch view) that read the same data,
and move screens across only if A ever feels limiting. Recommended: A is useful from the first day, and nothing in it is wasted.

## Route A: the first day on the Mac

1. Install **Xcode** from the App Store and open it once (it installs the iPhone parts). Install **Node 24** from nodejs.org
   (Capacitor 9 needs 24 or later; the web app itself needs nothing).
2. Get the code: `git clone https://github.com/francescomazza22/InsulinBuddy.git`, then `cd InsulinBuddy/native` and
   `npm install`.
3. Build the shell: `npm run www`, then the first time only `npx cap add ios`, then `npx cap sync ios`, then `npx cap open ios`.
4. In Xcode, add the Apple Health plugin: drag `native/ios-plugin/HealthPlugin.swift` and `MainViewController.swift` into the
   `App` folder (tick "Copy items" and the App target). Open `Main.storyboard`, select the view controller, and in the Identity
   inspector set Custom Class to `MainViewController`.
5. Still in Xcode, target App > **Signing & Capabilities**: pick your Apple ID as the Team, then "+ Capability" > **HealthKit**.
   In **Info**, add two keys: `NSHealthUpdateUsageDescription` ("Insulin Buddy saves your insulin doses and carbs to Apple
   Health.") and `NSHealthShareUsageDescription` ("Insulin Buddy reads your glucose to show it with your meals.").
6. Plug the iPhone in, allow it, and turn on **Developer Mode** (Settings > Privacy & Security). Pick it as the run target and
   press Run.
7. Commit `native/ios` (the Xcode project, with the plugin and settings) so it's never lost. `native/www` and
   `native/node_modules` are rebuilt and stay out of git.

After any change to the web app: `cd native && npm run sync`, then Run in Xcode.

A free Apple ID works, but the app must be re-run from Xcode every 7 days. If Xcode refuses the HealthKit capability, or the
weekly re-install gets tiresome, that is the moment for the $99 a year Apple Developer Program (apps then last a year).

### Checking it on the phone
- The app has its **own** storage, separate from the home-screen app: sign in to bring your data down from the cloud, and type
  the Nightscout token again (it's kept per device and never synced).
- **Never test with real insulin going to Nightscout.** Leave Nightscout unset (or log nothing) until the app is checked, then
  confirm one real dose appears in Gluroo as it does today.
- To check Apple Health: log a dose, open the Health app > Browse > Insulin Delivery, then delete the entry in Insulin Buddy and
  check it disappears.
- Turn on an after-meal reminder (Settings > Dosing > Reminders), log a meal, close the app: the notification should still arrive.

### What behaves differently inside the app
- **Updates** come from rebuilding in Xcode, not from GitHub Pages. (Capacitor can load the live site instead, `server.url`, but
  then it doesn't open offline: not recommended.) No service worker runs inside the app.
- **Face ID unlock** uses WebAuthn, which doesn't work in the app's web view. The passphrase still works. A Face ID plugin can
  fill `platform.biometrics` later.
- **Apple Health** gets what this phone logs. Entries logged on the PC or iPad reach Health only when written on this phone
  (the Shortcut's Daily batch covered that; a "send anything missing" pass is a small follow-up).
- Everything else (sign-in, two-step codes, cloud sync, Nightscout, Gluroo glucose) is the same code calling the same servers.

## Route B: rebuilding in SwiftUI

### Order of work
Port layer by layer, each one finished when its conformance file passes, before any screen is drawn:

1. **Models**: `Codable` structs from `docs/DATA-CONTRACT.md`. Keep unknown fields when passing an entry along (rule 2 of the
   contract) and run each settings cleaner (`penRule`, `sensorRule`, `suppliesRule`, `basalPlan`, `calorieRule`) on every read.
2. **Dosing** (`js/calc.js`, 712 lines): `dose.json`. Doses are rounded inside the functions, so they compare exactly.
3. **Glucose model and statistics** (`glucose-model.js`, `glucose-stats.js`, `glucose-forecast.js`): `glucose.json`, `features.json`.
4. **State, merge and backup** (`state.js`, `core/schema.js`, `core/library.js`): `state.json`, `core.json`.
5. **Nightscout** (`nightscout.js`): `sync.json`. The split format is what Gluroo keeps; send nothing that `treatmentsForEntry`
   wouldn't.
6. **Everything else** (pens, sensors, supplies, calories, activities): `features.json`, `supplies.json`.
7. **Storage and sync**: the same Supabase project and tables (`app_state`, `glucose_readings`, `health_inbox`) with the
   supabase-swift client. Two-step sign-in is enforced by the database (`supabase/mfa.sql`), so the app must verify the code
   before reading rows.
8. **Screens**, using `DesignTokens.swift` (below).

### Running the conformance files in Swift
One XCTest loads each JSON file and, for every case, calls the Swift function named by `fn` with `args` and compares with
`expect` (numbers within a relative 1e-9; "NaN" and "Infinity" are written as text). `tools/conformance-adapters.mjs` and
`tools/conformance-features.mjs` show, for each `fn`, exactly which function it is and how plain-JSON arguments map onto it.
Anything grouped by local calendar day isn't in the files (see `docs/CONFORMANCE.md`) and needs its own time-zone tests.

### Screens to rebuild
| Tab | Parts |
|---|---|
| Calculator | food search and list (by use in the current time slot), Browse, the dose card (glucose pill, carbs, ratio dial, Add/Subtract, Clear All), portions and quantities, Eating out, Not sure of the carbs, Log |
| Insights | Meals (log, swipe Use again / Edit / Delete, merge, basal and activity rows), Trends (ratios over time, ideal ratio, calories, nutrients, activity), Glucose (charts with the value scale, Next 2 hours, Day view) |
| Settings | Dosing (ratios by time and activity, ISF, target, insulin model, basal plan, pens, sensor, reminders), Library (foods, recipes), Sync (sign-in, two-step, Nightscout, Apple Health), Data (backups, supplies, clinic report), General (theme, backgrounds, layout) |
| Sheets | about 30 (`grep "function open" app.js`): log basal, activity, edit meal, food, recipe, swap, new pen, new sensor, supply box/take (travel kit, move)/merge/place, calories day/extras, sync, two-step setup, changelog |

## Keeping both apps right
- The web app stays the reference: the conformance files are made from it (`node tools/make-conformance.mjs`) and a changed
  number there is a behaviour change to make in Swift too.
- New logic goes into a pure module in `js/` with conformance cases, never into app.js, so the port never has to dig it out of
  screen code.
- New device features go through `platform` (web and native implementations side by side), never `navigator` directly.
