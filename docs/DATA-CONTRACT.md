# Insulin Buddy data contract (version 1)

What the app stores, in words. `js/core/schema.js` checks the same rules in code. If you change one, change the other.
This is the file a native app, a backup tool or another device must agree with. Anything it reads should be checked with the
same rules; anything it writes must pass them.

## The saved state
One JSON object, kept on the device (key `insulinBuddy.v2`), in the cloud (Supabase `app_state`), and in backup files.

| Field | Type | Meaning |
|---|---|---|
| `schemaVersion` | number | State layout version (now 2). Set by `normalizeState` in `js/state.js`. |
| `settings` | object | Everything under *Settings* (below). |
| `settingsUpdatedAt` | number (ms) | When settings last changed. The newer side wins when devices merge, except on a device's first sync with the account (it holds none of the account's meals and hasn't recorded the account as its settings' owner): the account's settings win (2.69.1). Adding a `ratioHistory` record alone does not change it. |
| `library` | list of foods | The food library. |
| `recipes` | list of recipes | Saved recipes. |
| `history` | list of entries | Logged meals, corrections, basal doses and activities, newest first. |
| `deleted` | `{history, library, recipes}` | Id → time of deletion, so deletions reach other devices. Pruned after 90 days. |

Every food, recipe and entry has a text `id`, unique within its list, and gets `updatedAt` (ms) whenever it changes.
Times are milliseconds since 1970 (`ts`). Glucose and insulin are always stored in **mg/dL** and **units**; `settings.units`
only changes how glucose is shown and typed.

## History entry: meal or correction
| Field | Type | Notes |
|---|---|---|
| `id`, `ts` | text, number | Required. |
| `mealType` | text | `breakfast`, `lunch`, `dinner`, `snack` or `correction`. |
| `periodName` | text | The time-of-day bracket in force, lower case (`morning`). May be empty. |
| `items` | list | Empty for Eating Out. Each: `refType` (`food`, `recipe`, or `quick` for the Fast carbs chips and for a food added from its label without saving it, whose `refId` is null), `refId`, `name`, `grams`, `carbs`, `kcal`, `carbsPer100g`, `kcalPer100g`, optional `quantity`, `unitLabel`, `gramsPerUnit`, `gi`, and `per100` (`protein`, `fat`, `salt` per 100 g, each optional; only on a `quick` food added from its label, 2.143.0). |
| `totalCarbs`, `totalKcal` | number | 0 when carbs were not counted. |
| `carbsUnknown` | boolean | True for Eating Out. |
| `carbsEstimated` | boolean, optional | 2.104.0: the carbs are a best guess (unknown food, or a shared dish). The dose was worked out as usual. Present (true) only on an entry with counted food; never on Eating Out. Ratio and glucose statistics leave these meals out unless "All meals" is chosen; carb and calorie totals keep them. |
| `sportAfter` | boolean, optional | 2.110.0: set by hand in Edit Meal only when it disagrees with what the app finds by itself. Absent = decided from the history: a meal (not a treated low) is "sport after" when a workout (moderate or hard activities joined, 30 min or more) starts from 15 min before it to 3 h after it. true = sport after it even with no workout logged; false = not, even with one. A sport meal logged at an everyday ratio counts with the first activity ratio (Sport) in the ratio statistics; its saved ratio, dose and everything sent to Nightscout / Apple Health are unchanged. |
| `knownKcal` | number ≥ 0, optional | 2.76.0: calories typed for an Eating Out meal; used instead of the estimate from its insulin. Absent = not known. |
| `glycemicLoad` | object or null | From the items' GI. |
| `mealDose` | number ≥ 0 | Units. The saved dose is exactly what the calculator showed. |
| `correctionDose` | number | Units; positive adds to the meal dose, negative (since 2.31.0) is a reduction taken off it. `mealDose + correctionDose` is the injected total and never goes below 0. |
| `extraDose` | number, optional | (2.67.0) Units changed by hand. Positive: added on top of the calculated dose, INCLUDED in `mealDose` (or in `correctionDose` when the entry has no meal part, i.e. `mealDose` < `extraDose`). Negative (2.68.0): taken off, INCLUDED in `correctionDose`, never more than the dose. Totals never add it again. Absent when nothing was changed. |
| `cappedFrom` | number | Present only when the maximum-dose cap reduced the dose. |
| `noInsulin` | boolean | Carbs logged with no insulin (treating a low, unless `notLow`). |
| `notLow` | boolean, optional | 2.154.0: true with `noInsulin`: the carbs were had without insulin but not for a low (a drink, a snack). Left out of every treated-low figure. Absent = a treated low. |
| `glucose` | number or null | Reading used for the correction, in mg/dL. |
| `ratioLabel`, `ratioValue` | text, number or null | The carb ratio used (1 unit per `ratioValue` g). |
| `profile` | text (optional) | 2.115.0: the dosing profile in use when the meal was logged (e.g. "Bologna"), only when profiles are on. Never used for a dose. |
| `ns` | object | Nightscout sync state: `status` (`synced`/`failed`), `error`, `warn`. |
| `hk` | object, optional | 2.109.0: Apple Health delivery state, same shape as `ns`; only the iPhone app (docs/IOS-PORT.md) writes it. |

## History entry: basal
`entryType: "basal"` and `mealType: "basal"`, plus `basalDose` (units ≥ 0) and `basalSlot` (`am` before 14:00, else `pm`). Since 2.89.1 a basal entry may also carry `basalInsulin` (an id from `BASAL_INSULINS` in js/basal-insulin.js), `basalInsulinName` (for `other`) and `basalPerDay` (1 or 2); entries without them are the plan's `legacyInsulin`, twice a day. A once-a-day dose takes the slot chosen in `settings.basalPlan`, whatever the time.
The meal fields are present but zero. Basal never feeds the meal-dose calculation.

## History entry: activity (2.48.0)
`entryType: "activity"` and `mealType: "activity"`, plus `activityType` (`walk`, `run`, `cycle`, `gym`, `hiit`, `swim`, `sport`,
`yoga`, `ski` (2.158.0), `other`), `activityName` (text, only for `other`), `durationMin` (minutes ≥ 0, required), `intensity` (`light`,
`moderate`, `hard`) and `note` (text, may be empty). `ts` is when it started. The meal fields are present but zero; an activity
never feeds a dose, active insulin, carbs on board, trends or meal stats. Nightscout gets it as a plain Note.

## Food
`name` (required), `carbs` per 100 g (required, ≥ 0), optional `kcal`, `protein`, `fat`, `salt`, `gi`, `category`, `notes`,
`favorite`, `usageCount`. Category `bought` (shown as Shop-bought, 2.144.0) marks ready-made foods, such as one saved from its label. Per-unit foods (a biscuit, a pint) set `unitBased: true`, `unitLabel` (a name such as `bag`, never an
amount such as `1 bag`) and `gramsPerUnit` (> 0). Optional `source` (2.69.0): `label` (from the pack) or `estimate` (a typical
value); absent or null = not said. `estimated` lists fields filled from typical values by "Fill in missing details".
Optional `icon` (2.112.0): one of the app's icon names (`FOOD_ICON_NAMES` in js/food-icons.js, e.g. `pasta`) picked by hand;
absent or null = automatic (from the name, else the category). An unknown name is ignored when drawn.
Optional `barcode` (2.161.0): 13 or 8 digits, on a food saved after a scan; scanning it again picks this food.

## Recipe
`name` (required), `items` (each `foodId`, `name`, `grams` > 0, `carbsPer100g`, `kcalPer100g`; the rates are a snapshot so the
recipe survives its foods changing; since 2.69.0 the app shows when a linked food's figures differ and updates them only
when asked), `finalWeight` (g, total cooked weight), `rawWeight`, `category`, `notes`, `favorite`, `usageCount`, optional `icon` (as for a food).

## Settings
Required: `isf` (mg/dL per unit), `target` (mg/dL), `maxDose` (units), `units` (`mgdl`/`mmol`), `timeRatios` (at least one
bracket: `id`, `name`, `start`, `end` as `HH:MM`, `ratio`; a bracket may wrap past midnight; optional `days`, a list of weekday numbers 0=Sunday..6=Saturday, limits it to those days, absent or all seven = every day. Brackets may overlap: a day-limited one beats an every-day one, and fewer days beats more, then list order). Also `activityRatios`,
`insulinModel` (`peakMinutes`, `diaMinutes`), `carbAbsorptionMinutes`, `rounding`, appearance and Nightscout options.
`basalActivity` (2.56.0, optional): `enabled` (boolean), `reducePct` (1–50, or null = not set, no suggestion),
`minMinutes` (5–240, for a workout: moderate/hard pieces under 15 min apart add up), `lookbackMin` (15–240). It only shapes a suggestion in the basal sheet; nothing is stored on the basal entry.
`idealRule` (2.130.0, optional): the assumptions of the ideal ratio (Trends "Ratio by time of day" and the full report): `lowCheck` (`glucose` (default): carbs with no insulin count as a low treatment only when a reading from `lookBeforeMin` before to 5 min after was at or below `lowBelowMgdl`; `all`: always, as before), `lowBelowMgdl` (54–126, default 81 = 4.5 mmol/L), `lookBeforeMin` (5–60, default 20), `noReading` (`count` (default) / `skip`), `countCorrections`, `countNextMealCorrection`, `countExtras` (booleans, default true), `minMeals` (1–20, default 3), `closePct` (1–25, default 5), `stepPct` (5–50, default 15). Absent = defaults. Cleaner: `idealRule` (js/ideal-rules.js). Never used for a dose.
`basalBaseline` (2.61.0, optional): `{ am, pm }`, the person's usual morning / evening basal in units (above 0, up to 200, two
decimals), or null = not set. The basal sheet starts from it (else the last dose in that slot) and checks big changes against it; nothing is calculated from it.
`calories` (2.62.0, optional): `sex` (`male`/`female` or null), `birthYear`, `heightCm` (120–230), `weightKg` (30–250), each null = not set,
`lifeFactor` (1.1–1.8, default 1.3: everyday moving, not exercise), `mealSplit` (2.121.0: `"uk"` (default) or `"it"`, which published split of the day's need gives the ideal per meal in Today's calories; display only), `eatingOutKcal` (2.63.0: 0–5000, default 900, kcal for an eating-out meal with no insulin or ratio to work from; null = not counted), `eatingOutMultiplier` (2.65.0: 1–5, default 2; an eating-out meal counts (its meal units + corrections in the next 4 h until the next meal) × its ratioValue × 4 kcal/g × this; null = always the fixed figure) and `dayOneOffs` (2.72.0, optional: `{ "YYYY-MM-DD": [{ id ("once-…"), name, unit, kcalPerUnit, count 0–50 }] }`, items had on that day only, at most 12 a day, the latest 120 days), `dayExtras` (2.66.0, optional: `{ "YYYY-MM-DD": { <extra id>: count 0–50 } }`, a day's own amounts where they differ from the usual `perDay`; the latest 120 days; unknown ids dropped) and `extras` (at most 12: `id`, `name`, `unit`, `kcalPerUnit` 0–2000,
`perDay` 0–50, optional `proteinPerUnit` / `carbsPerUnit` / `fatPerUnit` / `saltPerUnit` (2.81.0, grams per unit, 0–1000; set when added from the library; one-off items in `dayOneOffs` may carry them too), `meals` (2.75.0; 2.74.0 saved a single `meal`, still read) a list of `breakfast`/`lunch`/`dinner`/`snack`, empty = every logged day; with meals, the amount is split evenly between them and each meal logged with its foods brings its share), `days` (2.78.0, weekday numbers 0=Sunday..6=Saturday, empty or all seven = every day; on other weekdays its usual amount is 0, a count set for that day still wins), optional `notWith` (2.111.0, up to 12 words of 2–40 characters; only used with `meals`: a meal of those types logged that day with a food whose name contains one of them, ignoring case and accents, brings none of it; a count set by hand for the day wins), optional `notWithFoods` (2.118.0, up to 40 `{ key: "food:<id>"|"recipe:<id>", name }` picked from the library; same rule as `notWith`, a meal item matching by its refType:refId, or by the same name when it has none), things eaten daily but never logged. Only drawn in the Trends Calories card; never used for a dose.
`ratioHistory` (2.60.0, optional): `[{ ts, ratios: [{ id, name, ratio, kind }] }]`, a dated snapshot each time a ratio, bracket name or the set of
brackets changes (at most 400). Sync keeps both devices' records. Only drawn in Trends; never used for a dose.
`dosingProfiles` (2.115.0, optional): null = off, or `{ active, list: [{ id, name, timeRatios, activityRatios, basalBaseline }] }`
(2 to 6 profiles, names unique ignoring case, up to 24 letters). The live `timeRatios`, `activityRatios` and `basalBaseline` are
always the ones in use and the only ones a dose reads; the active profile's copy is refreshed from them on every save, and switching
(by hand only) copies the chosen profile into them. Correction factor, target, maximum dose and everything else are shared.
Rules: js/dosing-profiles.js.
Secrets (the Nightscout token) are stored per URL outside the state and are never part of a backup.

### The rest of the settings (2.108)
Each of these objects has a cleaning function that IS its rule: anything odd falls back to the default, so a port should
call (or copy) the cleaner on every read rather than trust the stored value. Their behaviour is pinned down in
`tests/conformance/features.json` and `supplies.json`.

| Field | Shape | Cleaner |
|---|---|---|
| `pens` (2.87.0) | `{ bolus, basal }`, each `{ enabled, capacity (1–3000 u, default 300), prime (0–10 u; the app counts none since 2.93.1), startedAt (ms or null), startUnits (units in it when tracking started, null = full), discardDays (1–365 or null), insulin (basal insulin id or null) }`. Units left are worked out from the log every time; nothing is stored per dose. | `pensRule` (js/pens.js) |
| `sensor` (2.95.0) | `{ enabled, type (libre3, libre2, g7, g6, simplera, other), wearDays (fixed by type; 1–30 in half days for other), graceHours (fixed by type; 0–48 for other), startedAt }` | `sensorRule` (js/sensors.js) |
| `supplies` (2.91.0) | `{ enabled, countNeedles, needlesFrom, places: [{ id, name, hidden? }] (travel kit id "travel" always present, at most 6 homes), active (place id), usedFrom: [{ at, place }], holiday: { since, home } or null, boxes: [{ id, place, item (needles, bolusPen, basalPen, sensors), insulin (basal insulin or sensor type, else null), count 1–1000, expiry "YYYY-MM-DD" or null, addedAt }], events: [{ id, at, type: "move" { from, to, item, insulin, count, all?, lot? (2.142.0: the very box it came from; without it, the one expiring first) } / "fix" { lot, count?, expiry? } / "pen" { place, item, insulin, lot? } }], stash: { months 1–12 (3), leadDays 0–60 (7) }, use (2.146.0: what you say you use a day, null = estimate): { needles, bolusUnits, basalUnits }, usedPens (2.147.0: pens in use counted in the travel kit): { bolus, basal, sensor (2.148.0, the sensor worn) }, pouch (My borsino, always there since 2.150.0): { size 1–100 (10) }; its needles are lots in place "borsino" (added by `suppliesRule`, never stored in `places`), set by events "count" { count } and filled by moves to "borsino" }`. What is left is never stored: `replay` works it out from boxes, events and the log. | `suppliesRule` (js/supplies.js) |
| `basalPlan` (2.89.1) | `{ insulin (id from BASAL_INSULINS or null), customName (for other), perDay 1 or 2, onceSlot am/pm, legacyInsulin }` | `basalPlan` (js/basal-insulin.js) |
| `basalActivity`, `basalBaseline`, `calories` | described above | `calorieRule` (js/calories.js) for calories |
| `palette`, `darkMode`, `darkModeAuto`, `backgroundPattern` (none, doodles, abstract, ...), `backgroundPatternSize` (small, medium, large), `backgroundPatternTone` (color, mono), `customBackground` (null = theme default) | appearance only | js/palettes.js, js/pattern-sets.js |
| `showRecentMeals`, `checkAfterHours` (0 = off), `reduceBelowTarget`, `iobAwareCorrection`, `useLearnedAbsorption`, `learnedAbsorption` | behaviour switches; `reduceBelowTarget` and `iobAwareCorrection` change doses and are covered by dose.json | js/calc.js |
| `nightscoutUrl`, `nsFormat` (combined, split), `nsSyncEdits` | Nightscout; the token is NOT here | js/nightscout.js |
| `seededRecipes` | ids of ready-made recipes already added once, so a deleted one isn't added back | js/seed-recipes.js |

### More entry fields
- `mergedFrom` (2.83.0): on a meal made by merging others, the original entries (each a full entry), so it can be split back.
- `source: "appleHealth"` on an activity imported from an Apple Health workout; its id is `hk-<workout id>` so the same workout is never imported twice, and its note carries the Watch's calories (`From Apple Health · 240 kcal ...`).
- Meal items may carry `portion` (the chip used, "1/3" or "Whole") alongside the exact `quantity` or `grams`.

## Other things on the device (not in the state)
All keys start `insulinBuddy.`. A native app keeps the first group somewhere durable (the Keychain for the secrets) and can
treat the rest as preferences that may be lost.

| Must keep | Meaning |
|---|---|
| `v2` | The saved state above (encrypted when a passphrase is set). |
| `storageVersion` | Migration level (js/core/storage.js `STORAGE_MIGRATIONS`). |
| `lock`, `durableKey`, `faceIdCredentialId` | Passphrase verifier and Face ID unlock (secrets: the Keychain on iOS). `sessionKey` is in session storage and dies with the app. |
| `nsOutbox` (`nsQueue` before it) | Unsent Nightscout writes. Losing it loses those writes. |
| `healthOutbox` | iPhone app only (2.109.0): unsent Apple Health writes, same shape. |
| `pendingSync`, `settingsOwner` | Cloud sync bookkeeping: a change not yet uploaded, and which account this device's settings belong to (2.69.1). |
| IndexedDB `insulinBuddyBackups` | Rolling local snapshots of the whole state (js/backup.js `LocalBackups`), the safety net under sync, import and delete-all. `lastSnapshot` holds when the last one was taken. |
| `healthSent`, `healthSentAt`, `healthShortcut`, `healthInboxSeen` | What already went to Apple Health through the Shortcut (so nothing is sent twice) and which imported workouts were seen. Not needed once HealthKit writes directly. |

| Can be lost | Meaning |
|---|---|
| `draft`, `recipeDraft` | The meal / recipe being built. |
| `place`, `dosingOpen`, `activityFilter`, `guessFilter`, `idealWindowHours`, `ratioTimeBracket` | Screen to reopen and view choices. |
| `glucoseRecent2`, `liveGlucose` | Glucose caches. |
| `checkReminder`, `lowAutoOff`, `sensorCheck`, `penNoticeDismissed`, `supplyNoticeDismissed`, `welcomeDone`, `welcomePending` | Reminders and notices already shown or dismissed. |
| `diag` | Diagnostics log. |
| `theme`, `input` | Light/dark hint for the first paint; this device's Layout choice ("touch" or "mouse"). |

## Rules for any app that reads or writes this
1. Check with the validators; skip records with **errors**, keep records with warnings.
2. Never drop unknown fields on an entry you are only passing along.
3. Never overwrite stored data with an empty copy; deletions go through `deleted`.
4. Changing a field's meaning means a new `CONTRACT_VERSION` and a migration, not a silent change.
