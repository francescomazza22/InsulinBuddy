# Version numbers

Insulin Buddy uses semantic versioning: **MAJOR.MINOR.PATCH**, e.g. 2.128.2.

| Part | Goes up when | Resets | Examples |
|---|---|---|---|
| MAJOR | A change older versions can't read or follow: the stored data, backup or sync format changes so an older copy of the app would misread it (a new `SCHEMA_VERSION` in js/state.js, an incompatible backup format) | MINOR and PATCH to 0 | 2.0.0: multi-device sync and the new storage format |
| MINOR | Something new you can see or use: a feature, a screen, a setting, a new kind of entry, a new insight | PATCH to 0 | 2.127.0 pens in their makers' colours; 2.128.0 sensors in Libre yellow |
| PATCH | Fixes and small adjustments to what is already there: a bug, wording, layout, colours, speed, tests, under-the-hood work | — | 2.128.1 the glucose pill matching the glucose screen |

When a release has both something new and fixes, the larger part wins (MINOR).

## Rules
- Every release moves exactly one step up from the release before it: PATCH + 1, or MINOR + 1 with PATCH 0, or MAJOR + 1 with MINOR and PATCH 0. No skipped or repeated numbers.
- A released number is never changed or reused, even if the release is undone. An undo is a new release (2.90.1 undid 2.90.0), and both stay in the changelog.
- No leading zeros and no labels (`-beta` and the like). The app has one user and goes straight to `main`.
- The same number goes in four places: `CHANGELOG[0].version` (js/changelog.js), `CACHE_VERSION` (sw.js), `version` (package.json), and the commit message (`2.128.2: …`). diagnose.html takes it from `node tools/make-diagnose.mjs`.
- `tests/unit/versioning.test.js` enforces the format, order, steps and that the four places match.

## History
Checked on 2 Dec 2026: all 275 releases from 1.0.0 to 2.128.2 follow this scheme. The 2.90.0 note was missing (its undo, 2.90.1, removed it) and was put back. Older releases weren't renumbered: about 20 were borderline between MINOR and PATCH, but renumbering one changes every number after it, and those numbers are used in commits, notes and code comments.
