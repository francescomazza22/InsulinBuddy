# Version numbers

Insulin Buddy uses semantic versioning: **MAJOR.MINOR.PATCH**, e.g. 2.100.5.

| Part | Goes up when | Resets | Examples |
|---|---|---|---|
| MAJOR | A change older versions can't read or follow: the stored data, backup or sync format changes so an older copy of the app would misread it (a new `SCHEMA_VERSION` in js/state.js, an incompatible backup format) | MINOR and PATCH to 0 | 2.0.0: multi-device sync and the new storage format |
| MINOR | Something new you can see or use: a feature, a screen, a setting, a new kind of entry, a new insight | PATCH to 0 | 2.100.2 pens in their makers' colours; 2.100.3 sensors in Libre yellow |
| PATCH | Fixes and small adjustments to what is already there: a bug, wording, layout, colours, speed, tests, under-the-hood work | — | 2.100.4 the glucose pill matching the glucose screen |

When a release has both something new and fixes, the larger part wins (MINOR).

## Rules
- Every release moves exactly one step up from the release before it: PATCH + 1, or MINOR + 1 with PATCH 0, or MAJOR + 1 with MINOR and PATCH 0. No skipped or repeated numbers.
- A released number is never changed or reused, even if the release is undone. An undo is a new release (2.71.2 undid 2.71.1), and both stay in the changelog.
- No leading zeros and no labels (`-beta` and the like). The app has one user and goes straight to `main`.
- The same number goes in four places: `CHANGELOG[0].version` (js/changelog.js), `CACHE_VERSION` (sw.js), `version` (package.json), and the commit message (`2.100.5: …`). diagnose.html and js/release.js (what the app shows as its version) take it from `node tools/make-diagnose.mjs`.
- `tests/unit/versioning.test.js` enforces the format, order, steps and that the four places match.

## History
- 2 Dec 2026 (2.100.5): all releases checked against this scheme. The 2.71.1 note was missing (its undo, 2.71.2, removed it) and was put back.
- 2 Dec 2026 (2.100.6): every release was reviewed against the table above and renumbered from 1.0.0. 40 releases became patches and 12 became minor releases, and every later number moved with them, so the app went from 2.128.2 to 2.100.6. The changelog, code comments, tests and docs use the new numbers. Commit messages from before then keep the old ones: docs/VERSION-MAP.md matches them.
