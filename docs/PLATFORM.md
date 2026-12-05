# Platform layer

Everything the app needs from the device that differs between a web page and a real iOS app lives behind one object, `platform` (`js/core/platform.js`). The rest of the code never touches `navigator` or a plugin directly for these jobs, so a native build swaps one object.

| Port | Web (today) | Native iOS (planned) |
|---|---|---|
| `files.save` | temporary download link | share sheet / Files (Capacitor Filesystem + Share) |
| `clipboard.copy` | Clipboard API, old-style fallback | Capacitor Clipboard |
| `notifications.schedule/cancel` | unsupported (calendar file is used) | UNUserNotificationCenter local notifications (@capacitor/local-notifications) — fires with the app closed |
| `health.*` | unsupported | HealthKit: write insulin delivery + carbohydrates, read glucose (a Capacitor HealthKit plugin or a small Swift plugin) |
| `biometrics.available` | WebAuthn platform authenticator | LocalAuthentication (Face ID) |
| `haptics.tap` | `navigator.vibrate` where present | UIImpactFeedbackGenerator (@capacitor/haptics) |
| `openLink` | `window.open` | SFSafariViewController / Browser |

Rules: a port never throws; what a platform can't do answers `{ ok:false, reason:"unsupported" }` (or `false`). `capabilities()` says what works so the UI can hide or explain things.

## Using it
- The app builds `platform` once (`createWebPlatform(window)`); a native shell can set `window.__ibPlatform` before the app loads to provide its own.
- Today wired: file export (`downloadText`), copy (`copyText`), and after-meal reminders (scheduled when the platform supports it; no-op on the web, where the calendar file remains the route).
- `createMemoryPlatform({ health:true, notifications:true })` is a recording test double; it also lets you try native behaviour in tests.

## Apple Health as a destination
`js/core/health-target.js` is a `SyncTarget` over `platform.health`, so it plugs into the same offline-safe `Outbox` as Nightscout: meals/corrections become "bolus" insulin samples plus carbohydrate samples, basal doses become "basal" samples; edits replace and deletes remove. app.js adds it to `entryTargets` only when `platform.health.available()` is true (the iPhone app); on the web it is never created.

## The native implementation (2.109.0)
`js/core/platform-capacitor.js` is the same object for the iPhone app built with Capacitor (docs/IOS-PORT.md). app.js picks it
when `window.Capacitor.isNativePlatform()` is true; on the web it is never used. It covers files (share sheet), clipboard,
notifications that fire with the app closed, haptics, links and Apple Health (through `native/ios-plugin/HealthPlugin.swift`).
The Health target IS registered there, so every logged entry also goes to Apple Health. Still missing: Face ID unlock
(`biometrics.available` answers false; the passphrase works). The Swift side is compiled for the first time on the Mac.
