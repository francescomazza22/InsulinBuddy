import { saveReportPdf } from "./js/pdf-report.js";
import { sanityPool, doseSanity } from "./js/dose-sanity.js";
import { escapeHtml, escapeAttr, round1, formatQty, dayKeyFromTs, timeAgo, makeId, redact, parseDecimalInput, signedChange } from "./js/util.js";
import { convertGlucose, convertDosingSetting, roundDose as roundDoseWith, roundSignedDose as roundSignedDoseWith, activeAt, compoundGiInfo, computeDose, checkDoseConsistency, planDose, planEditDose, capDoseParts, giBand, niceScale, buildTrendBuckets, summarizeTrends, mealTypeBreakdown, absorptionMinutesForEntry as absorptionForEntry, iobFraction, cobGrams, glucoseTrendArrow, glucoseRangeClass, glucoseRangeLabel, basalByDay, summarizeBasal, ratioWasApplied, ratioByBracket, idealRatioByBracket, cleanExtraUnits, EXTRA_MAX_UNITS, BASAL_ACTIVITY_DEFAULTS, BASAL_ACTIVITY_LIMITS, basalActivityRule, activitiesBeforeBasal, basalActivitySuggestion } from "./js/calc.js";
import { dosingChanges } from "./js/dosing-changes.js";
import { SCHEMA_VERSION, normalizeState as normalizeStateWith, makeFingerprint, stampChanges, mergeStates, statesEquivalent, prepareRestoredState, neverSyncedHere } from "./js/state.js";
import { NightscoutClient, NsOutbox, nsToken, nsBaseUrl, nsConfigured, nsDetails, nsMaskToken, treatmentsForEntry, entriesToGlucoseRows } from "./js/nightscout.js";
import { createDiag, hookGlobalErrors } from "./js/diag.js";
import { postMealCurves, outcomeByBracket, foodImpact, correctionEffectiveness, iobStacking, overnightStats, weekdayWeekend, lowTreatmentUsual, lastTimesFor, isfToMgdl, activityGlucose, activityImpact, ACTIVITY_AFTER_HOURS } from "./js/insights.js";
import { expectedFromInsulin, EXPECTED_FLOOR, observedCarbs, cobAt, learnAbsorption, gapSummary, onBoardEffect } from "./js/glucose-model.js";
import { buildForecastLibrary, glucoseForecast, forecastSummary, forecastTrackRecord } from "./js/glucose-forecast.js";
import { createGlucoseHistoryCache, idbGlucoseStorage } from "./js/glucose-history-cache.js";
import { SIDE_HOURS, sideEvents, sidePoints, sideSummary } from "./js/side-glucose.js";
import { summarizeSync } from "./js/sync-status.js";
import { SEED_RECIPES } from "./js/seed-recipes.js";
import { CHANGELOG } from "./js/changelog.js";
import { titleBadge, statusIcon, iconSvg, emptyIcon, CARD_ICONS } from "./js/card-icons.js";
import { ratioAdvice, adviceReason } from "./js/ratio-advice.js";
import { idealRule, isDefaultIdealRule, lowReadingCheck, lowThresholdIn, lowThresholdFrom, IDEAL_RULE_DEFAULTS, IDEAL_RULE_LIMITS } from "./js/ideal-rules.js";
import { fillMissingFoodDetails, stillBlank, applyPublishedGi } from "./js/food-reference.js";
import { fieldSvg } from "./js/doodle-field.js";
import { abstractSvg } from "./js/abstract-field.js";
import { PATTERN_SETS, PATTERN_SET_IDS, patternSetSvg } from "./js/pattern-sets.js";
import { recordRatioChange, ratioTimeline, ratioChanges } from "./js/ratio-history.js";
import { mergeMeals, mergeBlockReason, mergeSources } from "./js/merge-meals.js";
import { dailyCarbsSummary, overBar } from "./js/daily-carbs.js";
import { modeChipLabel, glucoseSuggestion, logButtonLabel, doseBreakdownText, lowSwitchOffApplies } from "./js/calc-labels.js";
import { solveSwap, carbsForGrams, canAdjust, setGrams } from "./js/swap.js";
import { glucoseAxisTicks, percentile, dailyPatternBuckets, daysSpanned, estimatedA1c, extendedGlucoseStats, dailyStats, glucoseSummaryStats, timeInRangeBreakdown, glucoseGuideRows, TIME_IN_RANGE_BANDS, preferLiveReadings, preferLiveEntries, readingAgeShort, glucoseGapPaths } from "./js/glucose-stats.js";
import { randomBytes, toB64, fromB64, deriveKey, encryptString, decryptString, isEncryptedPayload, exportKeyRaw, importKeyRaw } from "./js/crypto.js";
import { LocalBackups, shouldAutoSnapshot } from "./js/backup.js";
import { slotUsage, sortBySlotUsage, doseBadge, groupByDay, takeEntries, matchesQuery, recentDistinctMeals, mealLabel, dosingSummary, insulinStats, isBasalEntry, basalSlotForTime, basalSlotLabel, lastBasalDose, basalDoseCheck, makeBasalEntry, basalBaseline, basalStartDose, basalVsUsual, BASAL_BASELINE_DEFAULTS, isNonMealEntry, entryCountText, PAGE_SIZE } from "./js/history.js";
import { PENS_DEFAULTS, PEN_SIZES, penRule, pensRule, newPen, setUnitsLeft, penStatus, penSummary, afterDose, leftText, PEN_ALERT_MAX } from "./js/pens.js";
import { SENSOR_TYPES, SENSOR_DEFAULTS, sensorRule, sensorStatus, sensorLeftText, newSensor, sensorTypeName, sensorShortName, latestSensorChange, sensorGaps, sensorStartAdvice } from "./js/sensors.js";
import { SUPPLIES_DEFAULTS, SUPPLY_ITEMS, TRAVEL_ID, MAX_PLACES, NEEDLE_LOW_DAYS, suppliesRule, homePlaces, shownPlaces, placeName, replay, placeStock, supplyAlerts, needlesPerDay, dayText, lotName, fmtDate, addBox, moveLots, suggestPicks, mergeKit, fixLot, openBox, usePen, switchPlace, enableSupplies, packSuggestion, addPlace, renamePlace, removePlace, penChoices, EXPIRY_SOON_DAYS, hasVariant, usageRates, stashPlan, MONTH_DAYS, PEN_BOX, penBoxes } from "./js/supplies.js";
import { basalDue, dueClock } from "./js/basal-due.js";
import { BASAL_INSULINS, BASAL_PLAN_DEFAULTS, basalPlan, updatePlan, insulinName, insulinInfo, planName, planSlots, entryBasalKind, sameBasalKind, planEntryFields } from "./js/basal-insulin.js";
import { ACTIVITY_TYPES, INTENSITIES, DURATION_CHIPS, ACTIVITY_MAX_MINUTES, ACTIVITY_NAME_MAX, ACTIVITY_NOTE_MAX, isActivityEntry, isIntensity, activityLabel, intensityLabel, formatDuration as formatMinutes, activityCheck, makeActivityEntry, applyActivityEdit, lastActivity, describeActivity } from "./js/activity.js";
import { createDialogs } from "./js/dialogs.js";
import { installClearButtons } from "./js/clear-field.js";
import { swipeAxis, swipePos, swipeSettle, swipeVelocity, daySwipeResult, daySwipeOffset, flickVelocity } from "./js/swipe.js";
import { drinkKind, drinkServings, parseDrinkServing } from "./js/drink-servings.js";
import { parseSpokenMeal, amountTextFor } from "./js/voice-meal.js";
import { parsePortion, parseQuantity, QUANTITY_CHIPS, QUANTITY_WHOLE, FRACTION_CHIPS, WHOLE_CHIP, fractionLabel, slicesLabel } from "./js/portion.js";
import { PALETTES, DEFAULT_PALETTE, paletteId, RATIO_COLOURS, refreshRatioColours } from "./js/palettes.js";
import { toMinutes, inRange, ratioAt, ratioMatch, bracketDays, daysLabel, DAY_NAMES, autoMealType, formatDuration, clampNum, normalizeTime } from "./js/core/time.js";
import { readRecipeForm, recipeFingerprint, formHasContent, parseRecipeDraft, RECIPE_DRAFT_KEY, RECIPE_AUTOSAVE_MS } from "./js/recipe-draft.js";
import { toCsv, parseCsv, recipeTotals as recipeTotalsWith, parseLibraryFile, mergeLibrary, repairRecipe, sortLibraryItems } from "./js/core/library.js";
import { buildMealEntry, adjustUsage } from "./js/core/meal-entry.js";
import { FOOD_SOURCES, foodSource, cleanUnitLabel } from "./js/core/food-fields.js";
import { linkIngredients, staleIngredients, refreshIngredients, refreshEffect, recipesUsingFood, staleText } from "./js/recipe-check.js";
import { validateState, validateEntry, validateFood, validateRecipe, hasErrors, summarizeProblems } from "./js/core/schema.js";
import { createCloudSync, supabaseCloudTarget } from "./js/core/cloud-sync.js";
import { createHeartbeat } from "./js/heartbeat.js";
import { bolusOverTime, bolusRangeId, hasAnyBolus, BOLUS_RANGES, DEFAULT_BOLUS_RANGE } from "./js/bolus-trend.js";
import { sensorGap, nextPollAt, needsFullRefresh } from "./js/glucose-poll.js";
import { groupEvents, logHealth, isSyncStuck } from "./js/core/problems.js";
import { createWebPlatform, assertPlatform } from "./js/core/platform.js";
import { createCapacitorPlatform, isCapacitorNative } from "./js/core/platform-capacitor.js";
import { healthTarget } from "./js/core/health-target.js";
import { Outbox } from "./js/core/outbox.js";
import { createStorage, localStorageBackend, runMigrations, STORAGE_MIGRATIONS } from "./js/core/storage.js";
import { workoutsToActivities, awaitingIntensity, mayBeDoubleCounted, intensityUpdates, INBOX_KEEP_MS } from "./js/health-import.js";
import { dayBounds, shiftDay, dayTimeline, readingNear, stackRows, eventsBetween, glucoseAfter } from "./js/day-timeline.js";
import { sessionLevel, primaryTotp, verifyCode, startTotpSetup, cancelTotpSetup, removeTotp, signOutOtherDevices, groupSecret, cleanTotpCode, validTotpCode } from "./js/mfa.js";
import { isCarbGuess, keepGuessFlag, guessSkip, anySkip, guessSummary, GUESS_FILTERS, DEFAULT_GUESS_FILTER } from "./js/carb-guess.js";
import { sportAfterIndex, sportOverride, gapText as sportGapText } from "./js/sport-after.js";
import { nearActivity, activitySkip, keepActivityRatioMeals, countNearActivity, tileMeals, carbsPerUnit, breakfastByActivity, activitySummary, ACTIVITY_FILTERS, NEAR_BEFORE_HOURS, NEAR_AFTER_HOURS } from "./js/activity-stats.js";
import { nutrientSummary, per100Index, compareToGuide, NUTRIENTS, missingReport, CHECKED_FIELDS } from "./js/nutrients.js";
import { foodNameMatches } from "./js/food-search.js";
import { profilesOn, activeProfile, profileList, startProfiles, syncActiveProfile, profilePreview, switchProfile, addProfile, renameProfile, removeProfile, stopProfiles, copyProfile, valuesOf, namesInOtherProfiles, profileNameProblem, MAX_PROFILES, STARTING_PROFILES } from "./js/dosing-profiles.js";
import { foodTileHtml, iconTileHtml, autoFoodIcon, isFoodIcon, FOOD_ICON_LABELS, FOOD_ICON_ORDER } from "./js/food-icons.js";
import { healthShortcutUrl, healthBatchUrl, HEALTH_MODE_KEY, HEALTH_SENT_KEY, readMode, readSent, pendingForHealth, markSent, triggersSend } from "./js/health-shortcut.js";
import { WELCOME_KEY, WELCOME_STEPS, WELCOME_PROGRESS_STEPS, shouldShowWelcome, nextWelcomeStep, prevWelcomeStep, welcomeProgress, readWelcomeDosing, applyWelcomeDosing } from "./js/welcome.js";
import { weekdayOf, mealTypesForDay, MEAL_KINDS, extraFromFood, extrasForDay, mealFoodsForDay, usualMealFoods, NOT_WITH_FOODS_MAX, kcalByMeal, usualByMeal, mealBreakdown, MEAL_SLOTS, idealByMeal, MEAL_SPLITS, setDayExtra, setDayCount, resetDay, addDayOneOff, ONE_OFFS_MAX, dayKeyOf, eatingOutEstimates, eatingOutKcalFromInsulin, EATING_OUT_CORRECTION_HOURS, KCAL_PER_G_CARB, todayCalories, calorieRule, calorieSummary, missingDetails, restingKcal, extrasKcal, cleanExtra, LIFE_FACTORS, CALORIE_DEFAULTS, CALORIE_LIMITS } from "./js/calories.js";


  const STORAGE_KEY = "insulinBuddy.v2";

  // ================= Cloud sync (optional) =================
  // Fill these in after creating a free Supabase project (see README.md).
  // Left as placeholders, the app works exactly as before: local-only,
  // stored in this browser. The anon key is meant to be public — it's
  // useless without the Row Level Security policies set up in the SQL
  // script, which restrict every row to its owning user.
  const SUPABASE_URL = "https://igfunxofpkenyrzlcyyv.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_bi30N-e36pzW0qhEl_AXtA_SRARSbY4";

  const cloudConfigured = SUPABASE_URL !== "YOUR_SUPABASE_URL" && SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY";
  const supabaseClient = (cloudConfigured && window.supabase)
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;
  let currentUser = null; // { id, email } once signed in; null in local-only mode
  let cloudLoadStatus = { ok: true, message: "", at: null };
  // Auditable record of the most recent real Nightscout read/write attempt --
  // updated every time one actually happens (not just on manual test), so
  // the System Status panel always reflects genuine, current behavior.
  // via: "proxy" | "direct" | null (null = never attempted yet)
  let nightscoutReadStatus = { ok: null, via: null, at: null, message: "" };
  let nightscoutWriteStatus = { ok: null, via: null, at: null, message: "" };
  // All device storage goes through this one object (js/core/storage.js); failures are noted in the diagnostics log.
  const store = createStorage(localStorageBackend(), { onError: (op, key, err) => { try { diag.log("warn", "storage", `${op} failed for ${key}: ${err && err.message}`); } catch { /* diag not ready yet */ } } });
  // Everything device-specific (files, clipboard, scheduled notifications, Health, haptics) goes through this one object; see docs/PLATFORM.md.
  // 2.109.0: inside the iPhone app (Capacitor, docs/IOS-PORT.md) the native platform; on the web nothing changes.
  const platform = assertPlatform(window.__ibPlatform || (isCapacitorNative(window) ? createCapacitorPlatform(window) : createWebPlatform(window)));
  const PENDING_SYNC_KEY = "insulinBuddy.pendingSync";
  // Which account this device's settings belong to (2.69.1): set after every cloud load. A device without it for the
  // signed-in account takes the account's settings at sign-in instead of letting its own (factory) ones win.
  const SETTINGS_OWNER_KEY = "insulinBuddy.settingsOwner";
  const markSettingsOwner = id => { try { store.setItem(SETTINGS_OWNER_KEY, id); } catch {} };
  let cloudSyncPending = store.getItem(PENDING_SYNC_KEY) === "1";

  const CATEGORIES = [
    { id: "fruits", label: "Fruits" },
    { id: "vegetables", label: "Vegetables" },
    { id: "grains", label: "Grains" },
    { id: "protein", label: "Protein" },
    { id: "dairy", label: "Dairy" },
    { id: "beverages", label: "Beverages" },
    { id: "snacks", label: "Snacks" },
    { id: "other", label: "Other" }
  ];

  const MEAL_TYPES = {
    breakfast: { label: "Breakfast", color: "#FF8D28", icon: iconCoffee() },
    lunch:     { label: "Lunch",     color: "#F5A900", icon: iconSun() },
    dinner:    { label: "Dinner",    color: "#6155F5", icon: iconMoon() },
    snack:     { label: "Snack",     color: "#34C759", icon: iconApple() },
    correction: { label: "Correction", color: "#FF383C", icon: iconPulse() }
  };
  const BASAL_COLOR = "#356E9C";

  function iconBasal() { return '<svg viewBox="0 0 24 24" fill="none"><path d="M9 3h6v3H9zM8 6h8v11a4 4 0 01-8 0V6zM12 21v-1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function iconPulse() { return '<svg viewBox="0 0 24 24" fill="none"><path d="M3 12h4l2-7 4 14 2-7h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }

  function iconSun() { return '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.8"/><path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'; }
  function iconMoon() { return '<svg viewBox="0 0 24 24" fill="none"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function iconCoffee() { return '<svg viewBox="0 0 24 24" fill="none"><path d="M4 8h13v6a4 4 0 01-4 4H8a4 4 0 01-4-4V8z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 9.5h1.5a2.2 2.2 0 010 4.4H17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.5 1.5c-.8.8-.8 1.2 0 2s.8 1.2 0 2M12.5 1.5c-.8.8-.8 1.2 0 2s.8 1.2 0 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'; }
  function iconApple() { return '<svg viewBox="0 0 24 24" fill="none"><path d="M12 8.5c-3.5-2.5-8 0-8 5S7.5 21 10 20c1-.4 1-.4 2 0 2.5 1 6-2.5 6-6.5s-4.5-7.5-6-5z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 8.5c0-1.5.5-3 2-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'; }

  const DEFAULT_TIME_RATIOS = [
    { id: "tr-morning", name: "Morning", start: "05:30", end: "11:00", ratio: 10, color: "#C93400" },
    { id: "tr-lunch",   name: "Lunch",   start: "11:00", end: "15:00", ratio: 8,  color: "#248A3D" },
    { id: "tr-evening", name: "Evening", start: "15:00", end: "23:30", ratio: 15, color: "#8944AB" },
    { id: "tr-night",   name: "Night",   start: "23:30", end: "05:30", ratio: 12, color: "#0064D2" }
  ];
  const DEFAULT_ACTIVITY_RATIOS = [
    { id: "ar-sport", name: "Sport", ratio: 18, color: "#8B5CF6" }
  ];

  // 2.87.0 insulin pens: declared up here because start-up can draw the pen notice before later lines run (no TDZ)
  const PEN_NAMES = { bolus: "Bolus pen", basal: "Basal pen" };
  const PEN_DISMISS_KEY = "insulinBuddy.penNoticeDismissed";
  const SUPPLY_DISMISS_KEY = "insulinBuddy.supplyNoticeDismissed";
  const SENSOR_CHECK_KEY = "insulinBuddy.sensorCheck";   // 2.96.0: when the sensor start was last looked for, and what was turned down
  let sensorSuggestion = null, sensorCheckBusy = false;
  const DOSING_OPEN_KEY = "insulinBuddy.dosingOpen";   // 2.92.1: which Settings > Dosing sections are open on this device
  const DOSE_SECS = ["meal", "basal", "pens", "sensor", "supplies", "reminders"];
  let ratioDialDay = null;   // 2.100.0: the day the ratio dial shows (null = today)
  const DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  let dosingSumQueued = false;   // up here: start-up can draw the pens (which queue the summaries) before later lines run   // 2.91.0: dismissed needle / spare pen / expiry notices
  const penOtherOpen = { bolus: false, basal: false };   // "Other size" picked: keep the box open even for a listed size

  function defaultState() {
    return {
      settings: {
        isf: 50,
        target: 100,
        units: "mgdl",
        rounding: "0.5",
        maxDose: 15,
        timeRatios: structuredClone(DEFAULT_TIME_RATIOS),
        activityRatios: structuredClone(DEFAULT_ACTIVITY_RATIOS),
        palette: DEFAULT_PALETTE,
        darkMode: false,
        darkModeAuto: false,
        showRecentMeals: true,
        backgroundPattern: "none",   // "none" or "doodles": a faint pattern drawn over the background color
        backgroundPatternSize: "small",   // "small" | "medium" | "large": how big the doodles are
        backgroundPatternTone: "color",   // "color" | "mono": the 2.111 patterns in the theme's colours, or in the ink only
        insulinModel: { preset: "rapid", peakMinutes: 75, diaMinutes: 360 },
        carbAbsorptionMinutes: { high: 120, medium: 180, low: 240, unknown: 180 },
        useLearnedAbsorption: false,   // use the times learned from my own readings instead of the fixed ones above
        learnedAbsorption: null,       // last learned snapshot: { high:{minutes,n}|null, ..., counts, at }
        iobAwareCorrection: false,
        basalActivity: { ...BASAL_ACTIVITY_DEFAULTS },
        calories: { ...CALORIE_DEFAULTS, extras: CALORIE_DEFAULTS.extras.map(x => ({ ...x })) },   // 2.62.0: body details, daily-life factor and daily extras for the Calories card in Trends
        pens: structuredClone(PENS_DEFAULTS),
        supplies: structuredClone(SUPPLIES_DEFAULTS),
        sensor: { ...SENSOR_DEFAULTS },   // 2.95.0: the CGM sensor being worn (js/sensors.js)   // 2.91.0: needles and spare pens per place, with expiry dates (js/supplies.js)
        basalPlan: { ...BASAL_PLAN_DEFAULTS },   // 2.89.1: which basal insulin, twice or once a day (js/basal-insulin.js)   // 2.87.0: the bolus and basal pens in use; units left come from the log (js/pens.js)
        basalBaseline: { ...BASAL_BASELINE_DEFAULTS },   // 2.61.0: his usual morning / evening basal; the basal sheet starts from it   // 2.56.0: suggest a lower basal after activity (his own % in Settings > Dosing; off until he turns it on)
        dosingProfiles: null,   // 2.115.0: null = off, else { active, list } (js/dosing-profiles.js); the live ratios and basal above are always the ones in use
        reduceBelowTarget: false,   // when glucose is below target, take insulin off the meal dose (off = a low reading changes nothing)
        nightscoutUrl: "",
        nsFormat: "combined",   // "combined" (one Meal Bolus) or "split" (carbs and insulin separately)
        checkAfterHours: 0,      // 0 = off; else remind me to check glucose this many hours after a meal with insulin
        nsSyncEdits: true,       // also update / delete in Nightscout when a meal is edited / deleted
        customBackground: null
      },
      library: structuredClone(typeof SEED_FOODS !== "undefined" ? SEED_FOODS : []),
      recipes: [],   // the ready-made recipes are added by seedMealRecipes in the proper format
      history: []
    };
  }


  // ---- thin wrappers: the maths lives in js/calc.js, these bind it to live state ----
  function roundDose(value) { return roundDoseWith(value, state.settings.rounding); }
  function roundSignedDose(value) { return roundSignedDoseWith(value, state.settings.rounding); }
  // The carb timers in force: the fixed ones, or (if switched on and learned) the ones learned from this person's own readings.
  function effectiveCarbAbsorption() {
    const base = state.settings.carbAbsorptionMinutes, L = state.settings.learnedAbsorption;
    if (!state.settings.useLearnedAbsorption || !L) return base;
    const out = { ...base };
    for (const k of ["high", "medium", "low", "unknown"]) if (L[k] && Number.isFinite(L[k].minutes)) out[k] = L[k].minutes;
    return out;
  }
  function calcActiveInsulinAndCarbs(atTime) { return activeAt(state.history, { ...state.settings, carbAbsorptionMinutes: effectiveCarbAbsorption() }, atTime); }
  function normalizeState(parsed) { return normalizeStateWith(parsed, defaultState); }
  function absorptionMinutesForEntry(entry) { return absorptionForEntry(entry, effectiveCarbAbsorption()); }

  // ================= Optional passphrase lock (client-side encryption) =================
  // This is genuinely real encryption (PBKDF2 + AES-GCM via the Web Crypto API), not a
  // cosmetic login screen — it's meant to protect what's sitting in this browser's
  // localStorage, e.g. on a shared device. It is NOT server-side auth: there's no
  // account, nothing syncs, and forgetting the passphrase means the data is
  // unrecoverable by design (there's no backdoor to build on a static site).
  const LOCK_KEY = "insulinBuddy.lock";
  const SESSION_KEY_STORAGE = "insulinBuddy.sessionKey"; // sessionStorage: survives a reload, cleared when the tab/app actually closes
  let encryptionKey = null; // the derived CryptoKey, kept in memory (plus sessionStorage, see above) only while unlocked

  function getLockConfig() {
    try { return JSON.parse(store.getItem(LOCK_KEY) || "null"); } catch { return null; }
  }
  function isLockEnabled() { return !!getLockConfig(); }

  async function persistSessionKey(key) {
    try { sessionStorage.setItem(SESSION_KEY_STORAGE, await exportKeyRaw(key)); }
    catch (e) { /* private browsing or similar -- non-fatal, this session just asks again next reload */ }
  }
  function clearSessionKey() {
    try { sessionStorage.removeItem(SESSION_KEY_STORAGE); } catch (e) { /* nothing to do */ }
  }
  /** True if this browsing session already had a verified passphrase entered -- restores
   * encryptionKey from sessionStorage without re-prompting. Re-verifies against the current
   * lock config's own verifier rather than trusting the stored key blindly, so a stale or
   * corrupted entry (or a passphrase changed elsewhere) safely falls through to a fresh prompt
   * instead of silently misbehaving. */
  async function tryRestoreSessionKey(lockCfg) {
    if (!lockCfg) return false;
    try {
      const raw = sessionStorage.getItem(SESSION_KEY_STORAGE);
      if (!raw) return false;
      const key = await importKeyRaw(raw);
      const check = await decryptString(key, lockCfg.verifier);
      if (check !== "insulin-buddy-unlock-check") { clearSessionKey(); return false; }
      encryptionKey = key;
      return true;
    } catch (e) { clearSessionKey(); return false; }
  }

  // ---- Face ID / Touch ID unlock (a convenience gate, not a cryptographic replacement for the
  // passphrase -- see the settings copy for the honest trade-off this makes) ----
  const FACEID_CRED_KEY = "insulinBuddy.faceIdCredentialId";
  const DURABLE_KEY_STORAGE = "insulinBuddy.durableKey"; // localStorage, not sessionStorage: survives a real close, gated by a fresh WebAuthn check each time rather than by encryption of the value itself
  // window.PublicKeyCredential existing only means the browser HAS a WebAuthn implementation --
  // Chrome exposes it unconditionally, with or without any actual Face ID/Touch ID/Windows
  // Hello hardware behind it. The real check is isUserVerifyingPlatformAuthenticatorAvailable(),
  // which is async, so it's checked once at boot and cached rather than re-checked on every
  // render (the result can't meaningfully change while the app is running).
  let faceIdHardwareAvailable = false;
  const faceIdHardwareCheck = (async () => {
    try { faceIdHardwareAvailable = !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); }
    catch (e) { faceIdHardwareAvailable = false; }
  })();
  function faceIdSupported() { return faceIdHardwareAvailable; }
  faceIdHardwareCheck.then(() => { if (state && !el("view-settings").hidden) renderPrivacySection(); });
  function isFaceIdEnabled() { return !!store.getItem(FACEID_CRED_KEY); }

  /** Registers a new platform-authenticator (Face ID / Touch ID) credential, then stashes the
   * *already-unlocked* key so a future WebAuthn success can reveal it without retyping the
   * passphrase. Must be called while already unlocked this session. */
  async function enrollFaceId() {
    if (!encryptionKey) throw new Error("Unlock with your passphrase first.");
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(32),
        rp: { name: "Insulin Buddy" },
        user: { id: randomBytes(16), name: "insulin-buddy", displayName: "Insulin Buddy" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }],
        // discouraged, not preferred: this app always looks the credential up by its exact
        // stored ID (see unlockWithFaceId's allowCredentials below) rather than a discoverable/
        // usernameless lookup, so there's no reason to let iOS offer to sync this via iCloud
        // Keychain -- it's meant to be a plain, device-bound credential.
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
        timeout: 60000
      }
    });
    store.mustSet(FACEID_CRED_KEY, toB64(new Uint8Array(cred.rawId)));
    store.mustSet(DURABLE_KEY_STORAGE, await exportKeyRaw(encryptionKey));
  }
  function disableFaceId() {
    store.removeItem(FACEID_CRED_KEY);
    store.removeItem(DURABLE_KEY_STORAGE);
  }
  /** Prompts Face ID / Touch ID; on success, reveals the stashed key and re-verifies it against
   * the account's own check value before trusting it (same defensive pattern as
   * tryRestoreSessionKey -- a stale or mismatched entry safely falls through rather than
   * misbehaving). Returns false on any failure, cancellation, or unavailability -- callers
   * always keep the plain passphrase field as a fallback, never Face-ID-only. */
  async function unlockWithFaceId(lockCfg) {
    const credId = store.getItem(FACEID_CRED_KEY);
    if (!credId || !lockCfg) return false;
    try {
      await navigator.credentials.get({
        publicKey: { challenge: randomBytes(32), allowCredentials: [{ id: fromB64(credId), type: "public-key" }], userVerification: "required", timeout: 60000 }
      });
      const raw = store.getItem(DURABLE_KEY_STORAGE);
      if (!raw) return false;
      const key = await importKeyRaw(raw);
      const check = await decryptString(key, lockCfg.verifier);
      if (check !== "insulin-buddy-unlock-check") { disableFaceId(); return false; }
      encryptionKey = key;
      await persistSessionKey(key);
      return true;
    } catch (e) {
      return false; // cancelled, no match, hardware unavailable, etc.
    }
  }

  async function setPassphrase(passphrase) {
    const salt = randomBytes(16);
    const key = await deriveKey(passphrase, salt);
    const verifier = await encryptString(key, "insulin-buddy-unlock-check");
    store.mustSet(LOCK_KEY, JSON.stringify({ salt: toB64(salt), verifier }));
    encryptionKey = key;
    disableFaceId(); // any previously-enrolled Face ID unlock was tied to the old passphrase's key
    await persistSessionKey(key);
    await saveState(); // re-save current data encrypted immediately
  }
  async function tryUnlock(passphrase) {
    const cfg = getLockConfig();
    if (!cfg) return true;
    try {
      const salt = fromB64(cfg.salt);
      const key = await deriveKey(passphrase, salt);
      const check = await decryptString(key, cfg.verifier);
      if (check !== "insulin-buddy-unlock-check") return false;
      encryptionKey = key;
      await persistSessionKey(key);
      return true;
    } catch {
      return false;
    }
  }
  async function removePassphrase() {
    await saveStateRaw(state, null); // force a plaintext local write while we still have the key
    store.removeItem(LOCK_KEY);
    encryptionKey = null;
    clearSessionKey();
    disableFaceId();
    if (currentUser) await saveStateCloud(); // push the plaintext copy + lock:null immediately, don't wait
  }

  let localWasLegacy = false; // true when the saved copy predates the versioned schema (or doesn't exist)
  function loadStatePlain() {
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) { localWasLegacy = true; return normalizeState({}); }
      const parsed = JSON.parse(raw);
      localWasLegacy = parsed.schemaVersion !== SCHEMA_VERSION;
      return normalizeState(parsed);
    } catch (e) {
      console.error("Could not read saved data, starting fresh.", e);
      diag.log("error", "storage", "Could not read saved data, starting fresh: " + (e && e.message));
      localWasLegacy = true;
      return normalizeState({});
    }
  }
  async function loadStateEncrypted(key) {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) { localWasLegacy = true; return normalizeState({}); }
    const payload = JSON.parse(raw);
    const json = await decryptString(key, payload);
    const parsed = JSON.parse(json);
    localWasLegacy = parsed.schemaVersion !== SCHEMA_VERSION;
    return normalizeState(parsed);
  }

  /** The local baseline, whichever form it's actually in. A device can have plaintext local
   * storage from before it ever knew about a passphrase (e.g. it used cloud sync, then later
   * adopted a passphrase set on another device) -- so even with a key in hand, fall back to a
   * plain read if what's stored isn't actually encrypted. */
  async function loadLocalState() {
    if (!encryptionKey) return loadStatePlain();
    try { return await loadStateEncrypted(encryptionKey); }
    catch (e) { return loadStatePlain(); }
  }

  let state; // populated by boot() below, once (and if) the lock screen is cleared
  let awaitingCloud = false;   // 2.84.2: open on the local copy, the cloud copy not merged in yet (see boot)

  // ================= Services: dialogs, diagnostics, local backups, Nightscout =================
  const dialogs = createDialogs(document);
  installClearButtons(document);   // the X at the end of every text field while it is being edited
  const diagSecrets = () => { try { return [nightscoutToken()]; } catch { return []; } };
  const diag = createDiag({ storage: store, secrets: diagSecrets });
  hookGlobalErrors(window, diag);

  // Rolling local snapshots: a safety net under sync/merge, import and delete-all.
  const backups = new LocalBackups();
  const LAST_SNAPSHOT_KEY = "insulinBuddy.lastSnapshot";
  async function snapshotNow(reason, stateOverride) {
    try {
      const st = stateOverride || state;
      if (!backups.available() || !st) return;
      const json = JSON.stringify(st);            // captured synchronously, before any caller mutates state
      let payload = json, encrypted = false;
      if (encryptionKey) { payload = JSON.stringify(await encryptString(encryptionKey, json)); encrypted = true; }
      await backups.snapshot(payload, { reason, meals: st.history.filter(e => !isNonMealEntry(e)).length,   /* meals only, as Insights counts (2.61.2) */ foods: st.library.length, encrypted });
      store.setItem(LAST_SNAPSHOT_KEY, String(Date.now()));
      diag.log("info", "backup", `Snapshot saved (${reason}): ${st.history.length} meals`);
    } catch (e) { diag.log("warn", "backup", "Snapshot failed: " + ((e && e.message) || e)); }
  }
  function maybeAutoSnapshot() {
    const last = Number(store.getItem(LAST_SNAPSHOT_KEY)) || 0;
    if (shouldAutoSnapshot(last, Date.now())) { store.setItem(LAST_SNAPSHOT_KEY, String(Date.now())); snapshotNow("auto"); }
  }

  // Nightscout: one client (proxy first, direct fallback) + a persistent outbox.
  const nsClient = new NightscoutClient({
    invoke: (name, body) => (supabaseClient && currentUser)
      ? supabaseClient.functions.invoke(name, { body })
      : Promise.reject(new Error("not signed in")),
    diag,
    onStatus: (kind, ok, via, message) => recordNightscoutStatus(kind, ok, via, message)
  });
  const nsOutbox = new NsOutbox({
    storage: store, client: nsClient, diag,
    getConfig: () => nsCfg(),
    onEntryPatch: (entryId, patch) => {
      // 2.83.0: a meal merged into another is kept inside it (mergedFrom); a send or delete still in flight for it lands there
      let entry = state.history.find(h => h.id === entryId);
      if (!entry) for (const h of state.history) { const src = Array.isArray(h.mergedFrom) && h.mergedFrom.find(x => x && x.id === entryId); if (src) { entry = src; break; } }
      if (!entry) return;
      Object.assign(entry, patch);
      saveState({ cloudDefer: true });   // 2.129.1: a delivery receipt rides along with the next upload instead of sending the whole copy again
    },
    onChange: () => refreshNsUi()
  });

  // ================= Cloud sync functions =================

  async function signUp(email, password) {
    if (!supabaseClient) throw new Error("Cloud sync isn't set up yet.");
    const { error } = await supabaseClient.auth.signUp({ email, password });
    if (error) throw error;
  }
  async function signIn(email, password) {
    if (!supabaseClient) throw new Error("Cloud sync isn't set up yet.");
    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }
  async function signOut() {
    if (!supabaseClient) return;
    await supabaseClient.auth.signOut();
    try { await glucoseHistory.clear(); } catch (e) { /* nothing kept */ }   // 2.114.0: the glucose kept on this device goes too
  }

  // `prefetched`, when given, is a { data, error } already fetched by the caller (boot() merges
  // this with its own lock-config check into one round-trip, since both need the same row) --
  // skips the query entirely rather than fetching the same row twice.
  // The cloud copy's rules (when to upload, when to pull, the data-loss guard) live in js/core/cloud-sync.js; this only plugs
  // Supabase and the screen into it.
  const cloudTarget = supabaseCloudTarget({
    getClient: () => supabaseClient, getUserId: () => currentUser.id, getKey: () => encryptionKey, getLock: () => getLockConfig(),
    isEncrypted: isEncryptedPayload, encrypt: encryptString, decrypt: decryptString, normalize: normalizeState,
    log: (level, msg) => diag.log(level, "sync", msg)
  });
  const cloud = createCloudSync({
    target: cloudTarget, getState: () => state,
    mergeRemote: (remote, reason) => applyRemoteState(remote, reason),
    onPending: () => markPending(), onSynced: () => markSynced(), onBlocked: () => renderStatusPanel(),
    log: (level, msg) => diag.log(level, "sync", msg)
  });
  const loadStateCloud = prefetched => cloud.fetch(prefetched);
  async function saveStateCloud(force, opts) {
    if (!supabaseClient || !currentUser) return;
    await cloud.save(force, opts);
  }
  // Escape hatch for the rare genuine case (someone really did delete all their
  // history) — bypasses the guard above exactly once, on explicit request.
  // ---- multi-device merge (see js/state.js for the rules) ----
  let stateFp = null;                 // fingerprint of the last saved state, to spot what changed

  // Cheap check first (just updated_at); only download + merge when someone else wrote.
  async function pullAndMerge(reason) {
    if (!supabaseClient || !currentUser) return false;
    return cloud.pull(reason);
  }

  // 2.70.0: settings that decide a dose and arrive from another device are never changed silently. One notice lists what
  // changed (a bad sync on 6 Nov 2026 swapped the real ratios for factory ones without a word).
  let dosingNoticeOpen = false;
  function noticeDosingChanges(before, after) {
    let lines = [];
    try { lines = dosingChanges(before, after, { glucoseUnit: unitLabel() }); } catch (e) { diag.log("warn", "sync", "Couldn't compare dosing settings: " + ((e && e.message) || e)); }
    if (!lines.length) return;
    diag.log("warn", "sync", "Dosing settings changed by another device: " + lines.join("; "));
    if (dosingNoticeOpen) return;
    dosingNoticeOpen = true;
    setTimeout(async () => {
      try {
        const go = await dialogs.confirm(`Another device changed settings that decide your doses:\n\n${lines.slice(0, 12).join("\n")}${lines.length > 12 ? `\n…and ${lines.length - 12} more` : ""}\n\nIf you didn't change these, don't dose from them: check Settings > Dosing.`, { title: "Dosing settings changed", confirmText: "Check settings", cancelText: "OK" });
        if (go) { setDosingOpen("meal", true); openSettingsPanel("ratios"); renderDosingSections(); }
      } finally { dosingNoticeOpen = false; }
    }, 0);
  }

  function applyRemoteState(remote, reason) {
    const merged = mergeStates(state, remote, defaultState);
    if (statesEquivalent(merged, state)) return false;
    const settingsBefore = state.settings;
    snapshotNow("before-merge");
    state.settings = merged.settings;
    state.settingsUpdatedAt = merged.settingsUpdatedAt;
    state.library = merged.library;
    state.recipes = merged.recipes;
    state.history = merged.history;
    state.deleted = merged.deleted;
    state.dismissed = merged.dismissed;   // 2.140.0: notices dismissed on another device
    stateFp = makeFingerprint(state);            // merged data is already known: don't re-stamp it
    saveStateRaw(state, encryptionKey).catch(e => console.error("Local save after merge failed:", e));
    diag.log("info", "sync", `Merged changes from another device (${reason}); ${state.history.length} meals`);
    renderAfterSync();
    noticeDosingChanges(settingsBefore, state.settings);
    return true;
  }

  // Refresh what's on screen after a background merge WITHOUT resetting the
  // meal being built in the Calculator (renderEverything() would).
  function renderAfterSync() {
    state.settings.palette = paletteId(state.settings.palette); refreshRatioColours(state.settings); document.documentElement.setAttribute("data-palette", state.settings.palette);
    applyTheme();
    renderFoodPickList(); renderMealItems(); recompute(); renderActivePanel();
    renderRecentMeals();
    renderLibrary(); renderHistory();
    renderPenNotice();   // 2.140.0: a notice dismissed on another device goes here too
    if (!el("view-settings").hidden) renderSettings();
  }

  async function forceSyncNow() {
    cloud.unblock();
    await saveStateCloud(true);
    renderStatusPanel();
  }
  let cloudPendingSince = cloudSyncPending ? Date.now() : null;   // when uploads first started waiting (for the stuck-sync dot)
  function markPending() {
    if (!cloudSyncPending || cloudPendingSince == null) cloudPendingSince = Date.now();
    cloudSyncPending = true;
    store.mustSet(PENDING_SYNC_KEY, "1");
    renderSyncStatus();
  }
  function markSynced() {
    cloudPendingSince = null;
    cloudSyncPending = false;
    store.removeItem(PENDING_SYNC_KEY);
    renderSyncStatus();
  }
  function renderSyncStatus() {
    renderSyncChip();
    const el2 = document.getElementById("sync-status");
    if (!el2) return;
    el2.textContent = cloudSyncPending
      ? "Offline — changes are saved on this device and will sync once you're back online."
      : "All changes saved to your account.";
    el2.style.color = cloudSyncPending ? "var(--amber)" : "var(--ink-soft)";
  }

  // Retry a failed sync as soon as connectivity returns, or when the app
  // becomes visible again (covers phones where the 'online' event can be
  // unreliable, e.g. coming back from a lift or a tunnel).
  async function attemptReconnectSync() {
    if (!supabaseClient || awaitingCloud) return;   // 2.84.2: start-up is still merging the cloud copy in; it signs in itself
    if (currentUser) {
      try {
        if (cloudSyncPending) await saveStateCloud();                       // merges, then uploads
        else if (Date.now() - cloud.lastPullAt > 15000) await pullAndMerge("returned to app");
      } catch (e) { diag.log("warn", "sync", "Background sync failed: " + ((e && e.message) || e)); }
      flushNightscoutQueue();
      return;
    }
    // We're in local-fallback mode (e.g. the app booted while fully offline).
    // See if a session is reachable now; if so, our local copy is what should be
    // merged with the cloud and pushed up.
    try {
      const { data: { session } } = await supabaseClient.auth.getSession();
      if (session && session.user) {
        // A session still owing a two-step code sees no rows: leave it for the next start-up, which asks for the code.
        if (await sessionLevel(supabaseClient.auth, session.access_token) === "code") return;
        currentUser = session.user;
        await saveStateCloud();
        renderEverything();
      }
    } catch (e) {
      // still offline -- nothing to do, we'll try again on the next trigger
    }
  }
  window.addEventListener("online", attemptReconnectSync);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) attemptReconnectSync(); else cloud.flush(); });   // 2.129.1: a waiting upload goes before iOS freezes the app
  window.addEventListener("pagehide", () => cloud.flush());

  async function saveStateRaw(s, key) {
    if (key) {
      const payload = await encryptString(key, JSON.stringify(s));
      store.mustSet(STORAGE_KEY, JSON.stringify(payload));
    } else {
      store.mustSet(STORAGE_KEY, JSON.stringify(s));
    }
  }
  let slotUsageCache = null;   // the Calculator food order's counts per time slot (see slotUsageFor)
  let mergeSel = null;   // 2.83.0: the ids of the meals picked to merge in Insights > Meals, while picking (null otherwise). Up here: renderHistory can run during start-up
  // opts.cloudDefer (2.129.1, battery): the change can wait up to 15 s to travel with the next upload (cloud.save's defer).
  async function saveState(opts = {}) {
    slotUsageCache = null;   // history or ranges may have changed: the food order recounts on its next draw
    if (!stateFp) { stateFp = makeFingerprint(state); diag.log("warn", "state", "saveState ran before the change baseline existed"); }
    syncActiveProfile(state.settings);          // 2.115.0: the profile in use keeps a copy of its ratios and usual basal
    recordRatioChange(state.settings);          // a changed ratio is kept with its date (2.60.0), for Trends > Ratio over time
    stateFp = stampChanges(state, stateFp);   // notice what changed since the last save
    await saveStateRaw(state, encryptionKey);
    maybeAutoSnapshot();
    if (currentUser) await saveStateCloud(false, opts.cloudDefer ? { defer: true } : undefined);
  }

  // ---------- draft (in-progress calculator entry, not persisted) ----------
  let draft = {
    items: [],          // { refType, refId, name, grams, carbs, kcal }
    correctionOn: false,
    noInsulinOn: false, // "Treating a Low" — logs carbs with zero insulin regardless of ratio/correction
    glucose: "",
    glucoseUnit: null,  // "mgdl" | "mmol" — which unit the glucose reading is entered in; null = follow Settings
    manualRatioId: null // overrides time-of-day auto ratio; can be a timeRatio or activityRatio id
  };

  // ================= Navigation =================
  const tabs = document.querySelectorAll(".tab");
  const views = document.querySelectorAll("[data-view]");

  // Measures the real rendered tabbar height (which already accounts for the
  // device's own safe-area inset) so the sticky log bar can sit precisely
  // above it, rather than guessing a fixed pixel value that would be wrong
  // on some devices.
  // Kept in step with the RESPONSIVE LAYOUT breakpoints in style.css (tests/e2e/layout.e2e.js checks they agree).
  const RAIL_QUERY = "(min-width: 700px)";
  function syncTabbarHeightVar() {
    const tabbar = document.querySelector(".tabbar");
    // From 700px the tab bar is a rail down the left edge, not a bar along the bottom, so nothing sits above it: reading
    // its height there would give the whole screen height and push the Log bar and food list off the page.
    if (tabbar) document.documentElement.style.setProperty("--tabbar-height", (window.matchMedia(RAIL_QUERY).matches ? 0 : tabbar.offsetHeight) + "px");
    const logBar = document.getElementById("cc-sticky-log-bar");
    if (logBar && logBar.offsetHeight > 0) document.documentElement.style.setProperty("--sticky-log-bar-height", logBar.offsetHeight + "px");   // 0 means it is hidden right now: keep the last real height
  }

  function showView(name) {
    if (!state) return; // still waiting on the cloud auth check (see boot()); nothing to show yet
    // 2.56.2: a screen opens at the top. The page is one scroller, so it used to keep the position of the screen you came
    // from (halfway down Settings opened Insights halfway down). The old screen's own position is saved first, for reopening.
    if (!restoringPlace) rememberPlace(currentViewName());
    views.forEach(v => { v.hidden = v.id !== `view-${name}`; });
    tabs.forEach(t => {
      if (t.dataset.target === name) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    });
    el("cc-sticky-log-bar").hidden = name !== "calculator";
    document.documentElement.setAttribute("data-view", name);   // lets the CSS lift the undo bar clear of the Log bar on the calculator
    try { renderSideGlucose(); } catch (e) { /* not ready yet */ }
    if (name !== "history" && mergeSel) endMergeSelect();   // picking meals to merge ends when you leave Insights
    if (name === "calculator") renderActivePanel();
    // 2.112.0: the food list is redrawn on the way back, so a food or recipe edited in Settings > Library (a new name, icon,
    // figures, a deletion) shows straight away. It used to keep the old row until something else redrew it.
    if (name === "calculator" && !restoringPlace) renderFoodPickList();
    if (name === "history") { historyLimit = PAGE_SIZE; renderHistory(); }
    if (name === "settings") renderSettings();
    if (!restoringPlace) { toTop(); rememberPlace(name); }
  }
  function toTop() { try { window.scrollTo(0, 0); } catch { /* */ } }
  tabs.forEach(t => t.addEventListener("click", () => showView(t.dataset.target)));

  // ----- Reopen where you left off -----
  // The screen you were on, its sub-tab (Insights: Meals / Trends / Glucose and their period and view; Settings: Dosing /
  // Library / Sync / Data / General) and how far down each one was scrolled are kept on this device; the app reopens there if
  // it was left less than PLACE_TTL ago (after a longer break the first screen is the useful one). A meal in progress is kept
  // separately (DRAFT_KEY). Each sub-tab keeps its own scroll position (2.52.2): before, only the screen was remembered, so
  // leaving from Trends reopened on Meals scrolled to where Trends had been.
  const PLACE_KEY = "insulinBuddy.place";
  const PLACE_TTL = 6 * 3600 * 1000;
  const PLACE_VERSION = 2;
  let restoringPlace = false, placeTimer = null;
  function readPlace() { try { return JSON.parse(store.getItem(PLACE_KEY)) || null; } catch { return null; } }
  function currentViewName() { const v = Array.from(views).find(x => !x.hidden); return v ? v.id.replace(/^view-/, "") : "calculator"; }
  // The sub-tab state. Read inside try: these are declared further down, and the first showView can run before they exist.
  function subState() {
    try { return { history: historySeg, settings: settingsSeg, trendsRange, glucoseRange, glucoseView }; } catch { return null; }
  }
  const spotKey = (view, sub) => (view === "history" || view === "settings") && sub ? `${view}:${sub[view]}` : view;
  function rememberPlace(viewName) {
    try {
      const old = readPlace();
      const scroll = (old && old.v === PLACE_VERSION && old.scroll) || {};
      const name = viewName || currentViewName();
      const sub = subState();
      scroll[spotKey(name, sub)] = Math.round(window.scrollY || document.documentElement.scrollTop || 0);
      store.setItem(PLACE_KEY, JSON.stringify({ v: PLACE_VERSION, view: name, sub, scroll, at: Date.now() }));
    } catch {}
  }
  window.addEventListener("scroll", () => { clearTimeout(placeTimer); placeTimer = setTimeout(() => { if (!restoringPlace) rememberPlace(); }, 250); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) rememberPlace(); });
  window.addEventListener("pagehide", () => rememberPlace());
  // Changing sub-tab, period or view is a new place too.
  document.addEventListener("click", e => {
    if (!restoringPlace && e.target.closest && e.target.closest("#history-segmented, #settings-segmented, #trends-range-segmented, #glucose-range-segmented, #glucose-view-segmented")) setTimeout(() => rememberPlace(), 0);
  });
  // Selects a button in a segmented switch the way a tap would (so the screen renders as usual), if it isn't already on.
  function pressSeg(containerId, attr, value) {
    const c = document.getElementById(containerId);
    const b = c && value != null ? c.querySelector(`[${attr}="${CSS.escape(String(value))}"]`) : null;
    if (b && !b.classList.contains("is-active")) b.click();
  }
  function restorePlace() {
    const p = readPlace();
    if (!p || !p.view || !Array.from(views).some(v => v.id === "view-" + p.view) || Date.now() - (p.at || 0) > PLACE_TTL) return false;
    restoringPlace = true;
    const sub = p.v === PLACE_VERSION && p.sub && typeof p.sub === "object" ? p.sub : null;
    showView(p.view);
    if (sub && p.view === "history") {
      // Period and view first (quietly: only their buttons and values), then the sub-tab, which draws once with them.
      const preset = (id, attr, value) => { const c = el(id); if (c && value != null) c.querySelectorAll(".segmented__btn").forEach(b => b.classList.toggle("is-active", b.getAttribute(attr) === String(value))); };
      if ([7, 14, 30].includes(Number(sub.trendsRange))) { trendsRange = Number(sub.trendsRange); preset("trends-range-segmented", "data-range", trendsRange); }
      if ([7, 14, 30, 90].includes(Number(sub.glucoseRange))) { glucoseRange = Number(sub.glucoseRange); preset("glucose-range-segmented", "data-range", glucoseRange); }
      if (["pattern", "tir", "stats", "day"].includes(sub.glucoseView)) { glucoseView = sub.glucoseView; preset("glucose-view-segmented", "data-glview", glucoseView); }
      pressSeg("history-segmented", "data-seg", sub.history);
    }
    if (sub && p.view === "settings") pressSeg("settings-segmented", "data-seg", sub.settings === "data" ? "sync" : sub.settings);   // "data" merged into "sync" in 2.64.3
    // Only a position saved for this exact sub-tab is used; an older saved place (no sub-tab) opens at the top.
    const y = sub ? ((p.scroll && p.scroll[spotKey(p.view, sub)]) || 0) : 0;
    if (!(y > 0)) { setTimeout(() => { restoringPlace = false; }, 150); return true; }
    // Trends and Glucose draw their cards a moment later (glucose readings load), so the page may not be long enough yet:
    // keep trying for a few seconds until the position is reached, and stop at once if the person starts scrolling.
    const started = Date.now();
    let stop = false;
    const cancel = () => { stop = true; };
    const opts = { passive: true, once: true };
    window.addEventListener("touchstart", cancel, opts); window.addEventListener("wheel", cancel, opts); window.addEventListener("keydown", cancel, opts);
    const finish = () => {
      window.removeEventListener("touchstart", cancel); window.removeEventListener("wheel", cancel); window.removeEventListener("keydown", cancel);
      restoringPlace = false;
    };
    const step = () => {
      if (stop) return finish();
      window.scrollTo(0, y);
      const reached = Math.abs((window.scrollY || 0) - y) < 2;
      if (reached && Date.now() - started > 300) return finish();   // held for a moment: late layout can't knock it off
      if (Date.now() - started > 4000) return finish();
      setTimeout(step, 100);
    };
    step();
    return true;
  }

  // ================= Time helpers =================
  function currentTimeRatio(atDate) { return ratioAt(state.settings.timeRatios, atDate); }
  // 2.127.0: the Active insulin & carbs sheet can show glucose in the other unit. Display only: while one of its views is
  // drawn, glucoseViewUnits holds the unit picked there; the dosing setting (state.settings.units, which also says what
  // unit the target and correction factor are stored in) is never changed by it.
  let glucoseViewUnits = null;
  function dispUnits() { return glucoseViewUnits || state.settings.units; }
  function unitLabel(unit) { return (unit || dispUnits()) === "mmol" ? "mmol/L" : "mg/dL"; }
  // A carb ratio with its units, so it's never a bare "1:10": 1 unit of insulin per 10 g of carbs.
  function ratioText(v) { return `1u:${v}g`; }
  // The target range (70–180 mg/dL, or 3.9–10 mmol/L) with its unit.
  function rangeText() { return dispUnits() === "mmol" ? "3.9–10 mmol/L" : "70–180 mg/dL"; }

  function activeRatioEntry() {
    if (draft.manualRatioId) {
      const t = state.settings.timeRatios.find(r => r.id === draft.manualRatioId);
      if (t) return t;
      const a = state.settings.activityRatios.find(r => r.id === draft.manualRatioId);
      if (a) return a;
    }
    return currentTimeRatio();
  }

  // ================= Calculator =================
  const el = id => document.getElementById(id);
  // 2.129.1: the one clock everything that repeats runs on (js/heartbeat.js): one 30-second wake-up instead of five timers.
  const heartbeat = createHeartbeat({ isHidden: () => document.hidden, onError: (e, name) => { try { diag.log("warn", "tick", `${name || "task"}: ${(e && e.message) || e}`); } catch (e2) { /* diag not ready */ } } });
  let nsTokenShown = false, nsTokenHideTimer = null;   // Settings > Sync > Nightscout token view (2.125.0); declared early, start-up can render that card
  // Hooks a listener onto an element by id. A missing element (say an older index.html is still on the site) is skipped and noted in
  // the diagnostics log instead of stopping the whole app from starting.
  function bind(id, type, handler, options) {
    const node = document.getElementById(id);
    if (!node) { try { diag.log("warn", "boot", `Element #${id} not found, so its ${type} handler was skipped`); } catch (e) { /* diagnostics not ready */ } return null; }
    node.addEventListener(type, handler, options);
    return node;
  }
  const carbsPill = el("cc-carbs-pill");
  const doseNumber = el("cc-dose-number");
  const correctionToggle = el("cc-correction-toggle");
  const correctionRow = el("cc-correction-row");
  const glucoseInput = el("cc-glucose");
  const glucoseUnitLabel = el("cc-glucose-unit");
  const ratioPill = el("cc-ratio-pill");
  const ratioValueLabel = el("cc-ratio-value");
  const ratioPicker = el("cc-ratio-picker");
  const mealItemsBox = el("cc-meal-items");
  const searchInput = el("cc-search");
  const gramsInput = el("cc-grams");
  const addBtn = el("cc-add-btn");
  const foodListBox = el("cc-food-list");
  const logBtn = el("cc-log-btn");
  const clearAllBtn = el("cc-clear-all-btn");

  let selectedPickId = null; // id of highlighted item in the pick list (format "food:ID" or "recipe:ID")
  // 2.83.2: when the glucose in the Correction box was typed (or, if fetched, when that reading was taken). A glucose more
  // than GLUCOSE_MAX_AGE_MS old is cleared (expireOldGlucose): the draft is kept across closing the app, and an old reading
  // brought back hours later was still being used for the correction.
  let glucoseEnteredAt = 0;
  const GLUCOSE_MAX_AGE_MS = 30 * 60000;
  let modeOpen = false, modeWasOn = false;   // 2.64.5: whether the Correction / Low / Eating out row under the mode chip is open


  function recipeTotals(recipe) { return recipeTotalsWith(recipe, state.library); }
  // 2.138.0: a library note that only says the figures are a typical estimate ("Typical estimate for…", "Estimate for…")
  // shows in the pick list as a short "estimate" after the figures, not as a sentence of its own. Other notes show as before.
  // 2.138.0: the rest of a long explanation behind a More link (one click handler for the whole page). `rest` is HTML:
  // callers pass app-made text only, with anything from data already escaped.
  function moreHtml(rest, label = "More") {
    return `<button type="button" class="hint-more-btn" data-more data-label="${escapeAttr(label)}" aria-expanded="false">${escapeHtml(label)}</button><span class="hint-more" hidden> ${rest}</span>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button[data-more]");
    if (!b) return;
    const rest = b.nextElementSibling, open = rest.hidden;
    rest.hidden = !open; b.textContent = open ? "Less" : (b.dataset.label || "More"); b.setAttribute("aria-expanded", String(open));
  });
  function isEstimateNote(note) { return /^\s*(typical\s+)?estimate\b/i.test(String(note || "")); }

  function pickableItems() {
    const foods = state.library.map(f => ({
      id: "food:" + f.id, refType: "food", refId: f.id, name: f.name, category: f.category || "other",
      carbsPer100g: f.carbs, kcalPer100g: f.kcal, notes: f.notes, gi: f.gi || null,
      usageCount: f.usageCount || 0, favorite: f.favorite, icon: f.icon || null,
      unitBased: !!f.unitBased, unitLabel: f.unitLabel || null, gramsPerUnit: f.gramsPerUnit || null,
      proteinPer100g: f.protein ?? null, fatPer100g: f.fat ?? null, saltPer100g: f.salt ?? null   // 2.81.0: for extras from the library
    }));
    const nIdx = per100Index(state.library, state.recipes);
    const recipes = state.recipes.filter(r => r.finalWeight > 0).map(r => {
      const t = recipeTotals(r);
      const n = nIdx.get(`recipe:${r.id}`) || {};
      return {
        id: "recipe:" + r.id, refType: "recipe", refId: r.id, name: r.name, category: r.category || "other",
        carbsPer100g: t.carbsPer100g, kcalPer100g: t.kcalPer100g, notes: r.notes,
        dishWeight: r.finalWeight, slices: r.slices > 0 ? r.slices : null,
        usageCount: r.usageCount || 0, favorite: r.favorite, icon: r.icon || null,
        unitBased: false, unitLabel: null, gramsPerUnit: null,
        proteinPer100g: n.protein ?? null, fatPer100g: n.fat ?? null, saltPer100g: n.salt ?? null
      };
    });
    return [...recipes, ...foods];
  }

  // The time slot the food list is ordered for: a time-of-day range picked by hand on the ratio pill, else the one in
  // force now. (An activity ratio has no time, so it leaves the order on the time of day.)
  function foodOrderSlot() {
    const manual = draft.manualRatioId && state.settings.timeRatios.find(r => r.id === draft.manualRatioId);
    return manual || currentTimeRatio();
  }
  let foodOrderSlotId = null;
  // Counting a long history takes a few tens of milliseconds, too slow to repeat on every keystroke in the search, so
  // the counts (slotUsageCache, declared by saveState) are kept until something is saved, the history is replaced (a
  // cloud pull) or the ranges change.
  function slotUsageFor(slot) {
    const key = `${slot ? slot.id : ""}|${state.history.length}|${JSON.stringify(state.settings.timeRatios)}`;
    if (slotUsageCache && slotUsageCache.history === state.history && slotUsageCache.key === key) return slotUsageCache.counts;
    const counts = slotUsage(state.history, state.settings.timeRatios, slot, ratioMatch);
    slotUsageCache = { history: state.history, key, counts };
    return counts;
  }
  // Redraws the list only when the slot has changed (a new range began, or one was picked by hand).
  function refreshFoodOrderForSlot() {
    const s = foodOrderSlot();
    if ((s && s.id) !== foodOrderSlotId) renderFoodPickList();
  }

  function renderFoodPickList() {
    const q = searchInput.value.trim().toLowerCase();
    let items = pickableItems();
    if (q) items = items.filter(i => foodNameMatches(i.name, q));   // 2.80.0: accents, English/Italian names
    // Most eaten in this time slot first (Morning, Lunch…), then most eaten overall, then A to Z.
    const slot = foodOrderSlot();
    foodOrderSlotId = slot ? slot.id : null;
    const counts = slotUsageFor(slot);
    items = sortBySlotUsage(items, counts).slice(0, 40);
    const hint = el("cc-food-order");
    if (hint) {
      const show = !!slot && counts.size > 0 && items.length > 1;
      hint.hidden = !show;
      hint.textContent = show ? `Most eaten in ${slot.name} (${slot.start}–${slot.end}) first` : "";
    }

    // 2.105.0: one grouped glass list instead of a stack of separate bubbles. Each row: a round tile (the food's initial,
    // or a bowl for a recipe), the name on its own line so it's no longer cut short by the figures, the carbs and kcal
    // under it, and the times used on the right. What was typed is picked out in the name.
    foodListBox.innerHTML = "";
    const rawQ = searchInput.value.trim();
    items.forEach(item => {
      const row = document.createElement("div");
      const isRecipe = item.refType === "recipe";
      row.className = "food-pick-item" + (isRecipe ? " food-pick-item--recipe" : "") + (selectedPickId === item.id ? " is-selected" : "");
      row.dataset.id = item.id;
      // A quantity food shows what one unit holds (it used to put the per-100 g figure next to "/slice").
      const per = perUnitFigures(item);
      const unitSuffix = item.unitBased ? `per ${escapeHtml(item.unitLabel)}` : "per 100g";
      const meta = `<span class="c-carbs">${per.carbs ?? "?"}g carbs</span>${per.kcal ? `<span class="food-pick-item__dot" aria-hidden="true">·</span><span class="c-kcal">${Math.round(per.kcal)} kcal</span>` : ""} <span class="food-pick-item__per">${unitSuffix}</span>`;
      // 2.106.0: an icon for the food itself (or its category) instead of its first letter.
      const tile = foodTileHtml(item.name, item.category, isRecipe, "", item.icon);
      row.innerHTML = `
        ${tile}
        <div class="food-pick-item__main">
          <p class="food-pick-item__name">${highlightMatch(item.name, rawQ)}</p>
          <p class="food-pick-item__meta">${isRecipe ? `<span class="food-pick-item__kind">Recipe</span><span class="food-pick-item__dot" aria-hidden="true">·</span>` : ""}${meta}${item.notes && isEstimateNote(item.notes) ? `<span class="food-pick-item__dot" aria-hidden="true">·</span><span class="food-pick-item__est" title="${escapeAttr(item.notes)}">estimate</span>` : ""}</p>
          ${item.notes && !isEstimateNote(item.notes) ? `<p class="food-pick-item__note">${escapeHtml(item.notes)}</p>` : ""}
        </div>
        ${item.usageCount
          // A recipe's count keeps its own tint (2.52.5) so recipes still stand out from foods.
          ? (isRecipe
            ? `<span class="food-pick-item__badge food-pick-item__badge--recipe" aria-label="Recipe, used ${item.usageCount} times">${item.usageCount}×</span>`
            : `<span class="food-pick-item__badge" aria-label="Used ${item.usageCount} times">${item.usageCount}×</span>`)
          : ""}
      `;
      foodListBox.appendChild(row);
    });
    if (!items.length && rawQ) {
      const none = document.createElement("p");
      none.className = "food-pick-empty";
      none.textContent = `Nothing matches “${rawQ}”. Try its English or Italian name, or tap Browse.`;
      foodListBox.appendChild(none);
    }
    syncPickState();
  }
  // The typed text, picked out in a name (case and accents ignored). A match found only through a translation
  // (Wine finds Vino) has nothing to pick out, so the name shows as it is. Everything is escaped.
  function highlightMatch(name, q) {
    if (!q) return escapeHtml(name);
    const fold = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const chars = [...name];
    const folded = chars.map(fold);
    const target = fold(q);
    const at = target ? folded.join("").indexOf(target) : -1;
    if (at < 0) return escapeHtml(name);
    // Map the match in the folded name back to characters of the real name.
    let pos = 0, startIdx = -1, endIdx = -1;
    for (let i = 0; i < chars.length; i++) {
      if (startIdx < 0 && pos + folded[i].length > at) startIdx = i;
      pos += folded[i].length;
      if (startIdx >= 0 && pos >= at + target.length) { endIdx = i + 1; break; }
    }
    if (startIdx < 0 || endIdx < 0) return escapeHtml(name);
    return escapeHtml(chars.slice(0, startIdx).join("")) +
      `<mark class="food-pick-item__hit">${escapeHtml(chars.slice(startIdx, endIdx).join(""))}</mark>` +
      escapeHtml(chars.slice(endIdx).join(""));
  }
  // 2.64.5: until a food is picked the search runs full width with Browse beside it; once one is picked, Grams and +
  // take Browse's place and the list makes way for the amount (and the portion chips / last times under it).
  function syncPickState() {
    const picked = !!selectedPickId;
    const browse = el("cc-browse-btn");
    if (browse) browse.hidden = picked;
    const say = el("cc-say-btn");
    if (say) say.hidden = picked;
    gramsInput.hidden = !picked;
    addBtn.hidden = !picked;
    foodListBox.hidden = picked;
    const hint = el("cc-food-order");
    if (hint && picked) hint.hidden = true;
  }

  foodListBox.addEventListener("click", e => {
    const row = e.target.closest(".food-pick-item");
    if (!row) return;
    selectPickItem(row.dataset.id);
  });
  // Choosing a food, from the search list or from the Browse sheet, ends in the same place: it is highlighted and the
  // amount box is ready.
  function selectPickItem(id) {
    const item = pickableItems().find(i => i.id === id);
    if (!item) return;
    selectedPickId = id;
    searchInput.value = item.name;
    el("cc-search-clear").hidden = false;
    renderFoodPickList();
    gramsInput.disabled = false;
    gramsInput.placeholder = item.unitBased ? "Qty or 1/2" : item.refType === "recipe" ? "g or 1/8" : drinkKind(item) ? "g or pint" : "Grams";
    batchWeightG = null;
    renderPickExtra();
    renderPortion();
    gramsInput.focus();
  }

  const searchClearBtn = el("cc-search-clear");
  searchInput.addEventListener("input", () => {
    selectedPickId = null;
    gramsInput.placeholder = "Grams";
    searchClearBtn.hidden = searchInput.value.length === 0;
    renderFoodPickList();
    renderPickExtra();
    renderPortion();
  });
  searchClearBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchInput.dispatchEvent(new Event("input", { bubbles: true }));
    searchInput.focus();
  });

  // ----- Fold a long meal while adding food (2.64.4) -----
  // With several foods in the meal, the search box sat under the iPhone keyboard. While the search or the amount box
  // has focus, the meal shrinks to one line ("3 foods, 52g carbs  Show") and the page scrolls the search up. It opens
  // again once focus has left the add row for a moment (keyboard closed), or when the line is tapped. The wait matters:
  // tapping a food in the list blurs the search before the amount box takes focus, and unfolding in between would move
  // the list under the finger.
  const MEAL_FOLD_MIN = 2;          // fewer foods than this never fold
  const MEAL_UNFOLD_WAIT_MS = 400;
  const foodSection = el("cc-food-section");
  const mealFoldBtn = el("cc-meal-fold");
  let mealFolded = false, mealUnfoldTimer = null;
  function inAddArea(node) {
    return !!(node && node.closest && node.closest(".add-row, #cc-portion, #cc-pick-extra, #cc-food-list"));
  }
  function mealFoldText() {
    const n = draft.items.length;
    return `${n} ${n === 1 ? "food" : "foods"}, ${round1(totalCarbs())}g carbs`;
  }
  function applyMealFold() {
    const on = mealFolded && draft.items.length >= MEAL_FOLD_MIN;
    foodSection.classList.toggle("is-folded", on);
    mealFoldBtn.hidden = !on;
    mealFoldBtn.setAttribute("aria-expanded", on ? "false" : "true");
    if (on) {
      el("cc-meal-fold-text").textContent = mealFoldText();
      mealFoldBtn.setAttribute("aria-label", `Current meal: ${mealFoldText()}. Show all foods`);
    }
  }
  // Brings the search near the top of what's visible, so the list of matches has room above the keyboard.
  function keepSearchInView() {
    if (!mealFolded) return;
    const vv = window.visualViewport, viewH = vv ? vv.height : window.innerHeight;
    const target = el("cc-current-meal-header").hidden ? searchInput : el("cc-current-meal-header");
    const top = target.getBoundingClientRect().top - (vv ? vv.offsetTop : 0);
    if (top < 8 || top > viewH * 0.35) window.scrollBy(0, top - 12);
  }
  function setMealFolded(on) {
    clearTimeout(mealUnfoldTimer); mealUnfoldTimer = null;
    if (mealFolded === on) return;
    mealFolded = on;
    applyMealFold();
    if (on) requestAnimationFrame(keepSearchInView);
  }
  foodSection.addEventListener("focusin", e => {
    if (!inAddArea(e.target)) return;
    if (draft.items.length >= MEAL_FOLD_MIN) setMealFolded(true);
    else clearTimeout(mealUnfoldTimer);
  });
  foodSection.addEventListener("focusout", () => {
    if (!mealFolded) return;
    clearTimeout(mealUnfoldTimer);
    mealUnfoldTimer = setTimeout(() => {
      mealUnfoldTimer = null;
      if (!inAddArea(document.activeElement)) setMealFolded(false);
    }, MEAL_UNFOLD_WAIT_MS);
  });
  mealFoldBtn.addEventListener("click", () => {
    if (inAddArea(document.activeElement)) document.activeElement.blur();
    setMealFolded(false);
  });
  // The keyboard arriving shrinks the visible area after the focus event; look again then.
  if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { if (mealFolded) keepSearchInView(); });

  // ----- Browse: the Library as a picker inside the Calculator -----
  let browseTab = null;   // remembered for the session: 'fav' | 'used' | 'recipes' | 'all'
  function openBrowseSheet() {
    const items = pickableItems();
    const hasFav = items.some(i => i.favorite), hasUsed = items.some(i => i.usageCount);
    let tab = browseTab || (hasFav ? "fav" : hasUsed ? "used" : "all");
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet browse-sheet" role="dialog" aria-modal="true" aria-labelledby="browse-title">
        <div class="sheet-head">
          <h2 id="browse-title">Browse foods</h2>
          <button class="sheet-close" id="browse-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="segmented segmented--sub browse-tabs" id="browse-tabs">
          <button class="segmented__btn" data-tab="fav" type="button">Favourites</button>
          <button class="segmented__btn" data-tab="used" type="button">Most used</button>
          <button class="segmented__btn" data-tab="recipes" type="button">Recipes</button>
          <button class="segmented__btn" data-tab="all" type="button">All</button>
        </div>
        <input type="search" id="browse-search" class="browse-search" placeholder="Search" autocomplete="off" autocorrect="off" aria-label="Search foods and recipes">
        <div class="browse-list" id="browse-list"></div>
        <button class="link-btn browse-manage" id="browse-manage" type="button">Manage your library in Settings</button>
      </div>`;
    openSheet(backdrop);
    const list = backdrop.querySelector("#browse-list"), search = backdrop.querySelector("#browse-search");
    const EMPTY = {
      fav: "No favourites yet. Star a food in Settings \u203A Library and it will wait for you here.",
      used: "Nothing used yet. Foods you add to meals will rank here.",
      recipes: "No recipes yet.", all: "Nothing matches that."
    };
    const catLabel = id => (CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1]).label;
    function rows() {
      const q = search.value.trim().toLowerCase();
      let r = pickableItems();
      if (q) r = r.filter(i => foodNameMatches(i.name, q));    // searching looks everywhere, whichever tab is open
      else if (tab === "fav") r = r.filter(i => i.favorite);
      else if (tab === "used") r = sortLibraryItems(r.filter(i => i.usageCount), "usage");   // ties by name (2.121.1)
      else if (tab === "recipes") r = r.filter(i => i.refType === "recipe");
      if (q || tab !== "used") r = sortLibraryItems(r, "name");
      return { r, q };
    }
    function paint() {
      backdrop.querySelectorAll("#browse-tabs .segmented__btn").forEach(b => { const on = b.dataset.tab === tab && !search.value.trim(); b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
      const { r, q } = rows();
      if (!r.length) { list.innerHTML = `<p class="browse-empty">${escapeHtml(q ? EMPTY.all : EMPTY[tab])}</p>`; return; }
      const MAX = 150, shown = r.slice(0, MAX);
      const food = id => state.library.find(f => f.id === id);
      list.innerHTML = shown.map(i => {
        const unit = i.unitBased ? `/${escapeHtml(i.unitLabel)}` : "/100g";
        const tag = i.refType === "recipe" ? "Recipe" : escapeHtml(catLabel((food(i.refId) || {}).category));
        // 2.106.0: the same row as the Calculator's list: food icon, name, figures, times used.
        return `<button type="button" class="browse-item" data-id="${escapeHtml(i.id)}">
          ${foodTileHtml(i.name, i.category, i.refType === "recipe", "", i.icon)}
          <span class="browse-item__main"><span class="browse-item__name">${escapeHtml(i.name)}${i.favorite ? ' <span class="browse-item__star" aria-label="Favourite">\u2605</span>' : ""}</span>
          <span class="browse-item__meta"><span class="c-carbs">${perUnitFigures(i).carbs ?? "?"}g carbs</span> ${unit === "/100g" ? "per 100g" : "per " + escapeHtml(i.unitLabel)}<span class="food-pick-item__dot" aria-hidden="true">\u00B7</span>${tag}</span></span>
          ${i.usageCount ? `<span class="browse-item__uses">${i.usageCount}\u00D7</span>` : ""}
        </button>`;
      }).join("") + (r.length > MAX ? `<p class="browse-empty">Showing ${MAX} of ${r.length}. Search to narrow it down.</p>` : "");
    }
    paint();
    search.addEventListener("input", paint);
    backdrop.addEventListener("click", e => {
      const tabBtn = e.target.closest("#browse-tabs .segmented__btn");
      if (tabBtn) { tab = browseTab = tabBtn.dataset.tab; search.value = ""; paint(); list.scrollTop = 0; return; }
      const item = e.target.closest(".browse-item");
      if (item) { const id = item.dataset.id; closeSheet(backdrop); selectPickItem(id); return; }
      if (e.target.closest("#browse-manage")) { closeSheet(backdrop); openSettingsPanel("library"); return; }
      if (e.target === backdrop || e.target.closest("#browse-close")) closeSheet(backdrop);
    });
  }
  bind("cc-browse-btn", "click", openBrowseSheet);

  // ----- Say what you ate (2.141.0) -----
  // "pasta 90 g, a pint of beer and an apple", said with the keyboard's mic (or the browser's, where it works) or typed.
  // js/voice-meal.js finds his own foods and the amounts; every row is checked here with the same buildMealItem as a typed
  // amount, shown for him to correct, and only what he confirms joins the meal. The dose then comes from computeDose as
  // for any meal. Nothing is guessed: a food that isn't in the library is left out with a button to search for it.
  const SAY_LANG_KEY = "insulinBuddy.sayLang";
  const isAppleTouch = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // The browser's own speech recognition: used on a computer (Chrome, Edge, Safari on a Mac). On iPhone and iPad it is
  // unreliable in a Home Screen app, so there the keyboard's mic does the listening instead.
  function speechCtor() {
    if (isAppleTouch()) return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }
  function sayLang() {
    let v = null; try { v = store.getItem(SAY_LANG_KEY); } catch (e) { /* private mode */ }
    return v === "it-IT" || v === "en-GB" ? v : (String(navigator.language || "").toLowerCase().startsWith("it") ? "it-IT" : "en-GB");
  }
  // Last time's amount, when the words gave none that fits ("fish and chips", "una birra"); count = "2 beers".
  function lastAmountFor(item, count) {
    const last = lastTimesFor(state.history, cachedReadings(), { refId: item.refId, name: item.name }, 1)[0];
    if (!last) return null;
    if (item.unitBased) return last.quantity > 0 ? String(last.quantity * (count || 1)) : null;
    if ((count || 1) === 1 && last.portion && buildMealItem(item, last.portion).ok) return last.portion;
    return last.grams > 0 ? String(round1(last.grams * (count || 1))) : null;
  }

  function openSaySheet() {
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    const Rec = speechCtor();
    backdrop.innerHTML = `
      <div class="sheet say-sheet" role="dialog" aria-modal="true" aria-labelledby="say-title">
        <div class="sheet-head">
          <h2 id="say-title">Say what you ate</h2>
          <button class="sheet-close" id="say-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="say-box">
          <textarea id="say-text" class="say-text" rows="2" placeholder="Pasta 90 g, a pint of beer and an apple" aria-label="What you ate" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done"></textarea>
          ${Rec ? `<div class="say-mic-row">
            <button class="say-mic" id="say-mic" type="button" aria-pressed="false" aria-label="Listen">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
              <span id="say-mic-label">Listen</span>
            </button>
            <div class="segmented segmented--sub say-lang" id="say-lang" role="group" aria-label="Language to listen for">
              <button class="segmented__btn" data-lang="en-GB" type="button">English</button>
              <button class="segmented__btn" data-lang="it-IT" type="button">Italiano</button>
            </div>
          </div>` : ""}
          <p class="say-hint" id="say-hint">${Rec ? "Tap Listen and say your meal, or type it." : "Tap the box, then the mic on your keyboard, and say your meal."} English or Italian; amounts like 90 g, 2 slices, a pint or 1/8.</p>
        </div>
        <div class="say-list" id="say-list" aria-live="polite"></div>
        <div class="say-missing" id="say-missing" hidden></div>
        <div class="sheet-actions">
          <button class="btn btn--secondary" id="say-cancel" type="button">Cancel</button>
          <button class="btn btn--primary" id="say-add" type="button" disabled>Add to meal</button>
        </div>
      </div>`;
    openSheet(backdrop);
    const $ = sel => backdrop.querySelector(sel);
    const textEl = $("#say-text"), listEl = $("#say-list"), missingEl = $("#say-missing"), addEl = $("#say-add");
    const items = pickableItems();
    let rows = [];            // [{ said, amount, item, alternatives, amountText, from: "said"|"last"|null, edited }]
    let rec = null, listening = false, baseText = "";

    // Rows are keyed by the words they came from, so an amount he corrected, a food he switched or one he left out stays
    // that way while he goes on talking.
    const kept = new Map(), removed = new Set();
    function reparse() {
      const { parts, unmatched } = parseSpokenMeal(textEl.value, items);
      rows = parts.filter(p => !removed.has(p.said)).map(p => {
        const k = kept.get(p.said);
        if (k) return k;
        const count = p.amount && (p.amount.kind === "count" || p.amount.kind === "number") && p.amount.value <= 20 ? p.amount.value : null;
        const last = p.amountText == null ? lastAmountFor(p.item, count) : null;
        return { said: p.said, amount: p.amount, item: p.item, alternatives: p.alternatives, amountText: p.amountText ?? last ?? "", from: p.amountText != null ? "said" : last ? "last" : null, edited: false };
      });
      paint(unmatched);
    }
    function rowState(r) {
      if (!String(r.amountText).trim()) return { ok: false, error: r.item.unitBased ? "How many?" : "Add an amount" };
      const b = buildMealItem(r.item, r.amountText);
      return b.ok ? b : { ok: false, error: b.error || "Check the amount" };
    }
    function paint(unmatched = []) {
      listEl.innerHTML = rows.map((r, i) => {
        const st = rowState(r);
        const opts = r.alternatives.map(a => `<option value="${escapeAttr(a.id)}"${a.id === r.item.id ? " selected" : ""}>${escapeHtml(a.name)}</option>`).join("");
        const unit = r.item.unitBased ? escapeHtml(r.item.unitLabel || "") : r.item.refType === "recipe" ? "g or 1/8" : drinkKind(r.item) ? "g or pint" : "g";
        return `<div class="say-row${st.ok ? "" : " is-off"}" data-i="${i}">
          ${foodTileHtml(r.item.name, r.item.category, r.item.refType === "recipe", "", r.item.icon)}
          <div class="say-row__main">
            ${r.alternatives.length > 1
              ? `<label class="say-row__pick"><select class="say-row__select" data-i="${i}" aria-label="Food">${opts}</select><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 10l5 5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></label>`
              : `<span class="say-row__name">${escapeHtml(r.item.name)}</span>`}
            <span class="say-row__meta">${st.ok
              ? `<span class="c-carbs">${round1(st.entry.carbs)} g carbs</span>${r.from === "last" && !r.edited ? ", amount from last time" : ""}`
              : `<span class="say-row__err">${escapeHtml(st.error)}</span>`}</span>
          </div>
          <label class="say-row__amount"><input type="text" class="say-row__input" data-i="${i}" value="${escapeAttr(r.amountText)}" inputmode="${r.item.unitBased || r.item.refType === "food" && !drinkKind(r.item) ? "decimal" : "text"}" autocomplete="off" spellcheck="false" aria-label="Amount of ${escapeAttr(r.item.name)}"><span class="say-row__unit">${unit}</span></label>
          <button class="say-row__remove" type="button" data-i="${i}" aria-label="Leave out ${escapeAttr(r.item.name)}">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>`;
      }).join("") || (textEl.value.trim() ? "" : `<p class="say-empty">Your foods will appear here to check before they're added.</p>`);
      missingEl.hidden = !unmatched.length;
      missingEl.innerHTML = unmatched.length ? `<p class="say-missing__head">Not in your library</p>` + unmatched.map(u =>
        `<button class="say-missing__chip" type="button" data-q="${escapeAttr(u)}">${escapeHtml(u)}<span>Search</span></button>`).join("") : "";
      updateAdd();
    }
    function updateAdd() {
      const good = rows.map(rowState).filter(s => s.ok);
      const carbs = good.reduce((s, b) => s + b.entry.carbs, 0);
      addEl.disabled = !good.length;
      addEl.textContent = good.length ? `Add ${good.length} food${good.length === 1 ? "" : "s"}, ${round1(carbs)} g carbs` : "Add to meal";
    }
    // Amount typed in a row: only its own line and the button change, so the box keeps focus.
    function repaintRow(i) {
      const row = listEl.querySelector(`.say-row[data-i="${i}"]`), r = rows[i];
      if (!row || !r) return;
      const st = rowState(r);
      row.classList.toggle("is-off", !st.ok);
      row.querySelector(".say-row__meta").innerHTML = st.ok ? `<span class="c-carbs">${round1(st.entry.carbs)} g carbs</span>` : `<span class="say-row__err">${escapeHtml(st.error)}</span>`;
      updateAdd();
    }

    let t = null;
    textEl.addEventListener("input", () => { clearTimeout(t); t = setTimeout(reparse, 250); });
    textEl.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); clearTimeout(t); reparse(); textEl.blur(); } });
    listEl.addEventListener("input", e => {
      const inp = e.target.closest(".say-row__input");
      if (!inp) return;
      const r = rows[Number(inp.dataset.i)];
      r.amountText = inp.value; r.edited = true; kept.set(r.said, r);
      repaintRow(Number(inp.dataset.i));
    });
    listEl.addEventListener("change", e => {
      const sel = e.target.closest(".say-row__select");
      if (!sel) return;
      const i = Number(sel.dataset.i), r = rows[i];
      const next = r.alternatives.find(a => a.id === sel.value);
      if (!next) return;
      // A different food: its amount is re-read from what was said for it, if that fits, else last time's.
      const fromWords = r.amount ? amountTextFor(next, r.amount) : null;
      const last = fromWords == null ? lastAmountFor(next, null) : null;
      rows[i] = { ...r, item: next, amountText: r.edited && r.amountText ? r.amountText : (fromWords ?? last ?? (next.unitBased ? "1" : "")), from: fromWords != null ? "said" : last ? "last" : null, edited: true };
      kept.set(r.said, rows[i]);
      paint([...missingEl.querySelectorAll(".say-missing__chip")].map(b => b.dataset.q));
    });
    listEl.addEventListener("click", e => {
      const rm = e.target.closest(".say-row__remove");
      if (!rm) return;
      const [gone] = rows.splice(Number(rm.dataset.i), 1);
      if (gone) removed.add(gone.said);
      paint([...missingEl.querySelectorAll(".say-missing__chip")].map(b => b.dataset.q));
    });
    missingEl.addEventListener("click", e => {
      const chip = e.target.closest(".say-missing__chip");
      if (!chip) return;
      stopListening();
      closeSheet(backdrop);
      searchInput.value = chip.dataset.q;
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      searchInput.focus();
    });
    addEl.addEventListener("click", () => {
      const built = rows.map(rowState).filter(s => s.ok).map(s => s.entry);
      if (!built.length) return;
      stopListening();
      const before = draft.items.length;
      draft.items.push(...built);
      renderMealItems(); recompute(); saveDraftLocal();
      closeSheet(backdrop);
      showUndoToast(`Added ${built.length} food${built.length === 1 ? "" : "s"}, ${round1(built.reduce((s, b) => s + b.carbs, 0))} g carbs`, () => {
        draft.items.splice(before, built.length);
        renderMealItems(); recompute(); saveDraftLocal();
      });
    });
    const close = () => { stopListening(); closeSheet(backdrop); };
    $("#say-cancel").addEventListener("click", close);
    $("#say-close").addEventListener("click", close);
    backdrop.addEventListener("click", e => { if (e.target === backdrop) close(); });

    // The browser's speech recognition (computers only, see speechCtor). Words are added to whatever is already there.
    function stopListening() { if (rec) { try { rec.stop(); } catch (e) { /* already stopped */ } } }
    function setListening(on) {
      listening = on;
      const mic = $("#say-mic");
      if (!mic) return;
      mic.classList.toggle("is-on", on);
      mic.setAttribute("aria-pressed", on ? "true" : "false");
      $("#say-mic-label").textContent = on ? "Listening… tap to stop" : "Listen";
    }
    if (Rec) {
      const paintLang = () => backdrop.querySelectorAll("#say-lang .segmented__btn").forEach(b => b.classList.toggle("is-active", b.dataset.lang === sayLang()));
      paintLang();
      $("#say-lang").addEventListener("click", e => {
        const b = e.target.closest(".segmented__btn");
        if (!b) return;
        try { store.setItem(SAY_LANG_KEY, b.dataset.lang); } catch (err) { /* private mode */ }
        paintLang();
        if (listening) { stopListening(); }
      });
      $("#say-mic").addEventListener("click", () => {
        if (listening) { stopListening(); return; }
        try {
          rec = new Rec();
          rec.lang = sayLang();
          rec.interimResults = true;
          rec.continuous = false;
          baseText = textEl.value.trim();
          rec.onresult = ev => {
            let heard = "";
            for (let k = 0; k < ev.results.length; k++) heard += ev.results[k][0].transcript;
            textEl.value = (baseText ? baseText + ", " : "") + heard.trim();
            clearTimeout(t); t = setTimeout(reparse, 150);
          };
          rec.onerror = ev => {
            const why = ev.error === "not-allowed" || ev.error === "service-not-allowed" ? "The browser didn't allow the microphone. You can type instead."
              : ev.error === "no-speech" ? "Didn't hear anything. Tap Listen and try again." : "Listening stopped. You can try again or type.";
            $("#say-hint").textContent = why;
          };
          rec.onend = () => { setListening(false); rec = null; reparse(); };
          rec.start();
          setListening(true);
        } catch (err) {
          setListening(false);
          $("#say-hint").textContent = "Listening isn't available here. Type your meal, or use your keyboard's mic.";
        }
      });
    }
    paint();
    setTimeout(() => textEl.focus(), 60);
  }
  bind("cc-say-btn", "click", openSaySheet);

  // One food and a typed amount as a meal row, or the reason it can't be added (2.141.0: shared with Say what you ate).
  function buildMealItem(item, text, batchG = null) {
    if (!item || item.carbsPer100g == null) return { ok: false, error: "This food has no carbs figure yet." };
    let grams, quantity = null, unitLabel = null, portion = null;
    if (item.unitBased) {
      // How many units: "2", "1,5", or a part of one unit ("1/2", "1 1/2"), kept as its label for the log.
      const q = parseQuantity(text);
      if (!q.ok) return q;
      quantity = q.quantity;
      unitLabel = item.unitLabel;
      grams = quantity * item.gramsPerUnit;   // exact, as before; only the messages round
      portion = q.label;
    } else {
      // Grams, or for a recipe a portion of the dish ("1/8", "2 slices"), always turned into grams here.
      const p = portionOrServing(text, item);
      if (!p.ok) return p;
      grams = p.grams;
      portion = p.label;
    }
    // A recipe cooked to a different weight this time: the whole batch's carbs spread over THIS batch's weight.
    let cPer100 = item.carbsPer100g, kPer100 = item.kcalPer100g;
    if (item.refType === "recipe" && batchG > 0) {
      const rec = state.recipes.find(x => x.id === item.refId), t = rec ? recipeTotals(rec) : null;
      if (t) { cPer100 = Math.round((t.totalCarbs / batchG) * 1000) / 10; kPer100 = t.totalKcal ? Math.round((t.totalKcal / batchG) * 1000) / 10 : item.kcalPer100g; }
    }
    return { ok: true, entry: {
      refType: item.refType, refId: item.refId, name: item.name, grams, quantity, unitLabel, ...(portion ? { portion } : {}),
      gramsPerUnit: item.unitBased ? item.gramsPerUnit : null,
      carbsPer100g: cPer100, kcalPer100g: kPer100, gi: item.gi || null,
      carbs: Math.round(cPer100 * grams) / 100,
      kcal: kPer100 ? Math.round(kPer100 * grams) / 100 : null
    } };
  }

  function addSelectedToMeal() {
    if (!selectedPickId) return;
    const item = pickableItems().find(i => i.id === selectedPickId);
    if (!item || item.carbsPer100g == null) return;
    const built = buildMealItem(item, gramsInput.value, batchWeightG);
    if (!built.ok) { portionMessage(built.empty ? "" : built.error); gramsInput.focus(); return; }
    batchWeightG = null;
    draft.items.push(built.entry);
    selectedPickId = null;
    searchInput.value = "";
    searchClearBtn.hidden = true;
    gramsInput.value = "";
    gramsInput.disabled = false;
    gramsInput.placeholder = "Grams";
    renderFoodPickList();
    renderPickExtra();
    renderPortion();
    renderMealItems();
    recompute();
    saveDraftLocal();
  }

  addBtn.addEventListener("click", addSelectedToMeal);
  gramsInput.addEventListener("keydown", e => { if (e.key === "Enter") addSelectedToMeal(); });

  // Quick-carb chips (Treating a Low): one tap to log a fixed amount of fast carbs, no food
  // search needed. carbsPer100g: 100 is a deliberate trick, not an approximation -- it makes
  // "grams entered" exactly equal "carbs", so this plugs into the normal item-editing flow
  // (the grams input, recompute, etc.) with no special-casing needed anywhere else.
  bind("quick-carb-row", "click", e => {
    const chip = e.target.closest(".quick-carb-chip");
    if (!chip) return;
    const grams = parseFloat(chip.dataset.grams);
    draft.items.push({
      refType: "quick", refId: null, name: "Fast carbs", grams, quantity: null, unitLabel: null,
      gramsPerUnit: null, carbsPer100g: 100, kcalPer100g: 0, gi: null, carbs: grams, kcal: null
    });
    renderMealItems();
    recompute();
    saveDraftLocal();
  });

  function renderMealItems() {
    el("cc-current-meal-header").hidden = draft.items.length === 0;
    applyMealFold();
    mealItemsBox.innerHTML = "";
    draft.items.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "meal-item";
      row.dataset.idx = idx;
      const isUnit = item.quantity != null && item.unitLabel;
      const qtyDisplay = isUnit ? formatQty(item.quantity) : item.grams;
      const suffix = isUnit ? " " + escapeHtml(item.unitLabel) + (item.quantity > 1 ? "s" : "") : "g";
      row.innerHTML = `
        <button class="meal-item__edit-reveal" type="button" aria-label="Edit">
          <svg viewBox="0 0 24 24" fill="none"><path d="M4 20l4-1 11-11-3-3L5 16z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>
          Edit
        </button>
        <div class="meal-item__content">
          <div class="meal-item__main">
            <p class="meal-item__name">${escapeHtml(item.name)}</p>
            <p class="meal-item__meta">
              ${item.portion ? `<span class="meal-item__portion">${escapeHtml(item.portion)}</span>, ` : ""}<input type="number" class="meal-item__grams-input" min="0" step="${isUnit ? "0.5" : "1"}" value="${qtyDisplay}" data-idx="${idx}" style="--qch:${String(qtyDisplay).length}" aria-label="${isUnit ? "Quantity" : "Grams"}">${suffix}${item.kcal ? ", <span class=\"meal-item__kcal\">" + Math.round(item.kcal) + "</span> kcal" : ""}
            </p>
          </div>
          <div class="meal-item__carbs">${round1(item.carbs)}g<span class="meal-item__carbs-unit"> carbs</span></div>
          <button class="meal-item__remove" data-idx="${idx}" aria-label="Remove">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
        </div>
      `;
      mealItemsBox.appendChild(row);
    });
  }

  mealItemsBox.addEventListener("click", e => {
    const removeBtn = e.target.closest(".meal-item__remove");
    if (removeBtn) {
      draft.items.splice(parseInt(removeBtn.dataset.idx, 10), 1);
      renderMealItems();
      recompute();
      saveDraftLocal();
      return;
    }
    const editBtn = e.target.closest(".meal-item__edit-reveal");
    if (editBtn) {
      const row = editBtn.closest(".meal-item");
      const content = row.querySelector(".meal-item__content");
      content.style.transform = "translateX(0)";
      row.classList.remove("is-swiped");
      const gramsInput = row.querySelector(".meal-item__grams-input");
      gramsInput.classList.add("is-editing");
      gramsInput.focus();   // caret after the number, nothing pre-selected
    }
  });

  // 2.82.2: with a mouse the grams can be clicked straight away (no swipe needed); focusing it shows the edit box.
  mealItemsBox.addEventListener("focusin", e => {
    if (e.target.classList.contains("meal-item__grams-input")) e.target.classList.add("is-editing");
  });
  mealItemsBox.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.classList.contains("meal-item__grams-input")) e.target.blur();
  });
  mealItemsBox.addEventListener("focusout", e => {
    if (!e.target.classList.contains("meal-item__grams-input")) return;
    e.target.classList.remove("is-editing");
  });

  mealItemsBox.addEventListener("input", e => {
    if (!e.target.classList.contains("meal-item__grams-input")) return;
    const idx = parseInt(e.target.dataset.idx, 10);
    const item = draft.items[idx];
    if (!item) return;
    e.target.style.setProperty("--qch", String(e.target.value || "0").length);
    const entered = parseDecimalInput(e.target.value) || 0;   // "1,5" is 1.5 (2.52.3)
    let grams;
    if (item.quantity != null && item.gramsPerUnit) {
      item.quantity = entered;
      grams = entered * item.gramsPerUnit;
    } else {
      grams = entered;
    }
    item.grams = grams;
    if (item.portion) { delete item.portion; const pl = e.target.closest(".meal-item").querySelector(".meal-item__portion"); if (pl) { pl.nextSibling && pl.nextSibling.nodeType === 3 && (pl.nextSibling.textContent = ""); pl.remove(); } }   // changed by hand: no longer "1/8"
    item.carbs = item.carbsPer100g != null ? Math.round(item.carbsPer100g * grams) / 100 : item.carbs;
    item.kcal = item.kcalPer100g ? Math.round(item.kcalPer100g * grams) / 100 : item.kcal;
    const row = e.target.closest(".meal-item");
    row.querySelector(".meal-item__carbs").innerHTML = `${round1(item.carbs)}g<span class="meal-item__carbs-unit"> carbs</span>`;
    const kcalEl = row.querySelector(".meal-item__kcal");
    if (kcalEl && item.kcal) kcalEl.textContent = Math.round(item.kcal);
    recompute();
    saveDraftLocal();
  });

  // ---- Swipe-to-reveal (pointer events unify touch + mouse) ----
  const SWIPE_REVEAL_PX = 72;
  let swipe = null;
  mealItemsBox.addEventListener("pointerdown", e => {
    const content = e.target.closest(".meal-item__content");
    if (!content || e.target.closest(".meal-item__remove") || e.target.closest(".meal-item__grams-input")) return;
    swipe = { content, row: content.closest(".meal-item"), startX: e.clientX, dx: 0, pointerId: e.pointerId };
    content.style.transition = "none";
    try { content.setPointerCapture(e.pointerId); } catch (err) { /* not supported everywhere, harmless to skip */ }
  });
  mealItemsBox.addEventListener("pointermove", e => {
    if (!swipe || e.pointerId !== swipe.pointerId) return;
    const alreadyOpen = swipe.row.classList.contains("is-swiped");
    const base = alreadyOpen ? -SWIPE_REVEAL_PX : 0;
    swipe.dx = Math.max(-SWIPE_REVEAL_PX, Math.min(0, base + (e.clientX - swipe.startX)));
    swipe.content.style.transform = `translateX(${swipe.dx}px)`;
  });
  function endSwipe(e) {
    if (!swipe || (e && e.pointerId !== swipe.pointerId)) return;
    swipe.content.style.transition = "";
    const open = swipe.dx < -SWIPE_REVEAL_PX / 2;
    swipe.content.style.transform = open ? `translateX(-${SWIPE_REVEAL_PX}px)` : "translateX(0)";
    swipe.row.classList.toggle("is-swiped", open);
    swipe = null;
  }
  mealItemsBox.addEventListener("pointerup", endSwipe);
  mealItemsBox.addEventListener("pointercancel", endSwipe);


  function totalCarbs() { return draft.items.reduce((s, i) => s + i.carbs, 0); }

  // ================= Active Insulin & Carbs (IOB / COB) =================
  // IOB: the "scalable exponential" insulin activity model used by Loop,
  // AndroidAPS, and OpenAPS (originally by Dragan Maksimovic, refined by
  // Pete Schwamb) -- not a bespoke curve. Given a dose's peak activity time
  // (peakMinutes) and total duration of insulin action (diaMinutes), this
  // returns the fraction of that dose still active `minutesAgo` minutes
  // after it was given. tau/a/S are derived (not tuned by hand) so the
  // curve is analytically exactly 1 (100%) at t=0 and exactly 0 at t=DIA,
  // with a smooth single peak in between.

  // COB: a deliberately simple linear decay -- carbs remaining fall at a
  // constant rate from 100% of the meal's carbs at t=0 to 0% at the meal's
  // own absorption time. This trades physiological precision (real
  // absorption is closer to a bell curve) for a curve anyone can audit by
  // hand, which is what was asked for here.

  // Which absorption time applies to a given logged meal, based on its
  // snapshotted compound GI -- reusing the exact same high/medium/low bands
  // (>=70 / 56-69 / <=55) as the compound-GI indicator shown elsewhere in
  // the app, so a meal that reads "high GI" there uses the "high" time here
  // too. Meals with no GI data at all fall back to the "unknown" default.

  // Sums IOB across every logged dose in the last DIA minutes, and COB
  // across every logged meal still within its own absorption window
  // (stacking: overlapping doses/meals just add together, no interaction
  // terms). Also reports the estimated time each will reach zero, computed
  // directly from the model rather than searched for, since each curve is
  // constructed to hit exactly zero at its own dose/meal's cutoff time --
  // the total therefore reaches zero exactly when the last-contributing
  // dose/meal does.

  // The Today tab: a real historical view of insulin and carbs on board, from midnight
  // today to now, showing what actually happened rather than a forward
  // projection. No "no further doses" caveat needed here -- it's history.
  function buildTodaySeries() {
    const now = Date.now();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const startTime = startOfDay.getTime();
    const stepMs = 10 * 60000; // 10-minute resolution is plenty over a full day
    const points = [];
    for (let t = startTime; t <= now; t += stepMs) {
      const r = calcActiveInsulinAndCarbs(t);
      points.push({ t, iob: r.iob, cob: r.cob });
    }
    return { points, startTime, endTime: now, now };
  }

  // A "daily pattern" band chart: every day in the selected range folded into one 24h view,
  // showing the median (bold line) and the 25-75 / 10-90 percentile spread (shaded bands) at
  // each time of day -- the shape of a typical day, not just one line through raw points.
  const MIN_PATTERN_DAYS = 5; // matches the convention CGM reports use (needs a real spread of days to mean anything)

  // ---- Daily Pattern band presets: which percentiles to shade. All of these are already
  // computed by dailyPatternBuckets (p5/p10/p25/p50/p75/p90/p95), so switching presets never
  // needs a re-fetch -- just a re-render with different keys. ----
  const GLUCOSE_BAND_PRESETS = {
    narrow: { label: "25–75 / 10–90", outer: ["p10", "p90"], inner: ["p25", "p75"] },
    wide: { label: "5–95 / 25–75", outer: ["p5", "p95"], inner: ["p25", "p75"] },
    median: { label: "Median only", outer: null, inner: null }
  };
  let glucoseView = "pattern"; // 'pattern' | 'tir' | 'stats'
  let glucoseBandPreset = "narrow";

  // A clinic-visit summary: glucose stats + dosing patterns over the same period as the
  // Glucose tab currently showing, laid out for printing (or Save as PDF via the browser's
  // own print sheet) rather than a new PDF-generation dependency. Reuses the same stats
  // functions already built and tested for the Daily Pattern / Time in Range views, plus
  // buildTrendBuckets/summarizeTrends/mealTypeBreakdown, which existed but were never wired
  // into anything until now.
  async function renderClinicReport(days) {
    const overlay = el("report-overlay");
    const content = el("report-content");
    overlay.hidden = false;
    content.innerHTML = `<p class="panel-card__hint">Preparing report…</p>`;

    const unit = state.settings.units;
    const fmtG = v => unit === "mmol" ? round1(convertGlucose(v, "mgdl", "mmol")) : Math.round(v);
    const unitLabel = unit === "mmol" ? "mmol/L" : "mg/dL";
    const periodStart = new Date(Date.now() - days * 86400_000);
    const fmtDate = d => d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

    let glucoseHtml = `<p class="panel-card__hint">Sign in to Cloud Sync and set up Nightscout to include glucose stats in this report.</p>`;
    let reportReadings = null;
    if (supabaseClient && currentUser && nightscoutConfigured()) {
      const result = await fetchStoredGlucoseReadings(days);
      if (result.ok) reportReadings = result.readings;
      if (result.ok && result.readings.length > 0 && daysSpanned(result.readings) >= MIN_PATTERN_DAYS) {
        const stats = glucoseSummaryStats(result.readings);
        const tir = timeInRangeBreakdown(result.readings);
        const buckets = dailyPatternBuckets(result.readings, 30);
        const svg = renderDailyPatternSVG(buckets, GLUCOSE_BAND_PRESETS.narrow);
        glucoseHtml = `
          <div class="report-stat-grid">
            <div class="report-stat-grid__cell"><div class="report-stat-grid__value">${fmtG(stats.avgMgdl)}</div><div class="report-stat-grid__label">Avg glucose (${unitLabel})</div></div>
            <div class="report-stat-grid__cell"><div class="report-stat-grid__value">${stats.gmi.toFixed(1)}%</div><div class="report-stat-grid__label">Est. A1c (GMI)</div></div>
            <div class="report-stat-grid__cell"><div class="report-stat-grid__value">${Math.round(stats.timeInRangePct)}%</div><div class="report-stat-grid__label">Time in range</div></div>
          </div>
          ${(() => { const x = extendedGlucoseStats(result.readings); return `<table class="report-table" style="margin-top:14px;"><tbody>
            <tr><td>eA1c (ADAG)</td><td>${x.eA1c.toFixed(1)}%</td></tr>
            <tr><td>Standard deviation</td><td>${unit === "mmol" ? round1(convertGlucose(x.sdMgdl, "mgdl", "mmol")) : Math.round(x.sdMgdl)} ${unitLabel}</td></tr>
            <tr><td>Variability (CV, steady is 36% or lower)</td><td>${round1(x.cvPct)}%</td></tr>
            <tr><td>Time in tight range (70\u2013140 mg/dL)</td><td>${round1(x.pct.tight)}%</td></tr>
            <tr><td>Low glucose events (under 70 mg/dL, 15 min or more)</td><td>${x.lowEvents.count}${x.lowEvents.count ? `, average ${Math.round(x.lowEvents.avgMinutes)} min` : ""}</td></tr>
            <tr><td>Very low events (under 54 mg/dL)</td><td>${x.veryLowEvents.count}</td></tr>
            <tr><td>Sensor active</td><td>${Math.round(x.sensorActivePct)}%</td></tr>
          </tbody></table>`; })()}
          <table class="report-table" style="margin-top:14px;">
            <thead><tr><th>Range</th><th>Band (${unitLabel})</th><th>% of readings</th></tr></thead>
            <tbody>${tir.map(b => `<tr><td>${b.label}</td><td>${b.key === "veryHigh" ? "&gt; " + fmtG(b.low - 1) : b.key === "veryLow" ? "&lt; " + fmtG(b.high + 1) : `${fmtG(b.low)}\u2013${fmtG(b.high)}`}</td><td>${Math.round(b.pct)}%</td></tr>`).join("")}</tbody>
          </table>
          <div style="margin-top:14px;">${svg}</div>
          <p class="panel-card__hint">Based on ${stats.count.toLocaleString()} readings over ${daysSpanned(result.readings)} days.</p>
        `;
      } else {
        glucoseHtml = `<p class="panel-card__hint">Not enough stored glucose history yet for this period (needs at least ${MIN_PATTERN_DAYS} days).</p>`;
      }
    }

    const { buckets, inRange, todayKey } = buildTrendBuckets(state.history, days);
    const trend = summarizeTrends(buckets, inRange, todayKey);
    const byType = mealTypeBreakdown(inRange);
    const dosingHtml = `
      <div class="report-stat-grid">
        <div class="report-stat-grid__cell"><div class="report-stat-grid__value">${inRange.length}</div><div class="report-stat-grid__label">Entries logged</div></div>
        <div class="report-stat-grid__cell"><div class="report-stat-grid__value">${round1(trend.avgCarbs)}g</div><div class="report-stat-grid__label">Avg daily carbs</div></div>
        <div class="report-stat-grid__cell"><div class="report-stat-grid__value">${round1(trend.avgDose)}u</div><div class="report-stat-grid__label">Avg daily insulin</div></div>
      </div>
      <table class="report-table" style="margin-top:14px;">
        <thead><tr><th>Type</th><th>Count</th><th>Avg carbs</th><th>Avg dose</th></tr></thead>
        <tbody>
          ${byType.map(t => `<tr><td style="text-transform:capitalize;">${t.type}</td><td>${t.count}</td><td>${round1(t.avgCarbs)}g</td><td>${round1(t.avgDose)}u</td></tr>`).join("")}
          <tr><td>Corrections</td><td>${trend.corrections}</td><td colspan="2"></td></tr>
          <tr><td>Treated lows</td><td>${trend.lows}</td><td colspan="2"></td></tr>
        </tbody>
      </table>
    `;

    // Patterns: what the new Trends insights say, for the same period, so they can be talked through at the appointment.
    let patternsHtml = "";
    {
      const gl = v => (v == null || !Number.isFinite(v) ? "\u2014" : unit === "mmol" ? String(round1(convertGlucose(v, "mgdl", "mmol"))) : String(Math.round(v)));
      // 2.104.0: meals with carbs a best guess are left out of the ideal ratio and the glucose patterns, as in Trends by default
      const reportSkip = guessSkip("counted"), reportGuesses = guessSummary(inRange).guessed;
      const ratios = ratioByBracket(inRange, state.settings), ideal = idealRatioByBracket(inRange, state.settings, 3, { skip: reportSkip, rule: idealRuleNow(), lowCheck: reportReadings && reportReadings.length ? lowReadingCheck(idealRuleNow(), reportReadings) : null });
      const idealBy = new Map(ideal.rows.map(r => [r.label, r]));
      const ratioRows = ratios.rows.filter(r => r.count > 0).map(r => { const i = idealBy.get(r.label); return `<tr><td>${escapeHtml(r.label)}</td><td>${r.count}</td><td>${ratioText(round1(r.avg))}</td><td>${i && i.count ? ratioText(round1(i.ideal)) : "\u2014"}</td><td>${r.current ? ratioText(round1(r.current)) : "\u2014"}</td></tr>`; }).join("");
      if (ratioRows) patternsHtml += `<h3>Insulin-to-carb ratios</h3><table class="report-table"><thead><tr><th>Bracket</th><th>Meals</th><th>Used (avg)</th><th>Ideal*</th><th>Set now</th></tr></thead><tbody>${ratioRows}</tbody></table><p class="panel-card__hint">*Ideal counts what followed each meal within 3 h: carbs eaten to treat a low are added to its carbs, correction insulin to its insulin. ${escapeHtml(idealRuleNow().lowCheck === "glucose" ? `Carbs eaten with no insulin count as a low treatment only when glucose was ${fmtG(idealRuleNow().lowBelowMgdl)} ${unitLabel} or lower in the ${idealRuleNow().lookBeforeMin} min before.` : "")}${reportGuesses ? ` ${reportGuesses} meal${reportGuesses === 1 ? "" : "s"} with carbs a best guess left out of the ideal ratio and the glucose patterns.` : ""}</p>`;
      if (reportReadings && reportReadings.length) {
        const out = outcomeByBracket(inRange, reportReadings, { afterHours: 3, skip: reportSkip });
        if (out.total) patternsHtml += `<h3>Glucose 3 hours after meals</h3><table class="report-table"><thead><tr><th>Bracket</th><th>Meals</th><th>Low</th><th>In range</th><th>High</th><th>Avg start \u2192 3 h (${unitLabel})</th></tr></thead><tbody>${[...out.rows, ...(out.rows.length > 1 ? [out.all] : [])].map(r => `<tr><td>${escapeHtml(r.label)}</td><td>${r.n}</td><td>${Math.round((r.low / r.n) * 100)}%</td><td>${Math.round((r.inRange / r.n) * 100)}%</td><td>${Math.round((r.high / r.n) * 100)}%</td><td>${gl(r.avgStart)} \u2192 ${gl(r.avgEnd)}</td></tr>`).join("")}</tbody></table>`;
        const ov = overnightStats(inRange, reportReadings);
        if (ov.n) patternsHtml += `<h3>Overnight (00:00\u201306:00, quiet nights)</h3><p>${ov.n} nights \u00b7 average drift ${ov.avgDrift >= 0 ? "+" : "\u2212"}${gl(Math.abs(ov.avgDrift))} ${unitLabel} \u00b7 ${ov.lowNights} with a low.</p>`;
        const cor = correctionEffectiveness(inRange, reportReadings, {});
        if (cor.n) patternsHtml += `<h3>Corrections</h3><p>${cor.n} isolated correction${cor.n === 1 ? "" : "s"}: glucose fell a median of ${gl(cor.medianPerUnit)} ${unitLabel} per unit by 3 hours (correction factor set to ${gl(isfToMgdl(state.settings.isf, state.settings.units))} ${unitLabel} per unit).</p>`;
        const fd = foodImpact(inRange, reportReadings, { minMeals: 2, skip: reportSkip });
        if (fd.biggestRise.length) patternsHtml += `<h3>Foods with the biggest rise</h3><p>${fd.biggestRise.slice(0, 3).map(r => `${escapeHtml(r.name)} (+${gl(r.avgRise)} ${unitLabel}, ${r.n} meals)`).join("; ")}.</p>`;
      }
    }

    content.innerHTML = `
      <div class="report-content__header">
        <h1>Insulin Buddy — Full report</h1>
        <p>Period: ${fmtDate(periodStart)} \u2013 ${fmtDate(new Date())} (${days} days)</p>
        <p>Generated ${fmtDate(new Date())}</p>
      </div>
      <div class="report-section"><h2>Glucose</h2>${glucoseHtml}</div>
      <div class="report-section"><h2>Meals &amp; dosing</h2>${dosingHtml}</div>
      ${patternsHtml ? `<div class="report-section"><h2>Patterns</h2>${patternsHtml}</div>` : ""}
      <p class="report-footer">Generated by Insulin Buddy. Informational only — not a substitute for professional medical advice. Estimated A1c (GMI) is not a lab result.</p>
    `;
  }


  // 2.123.0: the glucose line plus a faint dotted bridge over a short gap (js/glucose-stats.js glucoseGapPaths)
  function glucoseLineSvg({ line, bridge }, color = "#3B82F6") {   // 2.129.0: colour, so the Active insulin & carbs sheet can keep blue for insulin
    return (bridge ? `<path class="glu-gap" d="${bridge}" fill="none" stroke="${color}" stroke-width="1.6" stroke-dasharray="1.5,4" stroke-linecap="round" opacity="0.55"/>` : "") +
      (line ? `<path class="glu-line" d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : "");
  }

  // ---- Statistics view: the figures a FreeStyle Libre (AGP) report and Gluroo show, in one place ----
  const fmtDur = m => m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`;
  function statRow(label, value, hint) {
    return `<div class="stat-row"><div class="stat-row__label">${label}${hint ? `<span class="stat-row__hint">${hint}</span>` : ""}</div><div class="stat-row__value">${value}</div></div>`;
  }
  function sparklineSvg(points, unit) {
    const W = 288, H = 44, top = 300, bottom = 40, y = v => H - ((Math.max(bottom, Math.min(top, v)) - bottom) / (top - bottom)) * H;
    const x = m => (m / 1440) * W;
    const band = `<rect x="0" y="${y(180).toFixed(1)}" width="${W}" height="${(y(70) - y(180)).toFixed(1)}" class="spark__band"/>`;
    const path = points.length > 1 ? points.map((p, i) => `${i ? "L" : "M"}${x(p.minute).toFixed(1)} ${y(p.mgdl).toFixed(1)}`).join("") : "";
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Glucose through the day">${band}<path d="${path}" class="spark__line" fill="none"/></svg>`;
  }
  function renderStatsView(box, readings, days) {
    const unit = state.settings.units, u = unit === "mmol" ? "mmol/L" : "mg/dL";
    // 2.123.1: the unit sits in its own softer span so the figure itself reads first.
    const un = t => `<span class="stat-row__unit">${t}</span>`;
    const g = v => v == null ? "\u2014" : `${unit === "mmol" ? round1(convertGlucose(v, "mgdl", "mmol")) : Math.round(v)} ${un(u)}`;
    const pc = v => `${Math.round(v * 10) / 10}${un("%")}`;
    const s = extendedGlucoseStats(readings);
    const ins = insulinStats(state.history, Date.now() - days * 86400_000);
    let html = "";
    if (!s.count) {
      html += `<div class="empty-state">${emptyIcon("pattern")}<p>No glucose readings in these ${days} days.</p><p class="empty-state__sub">Connect Nightscout / Gluroo in Settings, or import history, and the glucose figures fill in here. Insulin and food figures are below.</p></div>`;
    } else {
      html += `<div class="stats-cols"><div class="panel-card"><h2 class="panel-card__title">Glucose</h2>
        ${statRow("Average glucose", g(s.avgMgdl))}
        ${statRow("Estimated A1c (GMI)", `${s.gmi.toFixed(1)}${un("%")}`, "from your sensor average")}
        ${statRow("eA1c", `${s.eA1c.toFixed(1)}${un("%")}`, "the older ADAG estimate Gluroo shows")}
        ${statRow("Median", g(s.medianMgdl))}
        ${statRow("Standard deviation", `${unit === "mmol" ? round1(convertGlucose(s.sdMgdl, "mgdl", "mmol")) : Math.round(s.sdMgdl)} ${un(u)}`)}
        ${statRow("Variability (CV)", `<span class="${s.cvOnTarget ? "stat--ok" : "stat--warn"}">${pc(s.cvPct)}</span>`, "steady is 36% or lower")}
        ${statRow("Lowest / highest", `${g(s.minMgdl)} / ${g(s.maxMgdl)}`)}
        ${statRow("Average daily range", g(s.meanDailyRangeMgdl), "highest minus lowest, each day")}
        ${statRow("Time in tight range", pc(s.pct.tight), `70\u2013140 mg/dL`)}
        ${statRow("Time in range", pc(s.pct.target), `70\u2013180 mg/dL`)}
        ${statRow("Sensor active", pc(s.sensorActivePct), `${Math.round(s.readingsPerDay)} readings a day, every ${s.intervalMin} min`)}
        ${s.enough ? "" : `<p class="panel-card__hint">There is less than 70% sensor data over a good span of days, so treat these figures as a rough guide.</p>`}
      </div>
      <div class="panel-card">${renderTimeInRangeHtml(readings, unit)}</div>
      <div class="panel-card"><h2 class="panel-card__title">Low and high events</h2>
        ${statRow("Low glucose events", `${s.lowEvents.count}`, `under ${unit === "mmol" ? "3.9" : "70"} ${u}, 15 minutes or more`)}
        ${s.lowEvents.count ? statRow("Average low lasted", fmtDur(s.lowEvents.avgMinutes), `longest ${fmtDur(s.lowEvents.longestMinutes)}`) : ""}
        ${statRow("Very low events", `${s.veryLowEvents.count}`, `under ${unit === "mmol" ? "3.0" : "54"} ${u}`)}
        ${statRow("Time below range", pc(s.pct.belowRange))}
        ${statRow("Very high events", `${s.veryHighEvents.count}`, `over ${unit === "mmol" ? "13.9" : "250"} ${u}`)}
        ${statRow("Time above range", pc(s.pct.aboveRange))}
      </div>`;
    }
    if (!s.count) html += `<div class="stats-cols">`;
    if (ins.tdd > 0 || ins.lowsTreated) {
      html += `<div class="panel-card"><h2 class="panel-card__title">Insulin and food</h2>
        ${statRow("Total daily insulin", `${round1(ins.tdd)} ${un("u")}`, ins.basalPct == null ? "bolus only: log basal to include it" : "basal plus bolus")}
        ${ins.basalPct == null ? "" : statRow("Basal / bolus", `${Math.round(ins.basalPct)}${un("%")} / ${Math.round(ins.bolusPct)}${un("%")}`, `${round1(ins.avgDailyBasal)} u and ${round1(ins.avgDailyBolus)} u a day`)}
        ${statRow("Meals a day", `${round1(ins.mealsPerDay)}`)}
        ${ins.avgMealBolus == null ? "" : statRow("Average meal bolus", `${round1(ins.avgMealBolus)} ${un("u")}`)}
        ${ins.avgMealCarbs == null ? "" : statRow("Average carbs a meal", `${Math.round(ins.avgMealCarbs)} ${un("g")}`)}
        ${ins.effectiveCarbRatio == null ? "" : statRow("Carbs per unit used", `${round1(ins.effectiveCarbRatio)} ${un("g")}`, "meals only, across the period")}
        ${statRow("Corrections", `${ins.correctionCount}${ins.reductionCount ? ` up, ${ins.reductionCount} down` : ""}`, ins.correctionSharePct == null ? "" : `${Math.round(ins.correctionSharePct)}% of bolus insulin`)}
        ${ins.largestDose == null ? "" : statRow("Largest dose", `${round1(ins.largestDose)} ${un("u")}`)}
        ${statRow("Lows treated", `${ins.lowsTreated}`, ins.avgLowCarbs == null ? "" : `about ${Math.round(ins.avgLowCarbs)} g each`)}
      </div>`;
    }
    html += `</div>`;   // .stats-cols
    if (s.count) {
      const rows = dailyStats(readings).slice(-Math.min(days, 14)).reverse();
      html += `<div class="panel-card"><h2 class="panel-card__title">Daily graphs</h2><p class="panel-card__hint" style="margin-top:-4px;">The most recent ${rows.length} days. The shaded strip is 70\u2013180 mg/dL.</p>
        ${rows.map(d => `<div class="day-row"><div class="day-row__head"><strong>${new Date(d.day + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}</strong><span>avg ${g(d.avgMgdl)}, ${Math.round(d.targetPct)}% in range${d.lowPct >= 1 ? `, ${Math.round(d.lowPct)}% low` : ""}</span></div>${sparklineSvg(d.points, unit)}</div>`).join("")}
      </div>`;
    }
    html += `<p class="panel-card__hint">Based on ${s.count ? s.count.toLocaleString() + " readings over " + s.days + " days" : "your logged insulin and food"}. Estimated A1c is informational only \u2014 not a lab result. Ranges follow the international consensus (the ones FreeStyle Libre and Gluroo reports use).</p>
      <button class="dashed-btn" id="btn-clinic-report" type="button" style="margin-top:4px;">Generate short report</button>`;
    box.innerHTML = html;
    bind("btn-clinic-report", "click", () => openClinicReport(days));
  }

  // The daily pattern last drawn, so a width change redraws only its chart, in place (2.73.2).
  let lastPatternBuckets = null;
  function redrawGlucosePattern(box) {
    const holder = box.querySelector(".glu-pattern-chart");
    if (!holder || !lastPatternBuckets) return;
    const svg = renderDailyPatternSVG(lastPatternBuckets, GLUCOSE_BAND_PRESETS[glucoseBandPreset], (box.clientWidth || 0) - 34);
    if (svg) holder.innerHTML = svg;
  }
  async function renderGlucoseTab(days) {
    const box = el("glucose-tab-content");
    const rangeSeg = el("glucose-range-segmented");
    if (rangeSeg) rangeSeg.hidden = glucoseView === "day";   // the Day view moves day by day instead
    if (glucoseView === "day") return renderDayView(box);
    box.innerHTML = `<p class="panel-card__hint">Loading…</p>`;
    const result = await fetchStoredGlucoseReadings(days);
    if (!box.isConnected) return; // left the tab while this was loading
    if (!result.ok && result.signIn) { box.innerHTML = `<div class="empty-state">${emptyIcon("pattern")}<p>No glucose history yet</p><p class="empty-state__sub">${escapeHtml(result.reason)} Your readings then build up here.</p></div>`; return; }
    if (!result.ok) { box.innerHTML = `<p class="panel-card__hint" style="color:#B91C1C;">${escapeHtml(result.reason)}</p>`; return; }

    const readings = result.readings;
    const spanDays = daysSpanned(readings);
    if (glucoseView === "stats") { renderStatsView(box, readings, days); return; }
    if (readings.length === 0 || spanDays < MIN_PATTERN_DAYS) {
      box.innerHTML = `
        <div class="empty-state">
          ${emptyIcon("pattern")}
          <p>Not enough data yet for a daily pattern.</p>
          <p class="empty-state__sub">This needs at least ${MIN_PATTERN_DAYS} days of glucose history — you have ${spanDays}. It'll fill in automatically as you use the app, or use "Import history from Nightscout" in Settings → Nightscout Sync to backfill it right away.</p>
        </div>
        <button class="dashed-btn" id="btn-clinic-report" type="button">Generate short report</button>
      `;
      bind("btn-clinic-report", "click", () => openClinicReport(days));
      return;
    }

    const stats = glucoseSummaryStats(readings);
    const unit = state.settings.units;
    const fmtG = v => unit === "mmol" ? round1(convertGlucose(v, "mgdl", "mmol")) : Math.round(v);
    const statCard = (value, unitLabel, label, warn, icon) => statTile(value, unitLabel, label, warn, icon);
    const statsHtml = `
      <div class="trend-stats glucose-stats">
        ${statCard(fmtG(stats.avgMgdl), unit === "mmol" ? "mmol/L" : "mg/dL", "Average glucose", false, "avgGlucose")}
        ${statCard(stats.gmi.toFixed(1), "%", "Est. A1c (GMI)", false, "a1c")}
        ${statCard(Math.round(stats.timeInRangePct), "%", `Time in range (${rangeText()})`, false, "tir")}
        ${statCard(Math.round(stats.timeLowPct + stats.timeHighPct), "%", "Time low or high", stats.timeLowPct + stats.timeHighPct > 30, "lowHigh")}
      </div>
    `;
    const footerHtml = `
      <p class="panel-card__hint">Based on ${stats.count.toLocaleString()} readings over ${spanDays} days. Estimated A1c (GMI) is informational only — not a lab result.</p>
      <button class="dashed-btn" id="btn-clinic-report" type="button" style="margin-top:4px;">Generate short report</button>
    `;
    const wireReportButton = () => bind("btn-clinic-report", "click", () => openClinicReport(days));

    if (glucoseView === "tir") {
      box.innerHTML = `${statsHtml}<div class="panel-card">${renderTimeInRangeHtml(readings, unit)}</div>${footerHtml}`;
      wireReportButton();
      return;
    }

    // 2.122.0 (Apple HIG, Charts): the chart's main message in one sentence above it
    const patternLead = bs => {
      const ok = bs.filter(b => b.p50 != null);
      if (ok.length < 4) return "";
      const hi = ok.reduce((a, b) => (b.p50 > a.p50 ? b : a)), lo = ok.reduce((a, b) => (b.p50 < a.p50 ? b : a));
      const at = m => new Date(2000, 0, 1, Math.floor(m / 60), m % 60).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      const u = unit === "mmol" ? "mmol/L" : "mg/dL";
      return `<p class="ins-lead">Highest around <b>${at(hi.minute)}</b> (${fmtG(hi.p50)} ${u} typical), lowest around ${at(lo.minute)} (${fmtG(lo.p50)} ${u}).</p>`;
    };
    const preset = GLUCOSE_BAND_PRESETS[glucoseBandPreset];
    const buckets = dailyPatternBuckets(readings, 30);
    lastPatternBuckets = buckets;
    if (box.clientWidth) box.dataset.drawnW = box.clientWidth;   // drawn for this width (read by the resize handler)
    const svg = renderDailyPatternSVG(buckets, preset, (box.clientWidth || 0) - 34);   // the card's inside width (its padding is 16 + 1 each side)
    const bandPicker = `
      <div class="band-preset-row">
        <span class="band-preset-row__label">Bands:</span>
        <select id="band-preset-select">
          ${Object.entries(GLUCOSE_BAND_PRESETS).map(([key, p]) => `<option value="${escapeAttr(key)}"${key === glucoseBandPreset ? " selected" : ""}>${p.label}</option>`).join("")}
        </select>
      </div>
    `;
    box.innerHTML = `
      ${statsHtml}
      <div class="panel-card">
        <h2 class="panel-card__title">${titleBadge("Daily pattern")}Daily pattern</h2>
        ${patternLead(buckets)}
        <p class="ins-how">Every day over the last ${days} days folded into one.</p>
        ${bandPicker}
        <div class="glu-pattern-chart">${svg}</div>
        ${renderGlucoseLegend(preset)}
      </div>
      ${footerHtml}
    `;
    wireReportButton();
    bind("band-preset-select", "change", e => {
      glucoseBandPreset = e.target.value;
      renderGlucoseTab(days); // re-render only -- readings are already cached, so this is instant
    });
  }

  // A print-optimized summary for a doctor visit: glucose control + what was actually logged,
  // over the same period/data already on screen. Delivered via the browser's own print-to-PDF
  // (Share Sheet -> Save PDF on iOS) rather than a bundled PDF library -- this app has no build
  // step or dependencies today, and print-to-PDF needs neither.
  async function openClinicReport(days) {
    const overlay = el("clinic-report-overlay");
    const content = el("clinic-report-content");
    content.innerHTML = `<p class="panel-card__hint">Preparing report…</p>`;
    overlay.hidden = false;

    const result = await fetchStoredGlucoseReadings(days); // already cached from the tab itself -- instant
    const unit = state.settings.units;
    const fmtG = v => unit === "mmol" ? round1(convertGlucose(v, "mgdl", "mmol")) : Math.round(v);
    const unitLbl = unit === "mmol" ? "mmol/L" : "mg/dL";
    const sinceMs = Date.now() - days * 86400_000;
    const dosing = dosingSummary(state.history, sinceMs);
    const periodLabel = `${new Date(sinceMs).toLocaleDateString()} – ${new Date().toLocaleDateString()}`;

    let glucoseSectionHtml;
    if (result.ok && result.readings.length > 0 && daysSpanned(result.readings) >= MIN_PATTERN_DAYS) {
      const stats = glucoseSummaryStats(result.readings);
      const tir = timeInRangeBreakdown(result.readings);
      const buckets = dailyPatternBuckets(result.readings, 30);
      const svg = renderDailyPatternSVG(buckets, GLUCOSE_BAND_PRESETS.narrow);
      glucoseSectionHtml = `
        <h2>Glucose</h2>
        <table class="clinic-report__table">
          <tr><td>Average glucose</td><td>${fmtG(stats.avgMgdl)} ${unitLbl}</td></tr>
          <tr><td>Estimated A1c (GMI)</td><td>${stats.gmi.toFixed(1)}%</td></tr>
          <tr><td>Time in range (70–180 mg/dL)</td><td>${Math.round(stats.timeInRangePct)}%</td></tr>
          <tr><td>Readings analyzed</td><td>${stats.count.toLocaleString()}</td></tr>
        </table>
        <h3>Time in range breakdown</h3>
        <table class="clinic-report__table">
          ${tir.map(b => `<tr><td>${escapeHtml(b.label)} (${b.key === "veryHigh" ? ">250" : b.key === "veryLow" ? "<54" : b.low + "–" + b.high} mg/dL)</td><td>${Math.round(b.pct)}%</td></tr>`).join("")}
        </table>
        <h3>Daily pattern</h3>
        ${svg}
      `;
    } else {
      glucoseSectionHtml = `<h2>Glucose</h2><p>No glucose history available for this period.</p>`;
    }

    content.innerHTML = `
      <div class="clinic-report">
        <h1>Insulin Buddy — Short report</h1>
        <p class="clinic-report__meta">Period: last ${days} days (${periodLabel}) · Generated ${new Date().toLocaleString()}</p>
        ${glucoseSectionHtml}
        <h2>Dosing &amp; food</h2>
        <table class="clinic-report__table">
          <tr><td>Meals logged</td><td>${dosing.mealsLogged} over ${dosing.days} day${dosing.days === 1 ? "" : "s"}</td></tr>
          <tr><td>Average daily carbs${dosing.eatingOutCount ? "*" : ""}</td><td>${round1(dosing.avgDailyCarbs)} g</td></tr>
          <tr><td>Average daily insulin</td><td>${round1(dosing.avgDailyInsulin)} u</td></tr>
          <tr><td>Lows treated</td><td>${dosing.lowsTreated}</td></tr>
          <tr><td>Correction-only entries</td><td>${dosing.correctionsOnly}</td></tr>
          ${dosing.eatingOutCount ? `<tr><td>Eating out (carbs not tracked)</td><td>${dosing.eatingOutCount}</td></tr>` : ""}
          ${dosing.guessedCount ? `<tr><td>Meals with carbs a best guess</td><td>${dosing.guessedCount}</td></tr>` : ""}
          ${dosing.basalDoses ? `
            <tr><td>Basal doses logged</td><td>${dosing.basalDoses}</td></tr>
            <tr><td>Average daily basal</td><td>${round1(dosing.avgDailyBasal)} u</td></tr>
            <tr><td>Average total daily insulin (basal + bolus)</td><td>${round1(dosing.avgDailyTotalInsulin)} u</td></tr>` : ""}
        </table>
        ${dosing.eatingOutCount ? `<p class="clinic-report__disclaimer" style="margin-top:4px;border-top:none;padding-top:0;">*Excludes ${dosing.eatingOutCount} meal${dosing.eatingOutCount === 1 ? "" : "s"} eaten out without a carb count.</p>` : ""}
        ${dosing.topFoods.length ? `
          <h3>Most frequently logged</h3>
          <ul>${dosing.topFoods.map(f => `<li>${escapeHtml(f.name)} (${f.count}×)</li>`).join("")}</ul>
        ` : ""}
        <p class="clinic-report__disclaimer">Generated from self-reported data logged in Insulin Buddy. Informational only — not a substitute for clinical judgment.</p>
      </div>
    `;
  }
  bind("clinic-report-close", "click", () => { el("clinic-report-overlay").hidden = true; });
  bind("clinic-report-print", "click", () => window.print());

  function renderGlucoseLegend(preset) {
    const items = [`<span class="glucose-legend__item"><span class="glucose-legend__swatch glucose-legend__swatch--line"></span>Median</span>`];
    if (preset.inner) items.push(`<span class="glucose-legend__item"><span class="glucose-legend__swatch glucose-legend__swatch--inner"></span>${preset.inner[0].slice(1)}–${preset.inner[1].slice(1)}th percentile</span>`);
    if (preset.outer) items.push(`<span class="glucose-legend__item"><span class="glucose-legend__swatch glucose-legend__swatch--outer"></span>${preset.outer[0].slice(1)}–${preset.outer[1].slice(1)}th percentile</span>`);
    items.push(`<span class="glucose-legend__item"><span class="glucose-legend__swatch glucose-legend__swatch--threshold"></span>${rangeText()} range</span>`);
    return `<div class="glucose-legend">${items.join("")}</div>`;
  }

  // The same Time-in-Range breakdown screenshot you shared -- horizontal bars, high to low,
  // using the standard ADA/ATTD consensus bands (the same ones Dexcom Clarity and LibreLink use).
  function renderTimeInRangeHtml(readings, unit) {
    const breakdown = timeInRangeBreakdown(readings);
    const colors = { veryHigh: "#D97706", high: "#FBBF24", target: "#22C55E", low: "#FCA5A5", veryLow: "#DC2626" };
    const fmtB = v => unit === "mmol" ? round1(convertGlucose(v, "mgdl", "mmol")) : Math.round(v);
    const rangeLabel = b => {
      if (b.key === "veryHigh") return `&gt; ${fmtB(b.low - 1)}`;
      if (b.key === "veryLow") return `&lt; ${fmtB(b.high + 1)}`;
      return `${fmtB(b.low)}&ndash;${fmtB(b.high)}`;
    };
    const rows = breakdown.map(b => `
      <div class="tir-row">
        <div class="tir-row__range">${rangeLabel(b)}</div>
        <div class="tir-row__track"><div class="tir-row__fill" style="width:${Math.max(b.pct, b.pct > 0 ? 2 : 0)}%; background:${colors[b.key]};"></div></div>
        <div class="tir-row__pct">${Math.round(b.pct)}%</div>
      </div>
    `).join("");
    return `
      <h2 class="panel-card__title">${titleBadge("Time in range")}Time in range</h2>
      <p class="panel-card__hint" style="margin-top:-4px;">${unit === "mmol" ? "mmol/L" : "mg/dL"}</p>
      <div class="tir-bars">${rows}</div>
      <p class="panel-card__hint" style="margin-top:10px;">Target range: ${fmtB(70)}&ndash;${fmtB(180)} ${unit === "mmol" ? "mmol/L" : "mg/dL"}</p>
    `;
  }

  // A shared y-axis range for the glucose charts: scaling from 0 (as both charts used to)
  // wastes the bottom ~30-40% of the chart on a 0-70 band real glucose is essentially never
  // in, which visually compresses genuine variation in the 70-180 range most readings actually
  // occupy. This scales tightly around the actual data instead (with the 70-180 band always
  // guaranteed visible, never cropped out, plus a little breathing room), the same way
  // LibreLink/Dexcom-style charts do.
  function glucoseAxisRange(values) {
    const finite = (values || []).filter(v => typeof v === "number" && Number.isFinite(v));
    const dataMin = finite.length ? Math.min(70, ...finite) : 70;
    const dataMax = finite.length ? Math.max(180, ...finite) : 180;
    const pad = Math.max(10, (dataMax - dataMin) * 0.12);
    return { min: Math.max(0, Math.floor((dataMin - pad) / 10) * 10), max: Math.ceil((dataMax + pad) / 10) * 10 };
  }

  // Round numbers up the left side of a glucose chart, each with a faint gridline, so a point can be read off without
  // guessing between 70 and 180. A number that would sit on top of the 70 or 180 label is left out; near the top edge
  // the gridline stops short of the unit label printed there.
  function glucoseYAxisSvg(axisMin, axisMax, yFor, padL, plotW, padT) {
    const avoid = [yFor(70), yFor(180)];
    return glucoseAxisTicks(axisMin, axisMax, dispUnits())
      .filter(t => avoid.every(a => Math.abs(yFor(t.mgdl) - a) >= 9))
      .map(t => {
        const y = yFor(t.mgdl), x1 = y < padT + 12 ? padL + 34 : padL;
        return `<line class="glu-grid" x1="${x1}" y1="${y.toFixed(1)}" x2="${padL + plotW}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-width="0.75"/><text class="glu-tick" x="${padL - 4}" y="${(y + 3).toFixed(1)}" font-size="8" fill="var(--ink-soft)" text-anchor="end">${t.label}</text>`;
      }).join("");
  }

  // `width` (2.61.2): the on-screen width to draw for, so a wide iPad/desktop card gets a wider drawing with normal-size
  // text instead of a phone-width drawing stretched to twice the size. Left out (the reports), it is drawn 340 wide as before.
  function renderDailyPatternSVG(buckets, preset, width) {
    if (buckets.length === 0) return null;
    const sorted = buckets.slice().sort((a, b) => a.minute - b.minute);
    const W = width > 340 ? Math.round(width) : 340, H = W > 600 ? Math.round(Math.min(340, 220 + (W - 600) * 0.2)) : 220, padL = 32, padR = 10, padT = 10, padB = 26;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const unit = state.settings.units;
    const toDisplay = v => unit === "mmol" ? convertGlucose(v, "mgdl", "mmol") : v;
    const fmtVal = v => unit === "mmol" ? round1(toDisplay(v)) : Math.round(toDisplay(v));
    // Always scale against p5/p95 (the widest band ever computed), regardless of which preset
    // is showing -- so switching presets never rescales the y-axis and makes the chart feel
    // like it's jumping around.
    const { min: axisMin, max: axisMax } = glucoseAxisRange(sorted.flatMap(b => [b.p5, b.p95]));

    const xFor = min => padL + (min / 1440) * plotW;
    const yFor = v => padT + plotH - ((v - axisMin) / (axisMax - axisMin)) * plotH;
    const band = (hi, lo) => {
      const top = sorted.map(b => `${xFor(b.minute).toFixed(1)},${yFor(b[hi]).toFixed(1)}`).join(" L");
      const bottom = sorted.slice().reverse().map(b => `${xFor(b.minute).toFixed(1)},${yFor(b[lo]).toFixed(1)}`).join(" L");
      return `M${top} L${bottom} Z`;
    };
    const line = key => sorted.map((b, i) => `${i === 0 ? "M" : "L"}${xFor(b.minute).toFixed(1)},${yFor(b[key]).toFixed(1)}`).join(" ");
    const lowY = yFor(70).toFixed(1), highY = yFor(180).toFixed(1);

    const fmtHour = h => h === 0 || h === 24 ? "12 AM" : h === 12 ? "12 PM" : h < 12 ? `${h} AM` : `${h - 12} PM`;
    let xTicks = "", xLabels = "";
    for (let h = 0; h <= 24; h += 3) {
      const x = xFor(h * 60).toFixed(1);
      xTicks += `<line x1="${x}" y1="${padT + plotH}" x2="${x}" y2="${padT + plotH + 3}" stroke="var(--ink-soft)" stroke-width="1"/>`;
      // Ticks every 3 hours, labels every 6: nine labels ran into each other on a phone ("12 AM3 AM").
      if (h % 6) continue;
      const anchor = h === 0 ? "start" : h === 24 ? "end" : "middle";
      xLabels += `<text class="glu-hour" x="${x}" y="${H - 6}" font-size="9" fill="var(--ink-soft)" text-anchor="${anchor}">${fmtHour(h)}</text>`;
    }

    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;">
        ${glucoseYAxisSvg(axisMin, axisMax, yFor, padL, plotW, padT)}
        <rect x="${padL}" y="${highY}" width="${plotW}" height="${(parseFloat(lowY) - parseFloat(highY)).toFixed(1)}" fill="#22C55E" opacity="0.07"/>
        <line x1="${padL}" y1="${lowY}" x2="${padL + plotW}" y2="${lowY}" stroke="#EF4444" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <line x1="${padL}" y1="${highY}" x2="${padL + plotW}" y2="${highY}" stroke="#F59E0B" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <text x="${padL - 4}" y="${(parseFloat(lowY) + 3).toFixed(1)}" font-size="8" fill="#EF4444" text-anchor="end">${fmtVal(70)}</text>
        <text x="${padL - 4}" y="${(parseFloat(highY) + 3).toFixed(1)}" font-size="8" fill="#F59E0B" text-anchor="end">${fmtVal(180)}</text>
        <text x="${padL + 4}" y="${(padT + 9).toFixed(1)}" font-size="8" fill="var(--ink-soft)">${unitLabel()}</text>
        ${preset.outer ? `<path d="${band(preset.outer[1], preset.outer[0])}" fill="#3B82F6" opacity="0.14"/>` : ""}
        ${preset.inner ? `<path d="${band(preset.inner[1], preset.inner[0])}" fill="#3B82F6" opacity="0.28"/>` : ""}
        <path d="${line("p50")}" fill="none" stroke="#2563EB" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>
        <line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1"/>
        ${xTicks}
        ${xLabels}
      </svg>
    `;
  }

  // ---- Glucose > Day (2.51.0): one day's glucose with everything logged that day on top ----
  // Meals, corrections, low treatments and basal are icons above the chart (with a faint guide down to the line); an
  // activity is an icon plus a shaded band for as long as it lasted. Tapping an icon picks out its row in the list below.
  // js/day-timeline.js does the sums; this only draws.
  const DAY_VIEW_MAX_BACK = 89;   // the longest stored window is 90 days
  let glucoseDay = dayBounds(Date.now()).start;
  const LOW_TREAT = { label: "Treated low", color: "#D70015" };
  function dayEventLook(ev) {
    if (ev.kind === "basal") return { color: BASAL_COLOR, icon: iconBasal(), title: ev.slot === "am" ? "Basal (morning)" : ev.slot === "pm" ? "Basal (evening)" : "Basal" };
    if (ev.kind === "activity") return { color: ACTIVITY_COLOR, icon: iconActivity(), title: ev.label };
    if (ev.kind === "correction") return { color: MEAL_TYPES.correction.color, icon: MEAL_TYPES.correction.icon, title: "Correction" };
    const mt = MEAL_TYPES[ev.mealType] || MEAL_TYPES.snack;
    if (ev.kind === "low") return { color: LOW_TREAT.color, icon: mt.icon, title: LOW_TREAT.label };
    return { color: mt.color, icon: mt.icon, title: mt.label };
  }
  function dayEventDetail(ev) {
    if (ev.kind === "basal") return `${round1(ev.units)} u long-acting`;
    if (ev.kind === "activity") return [formatMinutes(ev.minutes), ev.intensity, ev.note && String(ev.note).replace(/ · /g, ", ")].filter(Boolean).join(", ");
    const parts = [];
    if (ev.foods.length) parts.push(ev.foods.join(", "));
    if (ev.carbsUnknown) parts.push("carbs not counted (eating out)");
    else if (ev.carbs > 0) parts.push(`${round1(ev.carbs)} g carbs`);
    if (ev.insulin !== 0) parts.push(`${round1(ev.insulin)} u`);
    else if (ev.kind === "low") parts.push("no insulin");
    return parts.join(", ");
  }
  // An icon's own SVG, placed inside the chart at (cx, cy), white on a coloured disc.
  const chartIcon = (svg, cx, cy, r) => svg.replace("<svg ", `<svg x="${(cx - r * 0.62).toFixed(1)}" y="${(cy - r * 0.62).toFixed(1)}" width="${(r * 1.24).toFixed(1)}" height="${(r * 1.24).toFixed(1)}" color="#fff" `);

  // W follows the card's width (like the Insights curve), so text and icons stay the same size on a phone and a PC.
  function renderDaySVG(d, now, W = 340) {
    const padL = 32, padR = 10, laneH = 26, lanesTop = 4, padB = 22, plotH = Math.round(170 + Math.max(0, W - 340) * 0.15);
    const plotW = W - padL - padR;
    const xFor = t => padL + ((Math.min(Math.max(t, d.start), d.end) - d.start) / (d.end - d.start)) * plotW;
    const marks = d.events.map((ev, i) => ({ ev, i, x: xFor(ev.t) }));
    const rows = stackRows(marks, 23, 3);
    const lanes = Math.max(1, ...rows.map(r => r + 1));
    const padT = lanesTop + lanes * laneH + 4, H = padT + plotH + padB;
    const vals = d.readings.map(r => r.mgdl);
    const { min: axisMin, max: axisMax } = glucoseAxisRange(vals);
    const yFor = v => padT + plotH - ((v - axisMin) / (axisMax - axisMin)) * plotH;
    const lowY = yFor(70), highY = yFor(180);
    // The line breaks where readings stop for more than 15 minutes (a sensor gap shouldn't look like a straight ramp); a gap
    // up to 30 minutes is joined by a faint dotted line (2.123.0).
    const gluPaths = glucoseGapPaths(d.readings.map(r => ({ t: r.at, v: r.mgdl })), xFor, yFor);
    const bands = d.events.filter(ev => ev.kind === "activity").map(ev => {
      const x0 = xFor(ev.t), x1 = xFor(ev.t1);
      return `<rect class="day-act-band" x="${x0.toFixed(1)}" y="${padT}" width="${Math.max(2, x1 - x0).toFixed(1)}" height="${plotH}" fill="${ACTIVITY_COLOR}" opacity="0.13"/>`;
    }).join("");
    const r = 10;
    const icons = marks.map(({ ev, i, x }) => {
      const look = dayEventLook(ev), cy = lanesTop + rows[i] * laneH + laneH / 2;
      const guide = `<line x1="${x.toFixed(1)}" y1="${(cy + r).toFixed(1)}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="${look.color}" stroke-width="1" stroke-dasharray="2,3" opacity="0.45"/>`;
      return `${guide}<g class="day-mark" data-dayev="${i}" tabindex="0" role="button" aria-label="${escapeAttr(`${clockTime(ev.t)} ${look.title}: ${dayEventDetail(ev)}`)}"><circle cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r + 5}" fill="transparent"/><circle cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${look.color}" stroke="var(--surface)" stroke-width="1.5"/>${chartIcon(look.icon, x, cy, r)}<title>${escapeHtml(`${clockTime(ev.t)} ${look.title}: ${dayEventDetail(ev)}`)}</title></g>`;
    }).join("");
    const fmtHour = h => h === 0 || h === 24 ? "12 AM" : h === 12 ? "12 PM" : h < 12 ? `${h} AM` : `${h - 12} PM`;
    let xTicks = "";
    for (let h = 0; h <= 24; h += 3) {
      const t = new Date(new Date(d.start).setHours(h, 0, 0, 0)).getTime(), x = h === 24 ? padL + plotW : xFor(t);
      xTicks += `<line x1="${x.toFixed(1)}" y1="${padT + plotH}" x2="${x.toFixed(1)}" y2="${padT + plotH + 3}" stroke="var(--ink-soft)" stroke-width="1"/>`;
      if (h % 6 === 0) xTicks += `<text class="glu-hour" x="${x.toFixed(1)}" y="${H - 6}" font-size="9" fill="var(--ink-soft)" text-anchor="${h === 0 ? "start" : h === 24 ? "end" : "middle"}">${fmtHour(h)}</text>`;
    }
    const nowLine = now > d.start && now < d.end ? `<line x1="${xFor(now).toFixed(1)}" y1="${padT}" x2="${xFor(now).toFixed(1)}" y2="${padT + plotH}" stroke="var(--ink-soft)" stroke-width="1" stroke-dasharray="1,3"/>` : "";
    const noData = d.readings.length ? "" : `<text x="${padL + plotW / 2}" y="${padT + plotH / 2}" font-size="10" fill="var(--ink-soft)" text-anchor="middle">No glucose readings for this day</text>`;
    return `<svg class="day-chart" viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;" role="img" aria-label="Glucose and everything logged on this day">
        ${glucoseYAxisSvg(axisMin, axisMax, yFor, padL, plotW, padT)}
        <rect x="${padL}" y="${highY.toFixed(1)}" width="${plotW}" height="${(lowY - highY).toFixed(1)}" fill="#22C55E" opacity="0.08"/>
        ${bands}
        <line x1="${padL}" y1="${lowY.toFixed(1)}" x2="${padL + plotW}" y2="${lowY.toFixed(1)}" stroke="#EF4444" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <line x1="${padL}" y1="${highY.toFixed(1)}" x2="${padL + plotW}" y2="${highY.toFixed(1)}" stroke="#F59E0B" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <text x="${padL - 4}" y="${(lowY + 3).toFixed(1)}" font-size="8" fill="#EF4444" text-anchor="end">${glucoseDisp(70)}</text>
        <text x="${padL - 4}" y="${(highY + 3).toFixed(1)}" font-size="8" fill="#F59E0B" text-anchor="end">${glucoseDisp(180)}</text>
        <text x="${padL + 4}" y="${(padT + 9).toFixed(1)}" font-size="8" fill="var(--ink-soft)">${unitLabel()}</text>
        ${nowLine}
        ${glucoseLineSvg(gluPaths)}
        ${noData}
        <line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1"/>
        ${xTicks}
        ${icons}
      </svg>`;
  }

  // Swiping the Day view (2.52.0): the stats and chart follow the finger; a flick or a long enough drag moves a day
  // (right = the day before, left = the day after, never past today). Arrow keys do the same on a keyboard.
  const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function dayLimits() {
    const today = dayBounds(Date.now()).start;
    return { canNext: glucoseDay < today, canPrev: Math.round((today - glucoseDay) / 86400000) < DAY_VIEW_MAX_BACK };
  }
  let dayLastSwipeAt = 0;
  function changeDay(dir) {
    const today = dayBounds(Date.now()).start;
    const lim = dayLimits();
    if ((dir === 1 && !lim.canNext) || (dir === -1 && !lim.canPrev)) return false;
    const before = glucoseDay;
    glucoseDay = dir === "today" ? today : Math.min(today, shiftDay(glucoseDay, dir));
    if (glucoseDay === before) return false;
    renderDayView(el("glucose-tab-content"), { enterFrom: dir === "today" ? 1 : dir });
    return true;
  }
  (() => {
    const box = el("glucose-tab-content");
    if (!box) return;
    let ds = null;
    box.addEventListener("touchstart", e => {
      if (glucoseView !== "day" || e.touches.length !== 1) { ds = null; return; }
      const sw = e.target.closest(".day-swipe");
      if (!sw) return;
      const t = e.touches[0];
      ds = { x0: t.clientX, y0: t.clientY, dx: 0, axis: null, sw, samples: [{ x: t.clientX, t: e.timeStamp }] };
    }, { passive: true });
    box.addEventListener("touchmove", e => {
      if (!ds || e.touches.length !== 1) return;
      const t = e.touches[0], dx = t.clientX - ds.x0, dy = t.clientY - ds.y0;
      if (!ds.axis) {
        ds.axis = swipeAxis(dx, dy);
        if (ds.axis === "v") { ds = null; return; }   // a scroll: leave it to the page
        if (!ds.axis) return;
        ds.sw.style.transition = "none";
      }
      ds.dx = dx;
      ds.samples.push({ x: t.clientX, t: e.timeStamp });
      if (ds.samples.length > 30) ds.samples.shift();
      ds.sw.style.transform = `translateX(${daySwipeOffset(dx, dayLimits()).toFixed(1)}px)`;
    }, { passive: true });
    const end = (e, cancelled) => {
      const d = ds; ds = null;
      if (!d || d.axis !== "h") return;
      dayLastSwipeAt = Date.now();   // the tap that ends a swipe must not also pick an icon
      const width = d.sw.clientWidth || 360;
      const res = cancelled ? 0 : daySwipeResult({ dx: d.dx, velocity: flickVelocity(d.samples, e.timeStamp), width, ...dayLimits() });
      const quick = reduceMotion();
      if (!res) {
        d.sw.style.transition = quick ? "none" : "transform 0.22s cubic-bezier(.2,.8,.2,1)";
        d.sw.style.transform = "";
        return;
      }
      if (quick) { changeDay(res); return; }
      d.sw.style.transition = "transform 0.16s ease-in, opacity 0.16s ease-in";
      d.sw.style.transform = `translateX(${res < 0 ? width : -width}px)`;
      d.sw.style.opacity = "0.2";
      setTimeout(() => changeDay(res), 160);
    };
    box.addEventListener("touchend", e => end(e, false));
    box.addEventListener("touchcancel", e => end(e, true));
    document.addEventListener("keydown", e => {
      if (glucoseView !== "day" || historySeg !== "glucose" || el("history-glucose-panel").hidden || el("view-history").hidden) return;
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) || document.querySelector(".sheet-backdrop, .dialog-backdrop")) return;
      if (e.key === "ArrowLeft" && changeDay(-1)) e.preventDefault();
      else if (e.key === "ArrowRight" && changeDay(1)) e.preventDefault();
    });
  })();

  async function renderDayView(box, { enterFrom = 0 } = {}) {
    const today = dayBounds(Date.now()).start;
    const back = Math.round((today - glucoseDay) / 86400000);
    if (back < 0 || back > DAY_VIEW_MAX_BACK) glucoseDay = today;
    const daysBack = Math.max(0, Math.round((today - glucoseDay) / 86400000));
    const label = glucoseDay === today ? "Today" : glucoseDay === shiftDay(today, -1) ? "Yesterday" : new Date(glucoseDay).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    const nav = `<div class="day-nav">
        <button type="button" class="glucose-range-btn day-nav__btn" data-dayshift="-1" aria-label="Previous day"${daysBack >= DAY_VIEW_MAX_BACK ? " disabled" : ""}>‹</button>
        <span class="day-nav__label">${escapeHtml(label)}</span>
        <button type="button" class="glucose-range-btn day-nav__btn" data-dayshift="1" aria-label="Next day"${daysBack === 0 ? " disabled" : ""}>›</button>
        ${daysBack > 0 ? `<button type="button" class="glucose-range-btn" data-dayshift="today">Today</button>` : ""}
      </div>`;
    // Keep showing the previous day while the next one loads (usually instant: readings are cached), so a swipe doesn't
    // flash a "Loading" page; only the first time is there nothing to show.
    const drawDay = (res, from) => { if (stillHere()) drawDayView(box, nav, res, from); };
    const wanted = glucoseDay, dayEnd = shiftDay(glucoseDay, 1);
    const stillHere = () => box.isConnected && glucoseView === "day" && wanted === glucoseDay;
    // Draw at once from what is already on the device (2.56.3): this day's cached readings, a fresh cached window, or, for
    // today, the last-24-hours store the Now view keeps. Then fetch just this day and redraw only if anything changed.
    const quick = dayReadingsNow(glucoseDay, dayEnd);
    let shown = null;
    if (quick) { drawDay(quick, enterFrom); shown = readingsSignature(quick.readings); if (quick.fresh) return; }
    else if (!box.querySelector(".day-swipe")) box.innerHTML = `${nav}<p class="panel-card__hint">Loading…</p>`;
    else { const oldNav = box.querySelector(".day-nav"); if (oldNav) oldNav.outerHTML = nav; }   // the new date shows at once
    const result = await fetchDayReadings(glucoseDay, dayEnd);
    if (!stillHere()) return;   // moved on while loading
    if (shown != null && result.ok && readingsSignature(result.readings) === shown) return;   // nothing new: leave it as it is
    if (shown != null && !result.ok) return;   // keep what is on screen rather than replacing it with an error
    drawDay(result, shown == null ? enterFrom : 0);
  }
  function readingsSignature(rs) { return rs.length ? `${rs.length}:${rs[0].at}:${rs[rs.length - 1].at}` : "0"; }
  function drawDayView(box, nav, result, enterFrom) {
    if (box.clientWidth) box.dataset.drawnW = box.clientWidth;   // drawn for this width (read by the resize handler)
    const readings = result.ok ? result.readings : [];
    const now = Date.now();
    const d = dayTimeline(state.history, readings, glucoseDay);
    const st = d.stats, u = unitLabel();
    const statCard = (value, unit, lbl, warn, icon) => statTile(value, unit, lbl, warn, icon);
    const stats = `<div class="trend-stats glucose-stats">
        ${statCard(st.tir == null ? "—" : Math.round(st.tir), st.tir == null ? "" : "%", `In range (${rangeText()})`, st.tir != null && st.tir < 70, "tir")}
        ${statCard(st.avg == null ? "—" : glucoseDisp(st.avg), st.avg == null ? "" : u, st.min == null ? "Average glucose" : `Average, range ${glucoseDisp(st.min)}–${glucoseDisp(st.max)} ${escapeHtml(u)}`, false, "avgGlucose")}
        ${statCard(Math.round(st.carbs), "g", `Carbs, ${round1(st.bolus)} u bolus`, false, "carbs")}
        ${statCard(Math.round(st.activityMinutes), "min", `Activity, ${round1(st.basal)} u basal`, false, "activity")}
      </div>`;
    const sorted = d.readings;
    const list = d.events.length ? `<ul class="day-events">${d.events.map((ev, i) => {
      const look = dayEventLook(ev), g = ev.kind === "activity" ? null : readingNear(sorted, ev.t, 10);
      return `<li class="day-ev" data-dayrow="${i}"><span class="day-ev__time">${escapeHtml(clockTime(ev.t))}</span><span class="history-entry__icon day-ev__icon" style="background:${look.color}">${look.icon}</span><span class="day-ev__text"><span class="day-ev__title">${escapeHtml(look.title)}</span><span class="day-ev__detail">${escapeHtml(dayEventDetail(ev))}${g != null ? `, glucose ${escapeHtml(String(glucoseDisp(g)))} ${escapeHtml(u)}` : ""}</span></span></li>`;
    }).join("")}</ul>` : `<p class="panel-card__hint">Nothing logged on this day.</p>`;
    // 2.123.0: when a short gap is bridged, the legend says what the dotted line means (HIG: don't leave a mark unexplained)
    const bridged = d.readings.some((r, i) => i > 0 && r.at - d.readings[i - 1].at > 15 * 60000 && r.at - d.readings[i - 1].at <= 30 * 60000);
    const legend = `<div class="glucose-legend">${[["Meal", MEAL_TYPES.breakfast.color], ["Correction", MEAL_TYPES.correction.color], ["Treated low", LOW_TREAT.color], ["Basal", BASAL_COLOR], ["Activity", ACTIVITY_COLOR]].map(([t, c]) => `<span class="glucose-legend__item"><span class="glucose-legend__swatch day-legend__dot" style="background:${c}"></span>${t}</span>`).join("")}${bridged ? `<span class="glucose-legend__item glucose-legend__item--gap"><span class="glu-gap-swatch" aria-hidden="true"></span>No readings (under 30 min)</span>` : ""}</div>`;
    box.innerHTML = `${nav}<div class="day-swipe">${stats}
      <div class="panel-card">
        ${renderDaySVG(d, now, Math.max(300, Math.min(1400, (box.clientWidth || 360) - 34)))}
        ${legend}
        <p class="panel-card__hint day-swipe-hint">${isMouse() ? "Use \u2039 \u203a or the \u2190 \u2192 keys to move between days." : "Swipe sideways to move between days."}</p>
        ${result.ok ? "" : `<p class="panel-card__hint">${escapeHtml(result.reason || "Couldn't load glucose readings.")}</p>`}
      </div>
      <div class="panel-card"><h2 class="panel-card__title">${titleBadge("Logged this day")}Logged this day</h2>${list}</div></div>`;
    // Slide the new day in from the side the finger was heading (skipped when the phone asks for less motion).
    const sw = box.querySelector(".day-swipe");
    if (enterFrom && sw && !reduceMotion()) {
      sw.style.transition = "none";
      sw.style.transform = `translateX(${enterFrom < 0 ? -48 : 48}px)`;
      sw.style.opacity = "0.2";
      requestAnimationFrame(() => requestAnimationFrame(() => {
        sw.style.transition = "transform 0.22s cubic-bezier(.2,.8,.2,1), opacity 0.22s ease-out";
        sw.style.transform = "";
        sw.style.opacity = "";
      }));
    }
  }
  document.addEventListener("click", e => {
    const nb = e.target.closest && e.target.closest("[data-dayshift]");
    if (nb) { changeDay(nb.dataset.dayshift === "today" ? "today" : Number(nb.dataset.dayshift)); return; }
    const mk = e.target.closest && e.target.closest(".day-mark");
    if (mk && Date.now() - dayLastSwipeAt > 400) highlightDayRow(mk.dataset.dayev);
  });
  document.addEventListener("keydown", e => {
    const mk = e.target.closest && e.target.closest(".day-mark");
    if (mk && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); highlightDayRow(mk.dataset.dayev); }
  });
  // Charts on the Glucose tab are drawn for the card's width: redraw them when that width changes, never for a
  // height-only resize (2.73.2). The Day view redraws from its cache; the other views reuse the readings they have.
  let dayResizeTimer = null;
  window.addEventListener("resize", () => {
    if (historySeg !== "glucose") return;
    clearTimeout(dayResizeTimer);
    dayResizeTimer = setTimeout(() => {
      const b = el("glucose-tab-content");
      if (!b || !b.isConnected || b.closest("[hidden]")) return;
      const w = b.clientWidth;
      if (!w || String(w) === b.dataset.drawnW) return;
      b.dataset.drawnW = w;
      if (glucoseView === "day") renderDayView(b); else redrawGlucosePattern(b);
    }, 200);
  }, { passive: true });
  function highlightDayRow(i) {
    document.querySelectorAll(".day-ev.is-hl").forEach(r => r.classList.remove("is-hl"));
    const row = document.querySelector(`.day-ev[data-dayrow="${CSS.escape(String(i))}"]`);
    if (!row) return;
    row.classList.add("is-hl");
    row.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  // overlay (2.129.0): { pts: [{t, v}] in mg/dL, markers: [{t, label}] } -- the "Expected" line drawn on the same scale, kept to the window
  // events (2.137.0): logged meals, corrections, lows, basal and activity ({ kind, t, ... } from eventsBetween) drawn as icons
  // in a lane above the line, each one tappable (class "aiog-mark", data-aiogev = its index). The chart keeps its size: the
  // lane comes out of the plot's height, so the sheet never changes size.
  function renderGlucoseGraphSVG(entries, { color = "#3B82F6", overlay = null, events = null } = {}) {
    const points = entries
      .filter(e => typeof e.sgv === "number")
      .map(e => ({ t: e.date, sgv: e.sgv }))
      .sort((a, b) => a.t - b.t);
    if (points.length === 0) return null;

    const W = 320, H = 165, padL = 30, padR = 10, padB = 22;
    const plotW = W - padL - padR;
    const startTime = points[0].t, endTime = points[points.length - 1].t;
    const MARK_R = 7.5, LANE = 18;
    const evs = (events || []).map((ev, i) => ({ ev, i })).filter(({ ev }) => ev.t <= endTime && (ev.t1 || ev.t) >= startTime);
    const xForRaw = t => padL + ((Math.min(Math.max(t, startTime), endTime) - startTime) / Math.max(1, endTime - startTime)) * plotW;
    const markRows = evs.length ? stackRows(evs.map(m => ({ x: xForRaw(m.ev.t) })), MARK_R * 2 + 2, 2) : [];
    const lanes = evs.length ? Math.max(...markRows) + 1 : 0;
    const padT = 10 + lanes * LANE, plotH = H - padT - padB;
    const span = Math.max(1, endTime - startTime);
    const over = overlay ? (overlay.pts || []).filter(p => Number.isFinite(p.v) && p.t >= startTime && p.t <= endTime) : [];
    const { min: axisMin, max: axisMax } = glucoseAxisRange(points.map(p => p.sgv).concat(over.map(p => p.v)));
    const unit = dispUnits();
    const toDisplay = v => unit === "mmol" ? convertGlucose(v, "mgdl", "mmol") : v;
    const fmtVal = v => unit === "mmol" ? round1(toDisplay(v)) : Math.round(toDisplay(v));

    const xFor = t => padL + ((t - startTime) / span) * plotW;
    const yFor = v => padT + plotH - ((v - axisMin) / (axisMax - axisMin)) * plotH;

    const gluPaths = glucoseGapPaths(points.map(p => ({ t: p.t, v: p.sgv })), xFor, yFor);   // 2.123.0: breaks and dotted bridges, as in the Day view
    const lowY = yFor(70).toFixed(1), highY = yFor(180).toFixed(1);

    const fmtTime = t => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const hourMs = 60 * 60000;
    // Pick a labeling interval so ticks and their text always line up -- previously the two
    // edge labels showed the raw fetch start/end time while the tick marks sat on round hours,
    // so the labels never landed under any tick.
    const spanHours = span / hourMs;
    const niceHours = [1, 2, 3, 4, 6, 8, 12].find(h => spanHours / h <= 6) || 12;
    const tickMs = niceHours * hourMs;
    const firstTick = Math.ceil(startTime / tickMs) * tickMs;
    // Every label sits directly under its own tick (same x for both) -- guaranteed aligned,
    // rather than the old approach of separately placing the two edge labels at the raw
    // fetch start/end time, which rarely lined up with the hourly tick marks at all.
    let xTicks = "", xLabels = "";
    let lastRight = -99;
    for (let t = firstTick; t <= endTime; t += tickMs) {
      const x = xFor(t).toFixed(1);
      // 2.129.0: skip a label that would run into the one before (long "4:00 PM" labels; an edge label hangs to one side)
      const w = fmtTime(t).length * 5.2, a0 = parseFloat(x) < padL + 14 ? "start" : parseFloat(x) > padL + plotW - 14 ? "end" : "middle";
      const left = a0 === "start" ? +x : a0 === "end" ? +x - w : +x - w / 2;
      if (left < lastRight + 4) continue;
      lastRight = left + w;
      xTicks += `<line x1="${x}" y1="${padT + plotH}" x2="${x}" y2="${padT + plotH + 3}" stroke="var(--ink-soft)" stroke-width="1"/>`;
      const anchor = parseFloat(x) < padL + 14 ? "start" : parseFloat(x) > padL + plotW - 14 ? "end" : "middle";
      xLabels += `<text x="${x}" y="${H - 4}" font-size="9" fill="var(--ink-soft)" text-anchor="${anchor}">${fmtTime(t)}</text>`;
    }

    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;">
        ${glucoseYAxisSvg(axisMin, axisMax, yFor, padL, plotW, padT)}
        <rect x="${padL}" y="${highY}" width="${plotW}" height="${(parseFloat(lowY) - parseFloat(highY)).toFixed(1)}" fill="#22C55E" opacity="0.08"/>
        <line x1="${padL}" y1="${lowY}" x2="${padL + plotW}" y2="${lowY}" stroke="#EF4444" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <line x1="${padL}" y1="${highY}" x2="${padL + plotW}" y2="${highY}" stroke="#F59E0B" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <text x="${padL - 4}" y="${(parseFloat(lowY) + 3).toFixed(1)}" font-size="8" fill="#EF4444" text-anchor="end">${fmtVal(70)}</text>
        <text x="${padL - 4}" y="${(parseFloat(highY) + 3).toFixed(1)}" font-size="8" fill="#F59E0B" text-anchor="end">${fmtVal(180)}</text>
        <text x="${padL + 4}" y="${(padT + 9).toFixed(1)}" font-size="8" fill="var(--ink-soft)">${unitLabel()}</text>
        ${evs.filter(({ ev }) => ev.kind === "activity").map(({ ev }) => { const x = xForRaw(ev.t); return `<rect class="aiog-act-band" x="${x.toFixed(1)}" y="${padT}" width="${Math.max(2, xForRaw(ev.t1) - x).toFixed(1)}" height="${plotH}" fill="${ACTIVITY_COLOR}" opacity="0.12"/>`; }).join("")}
        ${over.length > 1 ? `<path class="glu-expected" d="${over.map((p, i) => `${i ? "L" : "M"}${xFor(p.t).toFixed(1)},${yFor(p.v).toFixed(1)}`).join(" ")}" fill="none" stroke="var(--ink-soft)" stroke-width="1.8" stroke-dasharray="5,4" stroke-linejoin="round" stroke-linecap="round"/>` : ""}
        ${glucoseLineSvg(gluPaths, color)}
        ${overlay ? (overlay.markers || []).filter(m => m.t >= startTime && m.t <= endTime).map(m => `<path class="glu-basal-mark" d="M${xFor(m.t).toFixed(1)},${padT + plotH - 1} l-4,-8 h8 z" fill="#3B82F6"><title>${escapeHtml(m.label)}</title></path>`).join("") : ""}
        <line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1"/>
        ${xTicks}
        ${xLabels}
        ${evs.map(({ ev, i }, k) => {
          const look = dayEventLook(ev), x = xForRaw(ev.t), cy = 10 + markRows[k] * LANE + MARK_R - 1;
          const text = `${clockTime(ev.t)} ${look.title}: ${dayEventDetail(ev)}`;
          return `<line x1="${x.toFixed(1)}" y1="${(cy + MARK_R).toFixed(1)}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="${look.color}" stroke-width="1" stroke-dasharray="2,3" opacity="0.5"/><g class="aiog-mark" data-aiogev="${i}" tabindex="0" role="button" aria-label="${escapeAttr(text)}. Show details"><circle cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="${MARK_R + 7}" fill="transparent"/><circle class="aiog-mark__dot" cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="${MARK_R}" fill="${look.color}" stroke="var(--surface)" stroke-width="1.5"/>${chartIcon(look.icon, x, cy, MARK_R)}<title>${escapeHtml(text)}</title></g>`;
        }).join("")}
      </svg>
    `;
  }


  // 2.127.0: the unit this sheet shows glucose in (this device only); by default the one in Settings
  const AIOG_UNITS_KEY = "insulinBuddy.aiogUnits";
  let aiogUnitsPick = null;
  function aiogUnits() {
    if (aiogUnitsPick == null) { try { aiogUnitsPick = store.getItem(AIOG_UNITS_KEY) || ""; } catch (e) { aiogUnitsPick = ""; } }
    return aiogUnitsPick === "mmol" || aiogUnitsPick === "mgdl" ? aiogUnitsPick : state.settings.units;
  }
  // Builds the sheet's HTML with glucose in the sheet's unit; anything drawn elsewhere keeps the Settings unit
  function inAiogUnits(fn) {
    const prev = glucoseViewUnits;
    glucoseViewUnits = aiogUnits();
    try { return fn(); } finally { glucoseViewUnits = prev; }
  }
  // The unit on screen; data-aiog-units is the one a tap switches to
  function aiogUnitChipHtml() {
    const cur = aiogUnits(), next = cur === "mmol" ? "mgdl" : "mmol", name = u => u === "mmol" ? "mmol/L" : "mg/dL";
    return `<button type="button" class="aiog-unit-chip" data-aiog-units="${next}" data-aiog-unit-now="${cur}" aria-label="Glucose in ${name(cur)}. Switch to ${name(next)}">${name(cur)}<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 5.5h9.5M10 3l2.5 2.5L10 8M13 10.5H3.5M6 8l-2.5 2.5L6 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  }
  const AIOG_TABS = [
    { key: "now", label: "Now" },
    { key: "today", label: "Today" },
    { key: "glucose", label: "Glucose" }
  ];

  function openActiveDetailSheet(initialTab) {
    aiogPicked = null;   // a fresh sheet opens with no details card
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    const tabs = nightscoutConfigured() ? AIOG_TABS : AIOG_TABS.filter(t => t.key !== "glucose");
    const startTab = tabs.some(t => t.key === initialTab) ? initialTab : "now";
    backdrop.innerHTML = `
      <div class="sheet sheet--aiog">
        <div class="sheet-head">
          <h2>Active insulin &amp; carbs</h2>
          <span class="sheet-head__end">
            ${aiogUnitChipHtml()}
            <button class="sheet-close" id="aiog-close" type="button" aria-label="Close">
              <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            </button>
          </span>
        </div>
        <div class="graph-tabs" id="aiog-tabs">
          ${tabs.map(t => `<button class="graph-tab${t.key === startTab ? " is-active" : ""}" data-tab="${escapeAttr(t.key)}" type="button">${t.label}</button>`).join("")}
        </div>
        <div id="aiog-content"></div>
      </div>
    `;
    openSheet(backdrop);   // not appendChild: every sheet goes through openSheet so the page behind is pinned and the count is right
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop || e.target.closest("#aiog-close")) closeSheet(backdrop);
      const ub = e.target.closest("[data-aiog-units]");
      if (ub && ub.dataset.aiogUnits !== aiogUnits()) {
        // Display only: the dosing unit in Settings is left as it is. 2.129.0: one chip in the header, showing the unit on screen;
        // a tap swaps to the other one.
        try { store.setItem(AIOG_UNITS_KEY, ub.dataset.aiogUnits); } catch (err) { /* shown for now anyway */ }
        aiogUnitsPick = ub.dataset.aiogUnits;
        ub.outerHTML = aiogUnitChipHtml();
        const cur = backdrop.querySelector("#aiog-content").dataset.tab;
        renderAiogTab(backdrop, cur);
      }
    });
    backdrop.querySelectorAll(".graph-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        backdrop.querySelectorAll(".graph-tab").forEach(b => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        renderAiogTab(backdrop, btn.dataset.tab);
      });
    });
    renderAiogTab(backdrop, startTab, { fresh: true });
  }

  // ---- Basal insulin (History tab) ----
  // Records a long-acting dose. It deliberately never suggests one: it logs what was taken, nothing more.
  // Entries live in the normal history (so sync, undo, backup and Nightscout just work) but are kept out of
  // active insulin, corrections, trends and meal stats -- see isBasalEntry in js/history.js.
  // "Levemir · long-acting" / "Lantus · once a day" (2.89.1); plain "Long-acting insulin" until an insulin is chosen
  function basalRowKind(entry) {
    const k = entryBasalKind(entry, state.settings.basalPlan);
    return k.name ? `${k.name}, ${k.perDay === 1 ? "once a day" : "long-acting"}` : "Long-acting insulin";
  }
  function buildBasalRow(entry) {
    const row = document.createElement("div");
    row.className = "history-entry history-entry--basal";
    row.dataset.id = entry.id;
    const slotLabel = Number(entry.basalPerDay) === 1 ? "" : basalSlotLabel(entry.basalSlot);   // once a day: just the time (2.89.1)
    const units = Math.round((entry.basalDose || 0) * 100) / 100;
    row.innerHTML = `
      <div class="history-entry__icon" style="background:${BASAL_COLOR}">${iconBasal()}</div>
      <div class="history-entry__main">
        <p class="history-entry__title"><span class="history-entry__name">Basal</span> <span class="muted">${formatTime(entry.ts)}${slotLabel ? `, ${String(slotLabel).toLowerCase()}` : ""}</span>${nsBadgeHtml(entry)}</p>
        <p class="history-entry__foods">${escapeHtml(basalRowKind(entry))}</p>
        <div class="history-entry__detail" hidden>
          <div class="history-entry__row-actions">
            <button data-edit="${escapeAttr(entry.id)}" type="button">Edit</button>
            <button class="danger" data-del="${escapeAttr(entry.id)}" type="button">Delete</button>
          </div>
        </div>
      </div>
      <div class="history-entry__stats">
        <span class="dose-pill dose-pill--basal"><svg viewBox="0 0 24 24" fill="none"><path d="M12 2C12 2 5 10.5 5 15.5C5 19.6 8.13 22 12 22C15.87 22 19 19.6 19 15.5C19 10.5 12 2 12 2Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>${units} u</span>
      </div>
    `;
    return row;
  }

  // A new basal dose, from the Log basal sheet or the Calculator's card (2.108.0): one path, so both save, sync to
  // Nightscout and Apple Health, count the pen and offer Undo the same way.
  function commitNewBasal(entry) {
    state.history.unshift(entry);
    state.history.sort((a, b) => b.ts - a.ts);
    saveState(); syncEntryToNightscout(entry); renderHistory();
    sendToHealthShortcut(entry);
    const undo = () => {
      const i = state.history.findIndex(h => h.id === entry.id);
      if (i >= 0) state.history.splice(i, 1);
      saveState(); queueNsDelete(entry); renderHistory();
      basalDoneShown = null; renderBasalDue();
    };
    showUndoToast(`Basal ${entry.basalDose}u logged${penToastText("basal")}${supplyToastText()}`, undo);
    return undo;
  }

  // ================= "Evening basal · Log 17u" on the Calculator (2.108.0) =================
  // From an hour before his usual time (the median of his recent doses) until the dose is logged; amber two hours late.
  // The dose is his usual one, or his last one with none set (js/basal-due.js): never worked out. Anything the sheet
  // would question (a big change, the wrong time of day, activity before the dose) opens the sheet instead of logging.
  var basalDoneShown = null;   // var, not let: renderHistory may run before this line at start-up. { entry, undo, until } for "17u logged · Undo", 2 minutes
  // Function declarations, not const: renderHistory can run at start-up before this part of the file has run
  function basalDueNow() { return basalDue({ history: state.history, plan: state.settings.basalPlan, baseline: state.settings.basalBaseline, now: Date.now() }); }
  function renderBasalDue() {
    const box = el("cc-basal-due");
    if (!box) return;
    const drop = `<span class="basal-due__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5S5 10.6 5 15.4C5 19.4 8.1 21.5 12 21.5s7-2.1 7-6.1C19 10.6 12 2.5 12 2.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></span>`;
    if (basalDoneShown && Date.now() < basalDoneShown.until && state.history.includes(basalDoneShown.entry)) {
      const e = basalDoneShown.entry;
      const pen = penToastText("basal").replace(/^\s*[·,;:-]?\s*/, "");
      box.className = "reminder-card basal-due basal-due--done";
      const tick = `<span class="basal-due__icon basal-due__icon--done" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
      box.innerHTML = `<div class="basal-due__main" role="status">${tick}
        <span class="basal-due__text"><b>${basalSlotLabel(e.basalSlot)} basal ${e.basalDose}u logged</b><span>${formatTime(e.ts)}${pen ? `, ${escapeHtml(pen)}` : ""}</span></span></div>
        <button type="button" class="basal-due__undo" id="basal-due-undo">Undo</button>`;
      box.hidden = false;
      return;
    }
    basalDoneShown = null;
    const d = basalDueNow();
    if (!d) { box.hidden = true; box.innerHTML = ""; return; }
    // Late: the insulin drops out so "Not logged · usually 22:30" fits a phone on one line
    const what = d.late ? `Not logged, usually ${dueClock(d.target)}` : `${d.insulin ? `${escapeHtml(d.insulin)}, ` : ""}due about ${dueClock(d.target)}`;
    box.className = "reminder-card basal-due" + (d.late ? " basal-due--late" : "");
    box.innerHTML = `<button type="button" class="basal-due__main" id="basal-due-open" aria-label="${d.label}, ${d.units} units. Open Log basal to change it">${drop}
        <span class="basal-due__text"><b>${d.label}</b><span>${what}</span></span><span class="basal-due__chev" aria-hidden="true">\u203a</span></button>
      <button type="button" class="basal-due__log" id="basal-due-log" data-due-slot="${d.slot}" data-due-units="${d.units}">Log ${d.units}u</button>`;
    box.hidden = false;
  }
  function quickLogBasal(btn) {
    const d = basalDueNow();
    // The card may be a few seconds stale: log only exactly what the button showed
    if (!d || d.slot !== btn.dataset.dueSlot || d.units !== Number(btn.dataset.dueUnits)) { renderBasalDue(); return; }
    const now = Date.now();
    const plan = basalPlan(state.settings.basalPlan);
    const rule = basalActivityRule(state.settings.basalActivity);
    const needsSheet =
      (plan.perDay === 2 && basalSlotForTime(now) !== d.slot) ||   // e.g. the evening dose at 00:20: the sheet asks
      basalDoseCheck(d.units, lastBasalDose(state.history, d.slot, sameBasalKind(plan)), d.from === "usual" ? d.units : null).level !== "ok" ||
      (rule.enabled && rule.reducePct != null && activitiesBeforeBasal(state.history, now, rule).length > 0);   // his activity rule: let him see it
    if (needsSheet) { openBasalSheet(null, { slot: d.slot }); return; }
    const entry = Object.assign(makeBasalEntry({ units: d.units, ts: now, slot: d.slot }), planEntryFields(plan));
    const undo = commitNewBasal(entry);
    basalDoneShown = { entry, undo, until: now + 2 * 60000 };
    renderBasalDue();
  }
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("#basal-due-log, #basal-due-open, #basal-due-undo");
    if (!t) return;
    if (t.id === "basal-due-log") return quickLogBasal(t);
    if (t.id === "basal-due-open") { const d = basalDueNow(); return openBasalSheet(null, d ? { slot: d.slot } : {}); }
    if (t.id === "basal-due-undo" && basalDoneShown) { const u = basalDoneShown.undo; basalDoneShown = null; u(); }
  });
  heartbeat.add(() => renderBasalDue(), { perMinute: true, name: "basal due" });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) renderBasalDue(); });

  function openBasalSheet(existing = null, { slot: presetSlot = null } = {}) {
    const editing = !!existing;
    const trigger = el("btn-log-basal");
    const startTs = editing ? existing.ts : Date.now();
    // 2.89.1: the basal plan. Once a day, a new dose goes in the chosen slot (no Morning/Evening buttons, no time-of-day check).
    const plan = basalPlan(state.settings.basalPlan);
    const onceNew = !editing && plan.perDay === 1;
    const existingKind = editing ? entryBasalKind(existing, plan) : null;
    let sheetInsulin = editing ? existingKind.insulin : plan.insulin;   // which insulin this dose is (changeable on the sheet, e.g. on the day of a switch)
    const sheetPerDay = editing ? existingKind.perDay : plan.perDay;
    const sheetOtherName = editing && existing.basalInsulinName ? existing.basalInsulinName : plan.customName;
    const showInsulin = !!(plan.insulin || (editing && existing.basalInsulin));
    // Doses of the same insulin and schedule only: the start dose and the "big change" check never compare across a switch
    const kindMatch = () => sameBasalKind({ ...plan, insulin: sheetInsulin, customName: sheetInsulin === "other" ? sheetOtherName : plan.customName, perDay: sheetPerDay });
    // The usual doses in Settings belong to the insulin in the plan: another insulin picked on the sheet starts from its own last dose
    const usualFor = sl => (!plan.insulin || (sheetInsulin === plan.insulin && sheetPerDay === plan.perDay)) ? basalBaseline(state.settings.basalBaseline)[sl] : null;
    const baselineFor = () => (!plan.insulin || (sheetInsulin === plan.insulin && sheetPerDay === plan.perDay)) ? state.settings.basalBaseline : null;
    // presetSlot (2.108.0): opened from the Calculator's "Evening basal" card, so the slot is the card's even at 00:20
    let slot = editing ? (existing.basalSlot || basalSlotForTime(startTs)) : onceNew ? plan.onceSlot : (presetSlot || basalSlotForTime(startTs));
    let slotChosenByHand = onceNew || !!presetSlot;   // until the person taps Morning/Evening, the time of day decides the slot (editing included: moving a dose from 18:52 to 06:52 makes it a morning dose)
    let prefilled = null;             // what we put in the dose field ourselves, so we never overwrite typing
    let busy = false;
    const others = () => state.history.filter(e => e !== existing);   // an edit shouldn't compare against itself
    const fieldStyle = "padding:12px 14px; border:1.5px solid var(--line); border-radius:var(--radius-s); font-size:16px; background:var(--surface); color:var(--ink); font-family:var(--font-ui);";
    const when = ts => `${new Date(ts).toLocaleDateString(undefined, { weekday: "short" })} ${formatTime(ts)}`;
    // 2.56.0: his own "less basal after activity" rule. Only for a new dose (an edit was already decided), and only with a
    // percentage set. `applied` remembers the dose before he tapped Use, so Undo puts it back and a second look never
    // takes the percentage off twice.
    const activityRule = basalActivityRule(state.settings.basalActivity);
    const suggestActivity = !editing && activityRule.enabled && activityRule.reducePct != null;
    let applied = null;   // { units, fromUnits, pct } once "Use" is tapped

    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet basal-sheet" role="dialog" aria-modal="true" aria-labelledby="basal-title" tabindex="-1">
        <div class="sheet-head">
          <h2 id="basal-title">${editing ? "Edit basal dose" : "Log basal insulin"}</h2>
          <button class="sheet-close" id="basal-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="basal-top${showInsulin ? " basal-top--insulin" : ""}">
          ${showInsulin ? `<select id="basal-insulin" class="basal-insulin" aria-label="Insulin">${BASAL_INSULINS.filter(i => i.id !== "other" || sheetInsulin === "other" || plan.insulin === "other").map(i => `<option value="${i.id}"${i.id === sheetInsulin ? " selected" : ""}>${escapeHtml(i.id === "other" ? insulinName("other", sheetOtherName) : i.name)}</option>`).join("")}</select>` : ""}
          <div class="basal-slots" role="group" aria-label="Which dose"${onceNew ? " hidden" : ""}>
            <button class="btn btn--secondary" data-slot="am" type="button">Morning</button>
            <button class="btn btn--secondary" data-slot="pm" type="button">Evening</button>
          </div>
        </div>
        ${onceNew ? `<p class="basal-once" id="basal-once">Once a day, ${basalSlotLabel(plan.onceSlot).toLowerCase()} dose. Change it in Settings &gt; Dosing.</p>` : ""}
        <div class="field">
          <label for="basal-units">Dose</label>
          <div class="basal-dose-row">
            <button class="basal-step" data-step="-1" type="button" aria-label="One unit less">&minus;</button>
            <div class="field__row"><input type="number" id="basal-units" inputmode="decimal" step="any" min="0" placeholder="0" value="${editing ? existing.basalDose : ""}"><span>units</span></div>
            <button class="basal-step" data-step="1" type="button" aria-label="One unit more">+</button>
          </div>
          <div class="basal-meta"><p class="basal-hint" id="basal-hint"></p><p class="basal-pen" id="basal-pen" hidden></p></div>
          <p class="basal-error" id="basal-error" role="alert" hidden></p>
          <div class="basal-activity" id="basal-activity" aria-live="polite" hidden></div>
        </div>
        <div class="basal-when" id="basal-when">
          <span class="basal-when__label">Taken</span>
          <button type="button" class="basal-when__chip" id="basal-when-chip" aria-controls="basal-time-field" aria-expanded="false"></button>
        </div>
        <div class="field" id="basal-time-field" hidden>
          <label for="basal-time">Taken at</label>
          <input type="datetime-local" id="basal-time" value="${toDatetimeLocalValue(startTs)}" style="${fieldStyle} padding-top:0; padding-bottom:0;">
        </div>
        <p class="basal-note">${activityRule.enabled && activityRule.reducePct != null
          ? `Logged only, not counted in active insulin. Starts from your usual dose; less only after activity, from your own rule in Settings &gt; Dosing (${activityRule.reducePct}% less).`
          : "Logged only, not counted in active insulin. Starts from your usual or last dose; Insulin Buddy never works a basal dose out itself."}</p>
        <div class="sheet-actions">
          <button class="btn btn--secondary" id="basal-cancel" type="button">Cancel</button>
          <button class="btn btn--primary" id="basal-save" type="button">${editing ? "Save Changes" : "Log dose"}</button>
        </div>
      </div>
    `;
    const $ = sel => backdrop.querySelector(sel);
    const unitsInput = $("#basal-units"), timeInput = $("#basal-time"), hintEl = $("#basal-hint"), errEl = $("#basal-error"), saveBtn = $("#basal-save");
    const activityEl = $("#basal-activity");
    // 2.107.0: insulin and Morning/Evening share one row, and "Taken" is a one-line chip ("Now · 22:27"), so the whole
    // sheet fits a phone screen. The full date and time field opens only when the chip is tapped.
    const whenRow = $("#basal-when"), whenChip = $("#basal-when-chip"), timeField = $("#basal-time-field");
    const refreshWhen = () => {
      const t = new Date(timeInput.value).getTime();
      if (isNaN(t)) { whenChip.textContent = "Choose a time"; return; }
      const day = d => new Date(d).toDateString();
      const label = !editing && t === new Date(toDatetimeLocalValue(startTs)).getTime() ? "Now"
        : day(t) === day(Date.now()) ? "Today"
        : day(t) === day(Date.now() - 86400000) ? "Yesterday"
        : new Date(t).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
      whenChip.textContent = `${label} \u00b7 ${formatTime(t)}`;
      whenChip.setAttribute("aria-label", `Taken ${label.toLowerCase() === "now" ? "now" : label}, ${formatTime(t)}. Change`);
    };
    const showTimeField = (focus = true) => {
      whenRow.hidden = true; timeField.hidden = false;
      whenChip.setAttribute("aria-expanded", "true");
      if (!focus) return;
      try { timeInput.focus({ preventScroll: true }); } catch { timeInput.focus(); }
      try { if (typeof timeInput.showPicker === "function") timeInput.showPicker(); } catch { /* not allowed here: the focused field is enough */ }
    };
    whenChip.addEventListener("click", () => showTimeField());

    const refreshActivity = () => {
      if (!suggestActivity) { activityEl.hidden = true; return; }
      const typed = parseDecimalInput(unitsInput.value);
      if (applied && typed !== applied.units) applied = null;   // he typed over the suggestion: start again from what he typed
      const acts = activitiesBeforeBasal(state.history, new Date(timeInput.value).getTime(), activityRule);
      if (!applied && !acts.length) { activityEl.hidden = true; activityEl.innerHTML = ""; return; }
      if (applied) {
        activityEl.innerHTML = `<div class="basal-activity__row"><p>Using <b>${applied.units}u</b>: ${applied.pct}% less than ${applied.fromUnits}u, after activity.</p>
          <button type="button" class="btn btn--ghost basal-activity__btn" data-activity="undo">Undo, back to ${applied.fromUnits}u</button></div>`;
        activityEl.hidden = false; return;
      }
      const a = acts[0];
      // 2.61.4: the timing is the heading, so what was done fits one short line under it
      const ago = a.minutesBefore === 0 ? "Active at the time of this dose" : `Active until ${a.minutesBefore} min before this dose`;
      const more = acts.length > 1 ? ` (and ${acts.length - 1} more)` : "";
      // 2.61.4: one short line ("Elliptical + Gym / weights · 47 min"); each piece's own time and effort are in the log.
      const what = a.entries.length > 1
        ? `${a.entries.map(x => escapeHtml(activityLabel(x))).join(" + ")}, ${escapeHtml(formatMinutes(a.minutes))}`
        : escapeHtml(describeActivity(a.entry).replace(/ · /g, ", "));
      const head = `<p class="basal-activity__head">${ago}</p><p class="basal-activity__what">${what}${more}</p>`;
      const s = basalActivitySuggestion(typed, activityRule, state.settings.rounding);
      let body;
      if (!s) body = `<p>Enter the dose to see it ${activityRule.reducePct}% lower.</p>`;
      else if (!s.changed) body = `<p>Your rule takes ${activityRule.reducePct}% off: ${s.fromUnits}u becomes ${s.exact}u, less than half a ${state.settings.rounding}-unit step, so the dose stays ${s.fromUnits}u.</p>`;
      else body = `<div class="basal-activity__row"><p>Your rule suggests <b>${s.units}u</b> instead of ${s.fromUnits}u (${activityRule.reducePct}% less${s.exact !== s.units ? ` is ${s.exact}u, rounded` : ""}).</p>
          <button type="button" class="btn btn--secondary basal-activity__btn" data-activity="use" data-units="${s.units}" data-from="${s.fromUnits}">Use ${s.units}u</button></div>`;
      activityEl.innerHTML = head + body;
      activityEl.hidden = false;
    };

    // Sized to what is typed (digits are all the same width here), so "14 units" reads as one centred group. When the
    // field stretched to fill the box it pushed "units" to the far edge. A half-typed "14." reads as empty to a number
    // field, so that case keeps a sensible width rather than collapsing.
    const fitDose = () => {
      const len = unitsInput.value ? unitsInput.value.length : (unitsInput.validity && unitsInput.validity.badInput ? 4 : 1);
      unitsInput.style.width = Math.max(2, len + 0.5) + "ch";
    };
    // 2.87.0: what this dose leaves in the basal pen (new doses only: an edit may be from an older pen)
    const penEl = $("#basal-pen");
    const refreshPen = () => {
      const a = editing ? null : afterDose(penStatusFor("basal", others()), parseDecimalInput(unitsInput.value));
      penEl.hidden = !a;
      if (!a) return;
      penEl.textContent = a.short || a.text;   // the short form fits beside the hint; a warning stays in full
      penEl.title = a.text;
      penEl.classList.toggle("basal-pen--low", !a.ok);
    };
    // What the hint under the dose says: the usual dose (or the last one) and how today's compares (2.61.0).
    const refreshUsual = () => {
      refreshPen();
      const name = basalSlotLabel(slot).toLowerCase();
      const usual = usualFor(slot);
      const last = lastBasalDose(others(), slot, kindMatch());
      // 2.89.1: with an insulin chosen, "No Lantus evening dose logged yet" (the old insulin's doses don't count)
      const kindName = showInsulin && sheetInsulin ? `${insulinName(sheetInsulin, sheetOtherName)} ${sheetPerDay === 1 ? "once-a-day" : name}` : name;
      // 2.107.0: short, so the hint and the pen fit one line on a phone ("Usual 17u · last Fri 22:27")
      const lastText = last ? `Last ${last.units}u, ${when(last.ts)}.` : `No ${kindName} dose logged yet.`;
      const usualText = u => last ? `Usual ${u}u, last ${last.units === u ? "" : `${last.units}u `}${when(last.ts)}` : `Usual ${u}u, no ${kindName} dose logged yet`;
      const typed = parseDecimalInput(unitsInput.value);
      if (usual == null) {
        hintEl.innerHTML = escapeHtml(last ? `Last ${kindName} dose: ${last.units}u, ${when(last.ts)}. Change it if today's differs.` : `No ${kindName} dose logged yet.`) +
          (!baselineFor() ? "" : !editing && typed > 0 ? ` <button type="button" class="basal-usual-link" data-usual="set">Make ${escapeHtml(String(typed))}u my usual ${name} dose</button>` : ` <span class="basal-usual-muted">Set your usual dose in Settings &gt; Dosing.</span>`);
        hintEl.classList.remove("basal-hint--off");
        return;
      }
      const vs = basalVsUsual(typed, usual);
      const off = vs && vs.diff !== 0;
      hintEl.classList.toggle("basal-hint--off", !!off);
      hintEl.innerHTML = vs
        ? (off ? `<b>${escapeHtml(vs.text)}</b> ${escapeHtml(lastText)}` +
            (!editing && !applied ? ` <button type="button" class="basal-usual-link" data-usual="set">Make ${escapeHtml(String(typed))}u my usual</button>` : "")
          : escapeHtml(usualText(usual)))
        : escapeHtml(usualText(usual));
    };
    const refreshSlot = () => {
      backdrop.querySelectorAll("[data-slot]").forEach(b => {
        const on = b.dataset.slot === slot;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      const last = lastBasalDose(others(), slot, kindMatch());
      // Start from his usual dose for this slot (2.61.0), else the last one logged, but only ever replace a value we put there ourselves.
      const start = basalStartDose(baselineFor(), last, slot);
      const untouched = unitsInput.value === "" || unitsInput.value === String(prefilled);
      if (!editing && untouched) {
        if (start) { unitsInput.value = start.units; prefilled = start.units; }
        else { unitsInput.value = ""; prefilled = null; }
      }
      fitDose();
      refreshUsual();
      refreshActivity();
    };

    const close = () => {
      document.removeEventListener("keydown", onKey);
      closeSheet(backdrop);
      if (!editing && trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
    // Escape closes the sheet, unless a confirm dialog is open on top of it (that one handles its own Escape).
    const onKey = e => { if (e.key === "Escape" && !document.querySelector(".dialog-backdrop")) close(); };

    const save = async () => {
      if (busy) return;
      busy = true; saveBtn.disabled = true;
      try {
        errEl.hidden = true;
        const fail = msg => { errEl.textContent = msg; errEl.hidden = false; };
        const units = parseDecimalInput(unitsInput.value);   // "12,5" is 12.5 (2.52.3)
        const ts = new Date(timeInput.value).getTime();
        if (isNaN(ts)) { showTimeField(false); return fail("Choose when you took it."); }
        if (ts > Date.now() + 5 * 60000) { showTimeField(false); return fail("That time is in the future."); }
        // A morning-looking time labelled Evening (or the reverse) is the easy slip that puts a dose in the wrong bar of the chart.
        const looksLike = basalSlotForTime(ts);
        if (!onceNew && looksLike !== slot && !(await dialogs.confirm(`${formatTime(ts)} looks like a ${basalSlotLabel(looksLike).toLowerCase()} dose, but it is set to ${basalSlotLabel(slot)}. Save it as ${basalSlotLabel(slot)} anyway?`, { title: "Check the time of day", confirmText: `Save as ${basalSlotLabel(slot)}` }))) return;
        const check = basalDoseCheck(units, lastBasalDose(others(), slot, kindMatch()), usualFor(slot));
        if (check.level === "block") return fail(check.message);
        if (check.level === "confirm" && !(await dialogs.confirm(`${check.message} Log it anyway?`, { title: "Check this dose", confirmText: "Log it", danger: true }))) return;

        const dose = Math.round(units * 100) / 100;
        if (editing) {
          existing.basalDose = dose; existing.basalSlot = slot; existing.periodName = slot === "am" ? "morning" : "evening"; existing.ts = ts;
          if (showInsulin && sheetInsulin) Object.assign(existing, planEntryFields({ insulin: sheetInsulin, customName: sheetOtherName, perDay: sheetPerDay }));
          state.history.sort((a, b) => b.ts - a.ts);
          saveState(); queueNsUpdate(existing); renderHistory();
          close();
        } else {
          const entry = Object.assign(makeBasalEntry({ units: dose, ts, slot }), planEntryFields({ insulin: sheetInsulin, customName: sheetOtherName, perDay: sheetPerDay }));
          close();
          commitNewBasal(entry);
        }
      } finally { busy = false; saveBtn.disabled = false; }
    };

    // − / + must not take the focus off the dose box (2.82.3): on iPhone the first tap put the keyboard away and
    // the sheet dropped to the bottom of the screen. Holding the focus on press keeps the keyboard where it is;
    // if the browser moves it anyway, the click puts it straight back (only when it was there to begin with).
    let stepHadFocus = false;
    ["pointerdown", "mousedown"].forEach(t => backdrop.addEventListener(t, e => {
      if (!e.target.closest("[data-step]")) return;
      if (t === "pointerdown") stepHadFocus = document.activeElement === unitsInput;
      e.preventDefault();
    }));
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop || e.target.closest("#basal-close") || e.target.closest("#basal-cancel")) return close();
      if (e.target.closest("[data-step]") && stepHadFocus && document.activeElement !== unitsInput) {
        try { unitsInput.focus({ preventScroll: true }); } catch (err) { unitsInput.focus(); }
      }
      const slotBtn = e.target.closest("[data-slot]");
      if (slotBtn) { slot = slotBtn.dataset.slot; slotChosenByHand = true; return refreshSlot(); }
      const stepBtn = e.target.closest("[data-step]");
      if (stepBtn) {
        const next = Math.max(0, Math.round(((parseDecimalInput(unitsInput.value) || 0) + Number(stepBtn.dataset.step)) * 100) / 100);
        unitsInput.value = next; prefilled = null;   // a hand-set value is the person's, not a prefill
        fitDose();
        refreshUsual();
        refreshActivity();
      }
      // "Make 9u my usual morning dose" (2.61.0): saves it in Settings > Dosing for this slot.
      if (e.target.closest("[data-usual]") && baselineFor()) {
        const typed = parseDecimalInput(unitsInput.value);
        const next = basalBaseline({ ...basalBaseline(state.settings.basalBaseline), [slot]: typed });
        if (next[slot] != null) { state.settings.basalBaseline = next; saveState(); }
        refreshUsual();
        return;
      }
      const actBtn = e.target.closest("[data-activity]");
      if (actBtn) {
        if (actBtn.dataset.activity === "use") {
          applied = { units: Number(actBtn.dataset.units), fromUnits: Number(actBtn.dataset.from), pct: activityRule.reducePct };
          unitsInput.value = applied.units;
        } else if (applied) {
          unitsInput.value = applied.fromUnits;
          applied = null;
        }
        prefilled = null;   // either way the dose is now his choice, not a prefill to replace
        errEl.hidden = true;
        fitDose();
        refreshUsual();
        refreshActivity();
      }
    });
    unitsInput.addEventListener("input", () => { errEl.hidden = true; fitDose(); refreshActivity(); refreshUsual(); });
    const insulinSel = $("#basal-insulin");
    if (insulinSel) insulinSel.addEventListener("change", () => { sheetInsulin = insulinSel.value; errEl.hidden = true; refreshSlot(); });
    // The field is now only as wide as its digits, so the space around it is part of the box and should still focus it.
    $(".basal-dose-row .field__row").addEventListener("click", e => { if (e.target !== unitsInput) unitsInput.focus(); });
    const followTime = () => {
      refreshWhen();
      const t = new Date(timeInput.value).getTime();
      if (!slotChosenByHand && !isNaN(t)) { slot = basalSlotForTime(t); refreshSlot(); }
      else refreshActivity();
    };
    timeInput.addEventListener("change", followTime);
    timeInput.addEventListener("input", followTime);
    saveBtn.addEventListener("click", save);
    document.addEventListener("keydown", onKey);

    refreshSlot();
    refreshWhen();
    openSheet(backdrop);
    // A workout from Apple Health may not be imported yet: fetch it (rate-limited by the import itself) and look again.
    if (suggestActivity) importHealthWorkouts().then(() => { if (backdrop.isConnected) refreshActivity(); }).catch(() => {});
    // 2.107.0: with a dose already filled in (his usual or last one, or the dose being edited) the keyboard stays down,
    // so the whole sheet shows and − / + or Log dose is one tap. Only an empty dose box takes the cursor straight away.
    if (unitsInput.value === "") {
      unitsInput.focus({ preventScroll: true });
    } else {
      const sheetEl = $(".basal-sheet");
      try { sheetEl.focus({ preventScroll: true }); } catch { sheetEl.focus(); }   // focus still moves into the dialog, for screen readers and Escape
    }
  }

  // ---- Physical activity (Insights > Meals log), 2.48.0 ----
  // A record of what was done, for how long and how hard, kept for the "Activity and glucose" insight. Like basal it lives in
  // the normal history (so sync, undo, backup and the Nightscout outbox work) but it is never a meal or a dose: every meal,
  // trend and insulin figure skips it (isNonMealEntry), and nothing here suggests changing a dose.
  const ACTIVITY_COLOR = "#0E7C86";   // white text on it clears 4.5:1 (about 5:1), like BASAL_COLOR
  function iconActivity() { return '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="13.5" r="7" stroke="currentColor" stroke-width="1.8"/><path d="M12 13.5V10M10 3h4M12 3v3.5M18 7l1.5-1.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  // Glucose around an activity, from the readings given or else the ones already loaded. "" when there aren't any close enough.
  function activityGlucoseLine(entry, given = null) {
    if (!nightscoutConfigured()) return "";
    let readings = given || [];
    if (!given) try { for (const v of glucoseReadingsCache.values()) if (v.readings.length > readings.length) readings = v.readings; } catch { return ""; }   // not set up yet at start-up
    const g = activityGlucose(entry, readings);
    if (!g.covered) return "";
    const mmol = state.settings.units === "mmol", u = mmol ? "mmol/L" : "mg/dL";
    const f = v => mmol ? String(round1(convertGlucose(v, "mgdl", "mmol"))) : String(Math.round(v));
    const ch = g.change === 0 ? "no change" : `${g.change > 0 ? "+" : "−"}${f(Math.abs(g.change))}`;
    return `Glucose ${f(g.start)} → ${f(g.end)} ${u} during (${ch})${g.lowest != null ? `, lowest ${f(g.lowest)} ${u} up to ${ACTIVITY_AFTER_HOURS} h after${g.low ? " (low)" : ""}` : ""}`;
  }
  function buildActivityRow(entry) {
    const row = document.createElement("div");
    row.className = "history-entry history-entry--activity";
    row.dataset.id = entry.id;
    const ends = entry.ts + (Number(entry.durationMin) || 0) * 60000;
    row.innerHTML = `
      <div class="history-entry__icon" style="background:${ACTIVITY_COLOR}">${iconActivity()}</div>
      <div class="history-entry__main">
        <p class="history-entry__title"><span class="history-entry__name">${escapeHtml(activityLabel(entry))}</span> <span class="muted">${formatTime(entry.ts)}${entry.intensity ? `, ${escapeHtml(intensityLabel(entry.intensity).toLowerCase())}` : ""}</span>${nsBadgeHtml(entry)}</p>
        <p class="history-entry__foods"><span class="history-entry__food-names">${entry.note ? escapeHtml(entry.note) : "Activity"}</span></p>
        <div class="history-entry__detail" hidden>
          <p class="activity-detail">${formatTime(entry.ts)}–${formatTime(ends)}, ${escapeHtml(formatMinutes(entry.durationMin))}${entry.intensity ? `, ${escapeHtml(intensityLabel(entry.intensity))}` : ""}</p>
          ${entry.note ? `<p class="activity-detail">${escapeHtml(entry.note)}</p>` : ""}
          <p class="activity-detail activity-detail--glu" hidden></p>
          <div class="history-entry__row-actions">
            <button data-edit="${escapeAttr(entry.id)}" type="button">Edit</button>
            <button class="danger" data-del="${escapeAttr(entry.id)}" type="button">Delete</button>
          </div>
        </div>
      </div>
      <div class="history-entry__stats">
        <span class="dose-pill dose-pill--activity">${escapeHtml(formatMinutes(entry.durationMin))}</span>
      </div>
    `;
    return row;
  }

  // Filled in when the row is opened: from the readings already loaded, or by loading the stored ones that cover that day.
  async function fillActivityGlucose(row, entry) {
    const p = row.querySelector(".activity-detail--glu");
    if (!p || p.dataset.done) return;
    p.dataset.done = "1";
    let line = activityGlucoseLine(entry);
    if (!line && nightscoutConfigured()) {
      const age = (Date.now() - entry.ts) / 86400000;
      const days = [1, 3, 7, 14, 30, 90].find(d => d >= age + 0.05);
      if (days) { const res = await fetchStoredGlucoseReadings(days); if (res.ok) line = activityGlucoseLine(entry, res.readings); }
    }
    if (line && p.isConnected) { p.textContent = line; p.hidden = false; }
  }

  function openActivitySheet(existing = null) {
    const editing = !!existing;
    const trigger = el("btn-log-activity");
    let type = editing ? existing.activityType : null;
    let intensity = editing ? existing.intensity : "moderate";
    let timeByHand = editing;          // a new entry's start follows "now minus the duration" until the time is changed by hand
    let prefilled = null;              // minutes we filled in ourselves (from the last time), so typing is never overwritten
    let busy = false;
    const others = () => state.history.filter(e => e !== existing);
    const startTs = editing ? existing.ts : Date.now();

    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet basal-sheet activity-sheet" role="dialog" aria-modal="true" aria-labelledby="activity-title">
        <div class="sheet-head">
          <h2 id="activity-title">${editing ? "Edit activity" : "Log activity"}</h2>
          <button class="sheet-close" id="activity-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="field">
          <label id="activity-type-label">What</label>
          <div class="activity-choices activity-choices--types" role="group" aria-labelledby="activity-type-label">
            ${ACTIVITY_TYPES.map(t => `<button class="btn btn--secondary" data-atype="${t.id}" type="button">${escapeHtml(t.label)}</button>`).join("")}
          </div>
          <input type="text" id="activity-name" class="activity-input" maxlength="${ACTIVITY_NAME_MAX}" placeholder="Activity name, e.g. Climbing" aria-label="Activity name" autocomplete="off" value="${editing ? escapeAttr(existing.activityName || "") : ""}" hidden>
        </div>
        <div class="field">
          <label for="activity-minutes">How long</label>
          <div class="basal-dose-row">
            <div class="field__row"><input type="number" id="activity-minutes" inputmode="numeric" step="1" min="1" max="${ACTIVITY_MAX_MINUTES}" placeholder="0" value="${editing ? existing.durationMin : ""}"><span>min</span></div>
          </div>
          <div class="portion__chips activity-chips" role="group" aria-label="Common durations">
            ${DURATION_CHIPS.map(m => `<button type="button" class="portion__chip" data-mins="${m}">${escapeHtml(formatMinutes(m))}</button>`).join("")}
          </div>
        </div>
        <div class="field">
          <label id="activity-int-label">How hard</label>
          <div class="activity-choices activity-choices--intensity" role="group" aria-labelledby="activity-int-label">
            ${INTENSITIES.map(i => `<button class="btn btn--secondary" data-int="${i.id}" type="button">${escapeHtml(i.label)}</button>`).join("")}
          </div>
          <p class="basal-hint" id="activity-int-hint"></p>
        </div>
        <div class="field">
          <label for="activity-time">Started at</label>
          <input type="datetime-local" id="activity-time" class="activity-input" value="${toDatetimeLocalValue(startTs)}">
        </div>
        <div class="field">
          <label for="activity-note">Note <span class="muted">(optional)</span></label>
          <input type="text" id="activity-note" class="activity-input" maxlength="${ACTIVITY_NOTE_MAX}" placeholder="e.g. before breakfast, cut the lunch dose" autocomplete="off" value="${editing ? escapeAttr(existing.note || "") : ""}">
        </div>
        <p class="basal-error" id="activity-error" role="alert" hidden></p>
        <p class="basal-note">Logged only, to see how activity affects your glucose (Insights). It never changes a dose.</p>
        <div class="sheet-actions">
          <button class="btn btn--secondary" id="activity-cancel" type="button">Cancel</button>
          <button class="btn btn--primary" id="activity-save" type="button">${editing ? "Save Changes" : "Log activity"}</button>
        </div>
      </div>
    `;
    const $ = sel => backdrop.querySelector(sel);
    const nameInput = $("#activity-name"), minInput = $("#activity-minutes"), timeInput = $("#activity-time"), noteInput = $("#activity-note");
    const errEl = $("#activity-error"), saveBtn = $("#activity-save"), hintEl = $("#activity-int-hint");

    const fitMinutes = () => {
      const len = minInput.value ? minInput.value.length : (minInput.validity && minInput.validity.badInput ? 4 : 1);
      minInput.style.width = Math.max(2, len + 0.5) + "ch";
    };
    const minutesNow = () => parseFloat(String(minInput.value).replace(",", "."));
    const followTime = () => {
      if (timeByHand) return;
      const m = minutesNow();
      const t = Date.now() - (m > 0 && m <= ACTIVITY_MAX_MINUTES ? Math.round(m) * 60000 : 0);
      timeInput.value = toDatetimeLocalValue(t);
    };
    const refresh = () => {
      backdrop.querySelectorAll("[data-atype]").forEach(b => { const on = b.dataset.atype === type; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
      backdrop.querySelectorAll("[data-int]").forEach(b => { const on = b.dataset.int === intensity; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
      backdrop.querySelectorAll("[data-mins]").forEach(b => { const on = Number(b.dataset.mins) === minutesNow(); b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
      const i = INTENSITIES.find(x => x.id === intensity);
      hintEl.textContent = i ? `${i.label}: ${i.hint}.` : "";
      nameInput.hidden = type !== "other";
      fitMinutes();
    };
    // Picking an activity starts from how long and how hard it was last time, without overwriting anything typed.
    const prefillFromLast = () => {
      if (editing || !type) return;
      const last = lastActivity(others(), type, type === "other" ? nameInput.value : "");
      const untouched = minInput.value === "" || minInput.value === String(prefilled);
      if (last && untouched) { minInput.value = last.minutes; prefilled = last.minutes; if (isIntensity(last.intensity)) intensity = last.intensity; followTime(); }
    };

    const close = () => {
      document.removeEventListener("keydown", onKey);
      closeSheet(backdrop);
      if (!editing && trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
    const onKey = e => { if (e.key === "Escape" && !document.querySelector(".dialog-backdrop")) close(); };

    const save = () => {
      if (busy) return;
      busy = true; saveBtn.disabled = true;
      try {
        errEl.hidden = true;
        const input = { type, name: nameInput.value, minutes: minutesNow(), intensity, ts: new Date(timeInput.value).getTime(), note: noteInput.value };
        const problem = activityCheck(input);
        if (problem) { errEl.textContent = problem; errEl.hidden = false; return; }
        if (editing) {
          applyActivityEdit(existing, input);
          state.history.sort((a, b) => b.ts - a.ts);
          saveState(); queueNsUpdate(existing); renderHistory();
          close();
        } else {
          const entry = makeActivityEntry(input);
          state.history.unshift(entry);
          state.history.sort((a, b) => b.ts - a.ts);
          saveState(); syncEntryToNightscout(entry); renderHistory();
          close();
          showUndoToast(`${activityLabel(entry)} logged`, () => {
            const i = state.history.findIndex(h => h.id === entry.id);
            if (i >= 0) state.history.splice(i, 1);
            saveState(); queueNsDelete(entry); renderHistory();
          });
        }
      } finally { busy = false; saveBtn.disabled = false; }
    };

    backdrop.addEventListener("click", e => {
      if (e.target === backdrop || e.target.closest("#activity-close") || e.target.closest("#activity-cancel")) return close();
      const tb = e.target.closest("[data-atype]");
      if (tb) {
        type = tb.dataset.atype; errEl.hidden = true;
        prefillFromLast(); refresh();
        if (type === "other") nameInput.focus({ preventScroll: true });
        return;
      }
      const ib = e.target.closest("[data-int]");
      if (ib) { intensity = ib.dataset.int; errEl.hidden = true; return refresh(); }
      const mb = e.target.closest("[data-mins]");
      if (mb) { minInput.value = mb.dataset.mins; prefilled = null; errEl.hidden = true; followTime(); refresh(); }
    });
    minInput.addEventListener("input", () => { errEl.hidden = true; prefilled = null; followTime(); refresh(); });
    $(".basal-dose-row .field__row").addEventListener("click", e => { if (e.target !== minInput) minInput.focus(); });
    nameInput.addEventListener("change", () => { prefillFromLast(); refresh(); });
    timeInput.addEventListener("input", () => { timeByHand = true; });
    timeInput.addEventListener("change", () => { timeByHand = true; });
    saveBtn.addEventListener("click", save);
    document.addEventListener("keydown", onKey);

    refresh();
    openSheet(backdrop);
    const first = editing ? minInput : backdrop.querySelector("[data-atype]");
    first.focus({ preventScroll: true });
    if (editing) { try { const n = minInput.value.length; minInput.setSelectionRange(n, n); } catch { /* number inputs have no selection API */ } }
  }
  bind("btn-log-activity", "click", () => openActivitySheet());

  // Quick-reference panel: mg/dL and mmol/L side by side, 40-400 in steps of 10. Split into two halves
  // shown next to each other (rather than one long list) so the whole range fits on a phone screen at a
  // glance with no scrolling. Rows are tinted by the same bands the Time in Range chart uses.
  function openGlucoseGuide() {
    const trigger = el("btn-glucose-guide");
    const rows = glucoseGuideRows(40, 400, 10);
    const half = Math.ceil(rows.length / 2);
    const tableHtml = list => `
      <table class="glucose-guide__table" aria-label="Conversion table, ${list[0].mgdl} to ${list[list.length - 1].mgdl} mg/dL">
        <thead><tr><th scope="col">mg/dL</th><th scope="col">mmol/L</th></tr></thead>
        <tbody>${list.map(r => `<tr class="glucose-guide__row glucose-guide__row--${r.band}"><td>${r.mgdl}</td><td>${r.mmol.toFixed(1)}</td></tr>`).join("")}</tbody>
      </table>`;
    // Legend ranges are stated in mg/dL (the bands' native unit); the table itself gives every mmol/L equivalent.
    const legend = [
      ["veryLow", "Very low", "<54"], ["low", "Low", "54–69"], ["target", "Target", "70–180"],
      ["high", "High", "181–250"], ["veryHigh", "Very high", ">250"]
    ];
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet glucose-guide" role="dialog" aria-modal="true" aria-labelledby="glucose-guide-title">
        <div class="sheet-head">
          <h2 id="glucose-guide-title">Glucose guide</h2>
          <button class="sheet-close" id="glucose-guide-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="glucose-guide__tables">${tableHtml(rows.slice(0, half))}${tableHtml(rows.slice(half))}</div>
        <ul class="glucose-guide__legend">
          ${legend.map(([key, name, range]) => `<li class="glucose-guide__row--${key}"><i class="glucose-guide__swatch"></i>${name} <b>${range}</b></li>`).join("")}
        </ul>
        <p class="glucose-guide__foot">mmol/L = mg/dL &divide; 18. Colours match the Time in Range chart.</p>
      </div>
    `;
    const close = () => {
      document.removeEventListener("keydown", onKey);
      closeSheet(backdrop);
      if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
    const onKey = e => { if (e.key === "Escape") close(); };
    backdrop.addEventListener("click", e => { if (e.target === backdrop || e.target.closest("#glucose-guide-close")) close(); });
    document.addEventListener("keydown", onKey);
    openSheet(backdrop);
    backdrop.querySelector("#glucose-guide-close").focus({ preventScroll: true });
  }
  bind("btn-glucose-guide", "click", openGlucoseGuide);
  bind("btn-log-basal", "click", () => openBasalSheet());

  // ---- Glucose model views (js/glucose-model.js): what the readings say vs what the logged insulin alone would do ----
  function nsToReadings(entries) {
    return (entries || []).filter(e => typeof e.sgv === "number" && Number.isFinite(e.date)).map(e => ({ at: e.date, mgdl: e.sgv })).sort((a, b) => a.at - b.at);
  }
  function modelEntries() { return state.history.filter(e => !isNonMealEntry(e)); }
  function modelParams() {
    return { isfMgdl: isfToMgdl(state.settings.isf, state.settings.units), peak: state.settings.insulinModel.peakMinutes, dia: state.settings.insulinModel.diaMinutes };
  }
  function modelSettings() { return { ...modelParams(), absMinutes: absorptionMinutesForEntry, fallbackRatio: 10 }; }
  const glucoseDisp = v => dispUnits() === "mmol" ? round1(convertGlucose(v, "mgdl", "mmol")) : Math.round(v);
  const mgUnitText = () => dispUnits() === "mmol" ? "mmol/L" : "mg/dL";
  const clockTime = t => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  /** A small multi-line glucose chart. lines: [{ pts:[{t,v}], stroke, dash?, width? }] or a shaded band { band:[{t,lo,hi}], fill },
   *  nowT: optional vertical marker. Values in mg/dL. */
  function renderGlucoseLinesSVG(lines, nowT, markers) {
    const all = lines.flatMap(l => l.band ? l.band.flatMap(b => [{ t: b.t, v: b.lo }, { t: b.t, v: b.hi }]) : l.pts);
    if (all.length < 2) return "";
    const W = 320, H = 165, padL = 30, padR = 10, padT = 10, padB = 22;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const t0 = Math.min(...all.map(p => p.t)), t1 = Math.max(...all.map(p => p.t));
    const span = Math.max(1, t1 - t0);
    const { min: axisMin, max: axisMax } = glucoseAxisRange(all.map(p => p.v));
    const xFor = t => padL + ((t - t0) / span) * plotW;
    const yFor = v => padT + plotH - ((v - axisMin) / (axisMax - axisMin)) * plotH;
    const lowY = yFor(70).toFixed(1), highY = yFor(180).toFixed(1);
    const tickMin = [15, 30, 60, 120, 180, 240].find(m => span / (m * 60000) <= 6) || 240;
    const tickMs = tickMin * 60000;
    let ticks = "", lastX = -99;
    for (let t = Math.ceil(t0 / tickMs) * tickMs; t <= t1; t += tickMs) {
      const x = xFor(t).toFixed(1);
      const anchor = x < padL + 14 ? "start" : x > padL + plotW - 14 ? "end" : "middle";
      // never let two time labels run into each other (2.129.0: by label length and which way it hangs)
      const w = clockTime(t).length * 5.2, left = anchor === "start" ? +x : anchor === "end" ? x - w : x - w / 2;
      if (left < lastX + 4) continue;
      lastX = left + w;
      ticks += `<line x1="${x}" y1="${padT + plotH}" x2="${x}" y2="${padT + plotH + 3}" stroke="var(--ink-soft)" stroke-width="1"/><text x="${x}" y="${H - 4}" font-size="9" fill="var(--ink-soft)" text-anchor="${anchor}">${clockTime(t)}</text>`;
    }
    const bands = lines.filter(l => l.band && l.band.length > 1).map(l => `<path class="glu-band" d="${[...l.band.map(b => [b.t, b.hi]), ...l.band.slice().reverse().map(b => [b.t, b.lo])].map(([t, v], i) => `${i ? "L" : "M"}${xFor(t).toFixed(1)},${yFor(v).toFixed(1)}`).join(" ")} Z" fill="${l.fill}" stroke="none"/>`).join("");
    const paths = lines.filter(l => l.pts).map(l => `<path d="${l.pts.map((p, i) => `${i ? "L" : "M"}${xFor(p.t).toFixed(1)},${yFor(p.v).toFixed(1)}`).join(" ")}" fill="none" stroke="${l.stroke}" stroke-width="${l.width || 2}"${l.dash ? ` stroke-dasharray="${l.dash}"` : ""} stroke-linejoin="round" stroke-linecap="round"/>`).join("");
    const nowLine = nowT && nowT > t0 && nowT < t1 ? `<line x1="${xFor(nowT).toFixed(1)}" y1="${padT}" x2="${xFor(nowT).toFixed(1)}" y2="${padT + plotH}" stroke="var(--ink-soft)" stroke-width="1" stroke-dasharray="1,3"/>` : "";
    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;" role="img">
        ${glucoseYAxisSvg(axisMin, axisMax, yFor, padL, plotW, padT)}
        <rect x="${padL}" y="${highY}" width="${plotW}" height="${(parseFloat(lowY) - parseFloat(highY)).toFixed(1)}" fill="#22C55E" opacity="0.08"/>
        <line x1="${padL}" y1="${lowY}" x2="${padL + plotW}" y2="${lowY}" stroke="#EF4444" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <line x1="${padL}" y1="${highY}" x2="${padL + plotW}" y2="${highY}" stroke="#F59E0B" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <text x="${padL - 4}" y="${(parseFloat(lowY) + 3).toFixed(1)}" font-size="8" fill="#EF4444" text-anchor="end">${glucoseDisp(70)}</text>
        <text x="${padL - 4}" y="${(parseFloat(highY) + 3).toFixed(1)}" font-size="8" fill="#F59E0B" text-anchor="end">${glucoseDisp(180)}</text>
        ${bands}${nowLine}${paths}${(markers || []).filter(m => m.t >= t0 && m.t <= t1).map(m => `<path d="M${xFor(m.t).toFixed(1)},${padT + plotH - 1} l-4,-8 h8 z" fill="#0D9488"><title>${m.label}</title></path>`).join("")}
        <line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1"/>
        ${ticks}
      </svg>`;
  }

  function basalLine(b) {
    const un = v => round1(v);
    if (b.status === "none") return "No basal doses are logged, so basal is assumed to cover what your liver releases.";
    if (b.status === "missing") return `<b>No basal dose logged in the last ${b.last ? Math.round((Date.now() - b.last.ts) / 3600000) + " h" : "while"}</b>, so this assumes it was taken as usual. If it was missed, expect glucose to sit above the dashed line.`;
    if (b.status === "adjusted") return `Your logged basal differs from your usual by <b>${b.extraUnits > 0 ? "+" : ""}${un(b.extraUnits)} u</b>, and that is included in the dashed line.`;
    return "Your logged basal is your usual dose, so it holds glucose steady and does not move the dashed line.";
  }

  // ---- Next 2 hours (2.55.0): a likely range from what your glucose did next at similar past moments ----
  // js/glucose-forecast.js. Needs ~2 weeks of stored readings (Cloud Sync), fetched once and kept for FORECAST_REFRESH_MS;
  // the library of past moments and its track record are rebuilt only when those readings or the history change.
  const FORECAST_DAYS = 30, FORECAST_REFRESH_MS = 10 * 60000;
  let forecastStore = null;   // { readings, fetchedAt } or { error, fetchedAt }
  let forecastMemo = null;    // { key, library, record }
  async function loadForecastHistory() {
    if (forecastStore && Date.now() - forecastStore.fetchedAt < FORECAST_REFRESH_MS) return false;
    const r = await fetchStoredGlucoseReadings(FORECAST_DAYS);
    forecastStore = r.ok && r.readings.length ? { readings: r.readings, fetchedAt: Date.now() }
      : { error: r.ok ? "No stored glucose readings yet." : r.reason, signIn: !!r.signIn, fetchedAt: Date.now() };
    return true;
  }
  function forecastLibrary(ms) {
    const key = `${forecastStore.fetchedAt}|${state.history.length}|${ms.isfMgdl}|${ms.peak}|${ms.dia}`;
    if (!forecastMemo || forecastMemo.key !== key) {
      const library = buildForecastLibrary(state.history, forecastStore.readings, ms);
      forecastMemo = { key, library, record: forecastTrackRecord(library, { days: 14, every: 3 }) };
    }
    return forecastMemo;
  }
  // ---- Still on board (2.57.0) ----
  // The Now tab used to draw insulin (u) and carbs (g) on two axes each stretched to its own maximum, so a 4 u : 7 g moment looked
  // even. Now both are in glucose terms from now on (js/glucose-model.js onBoardEffect): how far the insulin still pulls down,
  // how far the carbs still push up, and the net. Changes, never an absolute glucose: this maths overstates real movement.
  const fmtChange = v => { const a = glucoseDisp(Math.abs(v)); return Number(a) === 0 ? "0" : `${v < 0 ? "\u2212" : "+"}${a}`; };
  function renderOnBoardSVG(eff) {
    const W = 320, H = 170, padL = 34, padR = 44, padT = 10, padB = 22;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const pts = eff.points, t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    const vals = pts.flatMap(p => [p.insulin, p.carbs, p.net]);
    const mmol = dispUnits() === "mmol";
    const steps = (mmol ? [0.5, 1, 2, 2.5, 5, 10] : [10, 20, 25, 50, 100, 200]).map(v => mmol ? v * 18.016 : v);
    let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals);
    const step = steps.find(st => (Math.ceil(hi / st) - Math.floor(lo / st)) <= 5) || steps[steps.length - 1];
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    if (hi - lo < step) hi = lo + step;
    const xFor = t => padL + ((t - t0) / Math.max(1, t1 - t0)) * plotW;
    const yFor = v => padT + plotH - ((v - lo) / (hi - lo)) * plotH;
    let grid = "";
    for (let v = lo; v <= hi + 1e-6; v += step) {
      const y = yFor(v).toFixed(1), zero = Math.abs(v) < 1e-6;
      grid += `<line x1="${padL}" y1="${y}" x2="${padL + plotW}" y2="${y}" stroke="${zero ? "var(--ink-soft)" : "var(--line)"}" stroke-width="${zero ? 1 : 0.75}"/><text x="${padL - 4}" y="${(+y + 3).toFixed(1)}" font-size="8" fill="var(--ink-soft)" text-anchor="end">${fmtChange(v)}</text>`;
    }
    const tickMin = [30, 60, 120].find(m => (t1 - t0) / (m * 60000) <= 5) || 120;
    const tickMs = tickMin * 60000;
    let ticks = `<text x="${padL}" y="${H - 4}" font-size="9" fill="var(--ink-soft)" text-anchor="start">now</text>`;
    for (let t = Math.ceil((t0 + 20 * 60000) / tickMs) * tickMs; t <= t1; t += tickMs) {
      const x = xFor(t);
      if (x > padL + plotW - 4 || x < padL + 34) continue;
      ticks += `<line x1="${x.toFixed(1)}" y1="${padT + plotH}" x2="${x.toFixed(1)}" y2="${padT + plotH + 3}" stroke="var(--ink-soft)" stroke-width="1"/><text x="${x.toFixed(1)}" y="${H - 4}" font-size="9" fill="var(--ink-soft)" text-anchor="middle">${clockTime(t)}</text>`;
    }
    const path = (key, stroke, width, dash) => `<path class="onboard-${key}" d="${pts.map((p, i) => `${i ? "L" : "M"}${xFor(p.t).toFixed(1)},${yFor(p[key]).toFixed(1)}`).join(" ")}" fill="none" stroke="${stroke}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
    // end labels, nudged apart so they never overlap
    const last = pts[pts.length - 1];
    const labels = [["insulin", "#3B82F6"], ["carbs", "#D97706"], ["net", "var(--ink)"]].filter(([k]) => k === "net" || Math.abs(last[k]) >= 0.5)
      .map(([k, c]) => ({ k, c, y: yFor(last[k]) + 3 })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 10) labels[i].y = labels[i - 1].y + 10;
    const endLabels = labels.map(l => `<text x="${padL + plotW + 4}" y="${l.y.toFixed(1)}" font-size="9" font-weight="${l.k === "net" ? 700 : 400}" fill="${l.c}">${fmtChange(last[l.k])}</text>`).join("");
    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;" role="img" aria-label="Glucose change still to come from insulin and carbs on board">
        ${grid}
        ${eff.carbsTotal >= 0.5 ? path("carbs", "#D97706", 2) : ""}
        ${eff.insulinTotal <= -0.5 ? path("insulin", "#3B82F6", 2) : ""}
        ${path("net", "var(--ink)", 2.5, "6,4")}
        ${endLabels}${ticks}
      </svg>`;
  }
  /** Learns how long carbs really take (per GI group) from past meals and stores the result; used when "Use my learned times" is on. */
  async function refreshLearnedAbsorption() {
    let readings = null, reason = "";
    if (supabaseClient && currentUser && nightscoutConfigured()) {
      const r = await fetchStoredGlucoseReadings(60);
      if (r.ok && r.readings.length) readings = r.readings; else if (!r.ok) reason = r.reason;
    }
    if (!readings) {
      const r = await fetchGlucoseHistory(80);
      if (r.ok) readings = nsToReadings(r.entries); else reason = r.reason;
    }
    if (!readings || !readings.length) return { ok: false, reason: reason || "No glucose readings found." };
    const params = modelParams();
    if (!(params.isfMgdl > 0)) return { ok: false, reason: "Set your correction factor first." };
    const res = learnAbsorption(modelEntries(), readings, { ...params, now: Date.now() });
    state.settings.learnedAbsorption = { ...res, at: Date.now() };
    saveState();
    renderInsulinCarbSettings();
    renderActivePanel();
    return { ok: true };
  }

  // ---- "i" explainers: a small button beside each graph's heading that opens a plain-English account of how it is worked out ----
  function infoText(key) {
    const im = state.settings.insulinModel, ca = effectiveCarbAbsorption(), u = glucoseUnitLabel_();
    const learned = state.settings.useLearnedAbsorption && state.settings.learnedAbsorption ? "your learned times" : "your timers in Settings";
    const isf = glucoseDisp(isfToMgdl(state.settings.isf, state.settings.units));   // 2.127.0: in the unit shown, which may not be the one it's stored in
    const T = {
      iobcob: `<p>Insulin and carbs are put in the same terms, <b>glucose</b>, so you can see which is winning. The bar under the figures shows how much each will still move your glucose from here; without a range for the next 2 hours, the chart shows the same over time, starting at zero now.</p>
        <p><b>Insulin (blue, down).</b> Every meal and correction dose logged in the last ${Math.round(im.diaMinutes / 60)} hours, along a curve that peaks about ${im.peakMinutes} minutes after the injection and is spent after ${im.diaMinutes} minutes (Settings &gt; Insulin). What is still to act &times; your correction factor (${isf} ${u} per unit) gives the line. Basal is left out: taken as usual, it holds glucose steady.</p>
        <p><b>Carbs (orange, up).</b> Carbs not yet absorbed &times; your correction factor &divide; the ratio you used for that meal. They are counted down over how long that food takes, from ${learned} (high GI ${ca.high} min, medium ${ca.medium}, low ${ca.low}, unknown ${ca.unknown}). With glucose readings, the amount left is <b>adjusted to them</b>: the rise the insulin doesn't explain is put down to carbs, so faster absorption leaves fewer.</p>
        <p><b>Net (dashed).</b> The two added together. The chart ends when both have under ${glucoseDisp(3)} ${u} left to give.</p>
        <p>This counts only what you logged and is <b>not where your glucose will end up</b>. Tested on your own readings, this kind of sum overstates how far glucose moves, because basal, your liver and everything unlogged push back. It is not dosing advice.</p>`,
      projection: `<p>This is <b>not a measurement and not advice</b>. It shows what your glucose usually did next at moments like this one, from your own last ${FORECAST_DAYS} days.</p>
        <p>Every 15 minutes of your history is a "moment", described by four things: your glucose, its trend over the previous 30 minutes, the insulin still to act (each logged dose &times; your correction factor (${isf} ${u} per unit) &times; the share still to come) and the carbs still to absorb (grams left &times; correction factor &divide; the ratio you used; a treated low counts as absorbed in 45 minutes).</p>
        <p>The 40 moments most like now are picked, using only those where you <b>logged nothing</b> (no meal, dose, treated low or basal) during the following 2 hours. For each 15 minutes ahead, the dashed line is the middle of what they did and the shaded band is where 8 in 10 of them stayed. Those changes start from your latest reading.</p>
        <p>Why not work it out from insulin and carbs? Tested on your own readings, that maths was further off than simply assuming no change, while this method was closer than both. It can still miss things it has no record of: exercise, illness, stress, unlogged food or sensor error. It is hidden when your last reading is over 10 minutes old.</p>`,
      expected: `<p>From your last meal or dose that has a glucose reading beside it, the dashed line shows where glucose would go if <b>only the logged insulin acted</b>: that starting reading minus the insulin's effect so far (each dose &times; ${isf} ${u} per unit &times; the share already acted).</p>
        <p>The blue line is your real readings. The <b>gap</b> between them is what the insulin doesn't explain &mdash; usually carbs still being absorbed (or absorbed faster or slower than the dose assumed), but also unlogged food, stress, illness, activity or sensor error.</p>
        <p>A gap within 15 ${u} is called "tracking".</p>
        <p><b>Basal:</b> taken as usual, basal is assumed to cancel what your liver releases, so it leaves the line alone &mdash; that is why the dashed line looks like glucose falling with nothing to hold it up. Only a basal dose that differs from your usual (the median of your last logged doses in that slot, at least 3 needed) changes the line, spread evenly over 12 or 24 hours. A teal triangle marks each basal dose logged in the window. The dashed line stops at ${glucoseDisp(EXPECTED_FLOOR)} ${u}. Exercise is not modelled.</p>`,
      today: `<p>Insulin on board (top, in units) and carbs on board (bottom, in grams) at each moment since midnight, from what you logged, using the same curves as the rest of the app. Each has its own scale, marked on the left. Nothing here is predicted &mdash; it shows how much was active at each time. Carb times come from ${learned}.</p>
        <p>The figures at the top add up what you logged today: carbs, meal and correction insulin, and basal.</p>`,
      glucose: `<p>Your real glucose readings from Nightscout for the chosen window. The green band is the standard ${escapeHtml(rangeText())} range; dashed lines mark its edges.</p>`
    };
    return T[key] || "";
  }
  const glucoseUnitLabel_ = () => dispUnits() === "mmol" ? "mmol/L" : "mg/dL";
  document.addEventListener("click", e => {
    const btn = e.target.closest && e.target.closest(".info-btn");
    if (!btn) return;
    const panel = btn.parentElement.nextElementSibling;
    if (!panel || !panel.classList.contains("info-panel")) return;
    panel.hidden = !panel.hidden;
    btn.setAttribute("aria-expanded", String(!panel.hidden));
  });

  const GLUCOSE_WINDOWS_HOURS = [3, 6, 12, 24];
  let glucoseWindowHours = 6; // remembered for as long as the app stays open, not persisted

  // ---- Active insulin & carbs sheet (2.129.0): one frame for Now, Today and Glucose ----
  // Francesco: the three panels were all different sizes and full of text. Every tab now has the same slots in the same place,
  // so switching never makes the sheet jump: three figures, one row of controls, one chart, its key, one sentence, and the full
  // explanation folded away under "How this is worked out". Colours keep one meaning each: glucose teal, insulin blue, carbs
  // amber, the likely range purple.
  const AIOG_GLUCOSE = "#14B8A6", AIOG_INSULIN = "#3B82F6", AIOG_CARBS = "#D97706", AIOG_FORECAST = "#8B5CF6";
  function aiogTile({ label, value, unit = "", cls = "" }, big = false) {
    return `<div class="aiog-tile${big ? " aiog-tile--big" : ""}${cls ? ` ${cls}` : ""}"><div class="aiog-tile__label">${label}</div><div class="aiog-tile__value">${value}${unit ? ` <span class="aiog-tile__unit">${unit}</span>` : ""}</div></div>`;
  }
  function aiogFrame({ main, a, b, controls = "", chart = "", empty = "", legend = "", say = "", notes = "", how = "" }) {
    return `
      <div class="aiog-tiles">${aiogTile(main, true)}<div class="aiog-tiles__side">${aiogTile(a)}${aiogTile(b)}</div></div>
      <div class="aiog-controls">${controls}</div>
      <div class="aiog-chart">${chart || `<p class="aiog-chart__empty">${empty}</p>`}</div>
      <div class="aiog-legend">${legend}</div>
      <p class="aiog-say">${say}</p>${notes}
      <details class="aiog-how"><summary>How this is worked out</summary><div class="aiog-how__body">${how}</div></details>`;
  }
  const aiogNote = (html, warn = false, id = "") => `<p class="aiog-note${warn ? " aiog-note--warn" : ""}"${id ? ` id="${id}"` : ""}>${html}</p>`;
  const aiogKey = (color, text, kind = "line") => `<span class="aiog-key"><span class="aiog-key__${kind}" style="${kind === "swatch" ? `background:${color}` : `border-top-color:${color}`}"></span>${text}</span>`;
  const aiogDashKey = (color, text) => `<span class="aiog-key"><span class="aiog-key__line aiog-key__line--dash" style="border-top-color:${color}"></span>${text}</span>`;

  // -- Now: what is still on board (tug of war) and the likely range for the next 2 hours --
  function forecastState(liveReadings, now, ms) {
    if (!forecastStore) return { wait: `Looking at your last ${FORECAST_DAYS} days of readings for the next 2 hours…` };
    if (forecastStore.error) return { why: `The next-2-hours range is built from your stored glucose history. ${escapeHtml(forecastStore.error)}` };
    const stored = forecastStore.readings;
    const lastStored = stored.length ? stored[stored.length - 1].at : 0;
    const readings = stored.concat(liveReadings.filter(r => r.at > lastStored).map(r => ({ at: r.at, mgdl: r.mgdl })));
    const { library, record } = forecastLibrary(ms);
    const fc = glucoseForecast(state.history, readings, ms, now, { library });
    if (!fc) {
      const latest = readings.length ? readings[readings.length - 1].at : 0;
      return { why: now - latest > 10 * 60000 ? "No glucose reading in the last 10 minutes, so there is no range for the next 2 hours." : "Not enough history yet for the next-2-hours range: it needs about two weeks of glucose readings to compare with." };
    }
    return { fc, sum: forecastSummary(fc), record, recent: liveReadings.filter(r => r.at >= fc.start.t - 60 * 60000 && r.at <= fc.start.t) };
  }
  function nowTabHtml(readings, { loading = false } = {}) {
    const ms = modelSettings(), now = Date.now(), u = mgUnitText();
    const entries = modelEntries();
    const ok = ms.isfMgdl > 0;
    const obs = ok && readings.length ? observedCarbs(entries, readings, ms, now) : null;
    const eff = ok ? onBoardEffect(entries, ms, now, obs || observedCarbs(entries, [], ms, now)) : null;
    const iob = eff ? eff.iobUnits : calcActiveInsulinAndCarbs(now).iob, cob = eff ? eff.cobGrams : calcActiveInsulinAndCarbs(now).cob;
    const a = { label: "Insulin on board", value: round1(iob >= 0.05 ? iob : 0), unit: "u" };
    const b = { label: "Carbs on board", value: Math.round(cob >= 0.5 ? cob : 0), unit: "g" };
    if (!ok) return aiogFrame({ main: { label: "Next 2 hours", value: "–" }, a, b, empty: "Set your correction factor in Settings to see this.", how: infoText("iobcob") });
    const onBoard = eff.iobUnits >= 0.05 || eff.cobGrams >= 0.5;
    const fs = nightscoutConfigured() ? forecastState(readings, now, ms) : {};
    const { fc, sum } = fs;
    const main = fc ? { label: `Likely by ${clockTime(sum.end.t)}`, value: `${glucoseDisp(sum.end.low)}–${glucoseDisp(sum.end.high)}`, unit: u }
      : onBoard ? { label: `Net effect by ${clockTime(eff.end)}`, value: fmtChange(eff.net), unit: u }
      : { label: "On board", value: "Nothing" };
    // the tug of war: how far the insulin still pulls down against how far the carbs still push up, in glucose terms
    const ins = onBoard ? Math.abs(eff.insulinTotal) : 0, carb = onBoard ? Math.max(0, eff.carbsTotal) : 0;
    const controls = ins + carb >= 0.5 ? `
      <div class="aiog-tug" role="img" aria-label="Still to act: insulin about ${glucoseDisp(ins)} ${u} down, carbs about ${glucoseDisp(carb)} ${u} up">
        <span class="aiog-tug__end aiog-tug__end--insulin">Insulin ${fmtChange(-ins)} ${u}</span>
        <span class="aiog-tug__end aiog-tug__end--carbs">Carbs ${fmtChange(carb)} ${u}</span>
        <span class="aiog-tug__bar">${ins >= 0.5 ? `<span class="aiog-tug__ins" style="flex:${ins.toFixed(1)}"></span>` : ""}${carb >= 0.5 ? `<span class="aiog-tug__carb" style="flex:${carb.toFixed(1)}"></span>` : ""}</span>
      </div>` : `<span class="aiog-controls__text">No logged insulin or carbs are still acting.</span>`;
    let chart = "", legend = "", say = "", notes = "";
    if (fc) {
      chart = renderGlucoseLinesSVG([
        { band: fc.points.map(p => ({ t: p.t, lo: p.low, hi: p.high })), fill: "rgba(139, 92, 246, 0.22)" },
        { pts: fs.recent.map(r => ({ t: r.at, v: r.mgdl })), stroke: AIOG_GLUCOSE },
        { pts: fc.points.map(p => ({ t: p.t, v: p.mid })), stroke: AIOG_FORECAST, dash: "5,4" }
      ], fc.start.t);
      legend = `${aiogKey(AIOG_GLUCOSE, "Your readings")}${aiogDashKey(AIOG_FORECAST, "Middle")}${aiogKey("rgba(139, 92, 246, 0.35)", "Likely range", "swatch")}`;
      say = `By ${clockTime(sum.end.t)}, if you don't eat or dose again: usually between <b>${glucoseDisp(sum.end.low)} and ${glucoseDisp(sum.end.high)} ${u}</b>, middle about ${glucoseDisp(sum.end.mid)}.`;
      if (sum.lowRisk) notes += aiogNote(`At least 1 in 10 similar moments went below ${glucoseDisp(70)} ${u} within 2 hours.`, true);
    } else if (onBoard) {
      chart = renderOnBoardSVG(eff);
      legend = `${eff.insulinTotal <= -0.5 ? aiogKey(AIOG_INSULIN, "Insulin") : ""}${eff.carbsTotal >= 0.5 ? aiogKey(AIOG_CARBS, "Carbs") : ""}${aiogDashKey("var(--ink)", "Net")}`;
      const dir = Math.abs(eff.net) < 5 ? "they roughly cancel out" : `about <b>${glucoseDisp(Math.abs(eff.net))} ${u} ${eff.net < 0 ? "lower" : "higher"}</b> than now by ${clockTime(eff.end)}`;
      say = `Together, ${dir}, counting only what you logged. Real glucose usually moves less.`;
    } else {
      say = "Nothing logged is still acting.";
    }
    if (fs.wait) notes += aiogNote(fs.wait);
    else if (fs.why) notes += aiogNote(fs.why);
    if (loading) notes += aiogNote("Checking your glucose readings…", false, "aiog-live-note");
    // the details that used to fill the tab, now under "How this is worked out"
    const parts = [];
    if (eff.iobUnits >= 0.05) parts.push(`<b>${round1(eff.iobUnits)} u insulin</b> (about ${glucoseDisp(Math.abs(eff.insulinTotal))} ${u} still to lower)`);
    if (eff.cobGrams >= 0.5) parts.push(`<b>${Math.round(eff.cobGrams)} g carbs</b> (about ${glucoseDisp(eff.carbsTotal)} ${u} still to raise)`);
    let carbNote = "";
    if (obs && obs.observed && Math.round(obs.cob) !== Math.round(obs.modelCob)) carbNote = ` Carbs follow your glucose readings (the fixed timers alone would say ${Math.round(obs.modelCob)} g).`;
    else if (obs && obs.observed) carbNote = " Carbs follow your glucose readings.";
    else if (obs && obs.cob > 0) carbNote = ` Not enough readings since your last meal to adjust the carbs, so they use your ${state.settings.useLearnedAbsorption && state.settings.learnedAbsorption ? "learned" : "fixed"} absorption times.`;
    let how = "";
    if (parts.length) how += `<p>Still on board: ${parts.join(" and ")}.${carbNote}</p>`;
    if (fc) {
      how += `<p>From your reading of ${glucoseDisp(fc.start.mgdl)} ${u} at ${clockTime(fc.start.t)}: what your glucose did next at the ${fc.used} most similar moments of the last ${FORECAST_DAYS} days (similar level, trend, insulin and carbs still active) when you didn't eat or dose again. Not a measurement and not dosing advice.</p>`;
      if (fs.record && fs.record.checked >= 30) how += `<p>Checked on ${fs.record.checked} moments from your last 14 days, the range held the real 2-hour value ${Math.round(fs.record.held * 100)}% of the time.</p>`;
    }
    how += `<h4 class="aiog-how__h">Insulin against carbs</h4>${infoText("iobcob")}`;
    if (nightscoutConfigured()) how += `<h4 class="aiog-how__h">Next 2 hours</h4>${infoText("projection")}`;
    return aiogFrame({ main, a, b, controls, chart, empty: "No logged insulin or carbs are still acting.", legend, say, notes, how });
  }

  // -- Today: insulin and carbs active at each moment since midnight, each on its own scale (the old single chart put units
  //    and grams on two axes stretched to their own maximum, so they could not be compared) --
  const niceTop = v => { const mag = 10 ** Math.floor(Math.log10(Math.max(v, 1e-6))); return [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= v - 1e-9) || 10 * mag; };
  function renderTodayStackSVG({ points, startTime, endTime }) {
    const W = 320, H = 170, padL = 30, padR = 10, top = 8, axis = 18, gap = 16;
    const plotW = W - padL - padR, panelH = (H - top - axis - gap) / 2;
    const xFor = t => padL + ((t - startTime) / Math.max(1, endTime - startTime)) * plotW;
    const panel = (key, y0, color, unit, floor) => {
      const max = niceTop(Math.max(floor, ...points.map(p => p[key])));
      const yFor = v => y0 + panelH - (Math.max(0, v) / max) * panelH;
      const line = points.map((p, i) => `${i ? "L" : "M"}${xFor(p.t).toFixed(1)},${yFor(p[key]).toFixed(1)}`).join(" ");
      const base = (y0 + panelH).toFixed(1);
      const area = `${line} L${xFor(points[points.length - 1].t).toFixed(1)},${base} L${xFor(points[0].t).toFixed(1)},${base} Z`;
      return `<line x1="${padL}" y1="${y0}" x2="${padL + plotW}" y2="${y0}" stroke="var(--line)" stroke-width="0.75" stroke-dasharray="2,3"/>
        <text x="${padL - 4}" y="${y0 + 3}" font-size="8" fill="${color}" text-anchor="end">${round1(max)}${unit}</text>
        <text x="${padL - 4}" y="${(+base + 3).toFixed(1)}" font-size="8" fill="var(--ink-soft)" text-anchor="end">0</text>
        <path class="today-${key}-area" d="${area}" fill="${color}" opacity="0.16"/>
        <path class="today-${key}" d="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        <line x1="${padL}" y1="${base}" x2="${padL + plotW}" y2="${base}" stroke="var(--line)" stroke-width="1"/>`;
    };
    const spanH = (endTime - startTime) / 3600000;
    const every = [1, 2, 3, 4, 6].find(h => spanH / h <= 5) || 6;
    let ticks = "", lastX = -99;
    for (let t = Math.ceil(startTime / (every * 3600000)) * every * 3600000; t <= endTime; t += every * 3600000) {
      const d = new Date(t); d.setMinutes(0, 0, 0);
      const x = xFor(d.getTime());
      if (x < padL || x - lastX < 36) continue;
      lastX = x;
      const anchor = x < padL + 14 ? "start" : x > padL + plotW - 14 ? "end" : "middle";
      ticks += `<text x="${x.toFixed(1)}" y="${H - 4}" font-size="9" fill="var(--ink-soft)" text-anchor="${anchor}">${clockTime(d.getTime())}</text>`;
    }
    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;" role="img" aria-label="Insulin and carbs active since midnight">
        ${panel("iob", top, AIOG_INSULIN, " u", 0.5)}
        ${panel("cob", top + panelH + gap, AIOG_CARBS, " g", 5)}
        ${ticks}
      </svg>`;
  }
  function todayTabHtml() {
    const series = buildTodaySeries();
    const sum = dosingSummary(state.history, series.startTime);
    const main = { label: "Carbs today", value: Math.round(sum.totalCarbs), unit: "g" };
    const a = { label: "Insulin today", value: round1(sum.totalInsulin), unit: "u" };
    const b = sum.basalDoses ? { label: "Basal today", value: round1(sum.totalBasal), unit: "u" } : { label: "Basal today", value: "Not logged", cls: "aiog-tile--muted" };
    const peak = key => series.points.reduce((best, p) => p[key] > best[key] ? p : best, series.points[0]);
    const pi = peak("iob"), pc = peak("cob");
    const any = pi.iob >= 0.05 || pc.cob >= 0.5;
    const bits = [];
    if (pi.iob >= 0.05) bits.push(`insulin peaked at <b>${round1(pi.iob)} u</b> on board around ${clockTime(pi.t)}`);
    if (pc.cob >= 0.5) bits.push(`carbs at <b>${Math.round(pc.cob)} g</b> around ${clockTime(pc.t)}`);
    return aiogFrame({
      main, a, b,
      controls: `<span class="aiog-controls__text">Active at each moment, midnight to ${clockTime(series.now)}</span>`,
      chart: any ? renderTodayStackSVG(series) : "", empty: "Nothing logged today yet.",
      legend: any ? `${aiogKey(AIOG_INSULIN, "Insulin on board (u)", "swatch")}${aiogKey(AIOG_CARBS, "Carbs on board (g)", "swatch")}` : "",
      say: any ? `${bits.join(", and ")}.`.replace(/^./, c => c.toUpperCase()) : "Insulin and carbs you log today show up here.",
      how: infoText("today")
    });
  }

  // -- Glucose: readings for the chosen window, with "Expected" (what the logged insulin alone would do) as a line to switch on --
  let aiogShowExpected = false;   // for as long as the app stays open
  // 2.137.0 (Francesco: "see the carbs added and the insulin, ideally with an icon you can click to get more data"): every
  // meal, correction, treated low, basal and activity in the window is an icon above the line. Tapping one opens a card under
  // the chart (in place of its key and sentence) with what was logged and what glucose did next; the sheet keeps its size.
  let aiogEvents = [], aiogReadings = [], aiogPicked = null;   // aiogPicked: the open card's entry (id, else time) across redraws
  const aiogEvKey = ev => (ev.entry && ev.entry.id) || `t${ev.t}`;
  function aiogEventKeys(events) {
    const seen = new Map();
    for (const ev of events) {
      const look = dayEventLook(ev);
      const name = ev.kind === "meal" ? "Meal" : ev.kind === "activity" ? "Activity" : ev.kind === "basal" ? "Basal" : look.title;
      if (!seen.has(name)) seen.set(name, look.color);
    }
    return [...seen].map(([name, c]) => `<span class="aiog-key"><span class="aiog-key__dot" style="background:${c}"></span>${escapeHtml(name)}</span>`).join("");
  }
  function aiogEventCardHtml(ev) {
    const look = dayEventLook(ev), e = ev.entry || {}, u = mgUnitText();
    const row = (label, value) => `<div class="aiog-ev__row"><span class="aiog-ev__label">${label}</span><span class="aiog-ev__value">${value}</span></div>`;
    const glu = v => `${glucoseDisp(v)} ${u}`;
    let body = "";
    if (ev.kind === "basal") {
      body += row("Long-acting", `<b>${round1(ev.units)} u</b>`);
    } else if (ev.kind === "activity") {
      body += row("Time", `${escapeHtml(formatMinutes(ev.minutes))}, until ${clockTime(ev.t1)}`);
      if (ev.intensity) body += row("Intensity", escapeHtml(ev.intensity));
      if (ev.note) body += row("Note", escapeHtml(String(ev.note)));
    } else {
      const items = (e.items || []).filter(i => i && i.name);
      if (items.length) body += `<ul class="aiog-ev__foods">${items.map(i => {
        const qty = i.quantity != null && i.unitLabel ? `${i.portion ? escapeHtml(i.portion) : formatQty(i.quantity)} ${escapeHtml(i.unitLabel)}${i.quantity > 1 ? "s" : ""}` : (Number(i.grams) > 0 ? `${round1(Number(i.grams))} g` : "");
        return `<li><span class="aiog-ev__food">${escapeHtml(i.name)}</span><span class="aiog-ev__amt">${qty ? `${qty}, ` : ""}${round1(Number(i.carbs) || 0)} g carbs</span></li>`;
      }).join("")}</ul>`;
      if (ev.carbsUnknown) body += row("Carbs", "Not counted (eating out)");
      else if (ev.carbs > 0) body += row("Carbs", `<b>${round1(ev.carbs)} g</b>${isCarbGuess(e) ? ` <span class="guess-chip">Guess</span>` : ""}`);
      const meal = Number(e.mealDose) || 0, corr = Number(e.correctionDose) || 0;
      if (e.noInsulin) body += row("Insulin", "None");
      else if (meal || corr) body += row("Insulin", `<b>${round1(meal + corr)} u</b>${meal && corr ? ` (${round1(meal)} u meal, ${corr > 0 ? "+" : "−"}${round1(Math.abs(corr))} u correction)` : ""}`);
      if (ratioWasApplied(e)) body += row("Ratio", escapeHtml(`${e.ratioLabel ? `${e.ratioLabel} ` : ""}${ratioText(round1(e.ratioValue))}`));
    }
    const g = glucoseAfter(aiogReadings, ev.t, { upTo: Date.now() });
    if (g.at != null) body += row("Glucose then", glu(g.at));
    if (ev.kind !== "activity" && ev.kind !== "basal" && g.readings >= 3) {
      if (g.peak) body += row("Highest in 3 h", `${glu(g.peak.mgdl)} at ${clockTime(g.peak.at)}`);
      if (g.low) body += row("Lowest in 3 h", `<span class="${g.low.mgdl < 70 ? "aiog-ev__low" : ""}">${glu(g.low.mgdl)}</span> at ${clockTime(g.low.at)}`);
      if (g.twoH != null) body += row("2 h later", glu(g.twoH));
    }
    return `<div class="aiog-ev" role="group" aria-label="${escapeAttr(`${look.title} at ${clockTime(ev.t)}`)}">
        <div class="aiog-ev__head"><span class="aiog-ev__icon" style="background:${look.color}">${look.icon}</span><span class="aiog-ev__title">${escapeHtml(look.title)} <span class="aiog-ev__time">${escapeHtml(clockTime(ev.t))}</span></span>
          <button type="button" class="aiog-ev__close" data-aiog-ev-close aria-label="Close details"><svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
        <div class="aiog-ev__body">${body}</div>
      </div>`;
  }
  function aiogCloseEvent(content) {
    const card = content.querySelector(".aiog-ev");
    if (card) card.remove();
    content.classList.remove("aiog-ev-open");
    content.querySelectorAll(".aiog-mark.is-picked").forEach(m => m.classList.remove("is-picked"));
    aiogPicked = null;
  }
  // toggle: a second tap on the open icon closes its card (a redraw passes false to put it back)
  function aiogShowEvent(content, i, toggle = true) {
    const box = content.querySelector(".aiog-chart"), ev = aiogEvents[i];
    if (!box || !ev) return;
    const wasOpen = aiogPicked === aiogEvKey(ev) && content.querySelector(".aiog-ev");
    aiogCloseEvent(content);
    if (wasOpen && toggle) return;
    aiogPicked = aiogEvKey(ev);
    const mk = content.querySelector(`.aiog-mark[data-aiogev="${i}"]`);
    if (mk) mk.classList.add("is-picked");
    box.insertAdjacentHTML("afterend", aiogEventCardHtml(ev));   // in place of the key and the sentence, which hide while it's open
    content.classList.add("aiog-ev-open");
    const card = content.querySelector(".aiog-ev");
    card.querySelector("[data-aiog-ev-close]").addEventListener("click", () => { aiogCloseEvent(content); if (mk) mk.focus(); });
  }
  function wireAiogMarks(content) {
    content.querySelectorAll(".aiog-mark").forEach(mk => {
      const go = () => aiogShowEvent(content, Number(mk.dataset.aiogev));
      mk.addEventListener("click", go);
      mk.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    if (aiogPicked) {   // a redraw (a new reading, Expected switched on) keeps the open card
      const i = aiogEvents.findIndex(ev => aiogEvKey(ev) === aiogPicked);
      if (i >= 0) aiogShowEvent(content, i, false); else aiogPicked = null;
    }
  }
  function glucoseTabHtml(list, { note = "" } = {}) {
    const u = mgUnitText(), h = glucoseWindowHours;
    const sorted = list.filter(e => typeof e.sgv === "number").sort((x, y) => x.date - y.date);
    const latest = sorted[sorted.length - 1];
    const readings = nsToReadings(list);
    const st = glucoseSummaryStats(readings);
    let main;
    if (latest) {
      const ageMin = Math.round((Date.now() - latest.date) / 60000);
      const ageText = ageMin <= 0 ? "just now" : ageMin < 60 ? `${ageMin} min ago` : "over an hour ago";
      const arrow = glucoseTrendArrow(latest.direction);
      main = { label: `Now, ${ageText}`, value: `${glucoseDisp(latest.sgv)}${arrow ? ` <span class="aiog-tile__arrow">${arrow}</span>` : ""}`, unit: u, cls: `aiog-tile--${glucoseRangeClass(latest.sgv)}` };
    } else main = { label: "Now", value: "No reading" };
    const a = { label: `Average, ${h} h`, value: st.count ? glucoseDisp(st.avgMgdl) : "–", unit: st.count ? u : "" };
    const b = { label: `In range, ${h} h`, value: st.count ? Math.round(st.timeInRangePct) : "–", unit: st.count ? "%" : "" };
    const params = modelParams();
    const exp = params.isfMgdl > 0 && readings.length ? expectedFromInsulin(modelEntries(), readings, { ...params, now: Date.now(), basalEntries: state.history.filter(isBasalEntry) }) : null;
    const showExp = !!(exp && aiogShowExpected);
    const controls = `${GLUCOSE_WINDOWS_HOURS.map(x => `<button type="button" class="aiog-pill glucose-range-btn${x === h ? " is-active" : ""}" data-hours="${x}" aria-pressed="${x === h}">${x}h</button>`).join("")}${exp ? `<button type="button" class="aiog-pill aiog-pill--toggle${showExp ? " is-active" : ""}" data-aiog-expected aria-pressed="${showExp}">${showExp ? "Expected ✓" : "+ Expected"}</button>` : ""}`;
    // 2.137.0: basal shows as its own icon with everything else logged, so the Expected line no longer adds triangles for it
    const overlay = showExp ? { pts: exp.points.filter(p => Number.isFinite(p.expected)).map(p => ({ t: p.t, v: p.expected })), markers: [] } : null;
    aiogEvents = sorted.length ? eventsBetween(state.history, sorted[0].date, Date.now() + 60000) : [];
    aiogReadings = readings;
    const chart = renderGlucoseGraphSVG(list, { color: AIOG_GLUCOSE, overlay, events: aiogEvents }) || "";
    const legend = chart ? `${aiogKey(AIOG_GLUCOSE, "Your readings")}${aiogKey("rgba(34, 197, 94, 0.3)", escapeHtml(rangeText()), "swatch")}${showExp ? aiogDashKey("var(--ink-soft)", "Expected from insulin alone") : ""}${aiogEventKeys(aiogEvents)}` : "";
    let say, notes = note;
    if (exp) {
      const g = gapSummary(exp.now.gap), amt = glucoseDisp(Math.abs(exp.now.gap));
      say = g.kind === "above" ? `About <b>${amt} ${u} above</b> where the logged insulin alone would have you: most likely carbs still absorbing.`
        : g.kind === "below" ? `About <b>${amt} ${u} below</b> where the logged insulin alone would have you: carbs absorbed faster, or something else is lowering it.`
        : `<b>Tracking</b> where the logged insulin alone would have you (within ${glucoseDisp(15)} ${u}).`;
      if (exp.basal.status === "missing") notes += aiogNote(basalLine(exp.basal));
    } else if (st.count) {
      const hi = readings.reduce((m, r) => r.mgdl > m.mgdl ? r : m, readings[0]), lo = readings.reduce((m, r) => r.mgdl < m.mgdl ? r : m, readings[0]);
      say = `Over ${h} h: highest <b>${glucoseDisp(hi.mgdl)}</b> at ${clockTime(hi.at)}, lowest <b>${glucoseDisp(lo.mgdl)}</b> at ${clockTime(lo.at)} ${u}.`;
    } else say = note ? "" : "No recent glucose data found.";
    let how = `<h4 class="aiog-how__h">Your glucose</h4>${infoText("glucose")}`;
    if (exp) {
      how += `<h4 class="aiog-how__h">Expected</h4><p>From ${clockTime(exp.anchor.t)} (your reading then: ${glucoseDisp(exp.anchor.mgdl)} ${u}), what your logged meal and correction insulin alone would do, using your Settings. ${basalLine(exp.basal)}</p>`;
      if (exp.capped) how += `<p>The dashed line stops at ${glucoseDisp(EXPECTED_FLOOR)} ${u}: that is only what the insulin would do with nothing else going on, and real glucose does not keep falling. Your liver, basal insulin and food all push back.</p>`;
      how += `<p>Above the line can also mean food you didn't log, stress, illness or a sensor error; below it can mean activity or a stronger correction factor than the one in Settings.</p>${infoText("expected")}`;
    } else if (!(params.isfMgdl > 0)) how += "<p>Set your correction factor in Settings to compare with what the insulin alone would do.</p>";
    return aiogFrame({ main, a, b, controls, chart, empty: note ? "" : "No recent glucose data found.", legend, say, notes, how });
  }

  async function renderAiogTab(backdrop, tab, { fresh = false } = {}) {   // fresh: the sheet was just opened, so always catch up on new readings (a tiny request)
    const content = backdrop.querySelector("#aiog-content");
    content.dataset.tab = tab;
    const howOpen = () => !!content.querySelector("details.aiog-how[open]");   // never redraw under an open explanation
    if (tab === "now") {
      const paint = (readings, opts) => { content.innerHTML = inAiogUnits(() => nowTabHtml(readings, opts)); };
      if (!nightscoutConfigured()) { paint([]); return; }
      const L = state.settings.learnedAbsorption;
      if (state.settings.useLearnedAbsorption && (!L || Date.now() - L.at > 86400_000)) refreshLearnedAbsorption().catch(() => {});
      // Paint at once from the saved readings; only redraw when the refresh brings something new.
      const cached = glucoseEntriesWithin(8);
      const live = () => content.isConnected && content.dataset.tab === "now";
      const repaint = () => { if (live() && !howOpen()) paint(nsToReadings(glucoseEntriesWithin(8))); };
      paint(nsToReadings(cached), { loading: !cached.length });
      const unsub = onGlucoseUpdate(() => { if (!live()) { unsub(); return; } repaint(); });
      loadForecastHistory().then(changed => { if (changed) repaint(); }).catch(() => {});
      const r = await refreshGlucoseStore({ maxAgeMs: fresh ? 0 : 15000 });
      if (!live()) { unsub(); return; }
      const n = el("aiog-live-note");
      if (n) { if (!r.ok) n.textContent = `Couldn't load glucose to adjust this: ${r.reason}`; else n.remove(); }
    } else if (tab === "today") {
      content.innerHTML = inAiogUnits(todayTabHtml);
    } else if (tab === "glucose") {
      const live = () => content.isConnected && content.dataset.tab === "glucose";
      const paint = (note = "") => {
        content.innerHTML = inAiogUnits(() => glucoseTabHtml(glucoseEntriesWithin(glucoseWindowHours), { note }));
        content.querySelectorAll(".glucose-range-btn").forEach(btn => btn.addEventListener("click", () => { glucoseWindowHours = Number(btn.dataset.hours); renderAiogTab(backdrop, "glucose"); }));
        const t = content.querySelector("[data-aiog-expected]");
        if (t) t.addEventListener("click", () => { aiogShowExpected = !aiogShowExpected; paint(note); });
        wireAiogMarks(content);
      };
      const hadCache = glucoseEntriesWithin(glucoseWindowHours).length > 0;
      paint(hadCache ? "" : aiogNote("Loading recent glucose…"));
      const unsub = onGlucoseUpdate(() => { if (!live()) { unsub(); return; } if (!howOpen()) paint(); });
      const r = await refreshGlucoseStore({ maxAgeMs: fresh ? 0 : 15000 });
      if (!live()) { unsub(); return; }
      if (!r.ok) paint(aiogNote(hadCache ? `Showing saved readings: couldn't reach Nightscout (${escapeHtml(r.reason)}).` : `Couldn't load glucose: ${escapeHtml(r.reason)}`, true));
      else if (!hadCache) paint();
    }
  }
  bind("active-panel", "click", () => openActiveDetailSheet("now"));
  bind("cc-live-glucose", "click", () => openActiveDetailSheet("glucose"));

  // ---- today's carbs against the usual day (2.59.0): a slim bar at the bottom of the dose card ----
  // Logged carbs fill the bar, the meal being put together shows lighter on top; the end of the bar is the average day
  // (last 14 complete days with something logged, as in Trends). Hidden until there is an earlier day to compare with.
  function renderDayCarbs() {
    const box = el("cc-day-carbs");
    if (!box) return;
    const { today, avg, daysUsed } = dailyCarbsSummary(state.history, Date.now());   // one pass over the log: well under a millisecond
    if (avg == null || !(avg > 0)) { box.hidden = true; return; }
    const draftCarbs = draft.eatingOutOn ? 0 : Math.max(0, totalCarbs());
    const bar = overBar({ logged: today, draft: draftCarbs, target: avg });
    box.hidden = false;
    el("cc-day-carbs-today").innerHTML = `Today <b>${Math.round(today)} g</b>${draftCarbs > 0 ? ` <span class="day-carbs__plus">+${Math.round(draftCarbs)}</span>` : ""}`;
    el("cc-day-carbs-avg").textContent = `avg ${Math.round(avg)} g`;
    paintDayBar("cc-day-carbs", bar);
    box.classList.toggle("is-over", bar.over);
    box.setAttribute("aria-label", `Carbs today: ${Math.round(today)} grams logged${draftCarbs > 0 ? `, plus ${Math.round(draftCarbs)} in this meal` : ""}. Your average day over the last ${daysUsed} day${daysUsed === 1 ? "" : "s"} with meals: ${Math.round(avg)} grams. Opens Trends.`);
  }
  bind("cc-day-carbs", "click", () => { showView("history"); const b = document.querySelector('#history-segmented [data-seg="trends"]'); if (b) b.click(); });

  // Today's calories against today's target (2.64.0): the same slim bar, just under the carbs one. Hidden until the body
  // details are set in Settings > Calories (no target without them). The meal being built shows as the lighter piece.
  // The estimate for the eating-out meal being built: 2.65.0, from the typed dose at the meal's ratio, like the logged meal
  // will be; the fixed figure with no dose yet. { kcal, from: "insulin" | "fixed" }.
  function eatingOutEstimateNow() {
    const r = calorieRule(state.settings.calories);
    const c = draft._computed || {};
    const ratio = c.ratioEntry && Number(c.ratioEntry.ratio) > 0 ? Number(c.ratioEntry.ratio) : null;
    const k = r.eatingOutMultiplier != null ? eatingOutKcalFromInsulin(Number(c.mealDose) || 0, ratio, r.eatingOutMultiplier) : null;
    return k != null ? { kcal: k, from: "insulin" } : { kcal: r.eatingOutKcal || 0, from: "fixed" };
  }
  function draftKcal() {
    if (draft.eatingOutOn) {
      const typed = eatingOutTypedKcal();   // 2.76.0: calories he typed beat the estimate
      return typed != null ? typed : eatingOutEstimateNow().kcal;
    }
    return draft.items.reduce((s, i) => s + (Number(i.kcal) > 0 ? Number(i.kcal) : 0), 0);
  }
  function renderDayKcal() {
    if (draft.eatingOutOn && el("cc-eating-out-kcal")) {   // 2.76.0: the estimate shows in the empty calories box
      const est = eatingOutEstimateNow();
      el("cc-eating-out-kcal").placeholder = est.kcal > 0 ? `\u2248 ${kcalText(est.kcal)} estimated` : "Not counted";
    }
    const box = el("cc-day-kcal");
    if (!box) return;
    const buildingMeal = draft.items.length > 0 && !draft.eatingOutOn ? autoMealType(new Date()) : null;   // 2.74.0: its meal extras join the draft
    const t = todayCalories(state.history, state.settings, Date.now(), draftKcal(), buildingMeal, draft.items);   // 2.111.0: its foods can replace an extra (2.118.0: matched by library food)
    if (!t) { box.hidden = true; alignDayBars(); return; }
    box.hidden = false;
    el("cc-day-kcal-today").innerHTML = `Today <b>${kcalText(t.eaten)} kcal</b>${t.draft > 0 ? ` <span class="day-carbs__plus">+${kcalText(t.draft)}</span>` : ""}`;
    // 2.64.2: the right side is what's left (or over), not the allowance: "need" read as either.
    const rest = t.target - t.eaten - t.draft;
    el("cc-day-kcal-target").textContent = rest >= 0 ? `${kcalText(rest)} left` : `${kcalText(-rest)} over`;
    paintDayBar("cc-day-kcal", overBar({ logged: t.eaten, draft: t.draft, target: t.target }));
    box.classList.toggle("is-over", t.over);
    const left = rest;
    box.setAttribute("aria-label", `Food today: about ${kcalText(t.eaten)} kcal logged${t.mealExtras > 0 ? ` (including ${kcalText(t.mealExtras)} of extras that go with your meals)` : ""}${t.draft > 0 ? `, plus ${kcalText(t.draft)} in this meal${t.draftExtras > 0 ? ` (${kcalText(t.draftExtras)} of it extras for ${MEAL_TYPES[buildingMeal].label.toLowerCase()})` : ""}` : ""}. About ${kcalText(t.needed)} needed today${t.activity > 0 ? ` including ${kcalText(t.activity)} for activity` : ""}${t.extras > 0 ? `, ${kcalText(t.extras)} of it set aside for your daily extras, so ${kcalText(t.target)} for food` : ""}: ${left >= 0 ? `${kcalText(left)} left` : `${kcalText(-left)} over`}. Estimates. Tap for the breakdown.`);
    const laterText = (t.later || []).map(x => `${MEAL_TYPES[x.mealType] ? MEAL_TYPES[x.mealType].label : "A meal"} at ${formatTime(x.ts)} (${kcalText(x.kcal)} kcal) counts from then`).join("; ");   // 2.78.2
    if (laterText) box.setAttribute("aria-label", `${box.getAttribute("aria-label")} ${laterText}.`);
    box.title = `${laterText ? laterText + ". " : ""}${kcalText(t.target)} for food today${t.extras > 0 ? ` (${kcalText(t.needed)} for the day less ${kcalText(t.extras)} of daily extras)` : ""}, minus ${kcalText(t.eaten)} logged${t.draft > 0 ? ` and ${kcalText(t.draft)} in this meal` : ""}`;
    alignDayBars();
  }
  // 2.64.5: up to the target the bar fills as before; past it a white mark shows where the target is and the part past it
  // turns solid white (lighter for the meal being built), so "over" no longer looks like a bar that is merely full.
  // 2.64.6: monochrome so it suits every theme: soft white up to the mark, solid white past it.
  const DAY_BAR_OVER = "#FFFFFF";
  function paintDayBar(prefix, g) {
    const pct = x => `${(x * 100).toFixed(1)}%`;
    const fill = el(`${prefix}-fill`), d = el(`${prefix}-draft`), tick = el(`${prefix}-tick`);
    fill.style.width = pct(g.fill);
    fill.style.background = g.fillOverFrom != null ? `linear-gradient(to right, rgba(255,255,255,0.55) ${pct(g.fillOverFrom)}, ${DAY_BAR_OVER} ${pct(g.fillOverFrom)})` : "";
    d.style.left = pct(g.fill); d.style.width = pct(g.draft);
    d.style.background = g.draftOverFrom != null ? `linear-gradient(to right, rgba(255,255,255,0.3) ${pct(g.draftOverFrom)}, rgba(255,255,255,0.7) ${pct(g.draftOverFrom)})` : "";
    if (tick) { tick.hidden = g.tick == null; tick.style.left = g.tick == null ? "" : pct(g.tick); }
  }
  // The carbs and calories bars line up: each side's label takes the width of the longer of the two.
  function alignDayBars() {
    const rows = ["cc-day-carbs", "cc-day-kcal"].map(el).filter(b => b && !b.hidden);
    const sides = [".day-carbs__today", ".day-carbs__avg"];
    rows.forEach(b => sides.forEach(q => { b.querySelector(q).style.minWidth = ""; }));
    if (rows.length < 2) return;
    sides.forEach(q => {
      const w = Math.max(...rows.map(b => b.querySelector(q).getBoundingClientRect().width));
      if (w > 0) rows.forEach(b => { b.querySelector(q).style.minWidth = `${Math.ceil(w)}px`; });
    });
  }
  function openCaloriesTrend() {
    showView("history");
    const b = document.querySelector('#history-segmented [data-seg="trends"]'); if (b) b.click();
    const c = el("trend-card-calories");
    if (c) requestAnimationFrame(() => { if (!c.hidden) c.scrollIntoView({ block: "start", behavior: "smooth" }); });
  }
  bind("cc-day-kcal", "click", () => openDayCaloriesSheet());   // 2.79.0: today's breakdown (2.66.0–2.78.2: the extras sheet, now one tap further)

  // ---- Today's calories (2.79.0) ----
  // Everything counted today, in one list: each meal (food, treated lows, eating out and how its figure was reached), the
  // extras (whole, a share so far, or still waiting for their meal), meals logged for later, activity, and how "needed" and
  // "left" are worked out. Same maths as the bar (js/calories.js); this only lays it out.
  const DC_VIEW_KEY = "insulinBuddy.dayKcalView";
  const SLOT_INFO = {
    breakfast: { label: "Breakfast", type: "breakfast" }, "snack-morning": { label: "Morning snack", type: "snack" },
    lunch: { label: "Lunch", type: "lunch" }, "snack-afternoon": { label: "Afternoon snack", type: "snack" },
    dinner: { label: "Dinner", type: "dinner" }, "snack-evening": { label: "Evening snack", type: "snack" }
  };
  // 2.120.0: today's calories by meal. Each row: the meal's icon, its kcal (food + the extras that go with it), a bar with a
  // mark at its usual (the average of the last 4 weeks of logged days) and how far above or below that it is.
  // 2.131.0: a meal's own breakdown, shown when its row is tapped: every food (amount, carbs, time) and every extra counted
  // with it, biggest first, each with its kcal and a bar for its share of the meal. js/calories.js mealBreakdown.
  const DCM_CHEVRON = `<svg class="dcm-chev" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function mealDetailHtml(x, sl, color) {
    const rows = mealBreakdown(x);
    if (!rows.length) return "";
    const times = new Set(x.entries.map(e => e.ts));
    const amount = i => (i.quantity != null && i.unitLabel ? `${i.portion ? escapeHtml(i.portion) : formatQty(i.quantity)} ${escapeHtml(i.unitLabel)}${i.quantity > 1 && !i.portion ? "s" : ""}${i.grams ? ` (${Math.round(i.grams)} g)` : ""}` : i.grams ? `${Math.round(i.grams)} g` : "");
    const items = rows.map(i => {
      const bits = [];
      if (i.kind === "extra") bits.push("every-day extra");
      else if (i.kind === "eatout") {
        const e = i.est;
        bits.push(i.kcal == null ? "not counted (no estimate set)" : !e ? "estimate" : e.from === "insulin" ? `estimated from ${round1(e.units)} u of insulin` : e.from === "logged" ? "as you logged it" : "fixed figure");
      } else if (i.kind === "other") bits.push("saved as a meal total, without its foods");
      else {
        const a = amount(i); if (a) bits.push(a);
        if (i.carbs > 0) bits.push(`${round1(i.carbs)} g carbs`);
        if (i.kind === "low") bits.push("treated low");
        if (i.noKcal) bits.push("no calorie figure");
      }
      if (i.ts != null && times.size > 1) bits.push(formatTime(i.ts));
      const pc = i.share > 0 ? Math.round(i.share * 100) : null;
      return `<li class="dcm-item${i.kind === "extra" ? " is-extra" : ""}${i.kcal == null ? " is-missing" : ""}">
          <div class="dcm-item__top"><span class="dcm-item__name">${escapeHtml(i.name)}</span><span class="dcm-item__kcal">${i.kcal == null ? "\u2014" : `${kcalText(i.kcal)} kcal`}</span></div>
          <div class="dcm-item__bar" aria-hidden="true"><span style="width:${pc == null ? 0 : Math.max(2, i.share * 100).toFixed(1)}%;--mc:${color}"></span></div>
          <div class="dcm-item__sub"><span>${bits.join(", ")}</span>${pc != null ? `<span class="dcm-item__pc">${pc}% of the meal</span>` : ""}</div>
        </li>`;
    }).join("");
    const foodK = rows.filter(i => i.kind !== "extra").reduce((t, i) => t + (i.kcal || 0), 0), exK = x.extras;
    const sum = exK > 0 ? `<p class="dcm-detail__sum">Food ${kcalText(foodK)} kcal + extras ${kcalText(exK)} kcal = <b>${kcalText(x.kcal)} kcal</b></p>` : "";
    return `<ul class="dcm-items" aria-label="What was counted">${items}</ul>${sum}`;
  }
  function dayByMealHtml(d, dx, r, now, open = new Set()) {
    const b = kcalByMeal(d, dx);
    const u = usualByMeal(calorieSummary(state.history, state.settings, { days: 29, now }).days, r);
    const hasUsual = u.days >= 3;
    // 2.121.0: the ideal for each meal, a share of what's needed today (r.mealSplit: UK or Italian guidance)
    const ideal = d.target != null ? idealByMeal(d.target, r.mealSplit) : null;
    const shown = MEAL_SLOTS.filter(sl => b.slots[sl].entries.length || !sl.startsWith("snack-") || (hasUsual && u[sl] >= 40));
    const scale = Math.max(1, ...shown.map(sl => Math.max(b.slots[sl].kcal, hasUsual ? u[sl] || 0 : 0, ideal ? ideal[sl] : 0)));
    const pct = v => `${Math.min(100, v / scale * 100).toFixed(1)}%`;
    const rows = shown.map(sl => {
      const x = b.slots[sl], info = SLOT_INFO[sl], mt = MEAL_TYPES[info.type];
      const eaten = x.entries.length > 0, usual = hasUsual ? Math.round(u[sl] || 0) : null;
      const foods = x.entries.flatMap(e => e.kind === "eatout" ? ["eating out"] : (e.items || []).map(i => i.name).filter(Boolean));
      const bits = [];
      if (foods.length) bits.push(escapeHtml(foods.slice(0, 3).join(", ") + (foods.length > 3 ? ` + ${foods.length - 3} more` : "")));
      if (x.extraItems.length) bits.push(`+ ${escapeHtml(x.extraItems.map(i => i.name).join(", "))}`);
      if (x.unknown) bits.push("eating out not counted");
      // Compared with the ideal when there is one (else with the usual): well over turns the row amber.
      const ref = ideal ? ideal[sl] : usual, refName = ideal ? "ideal" : "usual";
      let diff = "", cls = "";
      if (eaten && ref != null) {
        const dlt = Math.round(x.kcal - ref), band = Math.max(50, ref * (ideal ? 0.10 : 0.15));
        if (dlt > band) { diff = `<span class="dcm-diff is-over">+${kcalText(dlt)} vs ${refName}</span>`; cls = " is-over"; }
        else if (dlt < -band) diff = `<span class="dcm-diff is-under">\u2212${kcalText(-dlt)} vs ${refName}</span>`;
        else diff = `<span class="dcm-diff">about ${refName}</span>`;
      }
      const refs = [ideal ? `ideal ${kcalText(ideal[sl])}` : "", usual != null ? `usual ${kcalText(usual)}` : ""].filter(Boolean).join(", ");
      const sub = eaten ? bits.join(", ") : `<i>nothing yet</i>`;
      const detail = eaten ? mealDetailHtml(x, sl, mt.color) : "", isOpen = !!detail && open.has(sl);
      const tap = detail ? ` role="button" tabindex="0" aria-expanded="${isOpen}" aria-controls="dcm-d-${sl}" aria-label="${info.label}, ${kcalText(x.kcal)} kcal: ${isOpen ? "hide" : "show"} what was counted"` : "";
      return `<div class="dcm-row${cls}${eaten ? "" : " is-empty"}${detail ? " is-tappable" : ""}${isOpen ? " is-open" : ""}" data-slot="${sl}">
        <span class="dcm-ico" style="--mc:${mt.color}" aria-hidden="true">${mt.icon}</span>
        <div class="dcm-main">
          <div class="dcm-head"${tap}>
          <div class="dcm-top"><span class="dcm-name">${info.label}</span><span class="dcm-kcal">${eaten ? `${kcalText(x.kcal)} kcal` : "\u2014"}${detail ? DCM_CHEVRON : ""}</span></div>
          <div class="dcm-bar" aria-hidden="true">${ideal && ideal[sl] ? `<span class="dcm-ideal" style="width:${pct(ideal[sl])}"></span>` : ""}<span class="dcm-fill" style="width:${pct(x.kcal)};--mc:${mt.color}"></span>${usual ? `<span class="dcm-usual" style="left:${pct(usual)}"></span>` : ""}</div>
          <div class="dcm-sub"><span>${sub}</span>${refs || diff ? `<span class="dcm-usual-txt">${refs}${refs && diff ? ", " : ""}${diff}</span>` : ""}</div>
          </div>
          ${detail ? `<div class="dcm-detail" id="dcm-d-${sl}"><div class="dcm-detail__in">${detail}</div></div>` : ""}
        </div>
      </div>`;
    }).join("");
    const aside = b.aside.kcal > 0 ? `<div class="dcm-row dcm-row--aside">
        <span class="dcm-ico" style="--mc:var(--ink-soft)" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>
        <div class="dcm-main"><div class="dcm-top"><span class="dcm-name">Every-day extras</span><span class="dcm-kcal">${kcalText(b.aside.kcal)} kcal</span></div>
        <div class="dcm-sub"><span>${escapeHtml(b.aside.items.map(i => i.name).join(", "))}, not tied to a meal</span></div></div></div>` : "";
    const later = d.later.length ? `<p class="panel-card__hint dc-note">Logged for later: ${d.later.slice().sort((p, q) => p.ts - q.ts).map(x => `${MEAL_TYPES[x.mealType] ? MEAL_TYPES[x.mealType].label : "a meal"} at ${formatTime(x.ts)} (${kcalText(x.kcal)} kcal)`).join(", ")}; counted from then.</p>` : "";
    const sp = MEAL_SPLITS[r.mealSplit] || MEAL_SPLITS.uk, p100 = k => Math.round(sp[k] * 100);
    const idealNote = ideal
      ? `Shaded: the ideal, a share of the ${kcalText(d.target)} kcal you need today (breakfast ${p100("breakfast")}%, lunch ${p100("lunch")}%, dinner ${p100("dinner")}%, snacks ${p100("snack-morning") + p100("snack-afternoon") + p100("snack-evening")}%), ${r.mealSplit === "it" ? "from the Italian healthy-eating guidelines" : "from the UK guidance behind the 400-600-600 rule"}. `
      : "Add your details in Settings > Calories to see the ideal for each meal. ";
    const usualNote = hasUsual
      ? `Thin mark: the usual, the meal's average over your last ${u.days} logged days, with its extras.`
      : "Once you have logged a few more days, each meal shows its usual too.";
    const chips = ideal ? `<div class="dcm-split" role="radiogroup" aria-label="Ideal split by meal"><span>Ideal split</span>${[["uk", "UK guide"], ["it", "Italian guide"]].map(([k, l]) => `<button type="button" class="fd-chip" role="radio" data-split="${k}" aria-checked="${r.mealSplit === k}">${l}</button>`).join("")}</div>` : "";
    return `<section class="dcm" aria-label="By meal">${rows}${aside}</section>${chips}${later}<p class="panel-card__hint dc-note">${idealNote}${usualNote} Tap a meal to see what was counted in it. Snacks go by the time logged: before 12:00, before 18:00, then evening.</p>`;
  }
  function openDayCaloriesSheet() {
    const trigger = el("cc-day-kcal");
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet day-kcal-sheet" role="dialog" aria-modal="true" aria-labelledby="dc-title">
        <div class="sheet-head">
          <h2 id="dc-title">Today's calories</h2>
          <button class="sheet-close" id="dc-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div id="dc-body"></div>
        <div class="dx-links">
          <button class="dashed-btn" id="dc-extras" type="button">Change today's extras</button>
          <button class="dashed-btn" id="dc-trends" type="button">See in Trends</button>
        </div>
      </div>`;
    const $ = sel => backdrop.querySelector(sel);
    const fmtN = n => String(round1(n));
    const mealLabel = m => (MEAL_TYPES[m] ? MEAL_TYPES[m].label : "Meal");
    const row = (label, sub, kcal, cls = "") => `<div class="dc-row${cls ? " " + cls : ""}"><div class="dc-row__main"><span class="dc-row__label">${label}</span>${sub ? `<span class="dc-row__sub">${sub}</span>` : ""}</div><span class="dc-row__kcal">${kcal}</span></div>`;
    const section = (title, total, rows) => `<section class="dc-section"><h3 class="dc-section__title"><span>${title}</span>${total != null ? `<span>${total}</span>` : ""}</h3>${rows}</section>`;
    const now = Date.now(), dayKey = dayKeyOf(now);
    const sum = calorieSummary(state.history, state.settings, { days: 1, now });
    const d = sum.days[0], r = sum.rule;
    const dx = extrasForDay(r, dayKey, d.mealTypes, d.mealFoods);
    let html = "";
    // headline: what's counted, and what's left of what's needed
    const hasTarget = d.target != null;
    html += `<div class="dc-head"><div class="dc-head__big"><b>${kcalText(d.food + dx.total)}</b> kcal counted so far</div>` +
      (hasTarget ? `<div class="dc-head__sub">${(() => { const left = d.target - d.food - dx.total; return left >= 0 ? `${kcalText(left)} left` : `${kcalText(-left)} over`; })()} of ${kcalText(d.target)} needed today</div>` : `<div class="dc-head__sub">Add your details in Settings > Calories to see what you need.</div>`) + `</div>`;
    // 2.120.0: two ways to read the day. By meal (breakfast, lunch, dinner and the snacks of the morning, afternoon and
    // evening, each against its usual) or by kind (food, extras, later), as before. The choice is remembered.
    let dcView = "meal";
    try { if (localStorage.getItem(DC_VIEW_KEY) === "kind") dcView = "kind"; } catch (e) { /* storage unavailable: by meal */ }
    html += `<div class="segmented segmented--sub dc-view" role="tablist" aria-label="Show today's calories">
      <button type="button" class="segmented__btn" role="tab" data-dcview="meal" id="dc-tab-meal" aria-controls="dc-meal">By meal</button>
      <button type="button" class="segmented__btn" role="tab" data-dcview="kind" id="dc-tab-kind" aria-controls="dc-kind">By kind</button>
    </div>`;
    html += `<div id="dc-meal" role="tabpanel" aria-labelledby="dc-tab-meal">${dayByMealHtml(d, dx, r, now)}</div><div id="dc-kind" role="tabpanel" aria-labelledby="dc-tab-kind">`;
    // food
    const entries = d.entries.slice().sort((a, b) => a.ts - b.ts);
    const foodRows = entries.map(x => {
      const when = `${formatTime(x.ts)}, ${escapeHtml(mealLabel(x.mealType))}`;
      if (x.kind === "eatout") {
        const e = x.est;
        const how = !e || e.kcal == null ? "eating out, not counted (no estimate set)"
          : e.from === "logged" ? "eating out, as you logged it"
          : e.from === "insulin" ? `eating out: ${fmtN(e.units)}u${e.corrUnits ? ` + ${fmtN(e.corrUnits)}u correction` : ""} at ${ratioText(fmtN(e.ratio))} \u2192 ${Math.round(e.carbs)} g carbs \u00d74\u00d7${r.eatingOutMultiplier}`
          : "eating out, fixed figure";
        return row(when, escapeHtml(how), x.kcal == null ? "\u2014" : `${kcalText(x.kcal)}`);
      }
      const names = (x.items || []).map(i => i.name).filter(Boolean);
      const sub = (x.kind === "low" ? "treated low, " : "") + (names.length ? escapeHtml(names.slice(0, 3).join(", ") + (names.length > 3 ? ` + ${names.length - 3} more` : "")) : "") + (x.missing ? `, ${x.missing} without a calorie figure` : "");
      return row(when, sub, kcalText(x.kcal));
    }).join("");
    html += section("Food", entries.length ? `${kcalText(d.food)} kcal` : null, foodRows || `<p class="panel-card__hint">Nothing logged yet today.</p>`);
    // extras
    const mn = m => MEAL_TYPES[m].label.toLowerCase();
    const exRows = dx.items.filter(x => x.count > 0 || x.changed).map(x => {
      const amt = `${fmtN(x.count)}${x.unit ? ` ${/^\d/.test(x.unit) ? "\u00d7 " + x.unit : unitPlural(x.unit, x.count)}` : ""}`;
      const ms = x.meals || [];
      let sub = amt, val = kcalText(x.counted), cls = "";
      const instead = (x.replaced || []).map(z => `${mn(z.meal)} had ${escapeHtml(z.food)}`).join(", ");   // 2.111.0
      if (x.oneOff) sub += ", today only";
      else if (ms.length && x.share <= 0 && instead) { sub += `, left out: ${instead}`; val = "\u2014"; cls = "is-waiting"; }
      else if (ms.length && x.share <= 0) { sub += `, counts once ${ms.map(mn).join(" or ")} is logged`; val = "\u2014"; cls = "is-waiting"; }
      else if (ms.length && x.share < 1) sub += `, ${x.logged.length ? x.logged.map(mn).join(" + ") + " so far" : ""}${instead ? `${x.logged.length ? "; " : ""}not with ${instead}` : ""} (${Math.round(x.share * 100)}%)`;
      else if (ms.length) sub += `, with ${ms.map(mn).join(" + ")}`;
      if (!x.oneOff && x.changed) sub += `, usual ${fmtN(x.usual)}`;
      return row(escapeHtml(x.name), sub, val, cls);
    }).join("");
    html += section("Extras", `${kcalText(dx.total)} kcal`, exRows || `<p class="panel-card__hint">No extras today.</p>`);
    // later today
    if (d.later.length) html += section("Later today", null, d.later.slice().sort((a, b) => a.ts - b.ts).map(x =>
      row(`${formatTime(x.ts)}, ${escapeHtml(mealLabel(x.mealType))}`, "counts from then", kcalText(x.kcal), "is-waiting")).join(""));
    html += `</div>`;   // end of By kind
    // 2.81.0: protein, carbs, fat and salt so far, against the whole day's guide
    {
      const nd = nutrientSummary(state.history, state.settings, state.library, state.recipes, { days: 1, now }).days[0];
      if (nd.logged) html += section("Nutrients so far", null, `<div class="nut-rows">${nutrientRowsHtml(nd.totals, nd.guide, { soFar: true })}</div>` +
        `<p class="panel-card__hint dc-note">Against the guide for the whole day (UK Reference Intakes scaled to what you need today; salt a 6 g maximum). ${nutrientNotes(nd.missing, nd.estimated)}</p>` +
        (missingCount() ? `<button class="dashed-btn dc-missing" id="dc-missing" type="button">Check missing figures</button>` : ""));
    }
    // needed
    if (hasTarget) {
      const acts = d.activities.map(a => row(`${escapeHtml(activityLabel(a.entry))}, ${formatMinutes(Math.round(a.minutes))}`, a.from === "watch" ? "the Watch's active calories" : "estimated from type, minutes and intensity", `+${kcalText(a.kcal)}`)).join("");
      html += section("Needed today", `${kcalText(d.target)} kcal`,
        row("Resting", `from your details (Mifflin-St Jeor)`, kcalText(d.resting)) +
        row("Everyday moving", `\u00d7${r.lifeFactor}`, `+${kcalText(d.life - d.resting)}`) + acts +
        (d.unestimated ? `<p class="panel-card__hint">${d.unestimated} activit${d.unestimated === 1 ? "y isn't" : "ies aren't"} counted: add your weight to estimate ${d.unestimated === 1 ? "it" : "them"}.</p>` : ""));
      html += `<p class="panel-card__hint dc-note">The bar in the Calculator shows food (and extras that go with meals) against what's left for food once your every-day extras are set aside. Same total, same \u201cleft\u201d. All figures are estimates.</p>`;
    }
    $("#dc-body").innerHTML = html;
    const setDcView = v => {
      dcView = v;
      $("#dc-meal").hidden = v !== "meal"; $("#dc-kind").hidden = v !== "kind";
      backdrop.querySelectorAll("[data-dcview]").forEach(b => { const on = b.dataset.dcview === v; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    };
    setDcView(dcView);
    // 2.131.0: tap a meal to open its breakdown (several can be open; they stay open when the split changes)
    const dcmOpen = new Set();
    const toggleMeal = head => {
      const row = head.closest(".dcm-row"), sl = row.dataset.slot, on = !dcmOpen.has(sl);
      if (on) dcmOpen.add(sl); else dcmOpen.delete(sl);
      row.classList.toggle("is-open", on);
      head.setAttribute("aria-expanded", String(on));
      head.setAttribute("aria-label", head.getAttribute("aria-label").replace(/(show|hide) what was counted$/, `${on ? "hide" : "show"} what was counted`));
    };
    $("#dc-meal").addEventListener("keydown", e => {
      const h = e.target.closest(".dcm-head[role=button]");
      if (!h || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault(); toggleMeal(h);
    });
    $("#dc-meal").addEventListener("click", e => {
      const h = e.target.closest(".dcm-head[role=button]");
      if (h) { toggleMeal(h); return; }
      const c = e.target.closest("[data-split]");
      if (!c) return;
      const r2 = saveCalories({ mealSplit: c.dataset.split });
      $("#dc-meal").innerHTML = dayByMealHtml(d, dx, r2, now, dcmOpen);
      const again = $(`#dc-meal [data-split="${c.dataset.split}"]`); if (again) again.focus({ preventScroll: true });
    });
    backdrop.querySelector(".dc-view").addEventListener("click", e => {
      const b = e.target.closest("[data-dcview]");
      if (!b) return;
      setDcView(b.dataset.dcview);
      try { localStorage.setItem(DC_VIEW_KEY, b.dataset.dcview); } catch (err) { /* not remembered: fine */ }
    });
    const close = () => { closeSheet(backdrop); if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true }); };
    $("#dc-close").addEventListener("click", close);
    $("#dc-extras").addEventListener("click", () => { close(); openDayExtrasSheet(); });
    $("#dc-trends").addEventListener("click", () => { close(); openCaloriesTrend(); });
    if ($("#dc-missing")) $("#dc-missing").addEventListener("click", () => { close(); openMissingSheet(); });
    backdrop.addEventListener("click", e => { if (e.target === backdrop) close(); });
    backdrop.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    openSheet(backdrop);
    requestAnimationFrame(() => { const f = $("#dc-close"); if (f) f.focus({ preventScroll: true }); });
  }

  // ---- Today's extras (2.66.0; any day and one-off items 2.72.0) ----
  // Each day starts at the usual daily extras; here he says what he actually had. Every tap is saved at once (a day set
  // back to the usual follows the usual again). "+ Add something" puts a library food on that day only. Opened from the
  // Calculator's calories bar (today) or from a day picked in the Trends Calories card (opts.dayKey, opts.onClose).
  // js/calories.js keeps the per-day counts and one-offs.
  function openDayExtrasSheet(opts = {}) {
    const dayKey = opts.dayKey || dayKeyOf(Date.now());
    const isToday = dayKey === dayKeyOf(Date.now());
    const [yy, mm, dd] = dayKey.split("-").map(Number);
    const dayName = new Date(yy, mm - 1, dd).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    const trigger = opts.trigger || el("cc-day-kcal");
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet day-extras-sheet" role="dialog" aria-modal="true" aria-labelledby="dx-title">
        <div class="sheet-head">
          <h2 id="dx-title">${isToday ? "Today's extras" : `Extras for ${escapeHtml(dayName)}`}</h2>
          <button class="sheet-close" id="dx-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <p class="panel-card__hint dx-hint">Each day starts at your usual amounts. Change them to what you had ${isToday ? "today" : "that day"}, or add something you had just ${isToday ? "today" : "that day"}.</p>
        <div class="dx-list" id="dx-list"></div>
        <button class="dashed-btn dx-add" id="dx-add" type="button">+ Add something ${isToday ? "today" : "that day"}</button>
        <p class="dx-total" id="dx-total" role="status"></p>
        <div class="dx-actions">
          <button class="btn btn--secondary" id="dx-reset" type="button">Back to usual</button>
          <button class="btn btn--primary" id="dx-done" type="button">Done</button>
        </div>
        <div class="dx-links">
          <button class="dashed-btn" id="dx-settings" type="button">Usual amounts</button>
          ${opts.fromTrends ? "" : `<button class="dashed-btn" id="dx-trends" type="button">See in Trends</button>`}
        </div>
      </div>`;
    const $ = sel => backdrop.querySelector(sel);
    const fmtN = n => String(round1(n));
    const unitOf = (x, n) => (!x.unit ? "" : /^\d/.test(x.unit) ? ` \u00d7 ${x.unit}` : ` ${unitPlural(x.unit, n)}`);   // "1 × 120 g", "3 cups"
    function draw(full) {
      const r = calRule(), dx = extrasForDay(r, dayKey, mealTypesForDay(state.history, dayKey), mealFoodsForDay(state.history, dayKey));
      const list = $("#dx-list");
      if (!dx.items.length) {
        list.innerHTML = `<p class="panel-card__hint">No daily extras set yet.</p>`;
        $("#dx-reset").hidden = true;
        $("#dx-total").textContent = "";
        return;
      }
      const ids = dx.items.map(x => x.id).join("|");
      if (full || list.dataset.ids !== ids) {
        list.dataset.ids = ids;
        list.innerHTML = dx.items.map(x => `<div class="dx-row" data-xid="${escapeAttr(x.id)}">
            <div class="dx-row__name"><span class="dx-row__title">${escapeHtml(x.name)}</span><span class="dx-row__sub"></span></div>
            <div class="dx-step" role="group" aria-label="${escapeAttr(x.name)} ${isToday ? "today" : escapeAttr(dayName)}">
              <button type="button" class="dx-step__btn" data-dx="-1" aria-label="One less ${escapeAttr(x.name)}">\u2212</button>
              <span class="dx-step__count" aria-live="polite"></span>
              <button type="button" class="dx-step__btn" data-dx="1" aria-label="One more ${escapeAttr(x.name)}">+</button>
            </div>
          </div>`).join("");
      }
      dx.items.forEach(x => {
        const row = list.querySelector(`[data-xid="${CSS.escape(x.id)}"]`);
        if (!row) return;
        row.classList.toggle("is-changed", x.changed);
        row.querySelector(".dx-step__count").textContent = fmtN(x.count);
        row.classList.toggle("is-once", x.oneOff);
        const mn = m => MEAL_TYPES[m].label.toLowerCase();
        const ms = x.meals || [];
        // 2.75.0: an extra split over several meals counts its share for each one logged.
        const instead = (x.replaced || []).map(z => `${mn(z.meal)} had ${z.food}`).join(", ");   // 2.111.0
        const when = !ms.length ? ""
          : x.share <= 0 && instead ? `, left out: ${instead}`
          : x.share >= 1 ? `, with ${ms.map(mn).join(" + ")}`
          : x.share > 0 ? `, ${kcalText(x.counted)} counted (${x.logged.map(mn).join(" + ")}${isToday ? " so far" : " only"})`
          : `, ${isToday ? `counts once ${ms.map(mn).join(" or ")} is logged` : `no ${ms.map(mn).join(" or ")} logged`}`;
        row.classList.toggle("is-waiting", !x.applies);
        row.querySelector(".dx-row__sub").textContent = `${fmtN(x.count)}${unitOf(x, x.count)}, ${kcalText(x.kcal)} kcal${when}${x.oneOff ? `, ${isToday ? "today" : "that day"} only` : !x.onDay ? `, not usual on ${weekdayPlural(dayKey)}` : x.changed ? `, usual ${fmtN(x.usual)}` : ""}`;
        row.classList.toggle("is-off-day", !x.oneOff && !x.onDay && !x.changed);
        row.querySelector('[data-dx="-1"]').setAttribute("aria-label", x.oneOff && x.count <= 1 ? `Remove ${x.name}` : `One less ${x.name}`);
        row.querySelector('[data-dx="-1"]').disabled = !(x.count > 0);
      });
      const usual = dx.items.filter(x => !x.oneOff).reduce((s, x) => s + x.kcalPerUnit * x.usual, 0);   // 2.78.0: that weekday's usual
      $("#dx-total").innerHTML = `${isToday ? "Today" : escapeHtml(dayName)} <b>${kcalText(dx.total)} kcal</b> of extras${dx.adjusted ? ` (usual ${kcalText(usual)})` : ""}`;
      $("#dx-reset").hidden = !dx.adjusted;
    }
    let changed = false;
    const close = () => {
      closeSheet(backdrop);
      if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
      if (typeof opts.onClose === "function") opts.onClose(changed);
    };
    $("#dx-list").addEventListener("click", e => {
      const b = e.target.closest("[data-dx]"), row = e.target.closest("[data-xid]");
      if (!b || !row) return;
      const r = calRule(), x = extrasForDay(r, dayKey).items.find(i => i.id === row.dataset.xid);
      if (!x) return;
      const next = Math.max(0, Math.round((x.count + Number(b.dataset.dx)) * 100) / 100);
      saveCalories(setDayCount(r, dayKey, x.id, next));
      changed = true; draw(false); renderDayKcal();
    });
    $("#dx-reset").addEventListener("click", () => {
      saveCalories(resetDay(calRule(), dayKey));
      changed = true; draw(false); renderDayKcal();
    });
    $("#dx-add").addEventListener("click", () => openExtraFromLibrarySheet({
      title: isToday ? "Add to today" : `Add to ${dayName}`,
      perText: `Added for ${isToday ? "today" : "that day"} only.`,
      trigger: $("#dx-add"),
      onAdd: spec => {
        const patch = addDayOneOff(calRule(), dayKey, spec, makeId("extra"));
        if (!patch) { dialogs.alert(`Up to ${ONE_OFFS_MAX} items a day.`, { title: "Extras" }); return; }
        saveCalories(patch);
        changed = true; draw(false); renderDayKcal();
      }
    }));
    $("#dx-done").addEventListener("click", close);
    $("#dx-close").addEventListener("click", close);
    $("#dx-settings").addEventListener("click", () => { close(); openSettingsPanel("calories"); });
    if ($("#dx-trends")) $("#dx-trends").addEventListener("click", () => { close(); openCaloriesTrend(); });
    backdrop.addEventListener("click", e => { if (e.target === backdrop) close(); });
    backdrop.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    draw(true);
    openSheet(backdrop);
    requestAnimationFrame(() => { const f = $("#dx-done"); if (f) f.focus({ preventScroll: true }); });
  }

  // ---- Last 3 hours beside the dose, on an iPad or computer (2.114.0) ----
  // The column under the dose and Log button was empty on a wide screen. It now shows glucose over the last 3 hours with
  // what was eaten and dosed marked on it, drawn from the readings the app already keeps (no request of its own). Tapping it
  // opens the Glucose sheet. Below 1000px it stays hidden: the phone keeps its layout.
  const SIDE_QUERY = "(min-width: 1000px)";
  let sideGlucoseSig = "";
  function renderSideGlucose() {
    const box = el("cc-side-glucose");
    if (!box) return;
    const wide = window.matchMedia(SIDE_QUERY).matches;
    if (!wide || !nightscoutConfigured() || document.documentElement.getAttribute("data-view") !== "calculator") { box.hidden = true; sideGlucoseSig = ""; return; }
    const now = Date.now();
    const points = sidePoints(glucoseEntriesWithin(SIDE_HOURS + 0.25), { now });
    const events = sideEvents(state.history, { now });
    // Redraw only when something on it changed (it is asked on every reading, tick and keystroke that touches the dose card).
    const sig = [Math.floor(now / 60000), state.settings.units, points.length, points.length ? points[points.length - 1].t : 0, events.map(e => e.t + ":" + e.carbs + ":" + e.units).join(",")].join("|");
    if (sig === sideGlucoseSig && !box.hidden) return;
    sideGlucoseSig = sig;
    box.hidden = false;
    const latest = points[points.length - 1];
    const stale = !latest || now - latest.t > LIVE_GLUCOSE_STALE_MS;
    const fmt = v => state.settings.units === "mmol" ? round1(convertGlucose(v, "mgdl", "mmol")) : Math.round(v);
    const cls = latest ? glucoseRangeClass(latest.sgv) : null;
    const head = latest
      ? `<span class="side-glu__value side-glu__value--${escapeAttr(cls || "none")}">${fmt(latest.sgv)}<span class="side-glu__unit">${escapeHtml(gluUnitShort())}</span></span><span class="side-glu__age">${stale ? escapeHtml(readingAgeShort(now - latest.t)) + " ago" : "now"}</span>`
      : `<span class="side-glu__age">No readings in the last ${SIDE_HOURS} hours</span>`;
    const summary = sideSummary(events);
    box.innerHTML = `
      <div class="side-glu__top"><span class="side-glu__title">Last ${SIDE_HOURS} hours</span>${head}</div>
      ${renderSideGlucoseSVG(points, events, now)}
      <p class="side-glu__sum">${summary ? escapeHtml(summary) : "Nothing eaten or dosed in the last " + SIDE_HOURS + " hours"}</p>`;
    box.setAttribute("aria-label", `Glucose over the last ${SIDE_HOURS} hours${latest ? `, now ${fmt(latest.sgv)} ${unitLabel()}` : ""}${summary ? ", " + summary : ""}. Opens the glucose details.`);
  }
  function renderSideGlucoseSVG(points, events, now) {
    const W = 340, H = 132, padL = 30, padR = 8, padT = 22, padB = 18;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const start = now - SIDE_HOURS * 3600_000, span = SIDE_HOURS * 3600_000;
    const { min: axisMin, max: axisMax } = glucoseAxisRange(points.map(p => p.sgv));
    const xFor = t => padL + Math.min(1, Math.max(0, (t - start) / span)) * plotW;
    const yFor = v => padT + plotH - ((v - axisMin) / (axisMax - axisMin)) * plotH;
    const fmtVal = v => state.settings.units === "mmol" ? round1(convertGlucose(v, "mgdl", "mmol")) : Math.round(v);
    // A break in the line where readings are missing for more than 15 minutes, rather than a straight line across the gap.
    const gluPaths = glucoseGapPaths(points.map(p => ({ t: p.t, v: p.sgv })), xFor, yFor);   // 2.123.0: dotted over a short gap
    const lowY = yFor(70), highY = yFor(180);
    let ticks = "";
    for (let h = 1; h <= SIDE_HOURS; h++) {
      const t = Math.floor(now / 3600_000) * 3600_000 - (h - 1) * 3600_000;
      if (t < start) continue;
      const x = xFor(t).toFixed(1);
      ticks += `<line x1="${x}" y1="${padT + plotH}" x2="${x}" y2="${padT + plotH + 3}" stroke="var(--ink-soft)" stroke-width="1"/><text x="${x}" y="${H - 4}" font-size="9" fill="var(--ink-soft)" text-anchor="middle">${new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</text>`;
    }
    // Each meal or dose: a dashed line at its time and a short label above the plot ("45 g · 4 u"). Labels that would
    // overlap take turns on two rows.
    let marks = "", lastX = -Infinity, row = 0;
    for (const e of events) {
      const x = xFor(e.t);
      row = x - lastX < 70 ? 1 - row : 0;
      lastX = x;
      const label = [e.carbs > 0 ? `${e.guess ? "\u2248" : ""}${e.carbs} g` : "", e.units > 0 ? `${e.units} u` : ""].filter(Boolean).join(", ");
      const y = row ? 19 : 9;
      const anchor = x < padL + 30 ? "start" : x > padL + plotW - 30 ? "end" : "middle";
      marks += `<line class="side-glu__mark" x1="${x.toFixed(1)}" y1="${y + 2}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="${e.low ? "var(--brick)" : "#D97706"}" stroke-width="1" stroke-dasharray="2,3" opacity="0.8"/>`
        + `<text x="${x.toFixed(1)}" y="${y}" font-size="9" font-weight="700" fill="${e.low ? "var(--brick)" : "var(--ink)"}" text-anchor="${anchor}">${escapeHtml(label)}</text>`;
    }
    return `
      <svg class="side-glu__chart" viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">
        ${glucoseYAxisSvg(axisMin, axisMax, yFor, padL, plotW, padT)}
        <rect x="${padL}" y="${highY.toFixed(1)}" width="${plotW}" height="${(lowY - highY).toFixed(1)}" fill="#22C55E" opacity="0.08"/>
        <line x1="${padL}" y1="${lowY.toFixed(1)}" x2="${padL + plotW}" y2="${lowY.toFixed(1)}" stroke="#EF4444" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <line x1="${padL}" y1="${highY.toFixed(1)}" x2="${padL + plotW}" y2="${highY.toFixed(1)}" stroke="#F59E0B" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
        <text x="${padL - 4}" y="${(lowY + 3).toFixed(1)}" font-size="8" fill="#EF4444" text-anchor="end">${fmtVal(70)}</text>
        <text x="${padL - 4}" y="${(highY + 3).toFixed(1)}" font-size="8" fill="#F59E0B" text-anchor="end">${fmtVal(180)}</text>
        ${marks}
        ${glucoseLineSvg(gluPaths)}
        <line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1"/>
        ${ticks}
      </svg>`;
  }
  bind("cc-side-glucose", "click", () => openActiveDetailSheet("glucose"));
  bind("cc-side-glucose", "keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openActiveDetailSheet("glucose"); } });
  try { window.matchMedia(SIDE_QUERY).addEventListener("change", () => { sideGlucoseSig = ""; renderSideGlucose(); }); } catch (e) { /* very old browser: drawn on the next update */ }

  function renderActivePanel() {
    renderDayCarbs();
    renderDayKcal();
    try { renderSideGlucose(); } catch (e) { /* start-up: the glucose store isn't there yet; drawn on its first update */ }
    const panel = el("active-panel");
    const { iob, cob, iobClearAt, cobClearAt } = calcActiveInsulinAndCarbs();
    if (iob <= 0 && cob <= 0) { panel.hidden = true; return; }
    panel.hidden = false;
    el("active-iob-value").textContent = `${iob.toFixed(1)} u`;
    el("active-cob-value").textContent = `${cob} g`;
    const now = Date.now();
    const clearParts = [];
    if (iobClearAt) clearParts.push(`Insulin clears in about ${formatDuration(iobClearAt - now)}`);
    if (cobClearAt) clearParts.push(iobClearAt ? `carbs in ${formatDuration(cobClearAt - now)}` : `Carbs clear in about ${formatDuration(cobClearAt - now)}`);
    el("active-clear-text").textContent = clearParts.join(", ");
  }

  // A typed dose that can't be read as a number (letters, "1.2.3") is never half-understood, and must never leave the Log button
  // greyed out for no visible reason: say so. (A lone "." or "," is just someone part-way through typing, so it isn't flagged.)
  function showDoseEntryProblem(inputId, messageId, active) {
    const text = el(inputId).value.trim();
    const unreadable = active && text !== "" && isNaN(parseDecimalInput(text)) && !/^[.,]$/.test(text);
    el(messageId).hidden = !unreadable;
    el(inputId).setAttribute("aria-invalid", unreadable ? "true" : "false");
  }

  // 2.64.5: one chip for Correction / Treating a low / Eating out. Its row opens by itself when any of them comes on (a
  // restored draft too), and closes on a fresh meal; the chip's words say what is on even while the row is closed.
  function renderModeChip() {
    // A dose changed with the − / + buttons lights the chip but doesn't open the row (2.68.0): that would push the card down on every tap.
    const opener = !!(draft.correctionOn || draft.noInsulinOn || draft.eatingOutOn);   // !!: classList.toggle(x, undefined) flips instead of clearing
    const on = opener || !!draft.extraOn;
    // 2.83.3: the row works like a menu. When Correction, Treating a low or Eating out comes on (picked in the row, from the
    // chip's "+ Correction", by itself at a low, or with a restored meal) the row folds away: the chip says what is on, and
    // the four buttons pushed the food search off the screen (2.83.1 did this for Treating a low on its own). Tap the chip
    // to see them again.
    if (opener && !modeWasOn) modeOpen = false;
    modeWasOn = opener;
    const chip = el("cc-mode-btn");
    if (!chip) return;
    const label = modeChipLabel({ correctionOn: draft.correctionOn, noInsulinOn: draft.noInsulinOn, eatingOutOn: draft.eatingOutOn, extraOn: !!draft.extraOn, hasFood: draft.items.length > 0 });
    // 2.77.0 offered the mode that fits a fresh low or high reading. 2.78.3: a low switches Treating a low ON by itself
    // (autoLowOn, below), because an amber "Treating a low" that was only an offer read as on while insulin was being worked
    // out. A high is still only offered (switching on Correction by itself would add insulin), worded as an action.
    const suggest = on || modeOpen ? null : (liveGlucoseSuggestion() === "high" ? "high" : null);
    chipSuggestion = suggest;
    el("cc-mode-label").textContent = suggest === "high" ? "+ Correction" : label;
    chip.classList.toggle("is-on", on);
    chip.classList.toggle("is-low", !!draft.noInsulinOn);
    chip.classList.toggle("is-suggest-low", false);
    chip.classList.toggle("is-suggest-high", suggest === "high");
    chip.setAttribute("aria-expanded", modeOpen ? "true" : "false");
    chip.setAttribute("aria-label", suggest === "low" ? "Glucose is low. Turn on Treating a low" : suggest === "high" ? "Glucose is high. Turn on Correction and fill in the glucose" : `${label}. ${modeOpen ? "Hide" : "Show"} Correction, Treating a low, Eating out and Adjust`);
    el("cc-mode-controls").hidden = !modeOpen;
    el("cc-extra-row").hidden = true;   // 2.83.4: the Adjust row is never shown; − / + beside the dose set the extra (Francesco: "the plus and minus is in the top")
  }
  let chipSuggestion = null;
  // The live reading lives further down (liveGlucose, declared with let); before it exists there is simply nothing to offer.
  function liveGlucoseSuggestion() {
    try {
      if (!nightscoutConfigured() || !liveGlucose) return null;
      return glucoseSuggestion({ mgdl: liveGlucose.mgdl, at: liveGlucose.at, staleMs: LIVE_GLUCOSE_STALE_MS });
    } catch (e) { return null; }
  }
  bind("cc-mode-btn", "click", () => {
    if (chipSuggestion === "high") {
      correctionToggle.click();
      if (draft.correctionOn && !glucoseInput.value.trim()) fetchCurrentGlucoseFromNightscout();   // read only: the latest reading goes in the glucose box
      return;
    }
    modeOpen = !modeOpen; renderModeChip();
  });

  // 2.78.3: with a fresh low (under 70 mg/dL, last 15 minutes) Treating a low switches on by itself: carbs only, no insulin.
  // It never adds insulin, only takes the meal dose away. Switched off by hand (or by turning on Correction or Eating out) it
  // stays off for that low; the next reading of 70 or more ends the low, so the next one switches it on again. It doesn't
  // override a mode already chosen or a dose changed with − / +. The draft is saved, so a reload keeps it.
  const LOW_AUTO_OFF_KEY = "insulinBuddy.lowAutoOff";
  // 2.83.2: the time it was switched off (an older "1" has no time and is forgotten at the next check). See lowSwitchOffApplies.
  let lowAutoOffAt = (() => { try { return Number(store.getItem(LOW_AUTO_OFF_KEY)) || 0; } catch (e) { return 0; } })();
  function setLowAutoOff(v) {
    lowAutoOffAt = v ? Date.now() : 0;
    try { if (v) store.setItem(LOW_AUTO_OFF_KEY, String(lowAutoOffAt)); else store.removeItem(LOW_AUTO_OFF_KEY); } catch (e) { /* storage unavailable: kept for this session */ }
  }
  // Still the low it was switched off in? Forgotten once a reading of 70+ came after it (even one heard about later) or 3 h on.
  function lowSwitchedOffNow() {
    if (!lowAutoOffAt) return false;
    let entries = [];
    try { entries = glucoseStore.entries; } catch (e) { /* not set up yet */ }
    if (lowSwitchOffApplies(lowAutoOffAt, entries)) return true;
    setLowAutoOff(false);
    return false;
  }
  function lowNow() {
    try {
      if (!nightscoutConfigured() || !liveGlucose) return false;
      return glucoseSuggestion({ mgdl: liveGlucose.mgdl, at: liveGlucose.at, staleMs: LIVE_GLUCOSE_STALE_MS }) === "low";
    } catch (e) { return false; }
  }
  // Called where Treating a low goes from on to off by a person's choice.
  function lowTurnedOffByHand() { if (lowNow()) setLowAutoOff(true); }
  function autoLowOn() {
    if (autoLowOff()) return true;
    if (draft.noInsulinOn || lowSwitchedOffNow() || draft.correctionOn || draft.eatingOutOn || draft.extraOn || !lowNow()) return false;
    draft.noInsulinOn = true;
    draft.lowAuto = true;
    renderQuickUsual();
    recompute();
    saveDraftLocal();
    return true;
  }

  // 2.80.1: the other half. A Treating a low that switched on by itself is switched off again once the low is over (no
  // reading under 70 in the last 15 minutes), as long as no carbs have been added: before, it stayed on, was saved with the
  // draft and greeted every reopen hours later. Once carbs are in, it stays (fast carbs eaten at a low never get insulin). Turned
  // on by hand, it is never touched. Drafts saved before 2.80.1 have no flag: an empty one counts as switched on by itself.
  function autoLowOff() {
    if (!draft.noInsulinOn || draft.lowAuto === false || draft.items.length > 0 || lowNow()) return false;
    draft.noInsulinOn = false;
    draft.lowAuto = undefined;
    modeOpen = false;
    renderQuickUsual();
    recompute();
    saveDraftLocal();
    return true;
  }

  // 2.78.1: the mode buttons and their rows always show what the draft says. A path that replaces the draft (a late sign-in,
  // a cloud pull, "delete all") used to leave a button looking on while the draft had it off, so the Calculator could work
  // out an insulin dose under a lit "Treating a low". Called from recompute, so every redraw puts them back in step.
  function syncModeButtons() {
    const low = !!draft.noInsulinOn, out = !!draft.eatingOutOn, corr = !!draft.correctionOn;
    el("cc-no-insulin-toggle").classList.toggle("is-active", low);
    el("cc-no-insulin-note").hidden = !low;
    el("quick-carb-row").hidden = !low;
    el("cc-eating-out-toggle").classList.toggle("is-active", out);
    el("cc-eating-out-note").hidden = !out;
    el("cc-eating-out-row").hidden = !out;
    el("cc-food-section").hidden = out;
    correctionToggle.classList.toggle("is-active", corr);
    correctionRow.hidden = !corr;
  }

  // 2.104.0: "Not sure of the carbs". Shown once there is food (not for Eating Out, whose carbs aren't logged at all). It never
  // changes the dose: the meal is only marked, so the ratio and glucose statistics can leave it out (js/carb-guess.js).
  function renderGuessTick(carbs) {
    const row = el("cc-guess-row"), box = el("cc-guess-toggle");
    if (!row || !box) return;
    const show = !draft.eatingOutOn && carbs > 0;
    row.hidden = !show;
    const on = show && !!draft.carbsGuess;
    box.checked = on;
    row.classList.toggle("is-on", on);
    el("cc-guess-sub").textContent = on ? "A best guess: kept out of ratio stats" : "Log the carbs as a best guess";
  }
  bind("cc-guess-toggle", "change", e => {
    draft.carbsGuess = !!e.target.checked;
    recompute();
    saveDraftLocal();
  });

  function recompute() {
    syncModeButtons();
    try { renderLowHint(); } catch (e) { /* the reading isn't set up yet at the very start */ }
    // Eating Out: carbs aren't being tracked for this entry at all, so the carbs pill and the
    // ratio-based formula are both bypassed in favor of the insulin dose entered directly.
    const carbs = draft.eatingOutOn ? 0 : totalCarbs();
    const guessing = !draft.eatingOutOn && carbs > 0 && !!draft.carbsGuess;   // 2.104.0: carbs marked as a best guess
    carbsPill.textContent = draft.eatingOutOn ? "Carbs not logged" : `${guessing ? "\u2248" : ""}${round1(carbs)}g Carbs`;
    carbsPill.title = guessing ? "Carbs are a best guess" : "";
    carbsPill.hidden = !draft.eatingOutOn && !(carbs > 0);   // 2.64.5: nothing to say until there is food
    renderGuessTick(carbs);
    renderDayCarbs();
    renderDayKcal();

    const ratioEntry = activeRatioEntry();
    ratioValueLabel.textContent = ratioEntry ? `${ratioText(ratioEntry.ratio)}` : "—";
    { // 2.115.0: away from the first profile (London), the pill names the profile in use instead of "Ratio"
      const prof = activeProfile(state.settings), first = profileList(state.settings)[0];
      const away = prof && first && prof.id !== first.id;
      el("cc-ratio-word").textContent = away ? prof.name : "Ratio";
      ratioPill.classList.toggle("carbs-pill--away", !!away);
      ratioPill.setAttribute("aria-label", `${prof ? `Profile ${prof.name}, ` : ""}ratio ${ratioEntry ? ratioText(ratioEntry.ratio) : "not set"}. Change`);
    }

    // All the dose maths lives in planDose (js/calc.js); this screen only gathers what was typed and shows the result.
    const typedMeal = draft.eatingOutOn ? parseDecimalInput(el("cc-eating-out-dose").value) : NaN;
    const correctionMode = draft.correctionOn ? (draft.correctionManual ? "manual" : "auto") : "off";
    showDoseEntryProblem("cc-eating-out-dose", "cc-eating-out-error", draft.eatingOutOn);
    showDoseEntryProblem("cc-correction-manual-input", "cc-correction-manual-error", draft.correctionOn && draft.correctionManual);
    { // the Adjust box takes a sign ("-0.5" from the − button), so it has its own check rather than showDoseEntryProblem
      const t = el("cc-extra-dose").value.trim();
      const bad = !!draft.extraOn && t !== "" && !/^[-\u2212+]?[.,]?$/.test(t) && !/^[-\u2212+]?0*([.,]0*)?$/.test(t) && cleanExtraUnits(t) === 0;
      el("cc-extra-error").hidden = !bad; el("cc-extra-dose").setAttribute("aria-invalid", bad ? "true" : "false");
    }
    const extraUnits = draft.extraOn && !draft.noInsulinOn && !draft.eatingOutOn ? cleanExtraUnits(el("cc-extra-dose").value) : 0;
    const plan = planDose({
      carbs, ratio: ratioEntry ? ratioEntry.ratio : 0,
      mealUnits: draft.eatingOutOn ? (!isNaN(typedMeal) && typedMeal > 0 ? typedMeal : 0) : null,
      correction: correctionMode, glucose: glucoseInput.value, glucoseUnit: draft.glucoseUnit,
      correctionUnits: parseDecimalInput(el("cc-correction-manual-input").value) * (draft.correctionSign === -1 ? -1 : 1),   // typed as a size; Add or Subtract gives it its sign
      iob: correctionMode === "auto" && state.settings.iobAwareCorrection ? calcActiveInsulinAndCarbs().iob : 0,
      noInsulin: draft.noInsulinOn, extraUnits, settings: state.settings
    });
    const { mealPart, correctionPart, iobSubtracted } = plan;
    const rawCorrectionPart = plan.rawCorrection;
    // Show the working, so a correction can be checked at a glance against the Settings it came from.
    const workingEl = el("cc-correction-working");
    if (workingEl) {
      const bgNow = parseDecimalInput(glucoseInput.value);
      if (draft.correctionOn && !draft.correctionManual && !isNaN(bgNow) && bgNow > 0 && state.settings.isf > 0) {
        const inUnit = convertGlucose(bgNow, draft.glucoseUnit, state.settings.units);
        const uLabel = unitLabel(state.settings.units);
        workingEl.textContent = rawCorrectionPart > 0
          ? `(${round1(inUnit)} \u2212 ${state.settings.target} ${uLabel} target) \u00f7 ${state.settings.isf} ${uLabel} per unit = ${round1(rawCorrectionPart)}u${round1(rawCorrectionPart) === roundDose(correctionPart) ? "" : `, rounded to ${roundDose(correctionPart)}u`}`
          : rawCorrectionPart < 0
            ? `Low: (${round1(inUnit)} \u2212 ${state.settings.target} ${uLabel} target) \u00f7 ${state.settings.isf} ${uLabel} per unit = ${round1(rawCorrectionPart)}u, so ${Math.abs(plan.correctionDose)}u is taken off the meal dose${plan.reductionLimited ? " (all of it: a dose can't go below zero)" : ""}`
            : inUnit < state.settings.target
              ? `${round1(inUnit)} ${uLabel} is below your ${state.settings.target} ${uLabel} target, so no correction. Turn on "Lower the dose when glucose is below target" in Settings > Dosing to take insulin off the meal instead`
              : `${round1(inUnit)} ${uLabel} is at or below your ${state.settings.target} ${uLabel} target, so no correction`;
        workingEl.hidden = false;
      } else workingEl.hidden = true;
    }
    const iobNote = el("cc-iob-adjust-note");
    if (iobSubtracted > 0.05) {
      iobNote.textContent = `Correction: ${round1(rawCorrectionPart)}u − ${round1(iobSubtracted)}u IOB = ${round1(correctionPart)}u`;
      iobNote.hidden = false;
    } else {
      iobNote.hidden = true;
    }

    // The cap reduces the parts that get saved, not just the number shown, and a typed dose is never altered (see planDose).
    const { mealDose: loggedMealDose, correctionDose: loggedCorrectionDose, finalDose } = plan;
    doseNumber.textContent = finalDose.toFixed(1);
    // When a correction is part of the dose, show the two parts that make it up, so the sum can be checked at a glance.
    const breakdownEl = el("cc-dose-breakdown");
    // 2.67.0: an extra is shown as its own part ("Meal 3 u + correction 1 u + extra 0.5 u"), never hidden inside the others.
    const breakdown = doseBreakdownText({ mealDose: loggedMealDose, correctionDose: loggedCorrectionDose, extraDose: plan.extraDose, extraInMeal: plan.extraInMeal, noInsulin: draft.noInsulinOn });
    breakdownEl.hidden = !breakdown;
    if (breakdown) breakdownEl.textContent = breakdown;
    // Keep the Add / Subtract switch showing what the draft says (a reset or a restored draft changes it from elsewhere).
    el("cc-correction-sign").querySelectorAll(".correction-sign__btn").forEach(b => {
      const on = (draft.correctionSign === -1) === (b.dataset.sign === "-1");
      b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    // A quiet second opinion against your own recent doses; it never blocks and costs nothing until the dose changes.
    const nudgeEl = el("cc-dose-nudge");
    const sane = (!draft.noInsulinOn && finalDose >= 1) ? doseSanity(getSanityPool(), { carbs, mealDose: loggedMealDose, finalDose }) : null;
    nudgeEl.hidden = !sane; if (sane) nudgeEl.textContent = sane.text;
    const capNote = el("cc-cap-note");
    const showCapNote = !draft.noInsulinOn && (plan.capped || plan.overMax);
    capNote.hidden = !showCapNote;
    if (showCapNote) {
      capNote.textContent = plan.capped
        ? (plan.extraDose !== 0
          ? `The calculated part was capped at your ${state.settings.maxDose} u maximum, then you ${plan.extraDose > 0 ? `added ${plan.extraDose} u` : `took ${-plan.extraDose} u off`}: ${finalDose} u.${plan.extraDose > 0 ? " Check it is right." : ""}`
          : `Capped at your ${state.settings.maxDose} u maximum. The calculation came to ${plan.requested} u.`)
        : `${finalDose} u is above your ${state.settings.maxDose} u maximum dose. You typed it, so it hasn't been changed. Check it is right.`;
    }

    const hasSomethingToLog = plan.hasDose;
    logBtn.disabled = !hasSomethingToLog;
    // 2.64.5: the button says what it will log (the same figure as the big number), and the empty card says what to do.
    const emptyDraft = draft.items.length === 0 && !draft.correctionOn && !draft.noInsulinOn && !draft.eatingOutOn && !(plan.extraDose > 0);
    // − / + beside the number (2.68.0): there whenever there is a dose to change; − rests at 0 u.
    const adjustBox = el("cc-dose-adjust");
    adjustBox.hidden = draft.noInsulinOn || draft.eatingOutOn || (emptyDraft && !draft.extraOn);
    el("cc-dose-minus").disabled = !(finalDose > 0);
    const stepTxt = `${adjustStep()} u`;
    el("cc-dose-minus").setAttribute("aria-label", `Take ${stepTxt} off`); el("cc-dose-plus").setAttribute("aria-label", `Add ${stepTxt}`);
    logBtn.textContent = logButtonLabel({ hasDose: hasSomethingToLog, empty: emptyDraft, noInsulinOn: draft.noInsulinOn, eatingOutOn: draft.eatingOutOn, finalDose, carbs });
    doseNumber.closest(".dose-card").classList.toggle("is-empty", emptyDraft);
    el("cc-dose-hint").hidden = !emptyDraft;
    renderModeChip();
    fitDoseAdjust();   // after the chip's words are set: they change how much room is left
    // When Log is off, say why, in words, so a greyed-out button is never a mystery.
    const whyEl = el("cc-log-why");
    let why = "";
    if (!hasSomethingToLog) {
      if (draft.correctionOn && draft.correctionManual) {
        const raw = el("cc-correction-manual-input").value.trim();
        if (raw === "") why = "Type the correction dose in the box above.";
        else if (isNaN(parseDecimalInput(raw))) why = "";
        else why = `The dose read as ${raw}, and 0 units has nothing to log.`;
      } else if (draft.correctionOn && glucoseInput.value.trim() !== "") {
        why = `No correction is needed at ${glucoseInput.value.trim()} ${unitLabel(draft.glucoseUnit || state.settings.units)}, so there is nothing to log. Use "Enter dose manually" to give a dose anyway.`;
      }
    }
    whyEl.textContent = why; whyEl.hidden = !why;
    logBtn.classList.toggle("btn--pulse", hasSomethingToLog);
    // Clear All is the one way to start over (the dose card's bin went in 2.44.3), so it shows whenever there is anything to
    // clear, not only when there is a dose: food with no insulin, a switched-on Correction or a typed glucose count too.
    const hasAnythingToClear = draft.items.length > 0 || draft.correctionOn || draft.noInsulinOn || draft.eatingOutOn || !!draft.extraOn || glucoseInput.value.trim() !== "";
    clearAllBtn.hidden = !(hasSomethingToLog || hasAnythingToClear);
    // 2.122.0 (Apple HIG: show controls when they can act): with nothing in the meal the greyed Log bar slides away instead
    // of sitting there disabled; it comes back as soon as there is something to log or clear, or a reason to show.
    el("cc-sticky-log-bar").classList.toggle("is-idle", !hasSomethingToLog && !hasAnythingToClear && !why);

    const glIndicator = el("cc-gl-indicator");
    const giInfo = compoundGiInfo(draft.items);
    if (giInfo) {
      const band = giInfo.value >= 70 ? "high" : giInfo.value >= 56 ? "medium" : "low";
      glIndicator.textContent = `GI ${giInfo.value}${giInfo.partial ? "*" : ""}`;
      glIndicator.className = `gl-indicator gl-indicator--${band}`;
      glIndicator.title = giInfo.partial ? "Compound GI, carb-weighted across this meal's items — not all items have a GI value, so this is a partial estimate" : "Compound GI for this meal, weighted by each item's carb contribution";
      glIndicator.hidden = false;
    } else {
      glIndicator.hidden = true;
    }

    draft._computed = { carbs, mealDose: loggedMealDose, correctionDose: loggedCorrectionDose, extraDose: plan.extraDose, finalDose, ratioEntry, requested: plan.requested, capped: plan.capped };
    if (draft.eatingOutOn) renderDayKcal();   // 2.65.0: the eating-out estimate needs this dose (the bar was drawn before it was known)
  }

  // The history boiled down once and reused until it changes (length or newest/oldest entry), so keystrokes never rescan it.
  let sanityCache = { key: "", pool: [] };
  function getSanityPool() {
    const h = state.history, key = `${h.length}|${h[0] && h[0].id}|${h[h.length - 1] && h[h.length - 1].id}|${new Date().toDateString()}`;
    if (sanityCache.key !== key) sanityCache = { key, pool: sanityPool(h, Date.now()) };
    return sanityCache.pool;
  }

  // Manual correction mode: lets a dose be entered directly, skipping the glucose/ISF formula
  // for cases where the automatic calculation isn't what's wanted right now (illness, exercise,
  // a clinician's instruction for the day, etc.). Starts fresh in automatic mode every time
  // correction is turned on for a new meal -- deliberately not sticky across meals, since a
  // silent manual override carrying into an unrelated future dose would be an easy way to end
  // up giving an unintended dose.
  function setCorrectionManualMode(manual) {
    draft.correctionManual = manual;
    el("cc-correction-auto-wrap").hidden = manual;
    el("cc-correction-manual-wrap").hidden = !manual;
    if (manual) { el("cc-correction-manual-input").focus(); }
    else { if (!draft.glucoseUnit) draft.glucoseUnit = state.settings.units; glucoseUnitLabel.textContent = unitLabel(draft.glucoseUnit); glucoseInput.focus(); }
    recompute();
    saveDraftLocal();
  }
  bind("cc-correction-manual-link", "click", () => setCorrectionManualMode(true));
  bind("cc-correction-auto-link", "click", () => setCorrectionManualMode(false));
  bind("cc-correction-manual-input", "input", () => { recompute(); saveDraftLocal(); });
  el("cc-correction-sign").addEventListener("click", e => {
    const b = e.target.closest(".correction-sign__btn");
    if (!b) return;
    draft.correctionSign = b.dataset.sign === "-1" ? -1 : 1;
    recompute(); saveDraftLocal();
  });

  correctionToggle.addEventListener("click", () => {
    draft.correctionOn = !draft.correctionOn;
    correctionToggle.classList.toggle("is-active", draft.correctionOn);
    correctionRow.hidden = !draft.correctionOn;
    draft.correctionManual = false;
    draft.correctionSign = 1;   // a subtraction never carries over into the next correction
    el("cc-correction-auto-wrap").hidden = false;
    el("cc-correction-manual-wrap").hidden = true;
    el("cc-correction-manual-input").value = "";
    el("cc-fetch-glucose").hidden = !(draft.correctionOn && nightscoutConfigured());
    el("cc-fetch-glucose-status").hidden = true;
    if (draft.correctionOn && draft.noInsulinOn) {
      lowTurnedOffByHand();
      draft.noInsulinOn = false;
      el("cc-no-insulin-toggle").classList.remove("is-active");
      el("cc-no-insulin-note").hidden = true;
      el("quick-carb-row").hidden = true;
    }
    if (!draft.glucoseUnit) draft.glucoseUnit = state.settings.units;
    glucoseUnitLabel.textContent = unitLabel(draft.glucoseUnit);
    if (draft.correctionOn) glucoseInput.focus();
    recompute();
    saveDraftLocal();
  });

  bind("cc-no-insulin-toggle", "click", () => {
    draft.noInsulinOn = !draft.noInsulinOn;
    draft.lowAuto = false;   // chosen by hand: autoLowOff leaves it alone
    if (!draft.noInsulinOn) lowTurnedOffByHand();
    el("cc-no-insulin-toggle").classList.toggle("is-active", draft.noInsulinOn);
    el("cc-no-insulin-note").hidden = !draft.noInsulinOn;
    el("quick-carb-row").hidden = !draft.noInsulinOn;
    renderQuickUsual();
    if (draft.noInsulinOn && draft.correctionOn) {
      draft.correctionOn = false;
      correctionToggle.classList.remove("is-active");
      correctionRow.hidden = true;
    }
    if (draft.noInsulinOn && draft.eatingOutOn) setEatingOutMode(false);
    if (draft.noInsulinOn && draft.extraOn) setExtraMode(false);
    recompute();
    saveDraftLocal();
  });

  // Eating Out: the opposite of Treating a Low -- insulin is known exactly (already decided or
  // already taken) but carbs aren't worth estimating precisely, so skip food entry entirely and
  // log just the insulin dose. Mutually exclusive with Treating a Low (can't simultaneously be
  // "no insulin" and "insulin only"); independent of Correction, which can still stack on top.
  function setEatingOutMode(on) {
    draft.eatingOutOn = on;
    el("cc-eating-out-toggle").classList.toggle("is-active", on);
    el("cc-eating-out-note").hidden = !on;
    el("cc-eating-out-row").hidden = !on;
    el("cc-food-section").hidden = on;
    if (on) el("cc-eating-out-dose").focus();
  }
  bind("cc-eating-out-toggle", "click", () => {
    setEatingOutMode(!draft.eatingOutOn);
    if (draft.eatingOutOn && draft.noInsulinOn) {
      lowTurnedOffByHand();
      draft.noInsulinOn = false;
      el("cc-no-insulin-toggle").classList.remove("is-active");
      el("cc-no-insulin-note").hidden = true;
      el("quick-carb-row").hidden = true;
    }
    if (draft.eatingOutOn && draft.extraOn) setExtraMode(false);   // the eating-out dose is typed whole: add to it there
    recompute();
    saveDraftLocal();
  });

  // Extra (2.67.0): units Francesco chooses to add on top of what the Calculator worked out (fat, protein, a hunch). It goes
  // through planDose like everything else; it never changes the calculated part, and it is off again for every new meal.
  function setExtraMode(on) {
    draft.extraOn = !!on;
    el("cc-extra-toggle").classList.toggle("is-active", !!on);
    el("cc-extra-toggle").setAttribute("aria-pressed", on ? "true" : "false");
    if (!on) { el("cc-extra-row").hidden = true; el("cc-extra-dose").value = ""; }
  }
  // Puts the − / + on their own line under the number when they wouldn't fit between it and the chips (long dose, narrow phone).
  function fitDoseAdjust() {
    const row = document.querySelector(".dose-card__value-row"), box = el("cc-dose-adjust");
    if (!row || !box) return;
    if (box.hidden) { row.classList.remove("is-adjust-below"); return; }
    const value = row.querySelector(".dose-card__value"), pills = row.querySelector(".dose-card__pills");
    const gap = parseFloat(getComputedStyle(row).columnGap) || 8;
    const btns = [...box.children].reduce((w, b) => w + b.offsetWidth, 0) + (parseFloat(getComputedStyle(box).columnGap) || 0);
    const need = value.scrollWidth + btns + pills.offsetWidth + 2 * gap;
    row.classList.toggle("is-adjust-below", need > row.clientWidth);
  }
  window.addEventListener("resize", () => { try { fitDoseAdjust(); } catch (e) { /* before start-up */ } });
  // 2.83.5: the choice was made only on a redraw or a window resize, so a moment when the card was narrower (coming back from
  // the background, fonts still loading) left − / + stuck under the number (his 16 Nov 10:51 screenshot). Any change in the size
  // of the row, the number or the chips now checks again; once settled it does nothing.
  try {
    let fitQueued = false;
    const refit = () => { if (fitQueued) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; try { fitDoseAdjust(); } catch (e) { /* not ready */ } }); };
    const ro = new ResizeObserver(refit);
    const vr = document.querySelector(".dose-card__value-row");
    if (vr) { ro.observe(vr); [".dose-card__value", ".dose-card__pills"].forEach(sel => { const n = vr.querySelector(sel); if (n) ro.observe(n); }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit, () => {});
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refit(); });
  } catch (e) { /* no ResizeObserver: the resize and redraw checks above still run */ }
  function adjustStep() { return Math.min(0.5, Number(state.settings.rounding) > 0 ? Number(state.settings.rounding) : 0.5); }
  bind("cc-extra-toggle", "click", () => {
    setExtraMode(!draft.extraOn);
    modeOpen = true;   // the button lives in the open row; its box shows under it
    if (draft.extraOn && draft.noInsulinOn) {
      draft.noInsulinOn = false;
      el("cc-no-insulin-toggle").classList.remove("is-active");
      el("cc-no-insulin-note").hidden = true;
      el("quick-carb-row").hidden = true;
    }
    if (draft.extraOn && draft.eatingOutOn) setEatingOutMode(false);
    recompute();   // shows the row (renderModeChip) before the box can take focus
    if (draft.extraOn) el("cc-extra-dose").focus();
    saveDraftLocal();
  });
  bind("cc-extra-dose", "input", () => { recompute(); saveDraftLocal(); });
  // − / + (in the Adjust row and, since 2.68.0, beside the dose number) step by the rounding step in Settings (0.5 u at most).
  // Signed: below 0 takes insulin off, but never more than the dose there is (planDose limits it; the box follows).
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-extra-step]");
    if (!b || !b.closest(".dose-card")) return;
    const now = draft.extraOn ? cleanExtraUnits(el("cc-extra-dose").value) : 0;
    const next = Math.round(Math.max(-EXTRA_MAX_UNITS, Math.min(EXTRA_MAX_UNITS, now + Number(b.dataset.extraStep) * adjustStep())) * 100) / 100;
    if (!draft.extraOn && next !== 0) setExtraMode(true);
    el("cc-extra-dose").value = next !== 0 ? String(next) : "";
    recompute();
    const applied = draft._computed ? draft._computed.extraDose : 0;
    if (next < 0 && applied !== next) { el("cc-extra-dose").value = applied !== 0 ? String(applied) : ""; recompute(); }
    if (cleanExtraUnits(el("cc-extra-dose").value) === 0) { setExtraMode(false); recompute(); }
    saveDraftLocal();
  });
  bind("cc-eating-out-dose", "input", () => { recompute(); saveDraftLocal(); });
  bind("cc-eating-out-kcal", "input", () => { renderDayKcal(); saveDraftLocal(); });
  /** Calories typed for the eating-out meal being built (whole kcal, 1–10,000), or null when empty or unreadable. */
  // Whole calories: "1,100" / "1.100" / "1 100" are thousands (a decimal comma makes no sense for kcal); else as typed.
  function parseKcalInput(raw) {
    const t = String(raw == null ? "" : raw).trim().replace(/\s+/g, "");
    if (/^\d{1,3}([,.]\d{3})+$/.test(t)) return Number(t.replace(/[,.]/g, ""));
    return parseDecimalInput(t);
  }
  function eatingOutTypedKcal() {
    const v = parseKcalInput(el("cc-eating-out-kcal").value);
    return Number.isFinite(v) && v > 0 && v <= 10000 ? Math.round(v) : null;
  }
  glucoseInput.addEventListener("input", e => {
    if (!glucoseInput.value.trim()) glucoseEnteredAt = 0;
    else if (e.isTrusted || !glucoseEnteredAt) glucoseEnteredAt = Date.now();   // typed; a fetched reading sets its own time (applyFetchedGlucoseEntries)
    recompute(); saveDraftLocal();
  });
  // A glucose in the box older than 30 minutes (or of unknown age: a draft saved before 2.83.2) is cleared, with a note.
  function expireOldGlucose(now = Date.now()) {
    if (!glucoseInput.value.trim()) return false;
    if (glucoseEnteredAt && now - glucoseEnteredAt <= GLUCOSE_MAX_AGE_MS && glucoseEnteredAt <= now + 60000) return false;
    const when = glucoseEnteredAt ? new Date(glucoseEnteredAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : null;
    glucoseInput.value = "";
    glucoseEnteredAt = 0;
    const statusEl = el("cc-fetch-glucose-status");
    if (statusEl) {
      statusEl.className = "correction-row__fetch-status correction-row__fetch-status--error";
      statusEl.textContent = `The glucose ${when ? `from ${when} ` : "typed earlier "}was cleared: it was more than 30 minutes old. Fetch or type the current one.`;
      statusEl.hidden = false;
    }
    recompute(); saveDraftLocal();
    return true;
  }
  glucoseUnitLabel.addEventListener("click", () => {
    const newUnit = draft.glucoseUnit === "mmol" ? "mgdl" : "mmol";
    const current = parseDecimalInput(glucoseInput.value);
    if (!isNaN(current)) {
      const converted = convertGlucose(current, draft.glucoseUnit, newUnit);
      glucoseInput.value = newUnit === "mmol" ? round1(converted) : Math.round(converted);
    }
    draft.glucoseUnit = newUnit;
    glucoseUnitLabel.textContent = unitLabel(newUnit);
    recompute();
    saveDraftLocal();
  });

  function renderRatioPicker() {
    // Only today's ranges: one limited to other days of the week (a Sunday-only range on a Monday) is left out to keep the
    // list short. A range picked by hand stays listed so it can still be seen and changed.
    const today = new Date().getDay();
    const rows = [
      ...state.settings.timeRatios.filter(r => { const d = bracketDays(r); return !d.length || d.includes(today) || r.id === draft.manualRatioId; }).map(r => ({ ...r, kind: "time" })),
      ...state.settings.activityRatios.map(r => ({ ...r, kind: "activity" }))
    ];
    const profs = profileList(state.settings);   // 2.115.0: the dosing profiles first, to switch where you are
    ratioPicker.innerHTML = (profs.length ? `<div class="ratio-picker__profiles"><span class="ratio-picker__profiles-label">Profile</span><div class="segmented segmented--sub" role="group" aria-label="Dosing profile">${profs.map(p => `<button type="button" class="segmented__btn${p.active ? " is-active" : ""}" aria-pressed="${p.active}" data-profile-switch="${escapeAttr(p.id)}">${escapeHtml(p.name)}</button>`).join("")}</div></div>` : "") + rows.map(r => `
      <button class="ratio-picker__item" data-id="${escapeAttr(r.id)}" type="button">
        <span class="ratio-picker__name"><span class="ratio-picker__dot" style="background:${escapeAttr(r.color)}"></span><span class="ratio-picker__label">${escapeHtml(r.name)}</span>${r.kind === "time" ? (() => { const meta = daysLabel(r) ? `${daysLabel(r)}, ${r.start}–${r.end}` : `${r.start}–${r.end}`; return `<span class="ratio-picker__meta" title="${escapeAttr(meta)}">${escapeHtml(meta)}</span>`; })() : ""}</span>
        <span class="ratio-picker__value">${ratioText(r.ratio)}</span>
      </button>
    `).join("") + `
      <button class="ratio-picker__item" data-id="__auto__" type="button">
        <span class="ratio-picker__name">Use automatic (time-of-day)</span>
        <span class="ratio-picker__value"></span>
      </button>
    `;
  }

  ratioPill.addEventListener("click", e => {
    e.stopPropagation();
    if (ratioPicker.hidden) { renderRatioPicker(); ratioPicker.hidden = false; }
    else ratioPicker.hidden = true;
  });
  ratioPicker.addEventListener("click", e => {
    e.stopPropagation();
    const pb = e.target.closest("[data-profile-switch]");
    if (pb) { ratioPicker.hidden = true; askSwitchProfile(pb.dataset.profileSwitch); return; }
    const btn = e.target.closest(".ratio-picker__item");
    if (!btn) return;
    draft.manualRatioId = btn.dataset.id === "__auto__" ? null : btn.dataset.id;
    ratioPicker.hidden = true;
    recompute();
    refreshFoodOrderForSlot();
    saveDraftLocal();
  });
  document.addEventListener("click", () => { ratioPicker.hidden = true; });
  document.addEventListener("keydown", e => { if (e.key === "Escape") ratioPicker.hidden = true; });

  // Persist the in-progress (not-yet-logged) meal to localStorage as it's built,
  // so it survives the browser/app reloading the page after being backgrounded —
  // which mobile browsers commonly do under memory pressure when you switch apps.
  const DRAFT_KEY = "insulinBuddy.draft";
  function saveDraftLocal() {
    try {
      store.setItem(DRAFT_KEY, JSON.stringify({
        items: draft.items,
        correctionOn: draft.correctionOn,
        correctionManual: draft.correctionManual,
        correctionManualValue: el("cc-correction-manual-input").value || "",
        correctionSign: draft.correctionSign === -1 ? -1 : 1,
        noInsulinOn: draft.noInsulinOn,
        lowAuto: draft.lowAuto,
        eatingOutOn: draft.eatingOutOn,
        eatingOutValue: el("cc-eating-out-dose").value || "",
        eatingOutKcalValue: el("cc-eating-out-kcal").value || "",
        extraOn: !!draft.extraOn,
        extraValue: el("cc-extra-dose").value || "",
        glucose: glucoseInput.value || "",
        glucoseUnit: draft.glucoseUnit,
        glucoseAt: glucoseEnteredAt || null,
        manualRatioId: draft.manualRatioId,
        carbsGuess: !!draft.carbsGuess
      }));
    } catch (e) { /* storage unavailable — non-fatal, draft just won't survive a reload */ }
  }
  function loadDraftLocal() {
    try {
      const raw = store.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function clearDraftLocal() { store.removeItem(DRAFT_KEY); }

  function restoreDraftIfAny() {
    const saved = loadDraftLocal();
    // Eating Out drafts have no items at all (that's the point), so they'd never pass an
    // items-only guard here -- the eatingOutOn flag is itself evidence of a real in-progress
    // entry worth restoring (a typed insulin dose), same as a non-empty item list is otherwise.
    // A correction typed with no foods at all (a manual dose, or a glucose reading) is just as real an in-progress entry as an
    // Eating Out dose, and was being thrown away on reload because it has no items.
    const hasTypedCorrection = !!saved && !!saved.correctionOn && !!(saved.correctionManualValue || saved.glucose);
    const hasTypedExtra = !!saved && !!saved.extraOn && !!saved.extraValue;
    // 2.78.1: Treating a low switched on before any carbs are added (the chip's one tap, 2.77.0) is a real in-progress entry
    // too. Dropping it here, while its button still looked on, let 15 g of fast carbs be offered with an insulin dose.
    const hasLowOn = !!saved && !!saved.noInsulinOn;
    if (!saved || (!Array.isArray(saved.items) || saved.items.length === 0) && !saved.eatingOutOn && !hasTypedCorrection && !hasTypedExtra && !hasLowOn) return;
    draft.items = saved.items || [];
    draft.manualRatioId = saved.manualRatioId || null;
    draft.carbsGuess = !!saved.carbsGuess;
    draft.glucoseUnit = saved.glucoseUnit || state.settings.units;
    if (saved.glucose) { glucoseInput.value = saved.glucose; glucoseEnteredAt = Number(saved.glucoseAt) || 0; }
    if (saved.correctionOn) {
      draft.correctionOn = true;
      correctionToggle.classList.add("is-active");
      correctionRow.hidden = false;
      glucoseUnitLabel.textContent = unitLabel(draft.glucoseUnit);
      if (saved.correctionManual) {
        draft.correctionManual = true;
        el("cc-correction-auto-wrap").hidden = true;
        el("cc-correction-manual-wrap").hidden = false;
        if (saved.correctionManualValue) el("cc-correction-manual-input").value = saved.correctionManualValue;
        draft.correctionSign = saved.correctionSign === -1 ? -1 : 1;
      }
    }
    if (saved.noInsulinOn) {
      draft.noInsulinOn = true;
      draft.lowAuto = typeof saved.lowAuto === "boolean" ? saved.lowAuto : undefined;
      el("cc-no-insulin-toggle").classList.add("is-active");
      el("cc-no-insulin-note").hidden = false;
      el("quick-carb-row").hidden = false;
    }
    if (saved.eatingOutOn) {
      draft.eatingOutOn = true;
      el("cc-eating-out-toggle").classList.add("is-active");
      el("cc-eating-out-note").hidden = false;
      el("cc-eating-out-row").hidden = false;
      el("cc-food-section").hidden = true;
      if (saved.eatingOutValue) el("cc-eating-out-dose").value = saved.eatingOutValue;
      if (saved.eatingOutKcalValue) el("cc-eating-out-kcal").value = saved.eatingOutKcalValue;
    }
    if (saved.extraOn && !saved.noInsulinOn && !saved.eatingOutOn) {
      setExtraMode(true);
      if (saved.extraValue) el("cc-extra-dose").value = saved.extraValue;
    }
    renderMealItems();
    if (!expireOldGlucose()) recompute();
    refreshFoodOrderForSlot();   // a range picked by hand before the app closed orders the list again
  }

  // Belt-and-suspenders for iOS: per-action saves above should already cover
  // this, but mobile Safari/home-screen web apps can discard the page the
  // moment it's backgrounded, so we also save right at the actual signals
  // for "about to be hidden or unloaded" — and re-check on the way back in,
  // in case the page was resumed from the back/forward cache rather than
  // re-run from scratch (which would otherwise skip the normal boot restore).
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveDraftLocal();
  });
  window.addEventListener("pagehide", () => { saveDraftLocal(); });
  window.addEventListener("pageshow", e => { if (e.persisted) restoreDraftIfAny(); });

  function resetDraft() {
    draft = { items: [], correctionOn: false, correctionManual: false, noInsulinOn: false, eatingOutOn: false, glucose: "", glucoseUnit: null, manualRatioId: null };
    searchInput.value = ""; searchClearBtn.hidden = true; gramsInput.value = ""; gramsInput.disabled = false;
    glucoseInput.value = ""; glucoseEnteredAt = 0;
    correctionToggle.classList.remove("is-active");
    correctionRow.hidden = true;
    el("cc-no-insulin-toggle").classList.remove("is-active");
    el("cc-no-insulin-note").hidden = true;
    el("quick-carb-row").hidden = true;
    el("cc-eating-out-toggle").classList.remove("is-active");
    el("cc-eating-out-note").hidden = true;
    el("cc-eating-out-row").hidden = true;
    el("cc-eating-out-dose").value = ""; el("cc-eating-out-kcal").value = "";
    el("cc-food-section").hidden = false;
    setExtraMode(false);
    ratioPicker.hidden = true;
    selectedPickId = null;
    modeOpen = false;
    clearDraftLocal();
    renderFoodPickList();
    renderMealItems();
    recompute();
    autoLowOn();   // still low after logging or Clear All: the next entry starts as Treating a low too
  }
  clearAllBtn.addEventListener("click", resetDraft);

  // Meal type is detected automatically from time of day — no prompt needed
  logBtn.addEventListener("click", () => {
    const hasCorrection = draft._computed && draft._computed.correctionDose > 0;
    const hasEatingOutDose = draft.eatingOutOn && draft._computed && draft._computed.mealDose > 0;
    const hasExtra = draft._computed && draft._computed.extraDose > 0;   // only an addition can be the whole dose
    if (totalCarbs() <= 0 && !hasCorrection && !hasEatingOutDose && !hasExtra) return;
    logMeal(totalCarbs() > 0 || hasEatingOutDose ? autoMealType(new Date()) : "correction");
  });

  // ---- Bottom-sheet helpers: lock background scroll on mobile while a sheet is open ----
  let openSheetCount = 0;
  // On iPhone the on-screen keyboard does NOT shrink the page: the layout stays full-height and the keyboard just
  // sits on top of its bottom edge. A sheet anchored to the bottom of the page therefore ends up underneath it,
  // with the field being typed into half hidden. The "visual viewport" is the part you can actually see, so while
  // any sheet is open its position and height are mirrored into CSS variables (--vv-top / --vv-height) that the
  // sheet's backdrop uses to sit exactly in the visible area, above the keyboard; `kb-open` is set while the
  // keyboard is up so the sheet can drop its non-essential parts. The field being typed into is scrolled into view.
  let stopTrackingViewport = null;
  function trackVisualViewport() {
    const vv = window.visualViewport;
    if (!vv) return null;                                   // an older browser: sheets just behave as they always did
    const root = document.documentElement;
    const clear = () => { root.style.removeProperty("--vv-top"); root.style.removeProperty("--vv-height"); root.classList.remove("kb-open"); };
    const sync = () => {
      if (vv.scale > 1.01) { clear(); return; }             // pinch-zoomed: the visible area says nothing about a keyboard
      root.style.setProperty("--vv-top", vv.offsetTop + "px");
      root.style.setProperty("--vv-height", vv.height + "px");
      root.classList.toggle("kb-open", window.innerHeight - vv.height > 120);
    };
    const onFocusIn = e => {
      const t = e.target;
      if (!t || !t.closest || !t.closest(".sheet") || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      // After the keyboard has finished sliding up, centre the field in the SHEET. scrollIntoView would also be
      // free to scroll the page behind it, which is exactly what must not move.
      const sheet = t.closest(".sheet");
      setTimeout(() => {
        const sr = sheet.getBoundingClientRect(), tr = t.getBoundingClientRect();
        const delta = (tr.top + tr.height / 2) - (sr.top + sr.height / 2);
        try { sheet.scrollBy({ top: delta, behavior: "smooth" }); } catch { sheet.scrollTop += delta; }
      }, 350);
    };
    vv.addEventListener("resize", sync); vv.addEventListener("scroll", sync);
    document.addEventListener("focusin", onFocusIn);
    sync();
    return () => { vv.removeEventListener("resize", sync); vv.removeEventListener("scroll", sync); document.removeEventListener("focusin", onFocusIn); clear(); };
  }
  // While a sheet is open the page behind must not move. `overflow: hidden` on the body alone isn't enough on iPhone
  // Safari (the page can still be dragged, and the keyboard can nudge it), so the body is instead pinned in place with
  // position: fixed -- shifted up by however far the page was scrolled so nothing visibly jumps -- and the scroll
  // position is put back exactly on close. Touches on the dimmed area outside the sheet are swallowed.
  let lockedScrollY = 0, pagePinned = false;
  function openSheet(backdrop) {
    document.body.appendChild(backdrop);
    openSheetCount++;
    if (openSheetCount === 1) {
      lockedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      document.body.style.top = `-${lockedScrollY}px`;
      document.body.classList.add("sheet-open");
      pagePinned = true;
      if (!stopTrackingViewport) stopTrackingViewport = trackVisualViewport();
    }
    guardSheetTouch(backdrop, ".sheet");
  }
  // Stops the page behind from moving or rubber-banding while a sheet is open. Touches outside the sheet are swallowed;
  // inside it, a drag is only allowed to scroll the sheet when the sheet has somewhere to scroll. A short sheet (like
  // Log basal) has nothing to scroll, and without this iPhone Safari bounced the whole page and let the background
  // drift behind it; at the very top or bottom of a long sheet the same overscroll is cancelled rather than chained.
  function guardSheetTouch(backdrop, sheetSelector) {
    let startY = 0;
    backdrop.addEventListener("touchstart", e => { startY = e.touches[0].clientY; }, { passive: true });
    backdrop.addEventListener("touchmove", e => {
      const sheet = e.target.closest(sheetSelector);
      if (!sheet) { e.preventDefault(); return; }
      if (e.target.closest('input[type="range"]')) return;
      // the nearest scrollable ancestor of the touch (inside the sheet) decides
      let node = e.target, scroller = null;
      while (node && node !== backdrop) {
        if (node.nodeType === 1 && node.scrollHeight > node.clientHeight + 1) {
          const oy = getComputedStyle(node).overflowY;
          if (oy === "auto" || oy === "scroll") { scroller = node; break; }
        }
        node = node.parentNode;
      }
      if (!scroller) { e.preventDefault(); return; }
      const dy = e.touches[0].clientY - startY;
      const atTop = scroller.scrollTop <= 0, atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
      if ((atTop && dy > 0) || (atBottom && dy < 0)) e.preventDefault();
    }, { passive: false });
  }
  // 2.82.2: Escape closes the sheet on top, for every sheet (several had no key of their own). It presses that sheet's own
  // Cancel or close button, so whatever the sheet does on Cancel (asking about unsaved changes, say) still happens. Sheets
  // that already handle Escape close first and are left alone; a dialog on top, or an Escape a field used (closing a
  // suggestion list), is left alone too.
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || e.defaultPrevented || document.querySelector(".dialog-backdrop")) return;
    const sheets = [...document.querySelectorAll(".sheet-backdrop")];
    const top = sheets[sheets.length - 1];
    if (!top) return;
    setTimeout(() => {
      if (!top.isConnected || document.querySelector(".dialog-backdrop")) return;
      const btn = top.querySelector('[id$="-cancel"]:not([hidden]):not(:disabled)') || top.querySelector('[id$="-close"]:not([hidden]):not(:disabled)');
      if (btn) btn.click();
    }, 0);
  });
  function closeSheet(backdrop) {
    if (!backdrop.isConnected) return;                      // already closed: don't count it twice
    backdrop.remove();
    openSheetCount = Math.max(0, openSheetCount - 1);
    if (openSheetCount === 0) {
      document.body.classList.remove("sheet-open");
      document.body.style.top = "";
      // Only put the page back if we were the ones who pinned it. Restoring a scroll position that was never
      // saved would fling the page to wherever it happened to be last time (usually the very top).
      if (pagePinned) { window.scrollTo(0, lockedScrollY); pagePinned = false; }
      if (stopTrackingViewport) { stopTrackingViewport(); stopTrackingViewport = null; }
    }
  }

  // Snapshot / restore of the half-built meal, so "log" and "replace" can be undone without losing what was typed.
  function snapshotDraft() { saveDraftLocal(); try { return store.getItem(DRAFT_KEY); } catch (e) { return null; } }
  function draftIsEmpty() { return !draft.items.length && !draft.correctionOn && !draft.eatingOutOn && !draft.noInsulinOn && !draft.extraOn; }
  function restoreDraftSnapshot(raw) {
    if (!raw || !draftIsEmpty()) return false;   // never mix a snapshot into something new the person has started since
    try { store.setItem(DRAFT_KEY, raw); } catch (e) { return false; }
    restoreDraftIfAny();
    showView("calculator");
    return true;
  }

  function logMeal(mealType) {
    recompute();   // never log from a stale calculation: work the dose out again from what is on screen right now
    const doseProblem = checkDoseConsistency({ ...draft._computed, shownText: doseNumber.textContent, noInsulin: draft.noInsulinOn });
    if (doseProblem) {
      diag.log("error", "dose", `Refused to log: ${doseProblem}`);
      dialogs.alert(`Nothing was logged. ${doseProblem} Please check the numbers and try again.`, { title: "Dose check failed" });
      return;
    }
    const ratioEntry = draft._computed.ratioEntry;
    const now = new Date();
    const periodEntry = currentTimeRatio(now);
    // Never save a glucose reading for a manual correction, even if one is still sitting in the
    // (now hidden) field from before switching modes -- it wasn't what the logged dose came from.
    const glucoseRaw = (draft.correctionOn && !draft.correctionManual) ? parseDecimalInput(glucoseInput.value) : NaN;
    const glucoseVal = !isNaN(glucoseRaw) ? round1(convertGlucose(glucoseRaw, draft.glucoseUnit || state.settings.units, state.settings.units)) : null;
    const entry = buildMealEntry({
      now, mealType, periodEntry, ratioEntry, items: draft.items, eatingOut: draft.eatingOutOn, noInsulin: draft.noInsulinOn,
      computed: draft._computed, glucoseVal, carbsEstimated: !!draft.carbsGuess,
      profile: (activeProfile(state.settings) || {}).name || null
    });
    const typedKcal = draft.eatingOutOn ? eatingOutTypedKcal() : null;   // 2.76.0: calories typed for an eating-out meal
    if (typedKcal != null) entry.knownKcal = typedKcal;
    state.history.unshift(entry);
    if (!draft.eatingOutOn) adjustUsage(state.library, state.recipes, draft.items, +1);
    saveState();
    syncEntryToNightscout(entry);
    sendToHealthShortcut(entry);
    setReminderFor(entry);
    const draftBefore = snapshotDraft();
    const usedItems = draft.eatingOutOn ? [] : draft.items.map(i => ({ refType: i.refType, refId: i.refId }));
    resetDraft();
    renderActivePanel();
    renderRecentMeals();
    renderPenNotice();
    const units = Math.round(((entry.mealDose || 0) + (entry.correctionDose || 0)) * 100) / 100;
    showUndoToast(entry.noInsulin || units <= 0 ? "Logged" : `Logged ${units} u${penToastText("bolus")}${supplyToastText()}`, () => {
      const i = state.history.findIndex(h => h.id === entry.id);
      if (i < 0) return;
      state.history.splice(i, 1);
      adjustUsage(state.library, state.recipes, usedItems, -1);
      saveState();
      queueNsDelete(entry);
      try { const r = readReminder(); if (r && r.mealTs === entry.ts) { store.removeItem(REMINDER_KEY); platform.notifications.cancel(`reminder-${r.mealTs}`); renderReminder(); } } catch (e) { /* no reminder to clear */ }
      renderHistory(); renderActivePanel(); renderRecentMeals();
      restoreDraftSnapshot(draftBefore);
    });
  }


  // ================= Features built on your own history (2.17) =================
  const cachedReadings = () => { let best = []; for (const v of glucoseReadingsCache.values()) if (v.readings.length > best.length) best = v.readings; return best; };
  const fmtGluShort = v => (v == null || !Number.isFinite(v) ? "—" : state.settings.units === "mmol" ? String(round1(convertGlucose(v, "mgdl", "mmol"))) : String(Math.round(v)));
  const gluUnitShort = () => (state.settings.units === "mmol" ? "mmol/L" : "mg/dL");
  let batchWeightG = null; // cooked weight of THIS batch, for a recipe being added (null = use the recipe's saved weight)

  // ----- Portions of a recipe (1/8, 2 slices) -----
  // The dish's weight is this batch's weight when one is entered, else the recipe's saved cooked weight.
  function portionContext(item) {
    if (!item || item.refType !== "recipe") return { dishWeight: null, slices: null };
    return { dishWeight: batchWeightG > 0 ? batchWeightG : item.dishWeight, slices: item.slices };
  }
  function portionMessage(text, isError = true) {
    const box = el("cc-portion"), note = el("cc-portion-note");
    note.textContent = text || "";
    note.classList.toggle("is-error", !!text && isError);
    box.hidden = !text && !box.querySelector(".portion__chip");
  }
  // 2.135.0: grams or a recipe portion, or for a drink a serving ("Pint", "2 cans"), always as grams plus a label.
  function portionOrServing(text, item) {
    const p = parsePortion(text, portionContext(item));
    if (p.ok || p.empty || !drinkKind(item)) return p;
    const d = parseDrinkServing(text, item);
    return d.ok ? { ok: true, grams: d.grams, kind: "serving", label: d.label, share: null }
      : { ok: false, error: "Enter grams (1 ml counts as 1 g) or a serving such as Pint or 2 cans." };
  }
  // 2.135.0: a drink offers the sizes it comes in (pints and cans for beer, glasses for wine…), then last time's amount.
  function renderDrinkChips(item, typed) {
    const box = el("cc-portion"), chips = el("cc-portion-chips");
    const last = lastTimesFor(state.history, cachedReadings(), { refId: item.refId, name: item.name }, 3).find(l => l.quantity == null && l.grams > 0);
    const lastG = last ? Math.round(last.grams * 10) / 10 : null;
    const options = drinkServings(item).map(sv => ({ text: sv.label, title: `${sv.label}: ${sv.grams} g` }));
    if (lastG > 0 && !(last.portion && options.some(o => o.text === last.portion))) options.push({ text: last.portion || String(lastG), shown: `Last time: ${last.portion || lastG + " g"}`, title: "The amount you had last time" });
    chips.innerHTML = options.map(o => `<button type="button" class="portion__chip${o.text === typed ? " is-active" : ""}" data-portion="${escapeAttr(o.text)}" title="${escapeAttr(o.title)}" aria-pressed="${o.text === typed}">${escapeHtml(o.shown || o.text)}</button>`).join("");
    box.hidden = false;
    const p = portionOrServing(typed, item);
    if (p.empty) { portionMessage("Grams (1 ml = 1 g), or tap a size. You can also type 2 pints or 2 cans.", false); return; }
    if (!p.ok) { portionMessage(p.error); return; }
    const carbs = round1(item.carbsPer100g * p.grams / 100);
    portionMessage(p.kind === "serving" ? `${p.label} = ${p.grams} g, ${carbs} g carbs` : `${p.grams} g, ${carbs} g carbs`, false);
  }
  // Under the Grams box: for a recipe, one-tap portions and what the typed amount works out to.
  function renderPortion() {
    const box = el("cc-portion"), chips = el("cc-portion-chips");
    const item = selectedPickId ? pickableItems().find(i => i.id === selectedPickId) : null;
    const typed = gramsInput.value.trim();
    if (item && item.unitBased) { renderQuantityChips(item, typed); return; }
    if (item && drinkKind(item)) { renderDrinkChips(item, typed); return; }
    if (item && item.refType !== "recipe") { renderLastAmountChip(item, typed); return; }
    if (!item) { chips.innerHTML = ""; portionMessage(""); box.hidden = true; return; }
    const ctx = portionContext(item);
    const slice = item.slices ? [1, 2].filter(n => n <= item.slices).map(n => ({ text: slicesLabel(n), title: `${slicesLabel(n)} of ${item.slices}` })) : [];
    const options = [{ text: WHOLE_CHIP, title: "The whole dish" }, ...FRACTION_CHIPS.map(([n, d]) => ({ text: fractionLabel(n, d), title: `${fractionLabel(n, d)} of the dish` })), ...slice];
    chips.innerHTML = options.map(o => `<button type="button" class="portion__chip${o.text === typed ? " is-active" : ""}" data-portion="${escapeAttr(o.text)}" title="${escapeAttr(o.title)}" aria-pressed="${o.text === typed}">${escapeHtml(o.text)}</button>`).join("");
    box.hidden = false;
    const p = parsePortion(typed, ctx);
    if (p.empty) { portionMessage(`Grams, or a portion of the whole dish (${Math.round(ctx.dishWeight)} g)${item.slices ? `, ${item.slices} slices` : ""}.`, false); return; }
    if (!p.ok) { portionMessage(p.error); return; }
    const carbs = Math.round(item.carbsPer100g * (ctx.dishWeight === item.dishWeight ? 1 : item.dishWeight / ctx.dishWeight) * p.grams) / 100;
    portionMessage(p.kind === "grams" ? `${p.grams} g, ${round1(carbs)} g carbs` : `${p.share === 1 ? "The whole dish" : p.label + " of the dish"} (${Math.round(ctx.dishWeight)} g) = ${p.grams} g, ${round1(carbs)} g carbs`, false);
  }
  // 2.64.5: a food weighed in grams offers the amount you had last time as one tap.
  function renderLastAmountChip(item, typed) {
    const box = el("cc-portion"), chips = el("cc-portion-chips");
    const last = lastTimesFor(state.history, cachedReadings(), { refId: item.refId, name: item.name }, 3).find(l => l.quantity == null && l.grams > 0);
    const g = last ? Math.round(last.grams * 10) / 10 : null;
    if (!(g > 0)) { chips.innerHTML = ""; portionMessage(""); box.hidden = true; return; }
    const val = String(g), on = typed === val;
    chips.innerHTML = `<button type="button" class="portion__chip${on ? " is-active" : ""}" data-portion="${escapeAttr(val)}" title="The amount you had last time" aria-pressed="${on}">Last time: ${escapeHtml(val)} g</button>`;
    box.hidden = false;
    portionMessage("");
  }
  // Carbs and kcal for the amount a list row is labelled with: one unit for a quantity food, else 100 g.
  function perUnitFigures(item) {
    if (!item.unitBased || !(item.gramsPerUnit > 0)) return { carbs: item.carbsPer100g, kcal: item.kcalPer100g };
    return { carbs: item.carbsPer100g == null ? null : round1(item.carbsPer100g * item.gramsPerUnit / 100), kcal: item.kcalPer100g ? Math.round(item.kcalPer100g * item.gramsPerUnit / 100) : null };
  }
  // A food logged by quantity: "1" and parts of one unit (1/2, 1/3…), the same chips as a recipe's portions.
  const unitName = (unit, qty) => `${unit}${qty > 1 ? "s" : ""}`;
  function renderQuantityChips(item, typed) {
    const box = el("cc-portion"), chips = el("cc-portion-chips");
    const unit = item.unitLabel || "unit";
    chips.innerHTML = QUANTITY_CHIPS.map(c => `<button type="button" class="portion__chip${c === typed ? " is-active" : ""}" data-portion="${escapeAttr(c)}" title="${escapeAttr(c === QUANTITY_WHOLE ? `One whole ${unit}` : `${c} of a ${unit}`)}" aria-pressed="${c === typed}">${escapeHtml(c)}</button>`).join("");
    box.hidden = false;
    const q = parseQuantity(typed);
    if (q.empty) { portionMessage(`How many ${unitName(unit, 2)} (1 ${unit} = ${item.gramsPerUnit} g), or part of one.`, false); return; }
    if (!q.ok) { portionMessage(q.error); return; }
    const grams = Math.round(q.quantity * item.gramsPerUnit * 10) / 10;
    portionMessage(`${q.label || formatQty(q.quantity)} ${unitName(unit, q.quantity)} = ${grams} g, ${round1(item.carbsPer100g * grams / 100)} g carbs`, false);
  }
  el("cc-portion-chips").addEventListener("click", e => {
    const b = e.target.closest("[data-portion]");
    if (!b) return;
    gramsInput.value = b.dataset.portion;
    renderPortion();
  });
  gramsInput.addEventListener("input", () => { if (selectedPickId) renderPortion(); else portionMessage(""); });

  // Under the food list: for the food you just picked, the last few times you had it, and (for a recipe) a batch weight.
  function renderPickExtra() {
    const box = el("cc-pick-extra");
    if (!box) return;
    const item = selectedPickId ? pickableItems().find(i => i.id === selectedPickId) : null;
    if (!item) { box.hidden = true; box.innerHTML = ""; return; }
    let html = "";
    if (item.refType === "recipe") {
      const r = state.recipes.find(x => x.id === item.refId), t = r ? recipeTotals(r) : null;
      if (r && t) {
        const per = batchWeightG > 0 ? Math.round((t.totalCarbs / batchWeightG) * 1000) / 10 : t.carbsPer100g;
        html += `<div class="pick-extra__batch"><label for="cc-batch-weight">This batch's cooked weight</label>
          <div class="field__row"><input type="text" id="cc-batch-weight" inputmode="decimal" autocomplete="off" placeholder="${r.finalWeight}" value="${batchWeightG || ""}"><span class="field__unit">g</span></div>
          <p class="pick-extra__note">${t.totalCarbs} g carbs in the whole batch → <b>${per} g per 100 g</b>${batchWeightG > 0 ? ` (recipe default ${t.carbsPer100g} g per 100 g)` : ""}. Leave empty to use the saved weight of ${r.finalWeight} g.</p></div>`;
      }
    }
    const last = lastTimesFor(state.history, cachedReadings(), { refId: item.refId, name: item.name }, 3);
    if (last.length) {
      const when = ts => new Date(ts).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
      const amount = l => (l.quantity != null && l.unitLabel ? `${l.portion ? escapeHtml(l.portion) : formatQty(l.quantity)} ${escapeHtml(l.unitLabel)}${l.quantity > 1 ? "s" : ""}` : l.grams != null ? `${l.portion ? escapeHtml(l.portion) + ", " : ""}${Math.round(l.grams)} g` : "");
      html += `<div class="pick-extra__last"><div class="pick-extra__title">Last time you had this</div>` + last.map(l => `<div class="pick-extra__row"><span>${when(l.ts)}, ${amount(l)}${l.alone ? "" : " (with other foods)"}</span><span>${l.noInsulin ? "no insulin" : round1(l.dose) + " u"}${l.after3h != null ? `, 3 h later ${fmtGluShort(l.after3h)} ${gluUnitShort()}` : ""}</span></div>`).join("") + `</div>`;
    }
    box.innerHTML = html;
    box.hidden = !html;
  }
  document.addEventListener("input", e => {
    if (!e.target || e.target.id !== "cc-batch-weight") return;
    const v = parseDecimalInput(e.target.value);
    batchWeightG = v > 0 ? v : null;
    renderPortion();
    const note = el("cc-pick-extra").querySelector(".pick-extra__note");
    const item = pickableItems().find(i => i.id === selectedPickId), r = item && state.recipes.find(x => x.id === item.refId);
    if (note && r) { const t = recipeTotals(r); const per = batchWeightG ? Math.round((t.totalCarbs / batchWeightG) * 1000) / 10 : t.carbsPer100g; note.innerHTML = `${t.totalCarbs} g carbs in the whole batch → <b>${per} g per 100 g</b>${batchWeightG ? ` (recipe default ${t.carbsPer100g} g per 100 g)` : ""}. Leave empty to use the saved weight of ${r.finalWeight} g.`; }
  });

  // Treating a low: your own usual amount, from your own past low treatments.
  function renderQuickUsual() {
    const note = el("quick-carb-usual");
    if (!note) return;
    const u = lowTreatmentUsual(state.history);
    if (!u.n || u.medianCarbs == null) { note.hidden = true; return; }
    note.textContent = `Your usual: about ${round1(u.medianCarbs)} g (${u.n === 1 ? "your last low" : `${round1(u.minCarbs)}–${round1(u.maxCarbs)} g over your last ${u.n}`}). Follow your own care plan.`;
    note.hidden = false;
  }
  function renderLowHint() {
    const hint = el("cc-low-hint");
    if (!hint) return;
    const fresh = liveGlucose && typeof liveGlucose.mgdl === "number" && Date.now() - liveGlucose.at <= LIVE_GLUCOSE_STALE_MS;
    if (!nightscoutConfigured() || !fresh || liveGlucose.mgdl >= 70) { hint.hidden = true; return; }
    const u = lowTreatmentUsual(state.history);
    const usual = u.n ? ` You usually treat with about ${round1(u.medianCarbs)} g of fast carbs.` : "";
    // 2.78.3: say plainly whether insulin is being worked out, since the mode switches on by itself at a low.
    // 2.83.1: when it is on, this one line replaces "Logging carbs only…", and the usual amount sits under Quick add.
    hint.innerHTML = `<b>Low (${fmtGluShort(liveGlucose.mgdl)} ${gluUnitShort()}).</b> ` + (draft.noInsulinOn
      ? `Treating a low is on: carbs only, no insulin.`
      : `Treating a low is off, so the dose above includes insulin.${usual}`);
    hint.classList.toggle("is-low-on", !!draft.noInsulinOn);
    hint.hidden = false;
  }

  // After-meal glucose check: a note on the calculator, plus a calendar event (with an alert) you can add in one tap.
  const REMINDER_KEY = "insulinBuddy.checkReminder";
  const readReminder = () => { try { return JSON.parse(store.getItem(REMINDER_KEY)); } catch { return null; } };
  function setReminderFor(entry) {
    const hrs = Number(state.settings.checkAfterHours) || 0;
    if (!hrs || entry.noInsulin || (Number(entry.mealDose) || 0) + (Number(entry.correctionDose) || 0) <= 0) return;
    try { store.setItem(REMINDER_KEY, JSON.stringify({ due: entry.ts + hrs * 3600000, mealTs: entry.ts, hours: hrs, label: entry.mealType || "meal" })); } catch { /* no storage: no reminder */ }
    // Where the platform can fire a notification with the app closed (a native build), schedule one; on the web this is a no-op and the calendar file is the route.
    try { platform.notifications.schedule({ id: `reminder-${entry.ts}`, at: entry.ts + hrs * 3600000, title: "Check your glucose", body: `${hrs} h after your ${entry.mealType || "meal"}` }); } catch { /* never blocks logging */ }
    renderReminder();
  }
  function renderReminder() {
    const box = el("cc-reminder");
    if (!box) return;
    const r = readReminder();
    if (!r || !(Number(state.settings.checkAfterHours) > 0) || Date.now() > r.due + 6 * 3600000) { box.hidden = true; if (r && Date.now() > r.due + 6 * 3600000) { try { store.removeItem(REMINDER_KEY); } catch { /* */ } } return; }
    const due = new Date(r.due), time = due.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const mins = Math.round((r.due - Date.now()) / 60000);
    const isDue = mins <= 0;
    box.className = "reminder-card" + (isDue ? " reminder-card--due" : "");
    box.innerHTML = `<div class="reminder-card__text"><b>${isDue ? "Time to check your glucose" : "Check your glucose at " + time}</b><span>${isDue ? `${r.hours} h since your ${escapeHtml(r.label)}.` : `in ${mins >= 60 ? Math.floor(mins / 60) + " h " + (mins % 60) + " min" : mins + " min"} — ${r.hours} h after your ${escapeHtml(r.label)}.`}</span></div>
      <div class="reminder-card__btns">${isDue ? "" : `<button type="button" class="reminder-btn" id="reminder-ics">Add to calendar</button>`}<button type="button" class="reminder-btn" id="reminder-done">${isDue ? "Done" : "Dismiss"}</button></div>`;
    box.hidden = false;
  }
  function reminderIcs(r) {
    const z = d => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Insulin Buddy//EN", "BEGIN:VEVENT", `UID:ib-${r.mealTs}@insulinbuddy`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(r.due)}`, `DTEND:${z(r.due + 15 * 60000)}`,
      "SUMMARY:Check glucose (Insulin Buddy)", `DESCRIPTION:${r.hours} h after your ${r.label}.`, "BEGIN:VALARM", "TRIGGER:PT0S", "ACTION:DISPLAY", "DESCRIPTION:Check glucose", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  }
  document.addEventListener("click", e => {
    if (e.target.closest && e.target.closest("#reminder-done")) { const r0 = readReminder(); try { store.removeItem(REMINDER_KEY); } catch { /* */ } if (r0) platform.notifications.cancel(`reminder-${r0.mealTs}`); renderReminder(); return; }
    if (e.target.closest && e.target.closest("#reminder-ics")) { const r = readReminder(); if (r) downloadText("check-glucose.ics", reminderIcs(r), "text/calendar"); }
  });
  heartbeat.add(() => renderReminder(), { perMinute: true, name: "reminder" });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) renderReminder(); });

  // ================= Insulin pens (2.87.0) =================
  // Units left in the bolus and basal pens, worked out from the log every time (js/pens.js), so edits, deletes, undo and
  // doses synced from another device are always counted. Shown in Settings > Dosing, in the basal sheet, after logging
  // and, when a pen is running low, as a notice on the Calculator. It never changes a dose and is never sent anywhere.
  // The basal dose to expect next: the larger usual dose if set (else the pen uses the median of the last doses)
  function penUsual(kind) {
    if (kind !== "basal") return null;
    const b = basalBaseline(state.settings.basalBaseline);
    return Math.max(...planSlots(state.settings.basalPlan).map(sl => b[sl] || 0)) || null;   // 2.89.1: only the slots in use
  }
  function penStatusFor(kind, history = state.history) {
    const pen = { ...pensRule(state.settings.pens)[kind], prime: 0 };   // 2.93.1: no priming shot is counted (Francesco doesn't do one)
    // 2.89.1: a basal pen holds one insulin; doses of another one (the old pen, on the day of a switch) aren't taken from it
    const match = kind === "basal" && pen.insulin ? (e => { const k = entryBasalKind(e, state.settings.basalPlan).insulin; return k == null || k === pen.insulin; }) : null;
    return penStatus(pen, history, { kind, now: Date.now(), usual: penUsual(kind), match });
  }
  // A new basal pen is of the insulin in the plan
  const penInsulin = kind => kind === "basal" ? basalPlan(state.settings.basalPlan).insulin : null;
  function penToastText(kind) {
    const s = penStatusFor(kind);
    if (!s.tracking) return "";
    return s.empty ? ", pen probably empty" : s.low ? `, pen low: ${leftText(s)}` : `, pen ${leftText(s)}`;
  }
  // 2.140.0: Dismiss is kept in the synced state, so dismissing on one device dismisses on all of them. What older versions
  // kept on this device only is still read, so nothing dismissed before the update comes back.
  function dismissedValue(k) { const e = state.dismissed && state.dismissed[k]; return e ? e.v : undefined; }
  function setDismissed(k, v) {
    state.dismissed = { ...(state.dismissed || {}), [k]: { v, at: Date.now() } };
    saveState().catch(err => diag.log("warn", "sync", "Dismiss not saved: " + ((err && err.message) || err)));
  }
  function readPenDismissed() {
    let local = {};
    try { local = JSON.parse(store.getItem(PEN_DISMISS_KEY) || "{}") || {}; } catch (e) { /* none */ }
    const out = { ...local };
    for (const k of ["bolus", "basal", "sensor"]) { const v = dismissedValue(`${k === "sensor" ? "" : "pen:"}${k}`); if (v !== undefined) out[k] = v; }
    return out;
  }
  function renderPenNotice() {
    const box = el("cc-pen-notice");
    if (!box) return;
    const dismissed = readPenDismissed();
    const rows = [];
    for (const kind of ["bolus", "basal"]) {
      const s = penStatusFor(kind);
      if (!s.tracking || !s.reason) continue;
      const key = `${s.startedAt}:${s.start}:${s.reason}`;   // a new pen, or a worse state (short -> empty), shows again
      if (dismissed[kind] === key) continue;
      // 2.92.0: says what to do: start a new pen (the button then asks which box it comes from, when supplies are tracked)
      const head = s.empty ? `${PEN_NAMES[kind]} probably empty: start a new one` : s.reason === "expired" ? `${PEN_NAMES[kind]}: time for a new one` : `${PEN_NAMES[kind]} running low: start a new one`;
      rows.push(`<div class="pen-notice__row"><div class="reminder-card__text"><div class="pen-graphic pen-graphic--mini pen-graphic--${kind}${penBrandClass(kind)} ${s.empty ? "pen-graphic--empty" : "pen-graphic--low"}" aria-hidden="true">${penPictureSvg(penFraction(s), kind)}</div><b>${head}</b><span>${escapeHtml(penSummary(s))}</span></div>
        <div class="reminder-card__btns"><button type="button" class="reminder-btn" data-pen-new="${kind}">Start new pen</button><button type="button" class="reminder-btn" data-pen-dismiss="${kind}" data-key="${escapeAttr(key)}">Dismiss</button></div></div>`);
    }
    rows.push(...sensorSuggestionRows());   // 2.96.0: a warm-up pause in the readings that looks like a new sensor
    rows.push(...sensorNoticeRows());   // 2.95.0: the sensor in its last day or ended
    rows.push(...supplyNoticeRows());   // 2.91.0: needles, spare pens and expiry dates in the place in use
    if (!rows.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.innerHTML = rows.join("");
    box.hidden = false;
  }
  // 2.92.0: with supplies tracked, a new pen first asks which box it comes from (the one expiring first is picked for you)
  function startNewPen(kind) {
    if (supRule().enabled) return openNewPenSheet(kind);
    doStartNewPen(kind, null);
  }
  // lot: the box the pen came from; null = the box expiring first where you are; false = not from your supplies
  function doStartNewPen(kind, lot) {
    const before = structuredClone(pensRule(state.settings.pens));
    const next = pensRule(state.settings.pens);
    const at = Date.now();
    next[kind] = { ...newPen(next[kind], at), insulin: penInsulin(kind) };
    state.settings.pens = next;
    const suppliesBefore = structuredClone(state.settings.supplies);
    const spare = lot === false ? "" : supplyUsePen(kind, next[kind].insulin, at, lot);   // 2.91.0: one spare pen leaves the place in use
    saveState(); renderPenNotice(); renderPenSettings();
    showUndoToast(`New ${kind} pen started: ${next[kind].capacity}u${spare}`, () => { state.settings.pens = before; state.settings.supplies = suppliesBefore; saveState(); renderPenNotice(); renderPenSettings(); });
  }
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-pen-new], [data-pen-dismiss]");
    if (!t) return;
    if (t.dataset.penNew) return startNewPen(t.dataset.penNew);
    setDismissed(`pen:${t.dataset.penDismiss}`, t.dataset.key);
    renderPenNotice();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) renderPenNotice(); });

  // ================= Needles and spare pens (2.91.0) =================
  // Supplies in each place (London, Bologna, the travel kit), every box with its expiry date. What is left is worked out
  // from the log and the record of boxes added, moved, corrected and pens started (js/supplies.js), so edits, deletes,
  // undo and doses from another device always count right. Never changes a dose; never sent anywhere.
  // Function declarations (not const arrows): start-up can draw the Calculator notice before these lines run (TDZ)
  function supRule() { return suppliesRule(state.settings.supplies); }
  // A box's variant name: the basal insulin (Levemir) or, 2.95.0, the sensor type (Libre 3); their ids never overlap
  function supInsulin(id) { return sensorShortName(id) || insulinName(id, basalPlan(state.settings.basalPlan).customName) || "Basal"; }
  function curSensorType() { const r = sensorRule(state.settings.sensor); return r.enabled ? r.type : null; }
  function supUnit(item) { return item === "needles" ? "needles" : item === "sensors" ? "sensors" : "pens"; }   // 2.95.0
  function supCount(item, n, insulin = null) {
    if (item === "sensors") return `${n} ${insulin ? `${supInsulin(insulin)} ` : ""}${n === 1 ? "sensor" : "sensors"}`;
    return item === "needles" ? `${n} ${n === 1 ? "needle" : "needles"}`
      : `${n} ${item === "basalPen" && insulin ? `${supInsulin(insulin)} ` : item === "bolusPen" ? "bolus " : "basal "}${n === 1 ? "pen" : "pens"}`;
  }
  function supStock(now = Date.now()) {
    const r = supRule();
    const rp = replay(r, state.history, now);
    const perDay = needlesPerDay(state.history, now);
    const byPlace = {};
    for (const p of r.places) byPlace[p.id] = placeStock(r, p.id, rp, { perDay, now });
    return { r, rp, perDay, byPlace };
  }
  function supPensInfo() {
    const out = {};
    const pens = pensRule(state.settings.pens);
    for (const [item, kind] of [["bolusPen", "bolus"], ["basalPen", "basal"]]) {
      const s = penStatusFor(kind);
      out[item] = { tracking: !!s.tracking, daysLeft: s.tracking ? s.daysLeft : null, perDay: s.tracking ? s.perDay : null, capacity: pens[kind].capacity };
    }
    const sn = sensorStatus(state.settings.sensor);   // 2.95.0: the sensor being worn
    out.sensors = { tracking: !!sn.tracking, daysLeft: sn.tracking ? (sn.ended ? 0 : sn.daysLeft) : null, type: sn.tracking ? sn.rule.type : null, typeName: sn.tracking ? sensorShortName(sn.rule.type) : "" };
    return out;
  }
  // How many of an item a place has (basal pens of one insulin: that insulin's plus unnamed ones)
  function supAvailable(st, item, insulin = null) {
    if (item === "needles") return st.needles.left;
    if (item === "bolusPen") return st.bolusPen.left;
    if (item === "sensors") return insulin ? st.sensorTypes.filter(x => x.type === insulin || x.type == null).reduce((t, x) => t + x.left, 0) : st.sensors.left;
    if (!insulin) return st.basalPen.left;
    return st.basalPens.filter(b => b.insulin === insulin || b.insulin == null).reduce((t, b) => t + b.left, 0);
  }
  function supplyAlertsNow() {
    const r = supRule();
    if (!r.enabled) return [];
    const st = supStock().byPlace[r.active];
    if (!st) return [];
    const sig = `${st.needles.lots.length}${st.needles.inUse ? "o" : ""}.${st.bolusPen.lots.length}.${st.basalPens.reduce((t, b) => t + b.lots.length, 0)}.${st.sensors.lots.length}`;
    return supplyAlerts(r, st, { pens: supPensInfo(), basalInsulin: basalPlan(state.settings.basalPlan).insulin, insulinName: supInsulin })
      .map(a => ({ ...a, place: r.active, dkey: `${r.active}:${a.key}:${sig}` }));   // a box added or used up shows it again
  }
  function readSupplyDismissed() {
    let d = {};
    try { d = JSON.parse(store.getItem(SUPPLY_DISMISS_KEY) || "{}") || {}; } catch (e) { /* none */ }
    for (const k of Object.keys(state.dismissed || {})) if (k.startsWith("supply:")) d[k.slice(7)] = state.dismissed[k].at;
    return d;
  }
  function supplyNoticeRows() {
    const d = readSupplyDismissed();
    const stash = stashNoticeRow();
    return (stash ? [stash] : []).concat(supplyAlertsNow().filter(a => !d[a.dkey]).map(a => {
      const act = a.key.startsWith("exp:") ? `<button type="button" class="reminder-btn" data-supply-throw="${escapeAttr(a.lot)}">Throw away</button>`
        : a.key.startsWith("soon:") ? "" : `<button type="button" class="reminder-btn" data-supply-addbox="${escapeAttr(a.item)}">Add a box</button>`;
      return `<div class="pen-notice__row"><div class="reminder-card__text"><b>${escapeHtml(a.head)}</b><span>${escapeHtml(a.text)}</span></div>
        <div class="reminder-card__btns">${act}<button type="button" class="reminder-btn" data-supply-dismiss="${escapeAttr(a.dkey)}">Dismiss</button></div></div>`;
    }));
  }
  // " · 12 needles left" after logging, only when they're running low (it'd be noise otherwise)
  function supplyToastText() {
    const r = supRule();
    if (!r.enabled) return "";
    const st = supStock().byPlace[r.active];
    if (!st || !st.needles.stocked) return "";
    if (st.needles.left <= 0) return ", no needles left";
    return st.needles.daysLeft != null && st.needles.daysLeft < NEEDLE_LOW_DAYS ? `, ${supCount("needles", st.needles.left)} left` : "";
  }
  // A new pen was started: one spare leaves the place in use (part of the same undo as the pen)
  function supplyUsePen(kind, insulin, at, lot = null) {
    const r = supRule();
    if (!r.enabled) return "";
    state.settings.supplies = usePen(r, kind === "bolus" ? "bolusPen" : "basalPen", kind === "basal" ? insulin : null, at, lot || null);
    const stock = supStock();
    if (lot) {
      const l = stock.rp.lots.find(x => x.id === lot);
      if (l) return `, ${l.left} left in that box (${placeName(r, l.place)})`;
    }
    const st = stock.byPlace[r.active];
    const left = st ? supAvailable(st, kind === "bolus" ? "bolusPen" : "basalPen", kind === "basal" ? insulin : null) : 0;
    return `, ${left} spare in ${placeName(r, r.active)}`;
  }

  // Changing supplies: saved, redrawn, and undoable
  let supplySheetRefresh = null;
  function refreshSupplies() { renderSupplySettings(); renderPenNotice(); if (supplySheetRefresh) supplySheetRefresh(); }
  function changeSupplies(next, message) {
    if (!next) return false;
    const before = structuredClone(state.settings.supplies);
    state.settings.supplies = next;
    saveState(); refreshSupplies();
    if (message) showUndoToast(message, () => { state.settings.supplies = before; saveState(); refreshSupplies(); });
    return true;
  }

  function renderSupplySettings() {
    const tg = el("supply-toggle");
    if (!tg) return;
    const r = supRule();
    tg.checked = r.enabled;
    el("supply-fields").hidden = !r.enabled;
    if (!r.enabled) return;
    const { byPlace, perDay } = supStock();
    const away = r.active === TRAVEL_ID, kit = byPlace[TRAVEL_ID], packed = !kit.empty;
    // 2.142.0: the travel kit is a place to use stock from like the others, once there's something in it
    el("supply-where").innerHTML = shownPlaces(r).filter(p => p.id !== TRAVEL_ID || away || packed).map(p => {
      const on = p.id === r.active;
      return `<button type="button" class="segmented__btn${on ? " is-active" : ""}" data-supply-where="${escapeAttr(p.id)}" aria-pressed="${on}">${escapeHtml(p.name)}</button>`;
    }).join("");
    const rate = perDay ? ` You use about ${Math.round(perDay * 10) / 10} a day.` : "";
    el("supply-count-needles").checked = r.countNeedles;   // 2.97.0
    el("supply-where-hint").textContent = !r.countNeedles
      ? `Needles are kept as whole boxes${away ? " (the travel kit's are used now)" : ""}: when you open one, tap it in Boxes and Start using this box. It shows as In use, and the box you were using is marked finished.`
      : away
        ? `Each injection uses one new needle from the travel kit.${rate}`
        : `Each injection uses one new needle from ${placeName(r, r.active)}.${rate}`;
    const held = stashList(supHeldTexts(kit));
    const since = r.holiday ? new Date(r.holiday.since).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "";
    el("supply-kit-title").textContent = away ? `Travel kit, in use${since ? ` since ${since}` : ""}` : packed ? "Travel kit, packed" : "Travel kit";
    el("supply-kit-text").textContent = !packed ? (away ? "It's empty. Add to it, or go back to a stash." : "Going away? Pick what you take from a stash. It leaves that stash and goes with you.")
      : away ? `${held}. Merge what's left into London or Bologna when you get there.`.replace("London or Bologna", homePlaces(r).map(p => p.name).join(" or "))
      : `${held}. You're still using ${placeName(r, r.active)}.`;
    const kb = (act, label, main) => `<button type="button" class="btn ${main ? "btn--secondary" : "btn--ghost"}" data-kit="${act}">${label}</button>`;
    el("supply-kit-btns").innerHTML = !packed && !away ? kb("pack", "Pack travel kit", true)
      : away ? kb("merge", packed ? "Merge into a stash" : "Back to a stash", true) + kb("pack", "Add more")
      : kb("use", "Use it now", true) + kb("pack", "Add more") + kb("merge", "Merge back");
    el("supply-kit").classList.toggle("is-away", away);
    const places = shownPlaces(r).filter(p => p.id !== TRAVEL_ID || away || !byPlace[p.id].empty);
    el("supply-places").innerHTML = places.map(p => supplyPlaceHtml(byPlace[p.id], p.id === r.active)).join("");
    renderStash();
  }

  // ===== Next prescription (2.101.0): when to ask for more so there are always `months` of everything =====
  function supStashPlan(now = Date.now()) {
    const r = supRule();
    const pr = pensRule(state.settings.pens), sr = sensorRule(state.settings.sensor), info = supPensInfo();
    const rates = usageRates(state.history, { now, pens: { bolus: pr.bolus, basal: pr.basal }, sensorDays: sr.wearDays });
    const plan = stashPlan(r, replay(r, state.history, now), rates, { now, basalInsulin: basalPlan(state.settings.basalPlan).insulin,
      sensorType: curSensorType() || sr.type, inUse: { bolusPen: info.bolusPen.daysLeft || 0, basalPen: info.basalPen.daysLeft || 0, sensors: info.sensors.daysLeft || 0 } });
    return { r, rates, plan };
  }
  function stashName(i) {
    return i.item === "needles" ? "Needles" : i.item === "bolusPen" ? "Bolus pens" : i.item === "basalPen" ? `${i.insulin ? supInsulin(i.insulin) : "Basal"} pens` : `${i.insulin ? supInsulin(i.insulin) : ""} sensors`.trim().replace(/^s/, "S");
  }
  function stashAskText(i) {
    return i.item === "needles" ? `${i.askBoxes} ${i.askBoxes === 1 ? "box" : "boxes"} of needles (${i.ask})` : supCount(i.item, i.ask, i.insulin);
  }
  function stashTone(i) { return i.item === "needles" ? "needles" : i.item === "bolusPen" ? "bolus" : i.item === "basalPen" ? basalTone(i.insulin, 0) : "sensors"; }
  function stashIcon(i) { return supIcon(i.item === "needles" ? "needle" : i.item === "sensors" ? "sensor" : "pen"); }
  function isoToDate(iso) { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); }
  function stashDay(iso, long = false) {
    const d = isoToDate(iso), yr = d.getFullYear() !== new Date().getFullYear();
    return d.toLocaleDateString(undefined, { ...(long ? { weekday: "short" } : {}), day: "numeric", month: "short", ...(yr ? { year: "numeric" } : {}) });
  }
  function stashIn(days) { return days <= 0 ? "now" : days === 1 ? "tomorrow" : days < 60 ? `in ${days} days` : `in about ${Math.round(days / MONTH_DAYS)} months`; }
  function stashList(names) { return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`; }
  function stashChip(iso, due) {
    const d = isoToDate(iso);
    return `<span class="cal-chip cal-chip--big stash__chip${due ? " cal-chip--soon" : ""}" aria-hidden="true"><span class="cal-chip__m">${escapeHtml(d.toLocaleDateString(undefined, { month: "short" }))}</span><span class="cal-chip__y">${d.getDate()}</span></span>`;
  }
  function renderStash() {
    const box = el("supply-stash");
    if (!box) return;
    const { r, plan, rates: rt } = supStashPlan();
    const mi = el("stash-months"), li = el("stash-lead");
    if (document.activeElement !== mi) mi.value = r.stash.months;   // never under the field being typed in
    if (document.activeElement !== li) li.value = r.stash.leadDays;
    if (!plan.items.length) {
      el("stash-chip").innerHTML = ""; el("stash-when").textContent = "Add your boxes above to see when to ask for more.";
      el("stash-items").innerHTML = ""; return;
    }
    const known = plan.items.filter(i => i.cover != null);
    const soonest = known.filter(i => i.askOn === plan.next);
    el("stash-chip").innerHTML = plan.next ? stashChip(plan.next, plan.due.length > 0) : "";
    el("stash-when").innerHTML = !plan.next ? "Log a few days of doses to work out when."
      : plan.due.length ? `<b>Ask now</b> for ${escapeHtml(stashList(plan.due.map(i => stashName(i).toLowerCase())))}`
      : `Ask for ${escapeHtml(stashList(soonest.map(i => stashName(i).toLowerCase())))} by <b>${escapeHtml(stashDay(plan.next, true))}</b> (${escapeHtml(stashIn(soonest[0].askIn))})`;
    const scale = Math.max(plan.keepDays * 2, ...known.map(i => i.cover));
    el("stash-items").innerHTML = plan.items.map(i => {
      const tone = stashTone(i);
      if (i.cover == null) return `<div class="stash-item lot-tone--${tone}"><span class="stash-item__icon" aria-hidden="true">${stashIcon(i)}</span><div class="stash-item__main"><span class="stash-item__name">${escapeHtml(stashName(i))}</span><span class="stash-item__sub">${escapeHtml(supCount(i.item, i.have, i.insulin))}, not enough doses logged yet to tell how long they last</span></div></div>`;
      const pct = v => Math.min(100, (v / scale) * 100).toFixed(1);
      const held = i.cover >= 2 * MONTH_DAYS ? `${i.months} months` : `${Math.floor(i.cover)} ${Math.floor(i.cover) === 1 ? "day" : "days"}`;
      const waste = i.wasted ? `<span class="stash-item__warn">${escapeHtml(supCount(i.item, i.wasted, i.insulin))} will expire before you get to ${i.wasted === 1 ? "it" : "them"}</span>` : "";
      const backup = i.backups ? `, plus ${i.backups} backup` : "";
      return `<div class="stash-item lot-tone--${tone}${i.due ? " is-due" : ""}">
        <span class="stash-item__icon" aria-hidden="true">${stashIcon(i)}</span>
        <div class="stash-item__main">
          <span class="stash-item__name">${escapeHtml(stashName(i))}</span>
          <span class="stash-item__sub">${escapeHtml(supCount(i.item, i.have, i.insulin))} last ${escapeHtml(held)}${escapeHtml(backup)}</span>
        </div>
        <span class="stash-item__when">${i.due ? "Ask now" : escapeHtml(stashDay(i.askOn))}</span>
        <span class="stash-gauge" role="img" aria-label="${escapeAttr(`${held} held; keep at least ${plan.months} months`)}"><span class="stash-gauge__fill" style="width:${pct(i.cover)}%"></span><span class="stash-gauge__mark" style="left:${pct(plan.keepDays)}%"></span></span>
        <span class="stash-item__ask">Ask for ${escapeHtml(stashAskText(i))}</span>
        ${waste}
      </div>`;
    }).join("");
    el("stash-hint").textContent = `Every place and the travel kit counted, at your use over the last ${rt.days ? `${Math.round(rt.days)} days` : "few days"}. Boxes that would expire first aren't counted. The line on each bar is ${plan.months} ${plan.months === 1 ? "month" : "months"}.`;
  }
  // The Calculator says when it's time to ask ("I've asked" hides it until you add new boxes)
  function stashNoticeRow() {
    const r = supRule();
    if (!r.enabled) return null;
    const { plan } = supStashPlan();
    if (!plan.due.length) return null;
    const dkey = `stash:${plan.due.map(i => `${i.item}${i.insulin || ""}`).join(",")}:${r.boxes.length}`;
    if (readSupplyDismissed()[dkey]) return null;
    return `<div class="pen-notice__row"><div class="reminder-card__text"><b>Time to ask for a prescription</b><span>${escapeHtml(`Ask for ${stashList(plan.due.map(stashAskText))}. You're down to ${plan.months} ${plan.months === 1 ? "month" : "months"} or less, allowing ${plan.leadDays} ${plan.leadDays === 1 ? "day" : "days"} for it to arrive.`)}</span></div>
        <div class="reminder-card__btns"><button type="button" class="reminder-btn" data-supply-dismiss="${escapeAttr(dkey)}">I've asked</button></div></div>`;
  }
  function supplyPlaceHtml(st, inUse) {
    // 2.99.0: one tile per type, each with its icon in the type's colour, the number big and what it is under it
    const lines = [];
    const line = (label, value, sub = "", low = false, tone = "", icon = "") => lines.push(`<span class="supply-line${low ? " supply-line--low" : ""}${tone ? ` lot-tone--${tone}` : ""}"><span class="supply-line__icon" aria-hidden="true">${icon}</span><span class="supply-line__label">${escapeHtml(label)}</span><span class="supply-line__value">${escapeHtml(value)}</span>${sub ? `<span class="supply-line__sub">${escapeHtml(sub)}</span>` : ""}</span>`);
    const groups = supTypeGroups(st), tone = item => (groups.find(g => g.item === item) || {}).tone || "";
    const n = st.needles;
    if (n.stocked || n.left) {
      const sub = n.uncovered && n.left <= 0 ? `${n.uncovered} ${n.uncovered === 1 ? "injection" : "injections"} with none left` : inUse && n.daysLeft != null ? dayText(n.daysLeft) : "";
      if (!supRule().countNeedles) line("Needles", `${n.boxes} ${n.boxes === 1 ? "box" : "boxes"}`, n.inUse ? "+ 1 in use" : "none in use", inUse && n.left <= 0, "needles", supIcon("needle"));   // 2.97.0: boxes only; 2.126.0: the open box apart
      else line("Needles", supCount("needles", n.left), sub, inUse && (n.left <= 0 || (n.daysLeft != null && n.daysLeft < NEEDLE_LOW_DAYS)), "needles", supIcon("needle"));
    }
    const spare = n => `${n} spare ${n === 1 ? "pen" : "pens"}`;
    if (st.bolusPen.stocked || st.bolusPen.left) line("Bolus pens", spare(st.bolusPen.left), penBoxShort(st.bolusPen.lots), inUse && st.bolusPen.left <= 0, "bolus", supIcon("pen"));
    st.basalPens.forEach((b, i) => line(b.insulin ? `${supInsulin(b.insulin)} pens` : "Basal pens", spare(b.left), penBoxShort(b.lots), false, basalTone(b.insulin, i), supIcon("pen")));
    if (st.basalPen.stocked && !st.basalPens.length) line("Basal pens", spare(0), "", inUse, "basal", supIcon("pen"));
    const worn = curSensorType();
    for (const x of st.sensorTypes) {   // 2.95.0: Libre 2s / 3s apart; 2.98.0: another type is a backup
      const g = groups.find(gg => gg.item === "sensors" && gg.lots === x.lots);
      line(x.type ? `${supInsulin(x.type)} sensors` : "Sensors", `${x.left} spare`, worn && x.type && x.type !== worn ? "backup" : "", false, g ? g.tone : "sensors", supIcon("sensor"));
    }
    if (st.sensors.stocked && !st.sensorTypes.length) line("Sensors", "0 spare", "", inUse, "sensors", supIcon("sensor"));
    const all = [...st.needles.lots, ...(st.needles.inUse ? [st.needles.inUse] : []), ...st.bolusPen.lots, ...st.basalPens.flatMap(b => b.lots), ...st.sensors.lots].filter(l => l.expiry).sort((a, b) => a.expiry < b.expiry ? -1 : 1);
    const next = all[0];
    let exp = "";
    if (next) {
      const bad = st.expired.length, soon = st.expiring.length;
      exp = `<span class="supply-exp${bad ? " supply-exp--bad" : soon ? " supply-exp--soon" : ""}">${bad ? `${bad} ${bad === 1 ? "box" : "boxes"} past expiry` : `Next to expire: ${escapeHtml(lotName(next, supInsulin).toLowerCase())}, ${escapeHtml(fmtDate(next.expiry))}`}</span>`;
    }
    return `<button type="button" class="supply-place${inUse ? " is-active" : ""}" data-supply-place="${escapeAttr(st.place)}" aria-label="${escapeAttr(`${st.name}: see and change boxes`)}">
      <span class="supply-place__head"><b>${escapeHtml(st.name)}</b>${inUse ? `<span class="supply-tag">In use</span>` : ""}<span class="supply-place__more">Boxes ›</span></span>
      ${lines.length ? `<span class="supply-lines">${lines.join("")}</span>` : `<span class="supply-empty">Nothing here yet.</span>`}${exp}</button>`;
  }

  // ---- Sheets ----
  const SUP_X = `<svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
  function supplySheet({ id, title, body, saveText = "", onSave = null, onClose = null }) {
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `<div class="sheet basal-sheet activity-sheet supply-sheet" role="dialog" aria-modal="true" aria-labelledby="${id}-title">
      <div class="sheet-head"><h2 id="${id}-title">${escapeHtml(title)}</h2><button class="sheet-close" id="${id}-close" type="button" aria-label="Close">${SUP_X}</button></div>
      <div class="supply-sheet__body" id="${id}-body">${body}</div>
      <p class="basal-error" id="${id}-error" role="alert" hidden></p>
      <div class="sheet-actions"><button class="btn btn--secondary" id="${id}-cancel" type="button">${saveText ? "Cancel" : "Close"}</button>${saveText ? `<button class="btn btn--primary" id="${id}-save" type="button">${escapeHtml(saveText)}</button>` : ""}</div>
    </div>`;
    const errEl = backdrop.querySelector(`#${id}-error`);
    const api = {
      backdrop, $: sel => backdrop.querySelector(sel), $$: sel => [...backdrop.querySelectorAll(sel)],
      error(msg) { errEl.textContent = msg || ""; errEl.hidden = !msg; },
      close() { if (onClose) onClose(); closeSheet(backdrop); }
    };
    backdrop.addEventListener("click", e => { if (e.target === backdrop || e.target.closest(`#${id}-close`) || e.target.closest(`#${id}-cancel`)) api.close(); });
    if (saveText) backdrop.querySelector(`#${id}-save`).addEventListener("click", () => { api.error(""); onSave(api); });
    openSheet(backdrop);
    return api;
  }
  // A row of choice buttons; `pick` marks the chosen one
  const supChoices = (name, opts, label) => `<div class="activity-choices supply-choices" role="group" aria-label="${escapeAttr(label)}">${opts.map(o => `<button type="button" class="btn btn--secondary" data-${name}="${escapeAttr(o.id)}">${escapeHtml(o.label)}</button>`).join("")}</div>`;
  const supPick = (api, name, value) => api.$$(`[data-${name}]`).forEach(b => { const on = b.dataset[name.replace(/-([a-z])/g, (m, c) => c.toUpperCase())] === String(value); b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
  const SUP_ITEM_OPTS = [{ id: "needles", label: "Needles" }, { id: "bolusPen", label: "Bolus pens" }, { id: "basalPen", label: "Basal pens" }, { id: "sensors", label: "Sensors" }];
  const supInsulinOptions = sel => [`<option value="">Not specified</option>`, ...BASAL_INSULINS.map(i => `<option value="${i.id}"${i.id === sel ? " selected" : ""}>${escapeHtml(i.id === "other" ? supInsulin("other") : i.name)}</option>`)].join("");
  const supNumField = (id, label, unit, value = "") => `<div class="field"><label for="${id}">${escapeHtml(label)}</label><div class="field__row"><input type="text" id="${id}" inputmode="numeric" autocomplete="off" value="${escapeAttr(String(value))}"><span class="field__unit">${escapeHtml(unit)}</span></div></div>`;
  const supWhole = v => { const n = parseDecimalInput(String(v)); return Number.isFinite(n) && n >= 0 && Math.round(n) === n ? n : NaN; };

  // Add a box: what, which insulin (basal), how many, expiry, where
  function openSupplyBoxSheet({ place = null, item = "needles", insulin = undefined } = {}) {
    const r = supRule();
    let where = place || r.active, what = item;
    let ins = insulin !== undefined ? insulin : basalPlan(state.settings.basalPlan).insulin;
    const places = shownPlaces(r);
    const chips = { needles: [100, 50, 30], pen: [5, 10, 15, 20], sensors: [1, 2, 3] };   // 2.128.0: pens in whole boxes of 5
    const api = supplySheet({
      id: "supbox", title: "Add a box", saveText: "Add box",
      body: `<div class="field"><span class="field__label">What</span>${supChoices("sup-item", SUP_ITEM_OPTS, "What is in the box")}</div>
        <div class="field" id="supbox-ins-field" hidden><label for="supbox-ins">Which insulin</label><select id="supbox-ins">${supInsulinOptions(ins)}</select></div>
        <div class="field" id="supbox-sen-field" hidden><label for="supbox-sen">Which sensor</label><select id="supbox-sen"><option value="">Not specified</option>${SENSOR_TYPES.filter(t => t.id !== "other").map(t => `<option value="${t.id}"${t.id === (curSensorType() || "libre3") ? " selected" : ""}>${escapeHtml(t.name)}</option>`).join("")}</select></div>
        ${supNumField("supbox-count", "How many in the box", "needles")}
        <div class="portion__chips supply-count-chips" id="supbox-chips" role="group" aria-label="Common box sizes"></div>
        <p class="basal-hint" id="supbox-hint">Already opened? Type how many are left in it.</p>
        <div class="field"><label for="supbox-exp">Expiry date (on the box)</label><input type="date" id="supbox-exp" class="pen-started supply-date"></div>
        <div class="field"><span class="field__label">Where it is</span>${supChoices("sup-where", places.map(p => ({ id: p.id, label: p.name })), "Where the box is")}</div>`,
      onSave(a) {
        const n = supWhole(a.$("#supbox-count").value);
        if (!(n >= 1 && n <= 1000)) return a.error(`Type how many ${supUnit(what)} are in the box (1 to 1000).`);
        const exp = a.$("#supbox-exp").value || null;
        const variant = what === "basalPen" ? (a.$("#supbox-ins").value || null) : what === "sensors" ? (a.$("#supbox-sen").value || null) : null;
        const next = addBox(state.settings.supplies, { place: where, item: what, insulin: variant, count: n, expiry: exp });
        if (!next) return a.error("That box couldn't be added. Check the expiry date.");
        a.close();
        changeSupplies(next, `Added ${supCount(what, n, variant)} in ${placeName(next, where)}`);
      }
    });
    const countIn = api.$("#supbox-count");
    let typed = false;
    const draw = () => {
      supPick(api, "sup-item", what); supPick(api, "sup-where", where);
      api.$("#supbox-ins-field").hidden = what !== "basalPen";
      api.$("#supbox-sen-field").hidden = what !== "sensors";
      api.$("#supbox-count").closest(".field").querySelector(".field__unit").textContent = supUnit(what);
      api.$("#supbox-hint").textContent = isPenItem(what) ? `A box holds ${PEN_BOX} pens. Several boxes with the same date? Put in all the pens (2 boxes = ${2 * PEN_BOX}), and any left in an opened box (2 boxes and an open one with 2 = ${2 * PEN_BOX + 2}).` : "Already opened? Type how many are left in it.";
      api.$("#supbox-count").closest(".field").querySelector("label").textContent = isPenItem(what) ? "How many pens" : "How many in the box";
      const list = what === "needles" ? chips.needles : what === "sensors" ? chips.sensors : chips.pen;
      if (!typed) countIn.value = String(list[0]);
      api.$("#supbox-chips").innerHTML = list.map(v => `<button type="button" class="portion__chip${String(v) === countIn.value ? " is-active" : ""}" data-sup-n="${v}">${v}</button>`).join("");
    };
    api.backdrop.addEventListener("click", e => {
      const it = e.target.closest("[data-sup-item]"); if (it) { if (it.dataset.supItem !== what) typed = false; what = it.dataset.supItem; api.error(""); return draw(); }
      const w = e.target.closest("[data-sup-where]"); if (w) { where = w.dataset.supWhere; return draw(); }
      const c = e.target.closest("[data-sup-n]"); if (c) { countIn.value = c.dataset.supN; typed = true; return draw(); }
    });
    countIn.addEventListener("input", () => { typed = true; api.error(""); api.$$("[data-sup-n]").forEach(b => b.classList.toggle("is-active", b.dataset.supN === countIn.value.trim())); });
    draw();
  }

  // A place's boxes: what's left in each, expiry, change or throw away; add or move from here
  function openSupplyPlaceSheet(placeId) {
    const r0 = supRule();
    const api = supplySheet({
      id: "supplace", title: placeName(r0, placeId),
      body: `<div class="supply-lots" id="supplace-lots"></div>
        <div class="pen-actions supply-actions"><button type="button" class="btn btn--secondary" id="supplace-add">Add a box here</button><button type="button" class="btn btn--ghost" id="supplace-move">Move from here</button></div>`,
      onClose() { supplySheetRefresh = null; }
    });
    // 2.99.0: a place's boxes as a shelf. Totals as coloured tiles at the top; then, for each type, its boxes in batches:
    // identical boxes (same expiry, still full) are one row "×3", each row a calendar chip (amber when expiring soon, red past
    // its date), the boxes drawn (pens one by one, sensors as discs, needle boxes as small boxes) and a count. Tapping a row
    // opens that box's actions; the list itself has no small buttons to hit by mistake.
    const draw = () => {
      const st = supStock().byPlace[placeId];
      if (!st) return api.close();
      const groups = supTypeGroups(st);
      const exp = Object.fromEntries([...st.expired, ...st.expiring].map(l => [l.id, l.daysToExpiry]));
      const byBoxes = !supRule().countNeedles;
      api.$("#supplace-lots").innerHTML = !groups.length ? `<div class="shelf-empty">${supIcon("box")}<p>Nothing here yet. Add a box when you put one here.</p></div>` :
        `<div class="shelf-stats">${groups.map(g => {
          const n = g.lots.reduce((t, l) => t + l.left, 0);
          const big = g.item === "needles" && byBoxes ? g.lots.length : n;
          const unit = g.item === "needles" && byBoxes ? (big === 1 ? "box of needles" : "boxes of needles") : g.unit[big === 1 ? 0 : 1];
          return `<a class="shelf-stat lot-tone--${g.tone}" href="#shelf-${g.tone}" data-shelf-jump="${g.tone}"><span class="shelf-stat__icon">${g.icon}</span><span class="shelf-stat__n">${big}</span><span class="shelf-stat__label">${escapeHtml(g.short)}</span><span class="shelf-stat__unit">${escapeHtml(unit)}</span></a>`;
        }).join("")}</div>` +
        groups.map(g => {
          const n = g.lots.reduce((t, l) => t + l.left, 0);
          const batches = supBatches(g.lots);
          return `<section class="shelf lot-tone--${g.tone}" id="shelf-${g.tone}">
            <div class="shelf__head"><span class="shelf__icon" aria-hidden="true">${g.icon}</span><span class="shelf__name">${escapeHtml(g.name)}</span>
              <span class="shelf__total"><b>${g.item === "needles" && byBoxes ? g.lots.length : n + (g.inUse ? g.inUse.left : 0)}</b> ${escapeHtml(g.item === "needles" && byBoxes ? `${g.lots.length === 1 ? "box" : "boxes"}${g.inUse ? " + 1 in use" : ""}` : g.unit[n === 1 ? 0 : 1])}${g.item === "needles" && byBoxes ? "" : isPenItem(g.item) ? `, ${escapeHtml(penBoxShort(g.lots))}` : `, ${g.lots.length + (g.inUse ? 1 : 0)} ${g.lots.length + (g.inUse ? 1 : 0) === 1 ? "box" : "boxes"}`}</span></div>
            <div class="shelf__rows">${g.inUse ? supInUseRow(g.inUse, g.tone, exp[g.inUse.id], byBoxes) : ""}${batches.map((b, i) => {
              const l = b.lots[0], d = exp[l.id];
              const state = d != null && d < 0 ? "bad" : d != null ? "soon" : "";
              const [mon, yr] = l.expiry ? fmtDate(l.expiry).split(" ").slice(1) : ["", ""];
              const sub = isPenItem(g.item) ? `${penBoxLine(b.lots)} (${b.lots.reduce((t, x) => t + x.left, 0)} ${g.unit[1]})`   // 2.128.0
                : b.lots.length > 1 ? `${b.lots.length} boxes, ${l.count} ${g.unit[l.count === 1 ? 0 : 1]} each`
                : l.left === l.count ? `Full box of ${l.count}` : `${l.left} of ${l.count} left`;
              const note = state === "bad" ? "Past its date" : state === "soon" ? (d === 0 ? "Expires today" : `Expires in ${d} ${d === 1 ? "day" : "days"}`) : i === 0 && !g.backup ? (g.item === "needles" && byBoxes ? "Open next" : "Use first") : "";
              return `<button type="button" class="shelf-row${state ? ` shelf-row--${state}` : ""}" data-batch="${escapeAttr(b.lots.map(x => x.id).join(","))}" data-tone="${g.tone}" aria-label="${escapeAttr(`${g.name}, ${l.expiry ? `expires ${fmtDate(l.expiry)}` : "no expiry date"}: ${sub}. Open to change`)}">
                <span class="cal-chip${state ? ` cal-chip--${state}` : ""}" aria-hidden="true">${l.expiry ? `<span class="cal-chip__m">${escapeHtml(mon)}</span><span class="cal-chip__y">${escapeHtml(yr)}</span>` : `<span class="cal-chip__m">No</span><span class="cal-chip__y">date</span>`}</span>
                <span class="shelf-row__mid"><span class="shelf-row__tally">${supTallyHtml(l, b.lots.length, byBoxes)}</span><span class="shelf-row__sub">${escapeHtml(sub)}${l.movedFrom ? `, from ${escapeHtml(placeName(supRule(), l.movedFrom))}` : ""}</span></span>
                <span class="shelf-row__end">${b.lots.length > 1 ? `<span class="shelf-row__x">×${b.lots.length}</span>` : ""}${note ? `<span class="shelf-row__note">${escapeHtml(note)}</span>` : ""}</span>
                <svg class="shelf-row__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
              </button>`;
            }).join("")}</div>
          </section>`;
        }).join("");
    };
    supplySheetRefresh = draw;
    api.backdrop.addEventListener("click", e => {
      if (e.target.closest("#supplace-add")) return openSupplyBoxSheet({ place: placeId });
      if (e.target.closest("#supplace-move")) return openSupplyTakeSheet({ from: placeId });
      const row = e.target.closest("[data-batch]"); if (row) return openBatchSheet(row.dataset.batch.split(","), row.dataset.tone, placeId);
      const jump = e.target.closest("[data-shelf-jump]");
      if (jump) { e.preventDefault(); const t = api.$(`#shelf-${jump.dataset.shelfJump}`); if (t) t.scrollIntoView({ block: "start", behavior: "smooth" }); }
    });
    draw();
  }

  // ---- Shelf helpers (2.99.0) ----
  // One icon per kind of supply, drawn in the type's colour
  // A function, not a const: the place cards are drawn at start-up, before later lines run (TDZ)
  function supIcon(name) {
    return ({
    needle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l3.5-3.5M7.5 16.5l2 2M6 15l9.5-9.5 3 3L9 18M14 7l3 3M17 3l4 4"/></svg>`,
    pen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3l6 6M18 6l-9.5 9.5-3.5 1 1-3.5L15.5 3.5M3 21l3-3"/></svg>`,
    sensor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/></svg>`,
    box: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5v-9zM3 7.5l9 4.5 9-4.5M12 12v9"/></svg>`
    })[name] || "";
  }
  // A place's stock by type: needles, bolus pens, basal pens per insulin, sensors per type (another type than the one worn is a backup)
  function supTypeGroups(st) {
    const worn = curSensorType();
    return [
      { item: "needles", name: "Needles", short: "Needles", tone: "needles", lots: st.needles.lots, inUse: st.needles.inUse || null, unit: ["needle", "needles"], icon: supIcon("needle") },
      { item: "bolusPen", name: "Bolus pens", short: "Bolus", tone: "bolus", lots: st.bolusPen.lots, unit: ["pen", "pens"], icon: supIcon("pen") },
      ...st.basalPens.map((b, i) => ({ item: "basalPen", name: b.insulin ? `${supInsulin(b.insulin)} pens` : "Basal pens", short: b.insulin ? supInsulin(b.insulin) : "Basal", tone: basalTone(b.insulin, i), lots: b.lots, unit: ["pen", "pens"], icon: supIcon("pen") })),
      ...st.sensorTypes.slice().sort((a, b) => (worn && a.type && a.type !== worn ? 1 : 0) - (worn && b.type && b.type !== worn ? 1 : 0)).map(x => {
        // the type worn (and untyped boxes) in teal, a backup type in grey (2.100.2)
        const backup = !!(worn && x.type && x.type !== worn);
        return { item: "sensors", name: x.type ? `${supInsulin(x.type)} sensors${backup ? " (backup)" : ""}` : "Sensors", short: x.type ? supInsulin(x.type) : "Sensors", backup, tone: backup ? "sensors2" : "sensors", lots: x.lots, unit: backup ? ["backup sensor", "backup sensors"] : ["sensor", "sensors"], icon: supIcon("sensor") };
      })
    ].filter(g => g.lots.length || g.inUse);
  }
  // 2.126.0: the box of needles opened, at the top of its shelf, marked In use
  function supInUseRow(l, tone, d, byBoxes) {
    const state = d != null && d < 0 ? "bad" : d != null ? "soon" : "";
    const [mon, yr] = l.expiry ? fmtDate(l.expiry).split(" ").slice(1) : ["", ""];
    const since = supSince(l.openedAt);
    const sub = byBoxes ? `Opened ${since}` : `${l.left} of ${l.count} left, opened ${since}`;
    return `<button type="button" class="shelf-row shelf-row--inuse${state ? ` shelf-row--${state}` : ""}" data-batch="${escapeAttr(l.id)}" data-tone="${tone}" aria-label="${escapeAttr(`Needles in use, ${l.expiry ? `expires ${fmtDate(l.expiry)}` : "no expiry date"}: ${sub}. Open to change`)}">
      <span class="cal-chip${state ? ` cal-chip--${state}` : ""}" aria-hidden="true">${l.expiry ? `<span class="cal-chip__m">${escapeHtml(mon)}</span><span class="cal-chip__y">${escapeHtml(yr)}</span>` : `<span class="cal-chip__m">No</span><span class="cal-chip__y">date</span>`}</span>
      <span class="shelf-row__mid"><span class="shelf-row__inuse"><span class="inuse-pill">In use</span>${byBoxes ? `<span class="box-glyph is-open"></span>` : ""}</span>${byBoxes ? "" : `<span class="shelf-row__tally">${supTallyHtml(l, 1, false)}</span>`}<span class="shelf-row__sub">${escapeHtml(sub)}</span></span>
      ${state ? `<span class="shelf-row__end"><span class="shelf-row__note">${state === "bad" ? "Past its date" : d === 0 ? "Expires today" : `Expires in ${d} ${d === 1 ? "day" : "days"}`}</span></span>` : ""}
      <svg class="shelf-row__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
    </button>`;
  }
  // "today", "yesterday", "on 3 Dec"
  function supSince(at) {
    if (!at) return "";
    const t = new Date(at), n = new Date();
    const days = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 86400000);
    if (days <= 0) return "today";
    if (days === 1) return "yesterday";
    return `on ${t.getDate()} ${t.toLocaleString("en-GB", { month: "short" })}${t.getFullYear() !== n.getFullYear() ? ` ${t.getFullYear()}` : ""}`;
  }
  // The box of needles in use in a place, or null
  function supNeedleInUse(place) { const st = supStock().byPlace[place]; return st ? st.needles.inUse || null : null; }
  // 2.128.0: pens come 5 to a box. Each date's pens are its own boxes: 12 = 2 full boxes + an open box with 2.
  function penBoxTally(lots) {
    const bs = lots.map(l => penBoxes(l.left));
    return { full: bs.reduce((t, b) => t + b.full, 0), opens: bs.filter(b => b.open).map(b => b.open) };
  }
  // "2 full boxes + an open box with 2"
  function penBoxLine(lots) {
    const { full, opens } = penBoxTally(lots);
    const parts = [];
    if (full) parts.push(`${full} full ${full === 1 ? "box" : "boxes"}`);
    if (opens.length === 1) parts.push(`${full ? "an" : "An"} open box with ${opens[0]}`);
    else if (opens.length > 1) parts.push(`${opens.length} open boxes (${opens.join(", ")} left)`);
    return parts.join(" + ") || "No pens";
  }
  // "9 boxes + 1 open"
  function penBoxShort(lots) {
    const { full, opens } = penBoxTally(lots);
    return [full ? `${full} ${full === 1 ? "box" : "boxes"}` : "", opens.length ? `${opens.length} open` : ""].filter(Boolean).join(" + ");
  }
  const isPenItem = item => item === "bolusPen" || item === "basalPen";
  // Identical boxes in a row (same expiry, size and still full) become one batch; a box in use stays on its own
  function supBatches(lots) {
    const out = [];
    for (const l of lots) {
      const key = l.left === l.count && !l.movedFrom ? `${l.expiry || ""}|${l.count}` : null;
      const last = out[out.length - 1];
      if (key && last && last.key === key) last.lots.push(l); else out.push({ key, lots: [l] });
    }
    return out;
  }
  // The drawing in a row: pens one per pen (filled = still there), sensors as discs, needles as small boxes (or a bar when counted)
  function supTallyHtml(l, boxes = 1, needleBoxes = false) {
    if (l.item === "needles") {
      if (needleBoxes) return Array.from({ length: Math.min(boxes, 12) }, () => `<span class="box-glyph is-full"></span>`).join("") + (boxes > 12 ? `<span class="pen-tally__more">+${boxes - 12}</span>` : "");
      const pct = l.count ? Math.round((l.left / l.count) * 100) : 0;
      return `<span class="needle-bar"><span style="width:${pct}%"></span></span>`;
    }
    if (isPenItem(l.item)) {   // 2.128.0: pens drawn in their boxes of 5; the open box shows the pens already taken as empty
      const { full: fb, open } = penBoxes(l.left);
      const groups = [...Array(fb).fill(PEN_BOX), ...(open ? [open] : [])];
      const shownG = groups.slice(0, 4);
      return shownG.map((n, gi) => `<span class="pen-box${n < PEN_BOX ? " is-open" : ""}">${Array.from({ length: PEN_BOX }, (_, i) => `<span class="pen-glyph${i < n ? " is-full" : ""}"></span>`).join("")}${n < PEN_BOX ? `<span class="pen-box__tag">open</span>` : ""}</span>`).join("")
        + (groups.length > 4 ? `<span class="pen-tally__more">+${groups.length - 4} ${groups.length - 4 === 1 ? "box" : "boxes"}</span>` : "");
    }
    const shown = Math.min(l.count, 15), full = Math.min(l.left, shown), cls = l.item === "sensors" ? "sensor-glyph" : "pen-glyph";
    let html = "";
    for (let i = 0; i < shown; i++) html += `<span class="${cls}${i < full ? " is-full" : ""}"></span>`;
    return html + (l.count > shown ? `<span class="pen-tally__more">+${l.count - shown}</span>` : "");
  }
  // A batch's actions: what's left (− / +), change the date or count, throw a box away. With several identical boxes,
  // each action is for one of them.
  function openBatchSheet(ids, tone, placeId) {
    let lotIds = ids.slice();
    const api = supplySheet({ id: "supbatch", title: "Box", body: `<div id="supbatch-body"></div>`, onClose() { supplySheetRefresh = prevRefresh; } });
    const prevRefresh = supplySheetRefresh;
    const draw = () => {
      if (prevRefresh) prevRefresh();
      const all = supStock().rp.lots;
      const lots = lotIds.map(id => all.find(l => l.id === id)).filter(l => l && l.left > 0);
      if (!lots.length) return api.close();
      lotIds = lots.map(l => l.id);
      const l = lots[0], unit = supUnit(l.item), one = unit.replace(/s$/, "");
      const byBoxes = l.item === "needles" && !supRule().countNeedles;
      const d = l.expiry ? Math.round((new Date(l.expiry + "T12:00").getTime() - Date.now()) / 86400000) : null;
      const open = l.item === "needles" && !!l.open;   // 2.126.0: the box in use
      const cur = l.item === "needles" && !open ? supNeedleInUse(l.place) : null;
      const curName = cur ? (cur.expiry ? `${fmtDate(cur.expiry).split(" ").slice(1).join(" ")} box` : "box with no date") : "";
      api.$(".sheet-head h2").textContent = open ? "Needles in use" : `${lotName(l, supInsulin)}${lots.length > 1 ? `, ${lots.length} boxes` : ""}`;
      api.$("#supbatch-body").innerHTML = `<div class="batch-hero lot-tone--${tone}">
          <span class="cal-chip cal-chip--big${d != null && d < 0 ? " cal-chip--bad" : d != null && d <= EXPIRY_SOON_DAYS ? " cal-chip--soon" : ""}">${l.expiry ? `<span class="cal-chip__m">${escapeHtml(fmtDate(l.expiry).split(" ")[1])}</span><span class="cal-chip__y">${escapeHtml(fmtDate(l.expiry).split(" ")[2])}</span>` : `<span class="cal-chip__m">No</span><span class="cal-chip__y">date</span>`}</span>
          <div class="batch-hero__text"><b>${l.expiry ? `${d != null && d < 0 ? "Expired" : "Expires"} ${escapeHtml(fmtDate(l.expiry))}` : "No expiry date"}</b>
            ${open ? `<span class="shelf-row__inuse"><span class="inuse-pill">In use</span><span>Opened ${escapeHtml(supSince(l.openedAt))}</span></span>` : ""}
            <span>${escapeHtml(isPenItem(l.item) ? `${lots.reduce((t, x) => t + x.left, 0)} ${unit} with this date: ${penBoxLine(lots).replace(/^./, c => c.toLowerCase())}.${lots.length > 1 ? " Changes below are for one batch." : ""}` : lots.length > 1 ? `${lots.length} identical boxes. Changes below are for one of them.` : open && byBoxes ? `Box of ${l.count} ${unit}${l.movedFrom ? `, from ${placeName(supRule(), l.movedFrom)}` : ""}.` : `${l.left} of ${l.count} ${unit} in this box${l.movedFrom ? `, from ${placeName(supRule(), l.movedFrom)}` : ""}.`)}</span>
            ${open && byBoxes ? "" : `<span class="shelf-row__tally">${supTallyHtml(l, lots.length, byBoxes)}</span>`}</div>
        </div>
        ${open && byBoxes ? `<p class="basal-hint">This is the box you're using. When you open the next one, this one is marked finished for you.</p>`
          : byBoxes ? `<p class="basal-hint">Needles are kept as whole boxes. When you open one, tap Start using this box: it moves to In use${cur ? ` and the ${escapeHtml(curName)} in use now is marked finished` : ""}.</p>` : `<div class="batch-step lot-tone--${tone}"><span class="batch-step__label">${isPenItem(l.item) ? "Pens with this date" : `Left in ${lots.length > 1 ? "one box" : "this box"}`}</span>
          <div class="lot-step"><button type="button" class="lot-step__btn" data-lot-dec="${escapeAttr(l.id)}" aria-label="One ${one} less">−</button><span class="lot-step__n"><b>${l.left}</b> of ${l.count} ${unit}</span><button type="button" class="lot-step__btn" data-lot-inc="${escapeAttr(l.id)}" aria-label="One ${one} more">+</button></div></div>`}
        <div class="batch-actions">
          ${open ? `<button type="button" class="batch-action batch-action--go" data-needle-done="${escapeAttr(l.id)}"><span class="batch-action__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span><b>Finished this box</b><small>No needles left in it</small></span></button>`
            : byBoxes ? `<button type="button" class="batch-action batch-action--go" data-needle-open="${escapeAttr(l.id)}"><span class="batch-action__icon">${supIcon("box")}</span><span><b>Start using this box</b><small>${cur ? `Moves it to In use. The ${escapeHtml(curName)} is marked finished` : "Moves it to In use"}</small></span></button>` : ""}
          <button type="button" class="batch-action" data-lot-edit="${escapeAttr(l.id)}"><span class="batch-action__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg></span><span><b>Change date or count</b><small>If the box doesn't match what's here</small></span></button>
          <button type="button" class="batch-action batch-action--danger" data-supply-throw="${escapeAttr(l.id)}"><span class="batch-action__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg></span><span><b>Throw away</b><small>${lots.length > 1 ? "One of these boxes" : "This box"}${d != null && d < 0 ? ", past its date" : ""}</small></span></button>
        </div>`;
    };
    supplySheetRefresh = draw;
    api.backdrop.addEventListener("click", e => {
      const ed = e.target.closest("[data-lot-edit]"); if (ed) return openSupplyLotSheet(ed.dataset.lotEdit);
      const opened = e.target.closest("[data-needle-open]");
      if (opened) {
        const l = findLot(opened.dataset.needleOpen);
        if (!l) return;
        const cur = supNeedleInUse(l.place);
        const ok = changeSupplies(openBox(state.settings.supplies, l.id, Date.now(), supStock().rp),
          cur ? `New box of needles in use · ${cur.expiry ? `the ${fmtDate(cur.expiry).split(" ").slice(1).join(" ")} box` : "the old box"} finished` : "Box of needles in use");
        if (ok) api.close(); else api.error("Couldn't start this box. Try again.");
        return;
      }
      const done = e.target.closest("[data-needle-done]");
      if (done) { const l = findLot(done.dataset.needleDone); if (l) changeSupplies(fixLot(state.settings.supplies, l.id, { count: 0 }), "Box of needles finished"); return; }
      const step = e.target.closest("[data-lot-dec], [data-lot-inc]");
      if (step) {
        const id = step.dataset.lotDec || step.dataset.lotInc, l = findLot(id);
        if (!l) return;
        const n = Math.max(0, Math.min(1000, l.left + (step.dataset.lotDec ? -1 : 1)));
        if (n === l.left) return;
        // A box used up leaves the list: that one gets an Undo; the other taps just change the number
        changeSupplies(fixLot(state.settings.supplies, id, { count: n }), n === 0 ? `${lotName(l, supInsulin)} box used up` : null);
      }
    });
    draw();
  }
  function findLot(lotId) { return supStock().rp.lots.find(l => l.id === lotId) || null; }
  async function throwLot(lotId) {
    const l = findLot(lotId);
    if (!l) return;
    if (!(await dialogs.confirm(`Throw away the ${supCount(l.item, l.left, l.insulin)} left in this box${l.expiry ? ` (expiry ${fmtDate(l.expiry)})` : ""}?`, { title: "Throw away", confirmText: "Throw away", danger: true }))) return;
    changeSupplies(fixLot(state.settings.supplies, lotId, { count: 0 }), `Threw away ${supCount(l.item, l.left, l.insulin)}`);
  }
  // Correct what is left in a box, or its expiry date
  function openSupplyLotSheet(lotId) {
    const l = findLot(lotId);
    if (!l) return;
    const api = supplySheet({
      id: "suplot", title: `Change: ${lotName(l, supInsulin)}`, saveText: "Save",
      body: `${supNumField("suplot-left", "Left in this box", supUnit(l.item), l.left)}
        <div class="field"><label for="suplot-exp">Expiry date</label><input type="date" id="suplot-exp" class="pen-started supply-date" value="${escapeAttr(l.expiry || "")}"></div>
        <p class="basal-hint">Count what's really in the box if it doesn't match. Every injection after now is taken from this number.</p>`,
      onSave(a) {
        const n = supWhole(a.$("#suplot-left").value);
        if (!(n >= 0 && n <= 1000)) return a.error("Type a whole number from 0 to 1000.");
        const exp = a.$("#suplot-exp").value;
        const patch = {};
        if (n !== l.left) patch.count = n;
        if (exp && exp !== l.expiry) patch.expiry = exp;
        if (!Object.keys(patch).length) return a.close();
        const next = fixLot(state.settings.supplies, lotId, patch);
        if (!next) return a.error("That couldn't be saved. Check the date.");
        a.close();
        changeSupplies(next, `${lotName(l, supInsulin)}: ${supCount(l.item, n)} left`);
      }
    });
    return api;
  }
  // 2.142.0: one sheet to take supplies from a place: you see its boxes and say how many of each you took. With `kit` it packs
  // the travel kit (amounts filled in for the days away, to change to what you took); without, it moves between any two places.
  function openSupplyTakeSheet({ from = null, kit = false } = {}) {
    const r = supRule(), byBoxes = !r.countNeedles;
    const places = kit ? homePlaces(r) : shownPlaces(r), TAKE_ROWS = 3;
    const start = supStock().byPlace;
    const adding = kit && !start[TRAVEL_ID].empty;   // more into a kit already packed: nothing filled in
    let src = from || (r.active !== TRAVEL_ID || !kit ? r.active : (r.holiday && r.holiday.home) || places[0].id);
    if (kit && start[src].empty) src = (places.find(p => !start[p.id].empty) || { id: src }).id;
    let dst = kit ? TRAVEL_ID : (places.find(p => p.id !== src) || {}).id;
    let rows = [], groups = [], took = {};
    const touched = new Set(), shown = new Set(), opened = new Set();   // shown: rows past the first few that have been picked; opened: types with every date listed
    const ins = basalPlan(state.settings.basalPlan).insulin, worn = curSensorType();
    const api = supplySheet({
      id: "suptake", title: !kit ? "Move supplies" : adding ? "Add to the travel kit" : "Pack the travel kit", saveText: !kit ? "Move" : adding ? "Add to kit" : "Pack kit",
      body: `${places.length > 1 ? `<div class="field"><span class="field__label">${kit ? "Taking from" : "From"}</span>${supChoices("sup-from", places.map(p => ({ id: p.id, label: p.name })), "From")}</div>` : ""}
        ${kit ? "" : `<div class="field"><span class="field__label">To</span>${supChoices("sup-to", places.map(p => ({ id: p.id, label: p.name })), "To")}</div>`}
        ${kit && !adding ? `${supNumField("suptake-days", "How long you're away", "days", 7)}<p class="basal-hint" id="suptake-why"></p>` : ""}
        ${kit && r.active !== TRAVEL_ID ? `<div class="toggle-row supply-unpack"><span id="suptake-use-label">Use the kit from now</span><label class="switch"><input type="checkbox" id="suptake-use" checked aria-labelledby="suptake-use-label"><span class="switch__track"></span></label></div>
        <p class="basal-hint">Packing ahead? Turn this off, then tap Use it now when you go.</p>` : ""}
        <div class="take-list" id="suptake-list"></div>
        <p class="take-sum" id="suptake-sum" role="status"></p>`,
      onSave(a) {
        if (src === dst) return a.error("Pick two different places.");
        const bad = rows.find(w => !(valOf(w) >= 0));
        if (bad) return a.error("Type whole numbers (0 to leave a box where it is).");
        const over = rows.find(w => valOf(w) > w.max);
        if (over) return a.error(`Only ${over.max} in the ${over.date} box.`);
        const picks = rows.flatMap(w => w.whole ? w.lots.slice(0, valOf(w)).map(l => ({ lot: l.id, count: l.left })) : [{ lot: w.lots[0].id, count: valOf(w) }]).filter(p => p.count > 0);
        if (!picks.length) return a.error(`Tap + on what you're ${kit ? "taking" : "moving"}.`);
        let next = moveLots(state.settings.supplies, { from: src, to: dst, picks }, supStock().rp);
        if (!next) return a.error("These boxes changed while this was open. Close it and try again.");
        const use = !!(a.$("#suptake-use") && a.$("#suptake-use").checked);
        if (use) next = switchPlace(next, TRAVEL_ID);
        const what = tookText();
        a.close();
        changeSupplies(next, kit ? `${adding ? "Added to the travel kit" : use ? "Travel kit packed and in use" : "Travel kit packed"}` : `Moved ${what} to ${placeName(next, dst)}`);
      }
    });
    const valOf = w => took[w.key] === undefined ? 0 : supWhole(took[w.key]);
    const tookOf = g => g.rows.reduce((t, w) => t + (valOf(w) || 0), 0);
    const boxWord = n => `${n} ${n === 1 ? "box" : "boxes"} of needles`;
    const countText = (g, n) => g.item === "needles" && byBoxes ? boxWord(n) : supCount(g.item, n, g.variant);
    const tookText = () => stashList(groups.filter(g => tookOf(g) > 0).map(g => countText(g, tookOf(g))));
    const backOn = days => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const daysNow = () => { const f = api.$("#suptake-days"); const d = f ? parseDecimalInput(f.value) : NaN; return d >= 1 && d <= 365 ? Math.ceil(d) : null; };
    const row = (lots, whole, g, open = false) => {
      const l = lots[0];
      return { key: lots.map(x => x.id).join(","), lots, whole, open, g, max: whole ? lots.length : l.left, step: g.item === "needles" && !whole ? 10 : 1, date: l.expiry ? fmtDate(l.expiry).split(" ").slice(1).join(" ") : "undated" };
    };
    // The place's boxes, as in its own sheet
    const load = () => {
      took = {}; touched.clear(); shown.clear(); opened.clear();
      const st = supStock().byPlace[src];
      groups = supTypeGroups(st).map(g => ({ ...g, variant: hasVariant(g.item) ? g.lots[0].insulin : null }));
      rows = [];
      for (const g of groups) {
        const whole = g.item === "needles" && byBoxes;
        g.rows = [...(g.inUse ? [row([g.inUse], whole, g, true)] : []), ...(whole ? supBatches(g.lots).map(b => row(b.lots, true, g)) : g.lots.map(l => row([l], false, g)))];
        rows.push(...g.rows);
      }
      api.$("#suptake-list").innerHTML = !groups.length ? `<div class="shelf-empty">${supIcon("box")}<p>Nothing in ${escapeHtml(placeName(r, src))}.</p></div>` : groups.map((g, gi) => `<section class="take-group lot-tone--${g.tone}">
          <div class="shelf__head"><span class="shelf__icon" aria-hidden="true">${g.icon}</span><span class="shelf__name">${escapeHtml(g.name)}</span><span class="shelf__total" data-take-total="${gi}"></span></div>
          ${g.rows.map(w => { const l = w.lots[0], [mon, yr] = l.expiry ? fmtDate(l.expiry).split(" ").slice(1) : ["No", "date"], i = rows.indexOf(w);
            const what = `${g.name}, ${l.expiry ? `expires ${fmtDate(l.expiry)}` : "no expiry date"}`;
            return `<div class="take-row" data-take-row="${i}"><span class="cal-chip" aria-hidden="true"><span class="cal-chip__m">${escapeHtml(mon)}</span><span class="cal-chip__y">${escapeHtml(yr)}</span></span>
              <span class="take-row__text"><span class="take-row__left"></span><span class="take-row__note"></span></span>
              <span class="lot-step"><button type="button" class="lot-step__btn" data-take-dec="${i}" aria-label="${escapeAttr(`Take fewer: ${what}`)}">−</button><input type="text" class="take-row__n" inputmode="numeric" autocomplete="off" data-take-n="${i}" aria-label="${escapeAttr(`How many to take: ${what}`)}"><button type="button" class="lot-step__btn" data-take-inc="${i}" aria-label="${escapeAttr(`Take more: ${what}`)}">+</button></span></div>`; }).join("")}
          <button type="button" class="btn btn--ghost take-more" data-take-more="${gi}" hidden></button>
        </section>`).join("");
      suggest();
    };
    // Amounts for the days away, in the types you haven't changed by hand yet
    const suggest = () => {
      const days = daysNow();
      const sug = days && packSuggestion({ days, needlesPerDay: needlesPerDay(state.history), pens: supPensInfo(), sensorDays: sensorRule(state.settings.sensor).wearDays });
      for (const g of groups) {
        const mine = !hasVariant(g.item) || (g.item === "basalPen" ? !ins || g.variant === ins || !g.variant : !g.backup);   // not the other basal insulin, nor backup sensors
        g.need = sug && mine ? sug[g.item] : null;
        if (touched.has(g)) continue;
        const p = g.need ? suggestPicks(g.lots, g.need, { until: backOn(days), whole: g.item === "needles" && byBoxes }) : {};
        for (const w of g.rows) took[w.key] = String(w.whole ? w.lots.filter(l => p[l.id]).length : p[w.lots[0].id] || 0);
      }
      const why = api.$("#suptake-why");
      if (why) why.textContent = days ? `Filled in with twice what you'd use. Change it to what you take: each one leaves ${placeName(r, src)}.` : "Type the days to fill in the amounts, or tap + on what you take.";
      draw();
    };
    const draw = (typing = null) => {
      supPick(api, "sup-from", src); if (!kit) supPick(api, "sup-to", dst);
      const days = daysNow(), until = days ? backOn(days) : null, today = backOn(0);
      rows.forEach((w, i) => {
        const box = api.$(`[data-take-row="${i}"]`), n = valOf(w), l = w.lots[0], inp = box.querySelector("input");
        if (inp !== typing) inp.value = took[w.key] === undefined ? "0" : took[w.key];
        box.classList.toggle("is-taken", n > 0);
        box.querySelector("[data-take-dec]").disabled = !(n > 0);
        box.querySelector("[data-take-inc]").disabled = n >= w.max;
        const left = w.max - (n || 0), unit = x => w.whole ? (x === 1 ? "box" : "boxes") : supUnit(w.g.item).replace(/s$/, x === 1 ? "" : "s");
        box.querySelector(".take-row__left").textContent = !(n >= 0) || left < 0 ? `Only ${w.max} here` : n > 0 ? `${w.max} ${unit(w.max)}, leaves ${left}` : `${w.max} ${unit(w.max)} here`;
        const bad = l.expiry && l.expiry < today, soon = !bad && until && l.expiry && l.expiry < until;
        const note = box.querySelector(".take-row__note");
        note.textContent = w.open ? "The box in use" : bad ? "Past its date" : soon ? "Expires before you're back" : "";
        note.className = `take-row__note${bad ? " is-bad" : soon ? " is-soon" : ""}`;
      });
      // A long list shows the first few dates and whatever is picked; the rest on request
      groups.forEach((g, gi) => {
        g.rows.forEach(w => { if (valOf(w) > 0) shown.add(w); });
        const hide = opened.has(g) || g.rows.length <= TAKE_ROWS + 1 ? [] : g.rows.filter((w, i) => i >= TAKE_ROWS && !shown.has(w));
        g.rows.forEach(w => { api.$(`[data-take-row="${rows.indexOf(w)}"]`).hidden = hide.includes(w); });
        const more = api.$(`[data-take-more="${gi}"]`);
        more.hidden = !hide.length; more.textContent = `Show ${hide.length} more`;
      });
      groups.forEach((g, i) => { const n = tookOf(g), needN = g.need && g.item === "needles" && byBoxes ? Math.ceil(g.need / 100) : g.need; api.$(`[data-take-total="${i}"]`).innerHTML = `${kit ? "Taking" : "Moving"} <b>${n}</b>${needN ? `, about ${needN} advised` : ""}`; });
      const t = tookText();
      api.$("#suptake-sum").textContent = !groups.length ? "" : t ? `${kit ? "Taking" : "Moving"} ${t} from ${placeName(r, src)}${kit ? "" : ` to ${placeName(r, dst)}`}.` : "Nothing picked yet.";
    };
    const set = (i, v, typing = null) => { const w = rows[i]; took[w.key] = v; touched.add(w.g); api.error(""); draw(typing); };
    api.backdrop.addEventListener("click", e => {
      const f = e.target.closest("[data-sup-from]"); if (f) { src = f.dataset.supFrom; if (dst === src) dst = (places.find(p => p.id !== src) || {}).id; api.error(""); return load(); }
      const to = e.target.closest("[data-sup-to]"); if (to) { if (to.dataset.supTo === src) return api.error("Pick two different places."); dst = to.dataset.supTo; api.error(""); return draw(); }
      const more = e.target.closest("[data-take-more]"); if (more) { opened.add(groups[more.dataset.takeMore]); return draw(); }
      const dec = e.target.closest("[data-take-dec]"); if (dec) { const w = rows[dec.dataset.takeDec]; return set(dec.dataset.takeDec, String(Math.max(0, (valOf(w) || 0) - w.step))); }
      const inc = e.target.closest("[data-take-inc]"); if (inc) { const w = rows[inc.dataset.takeInc]; return set(inc.dataset.takeInc, String(Math.min(w.max, (valOf(w) || 0) + w.step))); }
    });
    api.backdrop.addEventListener("input", e => {
      if (e.target.id === "suptake-days") { api.error(""); return suggest(); }
      if (e.target.dataset.takeN !== undefined) set(e.target.dataset.takeN, e.target.value.trim() || "0", e.target);
    });
    api.backdrop.addEventListener("focusin", e => { if (e.target.dataset && e.target.dataset.takeN !== undefined) e.target.select(); });
    load();
  }
  // What a place holds, in words, e.g. ["1 box of needles", "3 bolus pens"]
  function supHeldTexts(st) {
    return supTypeGroups(st).map(g => {
      const n = g.lots.reduce((t, l) => t + l.left, 0) + (g.inUse ? g.inUse.left : 0);
      if (g.item !== "needles") return supCount(g.item, n, hasVariant(g.item) ? g.lots[0].insulin : null);
      const b = g.lots.length + (g.inUse ? 1 : 0);
      return supRule().countNeedles ? supCount("needles", n) : `${b} ${b === 1 ? "box" : "boxes"} of needles`;
    });
  }
  // 2.142.0: what's left in the travel kit joins the stash where you are. Nothing is picked for you: a wrong tap would put it in the wrong city.
  function openKitMergeSheet() {
    const r = supRule(), homes = homePlaces(r);
    let dst = homes.length === 1 ? homes[0].id : null;
    const held = supHeldTexts(supStock().byPlace[TRAVEL_ID]);
    const api = supplySheet({
      id: "supmerge", title: "Merge the travel kit", saveText: "Merge",
      body: `<p class="basal-hint">${held.length ? `Left in the kit: ${escapeHtml(stashList(held))}.` : "The travel kit is empty."}</p>
        <div class="field"><span class="field__label">Merge into</span>${supChoices("sup-to", homes.map(p => ({ id: p.id, label: p.name })), "Merge into")}</div>
        <p class="take-sum" id="supmerge-after" role="status"></p>`,
      onSave(a) {
        if (!dst) return a.error("Pick the stash you're putting it in.");
        const next = mergeKit(state.settings.supplies, { to: dst });
        a.close();
        changeSupplies(next, `${held.length ? `Travel kit merged into ${placeName(r, dst)}` : `Using ${placeName(r, dst)}`}`);
      }
    });
    const draw = () => {
      supPick(api, "sup-to", dst);
      if (!dst) { api.$("#supmerge-after").textContent = "Everything keeps its expiry date."; return; }
      const next = suppliesRule(mergeKit(r, { to: dst })), now = Date.now();
      const after = supHeldTexts(placeStock(next, dst, replay(next, state.history, now), { now }));
      api.$("#supmerge-after").textContent = `${placeName(r, dst)} will have ${stashList(after) || "nothing"}${next.active === dst ? ", and is used from now" : ""}.`;
    };
    api.backdrop.addEventListener("click", e => { const t = e.target.closest("[data-sup-to]"); if (t) { dst = t.dataset.supTo; api.error(""); draw(); } });
    draw();
  }
  // Places: add, rename, remove (only an empty one that isn't in use)
  function openSupplyPlacesSheet() {
    const api = supplySheet({
      id: "supplaces", title: "Places",
      body: `<p class="basal-hint">Where you keep supplies. The travel kit is always there, for holidays.</p><div class="supply-lots" id="supplaces-list"></div>
        <div class="pen-actions supply-actions"><button type="button" class="btn btn--secondary" id="supplaces-add">Add a place</button></div>`,
      onClose() { supplySheetRefresh = null; }
    });
    const draw = () => {
      const r = supRule();
      api.$("#supplaces-list").innerHTML = homePlaces(r).map(p => `<div class="supply-lot"><div class="supply-lot__text"><b>${escapeHtml(p.name)}</b>${p.id === r.active ? `<span>In use</span>` : ""}</div>
        <div class="supply-lot__btns"><button type="button" class="reminder-btn" data-place-rename="${escapeAttr(p.id)}">Rename</button><button type="button" class="reminder-btn" data-place-remove="${escapeAttr(p.id)}">Remove</button></div></div>`).join("");
    };
    supplySheetRefresh = draw;
    api.backdrop.addEventListener("click", async e => {
      if (e.target.closest("#supplaces-add")) {
        const name = await dialogs.prompt("Name of the place, e.g. Office or Mum's house.", { title: "Add a place", confirmText: "Add" });
        if (name == null) return;
        const next = addPlace(state.settings.supplies, name);
        if (!next) return dialogs.alert(`That name is empty or already used, or there are already ${MAX_PLACES} places.`, { title: "Add a place" });
        return changeSupplies(next, `Added ${String(name).trim()}`);
      }
      const rn = e.target.closest("[data-place-rename]");
      if (rn) {
        const id = rn.dataset.placeRename;
        const name = await dialogs.prompt("New name for this place.", { title: "Rename", value: placeName(supRule(), id), confirmText: "Save" });
        if (name == null) return;
        const next = renamePlace(state.settings.supplies, id, name);
        if (!next) return dialogs.alert("That name is empty or already used.", { title: "Rename" });
        return changeSupplies(next, `Renamed to ${String(name).trim()}`);
      }
      const rm = e.target.closest("[data-place-remove]");
      if (rm) {
        const id = rm.dataset.placeRemove, r = supRule();
        const next = removePlace(r, id, state.history);
        if (!next) return dialogs.alert(id === r.active ? "This is where you are now. Switch to another place first." : "Only an empty place can be removed (and not the last one). Move or throw away what's in it first.", { title: "Remove place" });
        return changeSupplies(next, `Removed ${placeName(r, id)}`);
      }
    });
    draw();
  }

  // 2.92.0: "Start a new pen": which box it comes from. The place you're in first, the box expiring first picked for you;
  // a box past its date is shown but never picked for you; "Not from my supplies" starts the pen without taking one.
  function openNewPenSheet(kind) {
    const item = kind === "bolus" ? "bolusPen" : "basalPen";
    const insulin = kind === "basal" ? penInsulin(kind) : null;
    const { r, rp } = supStock();
    const choices = penChoices(r, rp, item, insulin);
    const suggested = choices.find(c => c.suggested);
    let pick = suggested ? suggested.lot.id : "none";
    const s = penStatusFor(kind);
    const what = kind === "basal" && insulin ? `${supInsulin(insulin)} pen` : `${kind} pen`;
    const row = c => {
      const d = c.daysToExpiry;
      const exp = !c.lot.expiry ? "No expiry date" : c.expired ? `Expired ${fmtDate(c.lot.expiry)}` : `Expires ${fmtDate(c.lot.expiry)}${d != null && d <= EXPIRY_SOON_DAYS ? ` (in ${d} ${d === 1 ? "day" : "days"})` : ""}`;
      return `<button type="button" class="supply-pick${c.expired ? " supply-pick--bad" : ""}" data-pen-lot="${escapeAttr(c.lot.id)}">
        <span class="supply-pick__main"><b>${escapeHtml(exp)}</b>${c.suggested ? `<span class="supply-tag">Use first</span>` : ""}</span>
        <span class="supply-pick__sub">${escapeHtml(`${supCount(item, c.lot.left, c.lot.insulin)} left in this box, ${c.placeName}`)}</span></button>`;
    };
    const here = choices.filter(c => c.here), away = choices.filter(c => !c.here);
    const api = supplySheet({
      id: "supnew", title: `Start a new ${what}`, saveText: "Start new pen",
      body: `${s.tracking ? `<div class="pen-graphic pen-graphic--sheet pen-graphic--${kind}${penBrandClass(kind)}${s.empty ? " pen-graphic--empty" : s.reason ? " pen-graphic--low" : ""}" aria-hidden="true">${penPictureSvg(penFraction(s), kind)}</div><p class="basal-hint">${escapeHtml(`Now: ${penSummary(s)}`)}</p>` : ""}
        <span class="field__label">Take it from</span>
        <div class="supply-picks" role="radiogroup" aria-label="Which box the new pen comes from">
          ${here.length ? here.map(row).join("") : `<p class="supply-empty">${escapeHtml(`No spare ${what}s in ${placeName(r, r.active)}.`)}</p>`}
          ${away.length ? `<span class="supply-picks__group">Somewhere else</span>${away.map(row).join("")}` : ""}
          <button type="button" class="supply-pick" data-pen-lot="none"><span class="supply-pick__main"><b>Not from my supplies</b></span><span class="supply-pick__sub">A pen you got some other way: nothing is taken off</span></button>
        </div>`,
      onSave(a) {
        a.close();
        doStartNewPen(kind, pick === "none" ? false : pick);
      }
    });
    const draw = () => api.$$("[data-pen-lot]").forEach(b => { const on = b.dataset.penLot === pick; b.classList.toggle("is-active", on); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on)); });
    api.backdrop.addEventListener("click", e => { const b = e.target.closest("[data-pen-lot]"); if (b) { pick = b.dataset.penLot; draw(); } });
    draw();
  }

  // ================= Glucose sensor (2.95.0) =================
  // The CGM sensor being worn: days left on a dial in Settings > Dosing > Glucose sensor, a Calculator warning in its last
  // day (and once it has ended), and New sensor, which takes a spare from the supplies (box picked like a pen). It never
  // reads the sensor and never changes a dose. All function declarations: the start-up notice uses them (TDZ).
  function sensorNow() { return sensorStatus(state.settings.sensor); }
  function sensorWhen(ts) { return `${new Date(ts).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(ts)}`; }
  function sensorDialSvg(s) {
    const R = 46, C = 2 * Math.PI * R, days = s.rule.wearDays;
    let ticks = "";
    for (let i = 0; i < Math.ceil(days); i++) {
      const a = (i / days) * 2 * Math.PI - Math.PI / 2, x1 = 60 + 53 * Math.cos(a), y1 = 60 + 53 * Math.sin(a), x2 = 60 + 57 * Math.cos(a), y2 = 60 + 57 * Math.sin(a);
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="sensor-svg__tick"/>`;
    }
    const ms = s.inGrace ? s.graceEndsAt - Date.now() : s.msLeft;
    const big = s.ended ? "0" : ms >= 86400000 ? String(Math.floor(ms / 86400000)) : String(Math.max(0, Math.floor(ms / 3600000)));
    const small = s.ended ? "ended" : s.inGrace ? "h of grace" : ms >= 86400000 ? (big === "1" ? "day left" : "days left") : (big === "1" ? "hour left" : "hours left");
    return `<svg class="sensor-svg" viewBox="0 0 120 120" role="presentation" focusable="false">
      <circle cx="60" cy="60" r="${R}" class="sensor-svg__track"/>
      <circle cx="60" cy="60" r="${R}" class="sensor-svg__arc" stroke-dasharray="${C.toFixed(2)}" style="stroke-dashoffset:${C.toFixed(2)}" transform="rotate(-90 60 60)" data-c="${C.toFixed(2)}"/>
      ${ticks}
      <text x="60" y="62" class="sensor-svg__big">${big}</text>
      <text x="60" y="80" class="sensor-svg__small">${small}</text>
    </svg>`;
  }
  function drawSensorDial(box, s) {
    if (!box) return;
    box.classList.toggle("sensor-dial--soon", !!(s.soon || s.inGrace) && !s.ended);
    box.classList.toggle("sensor-dial--ended", !!s.ended);
    box.innerHTML = sensorDialSvg(s);
    const arc = box.querySelector(".sensor-svg__arc"), c = Number(arc.dataset.c);
    requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.strokeDashoffset = String(c * (1 - s.fraction)); }));   // sweeps to the time left
  }
  function renderSensorSettings() {
    const tg = el("sensor-toggle");
    if (!tg) return;
    const r = sensorRule(state.settings.sensor), s = sensorNow();
    tg.checked = r.enabled;
    el("sensor-fields").hidden = !r.enabled;
    if (!r.enabled) return;
    const sel = el("sensor-type");
    if (document.activeElement !== sel) sel.value = r.type;
    el("sensor-days-field").hidden = r.type !== "other";
    const days = el("sensor-days");
    if (document.activeElement !== days) days.value = String(r.wearDays);
    const started = el("sensor-started");
    if (document.activeElement !== started) started.value = r.startedAt ? toDatetimeLocalValue(r.startedAt) : "";
    if (el("sensor-auto-status")) el("sensor-auto-status").textContent = sensorAutoText();   // 2.96.0
    const status = el("sensor-status"), det = el("sensor-detail");
    if (!s.tracking) { status.textContent = "Tap New sensor when you put one on."; det.textContent = ""; el("sensor-dial").innerHTML = ""; return; }
    const left = sensorLeftText(s);
    status.textContent = left.charAt(0).toUpperCase() + left.slice(1) + ".";
    status.classList.toggle("pen-status--low", !!(s.soon || s.inGrace || s.ended));
    det.textContent = `${sensorTypeName(r.type)}, day ${Math.min(s.dayNumber, Math.ceil(r.wearDays))} of ${r.wearDays}. ${s.ended ? "Ended" : "Ends"} ${sensorWhen(s.ended ? s.graceEndsAt : s.endsAt)}${r.graceHours && !s.ended ? `, then ${r.graceHours} h of grace` : ""}.`;
    drawSensorDial(el("sensor-dial"), s);
  }
  function saveSensor(patch) {
    const before = sensorRule(state.settings.sensor);
    const next = sensorRule({ ...before, ...patch });
    if (JSON.stringify(next) !== JSON.stringify(before)) { state.settings.sensor = next; saveState(); }
    renderSensorSettings(); renderPenNotice(); queueDosingSummaries();
  }
  function startNewSensor() {
    if (supRule().enabled) return openNewSensorSheet();
    doStartNewSensor(false);
  }
  // lot: the box it came from; null = the box expiring first where you are; false = not from your supplies
  function doStartNewSensor(lot) {
    const before = structuredClone(state.settings.sensor), suppliesBefore = structuredClone(state.settings.supplies);
    const at = Date.now();
    const r = supRule();
    // 2.98.0: a backup of another type (a Libre 2 when you wear Libre 3) makes the new sensor that type
    const picked = lot ? supStock().rp.lots.find(x => x.id === lot) : null;
    const type = picked && picked.insulin && SENSOR_TYPES.some(t => t.id === picked.insulin) ? picked.insulin : sensorRule(state.settings.sensor).type;
    state.settings.sensor = newSensor({ ...sensorRule(state.settings.sensor), type }, at);
    let spare = "";
    if (lot !== false && r.enabled) {
      state.settings.supplies = usePen(r, "sensors", sensorRule(state.settings.sensor).type, at, lot || null);
      const st = supStock();
      const l = lot && st.rp.lots.find(x => x.id === lot);
      spare = l ? `, ${l.left} left in that box` : st.byPlace[r.active] ? `, ${supAvailable(st.byPlace[r.active], "sensors", curSensorType())} spare in ${placeName(r, r.active)}` : "";
    }
    saveState(); renderSensorSettings(); renderSupplySettings(); renderPenNotice(); queueDosingSummaries();
    const s = sensorNow();
    showUndoToast(`New sensor started: ends ${sensorWhen(s.endsAt)}${spare}`, () => { state.settings.sensor = before; state.settings.supplies = suppliesBefore; saveState(); renderSensorSettings(); renderSupplySettings(); renderPenNotice(); queueDosingSummaries(); });
  }
  function openNewSensorSheet() {
    const { r, rp } = supStock();
    const choices = penChoices(r, rp, "sensors", curSensorType());   // the type you wear (and boxes with no type set)
    const suggested = choices.find(c => c.suggested);
    let pick = suggested ? suggested.lot.id : "none";
    const s = sensorNow();
    const row = c => {
      const d = c.daysToExpiry;
      const exp = !c.lot.expiry ? "No expiry date" : c.expired ? `Expired ${fmtDate(c.lot.expiry)}` : `Expires ${fmtDate(c.lot.expiry)}${d != null && d <= EXPIRY_SOON_DAYS ? ` (in ${d} ${d === 1 ? "day" : "days"})` : ""}`;
      return `<button type="button" class="supply-pick${c.expired ? " supply-pick--bad" : ""}" data-pen-lot="${escapeAttr(c.lot.id)}">
        <span class="supply-pick__main"><b>${escapeHtml(exp)}</b>${c.suggested ? `<span class="supply-tag">Use first</span>` : ""}</span>
        <span class="supply-pick__sub">${escapeHtml(`${supCount("sensors", c.lot.left, c.lot.insulin)} left in this box, ${c.placeName}${c.backup ? ", backup" : ""}`)}</span></button>`;
    };
    const here = choices.filter(c => c.here && !c.backup), away = choices.filter(c => !c.here && !c.backup), backups = choices.filter(c => c.backup);
    const api = supplySheet({
      id: "supsens", title: "Start a new sensor", saveText: "Start new sensor",
      body: `${s.tracking ? `<div class="sensor-dial sensor-dial--sheet" id="supsens-dial" aria-hidden="true"></div><p class="basal-hint">${escapeHtml(`Now: ${sensorLeftText(s)}.`)}</p>` : ""}
        <span class="field__label">Take it from</span>
        <div class="supply-picks" role="radiogroup" aria-label="Which box the new sensor comes from">
          ${here.length ? here.map(row).join("") : `<p class="supply-empty">${escapeHtml(`No spare ${curSensorType() ? `${supInsulin(curSensorType())} ` : ""}sensors in ${placeName(r, r.active)}.`)}</p>`}
          ${away.length ? `<span class="supply-picks__group">Somewhere else</span>${away.map(row).join("")}` : ""}
          ${backups.length ? `<span class="supply-picks__group">Backup: another sensor (the new one is then tracked as that type)</span>${backups.map(row).join("")}` : ""}
          <button type="button" class="supply-pick" data-pen-lot="none"><span class="supply-pick__main"><b>Not from my supplies</b></span><span class="supply-pick__sub">A sensor you got some other way: nothing is taken off</span></button>
        </div>`,
      onSave(a) { a.close(); doStartNewSensor(pick === "none" ? false : pick); }
    });
    if (s.tracking) drawSensorDial(api.$("#supsens-dial"), s);
    const draw = () => api.$$("[data-pen-lot]").forEach(b => { const on = b.dataset.penLot === pick; b.classList.toggle("is-active", on); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on)); });
    api.backdrop.addEventListener("click", e => { const b = e.target.closest("[data-pen-lot]"); if (b) { pick = b.dataset.penLot; draw(); } });
    draw();
  }
  // Calculator: in its last day, in a grace period, or ended
  function sensorNoticeRows() {
    const s = sensorNow();
    if (!s.tracking || !(s.soon || s.inGrace || s.ended) || sensorSuggestion) return [];   // a "New sensor?" question already covers it
    const stateKey = s.ended ? "ended" : s.inGrace ? "grace" : "soon";
    const key = `${s.startedAt}:${stateKey}`;
    if (readPenDismissed().sensor === key) return [];
    const head = s.ended ? "Sensor ended: start a new one" : s.inGrace ? "Sensor in its grace period: start a new one" : `Sensor ends in ${sensorLeftText(s).replace(/ left$/, "")}: have a new one ready`;
    const text = `${sensorTypeName(s.rule.type)}, ${s.ended ? "ended" : "ends"} ${sensorWhen(s.ended ? s.graceEndsAt : s.endsAt)}.`;
    return [`<div class="pen-notice__row"><div class="reminder-card__text"><b>${escapeHtml(head)}</b><span>${escapeHtml(text)}</span></div>
      <div class="reminder-card__btns"><button type="button" class="reminder-btn" data-sensor-new="1">Start new sensor</button><button type="button" class="reminder-btn" data-sensor-dismiss="${escapeAttr(key)}">Dismiss</button></div></div>`];
  }
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-sensor-new], [data-sensor-dismiss]");
    if (!t) return;
    if (t.dataset.sensorNew) return startNewSensor();
    setDismissed("sensor", t.dataset.sensorDismiss);
    renderPenNotice();
  });
  // ---- Finding the sensor start by itself (2.96.0) ----
  // Nightscout first: a "Sensor Change" / "Sensor Start" newer than the start we have is used straight away (with Undo).
  // Otherwise the stored readings of the last 7 days are searched for a new sensor's warm-up gap, which is only offered on the
  // Calculator ("New sensor?") because a phone left off looks the same. Checked when the app opens or comes back, at most every
  // 30 minutes (battery), and by Check now. Kept on this device: when it last checked, and what was turned down.
  function readSensorCheck() { try { const o = JSON.parse(store.getItem(SENSOR_CHECK_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function writeSensorCheck(o) { try { store.setItem(SENSOR_CHECK_KEY, JSON.stringify(o)); } catch (e) { /* checks again next time */ } }
  async function checkSensorStart({ force = false } = {}) {
    const r = sensorRule(state.settings.sensor);
    if (!r.enabled || !nightscoutConfigured() || sensorCheckBusy) return null;
    const meta = readSensorCheck();
    if (!force && Date.now() - (meta.at || 0) < 30 * 60000) return null;
    sensorCheckBusy = true;
    const report = { ns: "unknown", gap: null };
    try {
      meta.at = Date.now(); writeSensorCheck(meta);
      let nsChange = null;
      try { nsChange = latestSensorChange(await nsClient.sensorChanges(nsCfg())); report.ns = nsChange == null ? "none" : "found"; }
      catch (e) { report.ns = "error"; diag.log("info", "sensor", "Sensor changes not read from Nightscout: " + ((e && e.message) || e)); }
      let gaps = [];
      const fresh = readSensorCheck();
      const declined = [...(fresh.declined || []), ...(fresh.declinedNs || []), ...syncedSensorDeclines()];
      if (!(nsChange != null && !declined.includes(nsChange))) {
        try { const got = await fetchStoredGlucoseReadings(7); if (got && got.ok) gaps = sensorGaps(got.readings); } catch (e) { /* no readings: nothing to offer */ }
      }
      const advice = sensorStartAdvice(state.settings.sensor, { nsChange, gaps, declined });
      sensorSuggestion = advice && advice.suggest ? advice.suggest : null;
      report.gap = sensorSuggestion;
      if (advice && advice.apply) { applyDetectedSensorStart(advice.apply, "nightscout"); report.applied = advice.apply; }
      fresh.last = { at: Date.now(), ns: report.ns, nsChange, applied: report.applied || null, gap: sensorSuggestion ? sensorSuggestion.startedAt : null };
      writeSensorCheck({ ...readSensorCheck(), last: fresh.last });
      renderPenNotice(); renderSensorSettings();
      return report;
    } finally { sensorCheckBusy = false; }
  }
  // A new sensor found at `ts`: it becomes the start, and one spare of that type leaves the supplies (where you were then)
  function applyDetectedSensorStart(ts, source) {
    const before = structuredClone(state.settings.sensor), suppliesBefore = structuredClone(state.settings.supplies);
    const r = sensorRule(state.settings.sensor);
    state.settings.sensor = { ...r, startedAt: ts };
    const sr = supRule();
    if (sr.enabled) state.settings.supplies = usePen(sr, "sensors", r.type, ts, null);
    sensorSuggestion = null;
    saveState(); renderSensorSettings(); renderSupplySettings(); renderPenNotice(); queueDosingSummaries();
    showUndoToast(`New sensor ${source === "nightscout" ? "found in Nightscout" : "set"}: started ${sensorWhen(ts)}`, () => {
      state.settings.sensor = before; state.settings.supplies = suppliesBefore;
      const m = readSensorCheck();   // undone: don't use that one again by itself
      if (source === "nightscout") m.declinedNs = [...(m.declinedNs || []), ts].slice(-10); else m.declined = [...(m.declined || []), ts].slice(-20);
      writeSensorCheck(m);
      saveState(); renderSensorSettings(); renderSupplySettings(); renderPenNotice(); queueDosingSummaries();
    });
  }
  function syncedSensorDeclines() { return Object.keys(state.dismissed || {}).filter(k => k.startsWith("sensorNo:")).map(k => Number(k.slice(9))); }
  function sensorSuggestionRows() {
    const g = sensorSuggestion;
    if (!g || !sensorRule(state.settings.sensor).enabled || dismissedValue(`sensorNo:${g.startedAt}`) !== undefined) return [];
    return [`<div class="pen-notice__row"><div class="reminder-card__text"><b>New sensor?</b><span>${escapeHtml(`Your readings paused for ${g.gapMin} min from ${sensorWhen(g.startedAt)}, as they do while a new sensor warms up. Count that as the new sensor's start?`)}</span></div>
      <div class="reminder-card__btns"><button type="button" class="reminder-btn" data-sensor-use="${g.startedAt}">Yes, new sensor</button><button type="button" class="reminder-btn" data-sensor-decline="${g.startedAt}">No</button></div></div>`];
  }
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-sensor-use], [data-sensor-decline]");
    if (!t) return;
    if (t.dataset.sensorUse) return applyDetectedSensorStart(Number(t.dataset.sensorUse), "readings");
    const m = readSensorCheck(); m.declined = [...(m.declined || []), Number(t.dataset.sensorDecline)].slice(-20); writeSensorCheck(m);
    setDismissed(`sensorNo:${Number(t.dataset.sensorDecline)}`, 1);   // 2.140.0: not offered on your other devices either
    sensorSuggestion = null; renderPenNotice();
  });
  function sensorAutoText() {
    const last = readSensorCheck().last;
    if (!nightscoutConfigured()) return "Set up Nightscout (Settings > Data) and the start can be found by itself.";
    if (!last) return "Found by itself: from a sensor change in Nightscout, or offered when your readings pause for a new sensor's warm-up.";
    const when = `Checked ${timeAgo(last.at)}`;
    const ns = last.ns === "found" ? `Nightscout's latest sensor change: ${sensorWhen(last.nsChange)}.` : last.ns === "none" ? "Nightscout has no sensor changes, so your readings are watched for a warm-up pause instead." : "Nightscout's sensor changes couldn't be read, so your readings are watched for a warm-up pause instead.";
    return `${when}. ${ns}${last.gap ? " A possible new sensor is waiting for you on the Calculator." : ""}`;
  }
  bind("sensor-check", "click", async () => {
    const btn = el("sensor-check"); btn.disabled = true; btn.textContent = "Checking…";
    try { await checkSensorStart({ force: true }); } finally { btn.disabled = false; btn.textContent = "Check now"; renderSensorSettings(); }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkSensorStart(); });
  setTimeout(() => checkSensorStart(), 8000);   // once the app has opened and signed in

  bind("sensor-toggle", "change", e => {
    const r = sensorRule(state.settings.sensor);
    saveSensor(e.target.checked ? (r.startedAt ? { enabled: true } : { enabled: true, startedAt: Date.now() }) : { enabled: false });
    if (e.target.checked) checkSensorStart({ force: true });   // 2.96.0: look for the real start straight away
  });
  bind("sensor-type", "change", e => saveSensor({ type: e.target.value }));
  bind("sensor-days", "change", e => { const n = parseDecimalInput(e.target.value); if (n >= 1 && n <= 30) saveSensor({ wearDays: n }); else renderSensorSettings(); });
  bind("sensor-days", "focusout", () => renderSensorSettings());
  bind("sensor-started", "change", e => { const ts = new Date(e.target.value).getTime(); if (Number.isFinite(ts) && ts <= Date.now() + 5 * 60000) saveSensor({ startedAt: ts }); });
  bind("sensor-started", "focusout", () => renderSensorSettings());
  bind("sensor-new", "click", () => startNewSensor());

  // ---- Wiring ----
  bind("supply-toggle", "change", e => {
    const r = supRule();
    changeSupplies(e.target.checked ? enableSupplies(r) : { ...r, enabled: false }, null);
    if (e.target.checked && !r.boxes.length) openSupplyBoxSheet();   // first time: start by adding what you have
  });
  bind("supply-where", "click", e => {
    const b = e.target.closest("[data-supply-where]");
    if (!b || b.disabled) return;
    const r = supRule();
    if (b.dataset.supplyWhere === r.active) return;
    changeSupplies(switchPlace(r, b.dataset.supplyWhere), `Using supplies in ${placeName(r, b.dataset.supplyWhere)}`);
  });
    // 2.101.0: the stash setting, saved as you type a valid number; the field is never rebuilt while you're in it
  for (const [id, key, lo, hi] of [["stash-months", "months", 1, 12], ["stash-lead", "leadDays", 0, 60]]) {
    bind(id, "input", e => {
      const v = parseDecimalInput(e.target.value);
      if (!(v >= lo && v <= hi)) return;
      const r = supRule();
      if (r.stash[key] === Math.round(v)) return;
      state.settings.supplies = { ...state.settings.supplies, stash: { ...r.stash, [key]: Math.round(v) } };
      saveState(); renderStash(); renderPenNotice(); queueDosingSummaries();
    });
    bind(id, "blur", () => renderStash());   // an empty or odd value goes back to the saved one
  }
  bind("supply-count-needles", "change", e => {
    const r = supRule();
    // Switching counting back on starts from the boxes as they are now: earlier injections aren't taken off afterwards
    changeSupplies(suppliesRule({ ...r, countNeedles: e.target.checked, needlesFrom: e.target.checked && !r.countNeedles ? Date.now() : r.needlesFrom }), e.target.checked ? "Needles counted again for each injection" : "Needles kept as whole boxes");
  });
  bind("supply-kit", "click", e => {   // 2.142.0
    const b = e.target.closest("[data-kit]");
    if (!b) return;
    if (b.dataset.kit === "pack") return openSupplyTakeSheet({ kit: true });
    if (b.dataset.kit === "merge") return openKitMergeSheet();
    changeSupplies(switchPlace(supRule(), TRAVEL_ID), "Using the travel kit");
  });
  bind("supply-places", "click", e => { const p = e.target.closest("[data-supply-place]"); if (p) openSupplyPlaceSheet(p.dataset.supplyPlace); });
  bind("supply-add", "click", () => openSupplyBoxSheet());
  bind("supply-move", "click", () => openSupplyTakeSheet());
  bind("supply-places-btn", "click", () => openSupplyPlacesSheet());
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-supply-throw], [data-supply-addbox], [data-supply-dismiss]");
    if (!t) return;
    if (t.dataset.supplyThrow) return throwLot(t.dataset.supplyThrow);
    if (t.dataset.supplyAddbox) return openSupplyBoxSheet({ item: t.dataset.supplyAddbox });
    setDismissed(`supply:${t.dataset.supplyDismiss}`, 1);   // old ones are pruned after 60 days
    renderPenNotice();
  });

  // ================= Nightscout sync =================
  // Sends the carbs + total insulin (and glucose, if a correction was used) for
  // each logged meal to your own Nightscout site, as a standard "Meal Bolus"
  // treatment — the same format apps like Loop and xDrip already use, so it
  // shows up in Nightscout's normal treatment views/reports.




  function nightscoutToken() { return nsToken(state.settings.nightscoutUrl); }
  function nightscoutBaseUrl() { return nsBaseUrl(state.settings.nightscoutUrl); }
  function nightscoutConfigured() { return nsConfigured(state.settings.nightscoutUrl); }
  function nsCfg() { return nightscoutConfigured() ? { baseUrl: nightscoutBaseUrl(), token: nightscoutToken() } : null; }
  const nsFormat = () => (state.settings.nsFormat === "split" ? "split" : "combined");

  // Human wording for a Nightscout failure.
  function friendlyNsError(err) {
    if (!err) return "Something went wrong talking to Nightscout.";
    if (err.kind === "http") {
      return (err.status === 401 || err.status === 403)
        ? `Nightscout rejected the token (HTTP ${err.status}) — check it in Settings.`
        : `Nightscout responded with an error (HTTP ${err.status}).`;
    }
    if (err.kind === "proxy") return err.message;
    if (err.kind === "config") return "Nightscout isn't set up yet.";
    return /not signed in/.test(err.message || "")
      ? "Couldn't reach Nightscout directly (likely CORS) — sign in to Cloud Sync in Settings to fetch through Supabase instead."
      : "Couldn't reach Nightscout — this usually means CORS is blocking it, and the Supabase proxy isn't available either. You can still enter your glucose manually.";
  }

  // Recent glucose history for the trend graph.
  // ---- our own glucose history, backed by Supabase when signed in ----
  // Persist whatever Nightscout hands back, so graphs and future stats read from data we
  // control instead of re-fetching (and re-trusting) Nightscout every single time.
  async function saveGlucoseReadings(entries) {
    if (!supabaseClient || !currentUser) return { ok: true, saved: 0 }; // this table only exists for signed-in accounts
    const rows = entriesToGlucoseRows(entries, currentUser.id);
    if (rows.length === 0) return { ok: true, saved: 0 };
    try {
      const { error } = await supabaseClient.from("glucose_readings").upsert(rows, { onConflict: "user_id,at" });
      if (error) { diag.log("warn", "glucose-db", "Couldn't save glucose readings: " + (error.message || error)); return { ok: false, saved: 0, error: error.message || String(error) }; }
      glucoseReadingsCache.clear(); // new data invalidates every cached window
      return { ok: true, saved: rows.length };
    } catch (e) {
      const msg = (e && e.message) || String(e);
      diag.log("warn", "glucose-db", "Couldn't save glucose readings: " + msg);
      return { ok: false, saved: 0, error: msg };
    }
  }
  async function getLatestStoredGlucoseAt() {
    try {
      const { data, error } = await supabaseClient.from("glucose_readings").select("at").eq("user_id", currentUser.id).order("at", { ascending: false }).limit(1).maybeSingle();
      return error || !data ? null : data.at;
    } catch (e) { return null; }
  }
  async function getOldestStoredGlucoseAt() {
    try {
      const { data, error } = await supabaseClient.from("glucose_readings").select("at").eq("user_id", currentUser.id).order("at", { ascending: true }).limit(1).maybeSingle();
      return error || !data ? null : data.at;
    } catch (e) { return null; }
  }

  /** Pages backward through Nightscout history from `before`, saving as it goes, until either
   * `cutoffMs` is reached, history is exhausted, or the safety cap kicks in. Shared by the
   * backfill button (always runs) and ensureGlucoseCoverage (only runs when actually needed). */
  async function pageBackwardImporting(cfg, cutoffMs) {
    let before = Date.now() + 60_000;
    let fetched = 0, saved = 0, saveFailures = 0, lastSaveError = null;
    for (let i = 0; i < 200; i++) { // safety cap -- 200 batches of 1000 is 200k readings, far beyond any realistic need
      let r;
      try { r = await nsClient.read(cfg, 1000, { before }); }
      catch (e) { return { fetched, saved, reason: friendlyNsError(e) }; }
      if (!r.entries.length) break; // Nightscout has nothing older than `before` -- history exhausted
      fetched += r.entries.length;
      const result = await saveGlucoseReadings(r.entries);
      if (result.ok) saved += result.saved;
      else {
        saveFailures++;
        lastSaveError = result.error;
        // A couple of failures could be transient; a run of them means something is
        // fundamentally broken (the table doesn't exist, a bad RLS policy, etc.) -- stop
        // rather than "successfully" fetching thousands more readings we can't actually store.
        if (saveFailures >= 3) return { fetched, saved, reason: `Couldn't save to the database: ${lastSaveError}` };
      }
      const dates = r.entries.map(e => e.date).filter(d => typeof d === "number");
      const oldest = dates.length ? Math.min(...dates) : null;
      if (oldest == null || oldest >= before) break; // no progress -- stop rather than loop forever
      before = oldest;
      if (before <= cutoffMs || r.entries.length < 1000) break;
    }
    return { fetched, saved, reason: saveFailures > 0 ? `${saveFailures} batch(es) failed to save: ${lastSaveError}` : undefined };
  }

  /** Makes sure our database has at least `hours` worth of recent history for this account,
   * doing as little work as possible: a cheap "catch up since our latest point" when we
   * already have enough depth, or a full paginated pull when we don't (e.g. right after
   * signing in, before any backfill). Silent/best-effort -- callers read the DB afterward
   * regardless of whether this fully succeeded. */
  async function ensureGlucoseCoverage(hours) {
    if (!supabaseClient || !currentUser || !nightscoutConfigured()) return;
    const cfg = nsCfg();
    const sinceMs = Date.now() - hours * 3600_000;
    try {
      const [latestAt, oldestAt] = await Promise.all([getLatestStoredGlucoseAt(), getOldestStoredGlucoseAt()]);
      if (oldestAt && new Date(oldestAt).getTime() <= sinceMs) {
        // Already covered -- just catch up anything newer than our latest stored point.
        const r = latestAt
          ? await nsClient.read(cfg, 1000, { after: new Date(latestAt).getTime() + 1000 })
          : await nsClient.read(cfg, Math.min(hours * 12, 1000));
        if (r.entries.length) await saveGlucoseReadings(r.entries);
        return;
      }
    } catch (e) { /* fall through to a full paginated pull below */ }
    await pageBackwardImporting(cfg, sinceMs);
  }

  /** hours: how far back the caller wants to show. When signed in, this reads from our own
   * database (fast, robust, works even if Nightscout is briefly down) after ensuring that
   * database actually covers the requested window. In local-only mode (no cloud sign-in --
   * there's nowhere to store a history) it falls back to asking Nightscout directly, same as
   * before this existed. */
  /** Always fetches this window fresh, directly from Nightscout, rather than asking "do we
   * already have enough stored?" -- that coverage question is exactly what could let a stale,
   * sparse database win over what Nightscout actually has right now. This viewer only ever
   * shows up to 24 hours, which Nightscout returns in a single request anyway, so there's no
   * real pagination/speed reason to prefer the database here the way the much bigger History
   * tab needs to. Still saves what it gets (fire-and-forget) so the database that DOES benefit
   * from density -- the History tab -- keeps accumulating real readings over time. */
  async function fetchGlucoseHistory(hours) {
    if (!nightscoutConfigured()) return { ok: false, reason: "Nightscout isn't set up yet." };
    if (hours <= 24) {
      // Up to a day comes from the shared store: instant when it is fresh, one quiet refresh when it isn't, and the saved readings
      // (flagged stale) when Nightscout can't be reached.
      const r = await refreshGlucoseStore({ maxAgeMs: 45000 });
      const entries = glucoseEntriesWithin(hours);
      if (!r.ok && !entries.length) return { ok: false, reason: r.reason };
      return { ok: true, entries, stale: !r.ok, reason: r.reason };
    }
    try {
      const r = await nsClient.read(nsCfg(), Math.min(hours * 12 + 12, 1000)); // +12 is a small safety margin, not load-bearing -- 24h at a 5-min interval is ~288, nowhere near Nightscout's own 1000 cap
      if (r.entries.length) saveGlucoseReadings(r.entries);
      return { ok: true, entries: preferLiveEntries(r.entries) };
    } catch (e) { return { ok: false, reason: friendlyNsError(e) }; }
  }

  /** Explicit, always-runs pull of as much history as Nightscout will give (the Settings
   * button) -- as opposed to ensureGlucoseCoverage, which skips the work when we already
   * have enough. Reports how much it actually imported. */
  async function backfillGlucoseHistory(days = 90) {
    if (!supabaseClient || !currentUser) return { ok: false, reason: "Sign in to Cloud Sync first." };
    if (!nightscoutConfigured()) return { ok: false, reason: "Set up Nightscout first." };
    const { fetched, saved, reason } = await pageBackwardImporting(nsCfg(), Date.now() - days * 86400_000);
    if (reason) return { ok: saved > 0, imported: saved, fetched, reason };
    return { ok: true, imported: saved, fetched };
  }

  /** Readings for the History > Glucose tab: ensures coverage, then reads the window straight
   * from our database as { at (ms), mgdl } pairs -- the shape js/glucose-stats.js expects. */
  // In-memory only (never persisted): avoids re-fetching + re-paginating the same window
  // repeatedly when switching between tabs/views/band presets within one visit. Cleared
  // whenever a fresh reading is saved, so it can never show stale data as if it were current.
  // ---- Glucose history kept on this device (2.114.0) ----
  // A Supabase project enforces its own server-side max-rows cap (Project Settings > API > "Max Rows", 1000 by default) that a
  // client .limit() can request FEWER rows than but never override, so every download is paged with .range(), a few pages at a
  // time. The cap is only a runaway guard (it was once 30,000, which cut a 90-day window short).
  const GLU_PAGE = 1000, GLU_HARD_CAP = 400000, GLU_PARALLEL = 8, GLU_COLS = "at, mgdl, direction, inserted_at";
  async function pagedGlucose(buildQuery, countQuery) {
    const { count, error: countErr } = await countQuery();
    if (countErr) throw countErr;
    const total = Math.min(count || 0, GLU_HARD_CAP);
    const pageTotal = total === 0 ? 0 : Math.ceil(total / GLU_PAGE);
    const pages = [];
    for (let start = 0; start < pageTotal; start += GLU_PARALLEL) {
      pages.push(...await Promise.all(Array.from({ length: Math.min(GLU_PARALLEL, pageTotal - start) }, (_, k) => buildQuery().range((start + k) * GLU_PAGE, (start + k) * GLU_PAGE + GLU_PAGE - 1))));
    }
    const firstError = pages.find(p => p.error);
    if (firstError) throw firstError.error;
    return pages.flatMap(p => p.data || []);
  }
  const glucoseHistory = createGlucoseHistoryCache({
    getUserId: () => currentUser && currentUser.id,
    storage: idbGlucoseStorage({ persist: () => !isLockEnabled() }),   // with a passphrase, kept in memory only (never in plain form)
    fetchFull: fromIso => pagedGlucose(
      () => supabaseClient.from("glucose_readings").select(GLU_COLS).eq("user_id", currentUser.id).gte("at", fromIso).order("at"),
      () => supabaseClient.from("glucose_readings").select("at", { count: "exact", head: true }).eq("user_id", currentUser.id).gte("at", fromIso)),
    fetchDelta: (sinceIso, fromIso) => pagedGlucose(
      () => supabaseClient.from("glucose_readings").select(GLU_COLS).eq("user_id", currentUser.id).gte("inserted_at", sinceIso).gte("at", fromIso).order("inserted_at").order("at"),
      () => supabaseClient.from("glucose_readings").select("at", { count: "exact", head: true }).eq("user_id", currentUser.id).gte("inserted_at", sinceIso).gte("at", fromIso)),
    log: (level, msg) => diag.log(level, "glucose-db", msg)
  });
  const glucoseReadingsCache = new Map(); // days -> { readings, at }
  const GLUCOSE_CACHE_TTL_MS = 60_000;

  async function fetchStoredGlucoseReadings(days) {
    if (!supabaseClient || !currentUser) return { ok: false, signIn: true, reason: "Sign in to Cloud Sync to build up glucose history." };
    if (!nightscoutConfigured()) return { ok: false, reason: "Set up Nightscout sync first." };
    const cached = glucoseReadingsCache.get(days);
    if (cached && Date.now() - cached.at < GLUCOSE_CACHE_TTL_MS) return { ok: true, readings: cached.readings };
    await ensureGlucoseCoverage(days * 24);
    try {
      // 2.114.0: the readings are kept on this device and only what was added since the last look is downloaded
      // (js/glucose-history-cache.js). The full window is still downloaded once a day, or when a longer one is asked for.
      const { readings: raw } = await glucoseHistory.readingsSince(Date.now() - days * 86400_000);
      // Live readings first: Nightscout also carries a later, arrow-less copy of the same sensor; those rows are used only
      // where no live reading is near (js/glucose-stats.js preferLiveReadings, 2.53.1).
      const readings = preferLiveReadings(raw).map(r => ({ at: r.at, mgdl: r.mgdl }));
      // Don't cache an empty result: it's most often a transient state (a write just failed, or
      // coverage hasn't caught up yet) rather than a durable "there's truly nothing here" fact,
      // and caching it would block the self-healing retry-on-reopen behavior from ever helping.
      if (readings.length > 0) glucoseReadingsCache.set(days, { readings, at: Date.now() });
      return { ok: true, readings };
    } catch (e) { return { ok: false, reason: "Couldn't load your glucose history." }; }
  }

  // ---- Day view readings (2.56.3) ----
  // The Day view used to load a whole week (or more) through fetchStoredGlucoseReadings: a Nightscout catch-up, a count and
  // several pages, all before drawing, with a 60-second memory cache. Now it asks only for the day on show (usually one page),
  // and today also uses the last-24-hours store, so it can draw before any network request.
  const dayReadingsCache = new Map();   // local midnight -> { readings, at }
  const DAY_CACHE_TODAY_MS = 60_000, DAY_CACHE_PAST_MS = 30 * 60_000, DAY_PAGE = 1000, DAY_MAX_PAGES = 6;
  const dayCoverageTried = new Set();
  const dayCacheTtl = start => start === dayBounds(Date.now()).start ? DAY_CACHE_TODAY_MS : DAY_CACHE_PAST_MS;
  function storeReadingsBetween(start, end) {
    return glucoseStore.entries.filter(e => e.date >= start && e.date < end).map(e => ({ at: e.date, mgdl: e.sgv, direction: e.direction || null }));
  }
  /** What can be shown for this day without any network request: { ok, readings, fresh } or null. */
  function dayReadingsNow(start, end) {
    const c = dayReadingsCache.get(start);
    if (c) return { ok: true, readings: c.readings, fresh: Date.now() - c.at < dayCacheTtl(start) };
    for (const [days, w] of glucoseReadingsCache) {
      if (Date.now() - w.at < GLUCOSE_CACHE_TTL_MS && w.at - days * 86400_000 <= start) return { ok: true, readings: w.readings.filter(r => r.at >= start && r.at < end), fresh: true };
    }
    if (start === dayBounds(Date.now()).start && nightscoutConfigured()) {
      const rs = storeReadingsBetween(start, end);
      if (rs.length) return { ok: true, readings: preferLiveReadings(rs).map(r => ({ at: r.at, mgdl: r.mgdl })), fresh: false };
    }
    return null;
  }
  async function queryDayRows(start, end) {
    const rows = [];
    for (let i = 0; i < DAY_MAX_PAGES; i++) {
      const { data, error } = await supabaseClient.from("glucose_readings").select("at, mgdl, direction").eq("user_id", currentUser.id)
        .gte("at", new Date(start).toISOString()).lt("at", new Date(end).toISOString()).order("at").range(i * DAY_PAGE, i * DAY_PAGE + DAY_PAGE - 1);
      if (error) throw error;
      rows.push(...(data || []));
      if (!data || data.length < DAY_PAGE) break;
    }
    return rows.map(row => ({ at: new Date(row.at).getTime(), mgdl: row.mgdl, direction: row.direction }));
  }
  /** One day of readings: stored ones for that day, plus (for days the 24-hour store covers) the store's own. { ok, readings, reason } */
  async function fetchDayReadings(start, end) {
    if (!nightscoutConfigured()) return { ok: false, reason: "Set up Nightscout sync first." };
    const isToday = start === dayBounds(Date.now()).start;
    const storeRefresh = isToday ? refreshGlucoseStore({ maxAgeMs: 45000 }).catch(() => null) : null;
    const signedIn = !!(supabaseClient && currentUser);
    let rows = [], dbOk = signedIn;
    if (signedIn) {
      try {
        rows = await queryDayRows(start, end);
        // Nothing stored for an earlier day: maybe the database never caught up that far back. Fill it once, then look again.
        if (!rows.length && !isToday && !dayCoverageTried.has(start)) {
          dayCoverageTried.add(start);
          await ensureGlucoseCoverage(Math.ceil((Date.now() - start) / 3600_000) + 1);
          rows = await queryDayRows(start, end);
        }
      } catch (e) { dbOk = false; }
    }
    if (storeRefresh) await storeRefresh;
    const byAt = new Map(storeReadingsBetween(start, end).map(r => [r.at, r]));
    for (const r of rows) byAt.set(r.at, r);
    const merged = [...byAt.values()].filter(r => Number.isFinite(r.at)).sort((a, b) => a.at - b.at);
    if (!dbOk && !(isToday && merged.length)) {
      if (!signedIn) return { ok: false, signIn: true, reason: "Sign in to Cloud Sync to see glucose for earlier days." };
      return { ok: false, reason: "Couldn't load your glucose history." };
    }
    const readings = preferLiveReadings(merged).map(r => ({ at: r.at, mgdl: r.mgdl }));
    if (readings.length) dayReadingsCache.set(start, { readings, at: Date.now() });
    return { ok: true, readings };
  }

  // ---- Apple Health workouts (2.49.0, 2.49.1) ----
  // The Health Webhook iPhone app posts Apple Health data to the health-webhook function, which keeps each delivery in
  // the health_inbox table. Here we read only the workout part of deliveries we haven't seen, add each workout as an
  // activity (js/health-import.js: ids come from Apple Health, so nothing is ever added twice or brought back after a
  // delete) and estimate how hard it was from the calories burned during it. Health Webhook sends new data in pieces, so
  // those calories can arrive in a different delivery, before or after the workout: deliveries are kept for
  // INBOX_KEEP_MS, calories are looked for across them, and an import still waiting for its calories is filled in when
  // they turn up. Runs at start-up, when the app comes back, every 10 minutes while open, and from System Status >
  // Refresh. Never sends anything to Nightscout (Gluroo has the workouts already).
  const HEALTH_IMPORT_MIN_GAP_MS = 5 * 60 * 1000;
  const HEALTH_INBOX_PAGE = 100;
  const HEALTH_SEEN_KEY = "insulinBuddy.healthInboxSeen";   // last delivery id this device has read
  let healthImportStatus = { at: null, ok: true, setUp: null, message: "", lastImported: 0, lastAt: null };
  let healthImportBusy = null, healthImportLastTry = 0;

  function importHealthWorkouts({ force = false } = {}) {
    if (!supabaseClient || !currentUser || !cloudLoadStatus.ok || cloud.blocked) return Promise.resolve({ ok: false, skipped: true });
    if (healthImportBusy) return healthImportBusy;
    if (!force && (document.hidden || Date.now() - healthImportLastTry < HEALTH_IMPORT_MIN_GAP_MS)) return Promise.resolve({ ok: true, skipped: true });
    healthImportLastTry = Date.now();
    healthImportBusy = runHealthImport().finally(() => { healthImportBusy = null; });
    return healthImportBusy;
  }

  async function runHealthImport() {
    const fail = (message, setUp = true) => {
      healthImportStatus = { ...healthImportStatus, at: Date.now(), ok: false, setUp, message };
      diag.log("warn", "health", "Apple Health import: " + message);
      return { ok: false, message };
    };
    try {
      const uid = currentUser.id;
      const seen = Number(store.getItem(HEALTH_SEEN_KEY)) || 0;
      const { data: rows, error } = await supabaseClient.from("health_inbox")
        .select("id, sessions:payload->data->exercise_sessions")
        .eq("user_id", uid).gt("id", seen).order("id").limit(HEALTH_INBOX_PAGE);
      if (error) {
        // No table yet: the import simply isn't set up (normal for anyone not using Health Webhook).
        if (error.code === "42P01" || error.code === "PGRST205" || /does not exist|could not find the table/i.test(error.message || "")) {
          healthImportStatus = { ...healthImportStatus, at: Date.now(), ok: true, setUp: false, message: "" };
          return { ok: true, imported: 0 };
        }
        return fail("Couldn't read new Apple Health deliveries" + (error.message ? ` (${error.message})` : "") + ".");
      }
      const list = Array.isArray(rows) ? rows : [];
      const now = Date.now();
      // Old deliveries are no longer needed for matching calories (the function also drops anything past 30 days).
      supabaseClient.from("health_inbox").delete().eq("user_id", uid).lt("received_at", new Date(now - INBOX_KEEP_MS).toISOString())
        .then(r => { if (r && r.error) diag.log("warn", "health", "Couldn't tidy old Apple Health deliveries: " + (r.error.message || "unknown")); }, () => {});
      if (!list.length) { healthImportStatus = { ...healthImportStatus, at: now, ok: true, setUp: true, message: "" }; return { ok: true, imported: 0 }; }
      const maxId = list.reduce((m, r) => Math.max(m, Number(r.id) || 0), seen);
      const sessionRows = list.filter(r => Array.isArray(r.sessions) && r.sessions.length).map(r => ({ sessions: r.sessions }));
      const known = { history: state.history, deleted: state.deleted && state.deleted.history, now };
      const fresh = workoutsToActivities(sessionRows, known);                 // new workouts, before calories
      // Earlier imports still without calories, and recent estimates that may have counted the same calories twice (2.59.1).
      const waiting = state.history.filter(e => awaitingIntensity(e, now) || mayBeDoubleCounted(e, now));
      let calories = [];
      if (fresh.length || waiting.length) {
        // Calories burned during a workout arrive in deliveries received after it started, whichever delivery the workout
        // itself came in. Only those deliveries' calorie samples are downloaded (the rest of each delivery is large).
        const earliest = Math.min(...fresh.map(e => e.ts), ...waiting.map(e => e.ts));
        const { data: calRows, error: calErr } = await supabaseClient.from("health_inbox")
          .select("id, calories:payload->data->active_calories").eq("user_id", uid)
          .gte("received_at", new Date(earliest - 10 * 60000).toISOString()).order("id").limit(50);
        if (calErr) return fail("Couldn't read the workout details.");
        calories = (calRows || []).flatMap(r => (Array.isArray(r.calories) ? r.calories : []));
      }
      const added = fresh.length ? workoutsToActivities([...sessionRows, { sessions: [], calories }], known) : [];
      const updates = intensityUpdates(waiting, calories);
      if (added.length || updates.length) {
        const before = updates.map(u => { const e = state.history.find(h => h.id === u.id); return e && { e, intensity: e.intensity, note: e.note }; }).filter(Boolean);
        for (const u of updates) { const e = state.history.find(h => h.id === u.id); if (e) { e.intensity = u.intensity; e.note = u.note; } }
        for (const e of added) state.history.push(e);
        state.history.sort((a, b) => b.ts - a.ts);
        try { await saveState(); }
        catch (e) {
          // Not saved: put everything back and leave the deliveries unread, so the next try does it again.
          const ids = new Set(added.map(a => a.id));
          state.history = state.history.filter(h => !ids.has(h.id));
          for (const b of before) { b.e.intensity = b.intensity; b.e.note = b.note; }
          return fail("Couldn't save the imported workouts on this device.");
        }
        renderHistory();
        if (added.length) {
          const names = added.map(a => `${activityLabel(a)} ${formatMinutes(a.durationMin)}`);
          showUndoToast(added.length === 1 ? `Added from Apple Health: ${names[0]}` : `Added ${added.length} workouts from Apple Health`, () => {
            const ids = new Set(added.map(a => a.id));
            state.history = state.history.filter(h => !ids.has(h.id));
            saveState(); renderHistory();
          });
        }
      }
      store.setItem(HEALTH_SEEN_KEY, String(maxId));
      healthImportStatus = { at: Date.now(), ok: true, setUp: true, message: "",
        lastImported: added.length || healthImportStatus.lastImported, lastAt: added.length ? Date.now() : healthImportStatus.lastAt };
      if (added.length || updates.length) diag.log("info", "health", `Apple Health: ${added.length} workout(s) added, ${updates.length} intensity estimate(s) filled in`);
      // A full page means more may be waiting: carry on straight away.
      if (list.length === HEALTH_INBOX_PAGE) { const more = await runHealthImport(); return { ok: more.ok, imported: added.length + (more.imported || 0) }; }
      return { ok: true, imported: added.length, updated: updates.length };
    } catch (e) {
      return fail("Couldn't check Apple Health deliveries" + (navigator.onLine === false ? " (offline)" : "") + ".");
    }
  }

  // ---- live glucose pill on the dose card ----
  const LIVE_GLUCOSE_CACHE_KEY = "insulinBuddy.liveGlucose";
  const LIVE_GLUCOSE_STALE_MS = 15 * 60 * 1000;
  let liveGlucose = null; // { mgdl, direction, at } -- cached across reloads so the pill isn't blank while the first fetch is in flight
  try { liveGlucose = JSON.parse(store.getItem(LIVE_GLUCOSE_CACHE_KEY)); } catch (e) { liveGlucose = null; }

  // ---- the shared glucose store ----
  // ONE place every screen reads recent glucose from (the last 24 hours of Nightscout readings), kept on the device so it is there the
  // instant a screen opens, topped up quietly in the background with only the newest readings. Screens paint from it straight away and
  // redraw only if a refresh actually brought something new. If Nightscout can't be reached the saved readings stay on show.
  const GLUCOSE_STORE_KEY = "insulinBuddy.glucoseRecent2";
  const GLUCOSE_STORE_SPAN_MS = 26 * 3600_000;
  const glucoseStore = { entries: [], at: 0, fullAt: 0, askedAt: 0, inflight: null, listeners: new Set() };   // entries newest-first: { sgv, date, direction }
  try {
    const saved = JSON.parse(store.getItem(GLUCOSE_STORE_KEY) || "null");
    if (saved && Array.isArray(saved.entries)) { glucoseStore.entries = saved.entries.filter(e => e && typeof e.sgv === "number" && Number.isFinite(e.date)); glucoseStore.at = saved.at || 0; glucoseStore.fullAt = saved.fullAt || 0; }
  } catch (e) { /* no saved readings -- the first refresh fills it */ }
  function glucoseEntriesWithin(hours) {
    const from = Date.now() - hours * 3600_000;
    return preferLiveEntries(glucoseStore.entries.filter(e => e.date >= from));
  }
  // Readings this device has already put in the database (this session), so a re-read doesn't send them again. Kept small: only
  // the last 26 hours can come back from Nightscout.
  const glucoseSavedKeys = new Set();
  let glucoseRetry = [];
  const glucoseKey = e => `${e.date}:${e.sgv}:${e.direction || ""}`;
  function persistGlucoseStore() {
    try { store.setItem(GLUCOSE_STORE_KEY, JSON.stringify({ entries: glucoseStore.entries, at: glucoseStore.at, fullAt: glucoseStore.fullAt })); } catch (e) { /* storage full or blocked: still works in memory */ }
  }
  function resetGlucoseStore() {
    dayReadingsCache.clear();
    glucoseStore.entries = []; glucoseStore.at = 0; glucoseStore.fullAt = 0;
    try { store.removeItem(GLUCOSE_STORE_KEY); } catch (e) { /* nothing to do */ }
  }
  function onGlucoseUpdate(fn) { glucoseStore.listeners.add(fn); return () => glucoseStore.listeners.delete(fn); }
  onGlucoseUpdate(() => { try { renderSideGlucose(); } catch (e) { /* drawn on the next update */ } });   // 2.114.0
  /** Tops the store up. Returns { ok, changed, reason }. Calls made while one is already running share its result. */
  function refreshGlucoseStore({ force = false, maxAgeMs = 20000 } = {}) {
    if (!nightscoutConfigured()) return Promise.resolve({ ok: false, changed: false, reason: "Nightscout isn't set up yet." });
    if (glucoseStore.inflight) return glucoseStore.inflight;
    if (!force && glucoseStore.entries.length && Date.now() - glucoseStore.at < maxAgeMs) return Promise.resolve({ ok: true, changed: false });
    glucoseStore.askedAt = Date.now();
    glucoseStore.inflight = (async () => {
      try {
        const latest = glucoseStore.entries[0];
        // 2.129.1: the whole day is re-read every 20 minutes only while it has a hole to fill; otherwise every 2 hours
        const full = needsFullRefresh({ entries: glucoseStore.entries, fullAt: glucoseStore.fullAt, now: Date.now(), spanMs: GLUCOSE_STORE_SPAN_MS });
        // A full read must reach back the whole span. Some sensors report every minute or two, and one request holds at most 1000
        // readings (about 17 hours at one a minute), so keep paging backwards until the span is covered (up to 4 pages).
        let got = [];
        if (full) {
          const since = Date.now() - GLUCOSE_STORE_SPAN_MS;
          let before;
          for (let page = 0; page < 4; page++) {
            const rr = await nsClient.read(nsCfg(), 1000, before ? { before } : {});
            const batch = (Array.isArray(rr.entries) ? rr.entries : []).filter(e => e && Number.isFinite(e.date));
            got = got.concat(batch);
            if (batch.length < 1000) break;
            const oldest = Math.min(...batch.map(e => e.date));
            if (oldest <= since) break;
            before = oldest;
          }
        } else got = (await nsClient.read(nsCfg(), 1000, { after: latest.date + 1 })).entries || [];
        const incoming = (Array.isArray(got) ? got : []).filter(e => e && typeof e.sgv === "number" && Number.isFinite(e.date));
        const before = glucoseStore.entries.length ? `${glucoseStore.entries[0].date}:${glucoseStore.entries.length}` : "";
        const byDate = new Map(glucoseStore.entries.map(e => [e.date, e]));
        // 2.129.1: "changed" means a reading is new or different. Old readings simply ageing out of the 26 hours used to count
        // too, so every request redrew the glucose screens and rewrote the saved copy even when nothing had arrived.
        let fresh = false;
        for (const e of incoming) {
          const was = byDate.get(e.date);
          if (!was || was.sgv !== e.sgv || (was.direction || null) !== (e.direction || null)) fresh = true;
          byDate.set(e.date, { sgv: e.sgv, date: e.date, direction: e.direction || null });
        }
        const from = Date.now() - GLUCOSE_STORE_SPAN_MS;
        glucoseStore.entries = [...byDate.values()].filter(e => e.date >= from).sort((a, b) => b.date - a.date);
        glucoseStore.at = Date.now();
        if (full) glucoseStore.fullAt = glucoseStore.at;
        const top = glucoseStore.entries[0];
        if (top && !(liveGlucose && liveGlucose.at === top.date && liveGlucose.mgdl === top.sgv && liveGlucose.direction === (top.direction || null))) {
          liveGlucose = { mgdl: top.sgv, direction: top.direction || null, at: top.date };
          try { store.setItem(LIVE_GLUCOSE_CACHE_KEY, JSON.stringify(liveGlucose)); } catch (e) { /* ignore */ }
        }
        // 2.129.1: only readings the database hasn't had from this device yet are sent (a full re-read used to send all 26 hours again)
        // (a failed send is tried again with the next request, not left for the next full re-read)
        const unsentMap = new Map(glucoseRetry.map(e => [glucoseKey(e), e]));
        for (const e of incoming) { const k = glucoseKey(e); if (!glucoseSavedKeys.has(k)) unsentMap.set(k, e); }
        const unsent = [...unsentMap.values()];
        glucoseRetry = [];
        if (unsent.length) saveGlucoseReadings(unsent).then(r => {
          if (r && r.ok) { if (glucoseSavedKeys.size > 6000) glucoseSavedKeys.clear(); unsent.forEach(e => glucoseSavedKeys.add(glucoseKey(e))); }
          else glucoseRetry = unsent.filter(e => e.date >= Date.now() - GLUCOSE_STORE_SPAN_MS).slice(0, 2000);
        }).catch(() => {}); // fire-and-forget: the database that History reads keeps accumulating
        const changed = fresh || (before === "") !== (glucoseStore.entries.length === 0);
        if (changed || full) persistGlucoseStore();   // 2.129.1: an empty answer leaves the saved copy as it was
        if (changed) for (const fn of [...glucoseStore.listeners]) { try { fn(); } catch (e) { /* a listener must never break the refresh */ } }
        // 2.100.4: the dose card's pill follows every new reading, whoever fetched it (the glucose sheet showed 76 over a pill still reading 168)
        try { renderLiveGlucosePill(); } catch (e) { diag.log("warn", "glucose", `pill redraw: ${e && e.message}`); }
        return { ok: true, changed };
      } catch (e) {
        return { ok: false, changed: false, reason: friendlyNsError(e) };   // keep showing what we have
      } finally { glucoseStore.inflight = null; }
    })();
    return glucoseStore.inflight;
  }

  async function refreshLiveGlucose(force = false, { background = false } = {}) {
    if (!nightscoutConfigured() || awaitingCloud) return;   // 2.84.2: after start-up has signed in (cloudSettled runs it)
    // 2.129.1: the 30-second tick asks only once a newer reading could exist (js/glucose-poll.js). Everything else asks as before.
    if (background && !force && glucoseStore.entries.length) {
      const now = Date.now();
      if (now < nextPollAt({ latestAt: glucoseStore.entries[0].date, lastPollAt: glucoseStore.askedAt, gapMs: sensorGap(glucoseStore.entries, now), now })) return;
    }
    await refreshGlucoseStore({ force, maxAgeMs: 55000 });   // a sensor reports every 1 to 5 minutes, so asking more often than once a minute only wakes the radio   // a failed background poll just leaves the last known reading showing
    renderLiveGlucosePill();
  }

  function renderLiveGlucosePill() {
    const pill = el("cc-live-glucose");
    if (!pill) return;
    // 2.78.3: a reading of 70 or more ends the low (a by-hand switch-off is forgotten); a low switches Treating a low on.
    try { if (liveGlucose && typeof liveGlucose.mgdl === "number" && liveGlucose.mgdl >= 70 && Date.now() - liveGlucose.at <= LIVE_GLUCOSE_STALE_MS) setLowAutoOff(false); } catch (e) { /* no reading */ }
    if (!autoLowOn()) { renderLowHint(); renderModeChip(); }   // 2.77.0: a new reading can make the chip offer Correction
    if (!nightscoutConfigured() || !liveGlucose || typeof liveGlucose.mgdl !== "number") { pill.hidden = true; return; }
    const stale = Date.now() - liveGlucose.at > LIVE_GLUCOSE_STALE_MS;
    const value = round1(convertGlucose(liveGlucose.mgdl, "mgdl", state.settings.units));
    const arrow = stale ? "" : glucoseTrendArrow(liveGlucose.direction);   // 2.100.4: an old arrow says nothing about now
    const rangeClass = glucoseRangeClass(liveGlucose.mgdl); // "low" | "high" | "in-range" | null
    const classes = ["glucose-pill"];
    if (rangeClass === "low" || rangeClass === "high") classes.push(`glucose-pill--${rangeClass}`);
    if (stale) classes.push("glucose-pill--stale");
    pill.className = classes.join(" ");
    // 2.100.4: an old reading says how old it is ("168 mg/dL · 1h 40m ago"), so it can't pass for the current one
    pill.textContent = `${value} ${gluUnitShort()}${stale ? " · " + readingAgeShort(Date.now() - liveGlucose.at) : arrow ? " " + arrow : ""}`;   // the unit makes it read as glucose, not as the dose beside it
    pill.title = stale
      ? "Last reading is more than 15 minutes old"
      : "Latest glucose from Nightscout — always double-check before dosing";
    pill.hidden = false;
  }

  async function fetchCurrentGlucoseFromNightscout() {
    const statusEl = el("cc-fetch-glucose-status");
    statusEl.hidden = false;
    statusEl.className = "correction-row__fetch-status";
    statusEl.textContent = "Fetching…";
    const cfg = nsCfg();
    if (!cfg) { statusEl.textContent = "Nightscout isn't set up yet."; statusEl.classList.add("correction-row__fetch-status--error"); return; }
    try {
      const r = await nsClient.read(cfg, 1);
      applyFetchedGlucoseEntries(r.entries, statusEl);
      saveGlucoseReadings(r.entries);
    } catch (e) {
      statusEl.textContent = friendlyNsError(e);
      statusEl.classList.add("correction-row__fetch-status--error");
    }
  }

  // ---- delivery: everything goes through an outbox so it survives being offline ----
  // Each place a logged entry is sent to is one SyncTarget behind an Outbox (js/core/outbox.js). Today that is Nightscout only;
  // a second destination is one more item in this list, and the four functions below need no change.
  const entryTargets = [{
    name: "nightscout", outbox: nsOutbox,
    enabled: () => nightscoutConfigured(),
    followsEdits: () => state.settings.nsSyncEdits !== false,
    opts: () => ({ format: nsFormat(), units: state.settings.units }),
    statusOf: entry => entry.ns,
    flush: () => flushNightscoutQueue()
  }];
  // 2.109.0: Apple Health written directly (HealthKit), only in the iPhone app where platform.health is available. Same
  // offline-safe outbox as Nightscout; the entry records delivery in `hk`. On the web available() is false: nothing is added.
  const hkOutbox = platform.health.available() ? new Outbox({
    storage: store, target: healthTarget(platform), diag, getConfig: () => ({}),
    onEntryPatch: (entryId, patch) => { const entry = state.history.find(h => h.id === entryId); if (!entry) return; Object.assign(entry, patch); saveState({ cloudDefer: true }); },
    onChange: () => renderSyncChip()
  }) : null;
  if (hkOutbox) entryTargets.push({
    name: "health", outbox: hkOutbox,
    enabled: () => true,
    followsEdits: () => true,
    opts: () => ({}),
    statusOf: entry => entry.hk,
    flush: () => hkOutbox.flush().catch(e => diag.log("warn", "health", `Apple Health send failed: ${e && e.message}`))
  });
  // ---- Apple Health through a Shortcut (2.85.0, batches 2.86.0), see js/health-shortcut.js ----
  // Per device and off by default, so the PC and iPad never try to open Shortcuts. The batch is every entry this phone hasn't
  // sent yet (entries synced from other devices included). An entry counts as sent once iOS has left the app for Shortcuts.
  const HEALTH_SENT_AT_KEY = "insulinBuddy.healthSentAt";
  const healthMode = () => { try { return readMode(store.getItem(HEALTH_MODE_KEY)); } catch (e) { return "off"; } };
  const healthSent = () => { try { return readSent(store.getItem(HEALTH_SENT_KEY)); } catch (e) { return null; } };
  // 2.85.0 sent each dose as it was logged and kept no record: start the record now so today's doses don't go to Health twice.
  try { if (store.getItem(HEALTH_MODE_KEY) === "1" && !healthSent()) store.setItem(HEALTH_SENT_KEY, JSON.stringify({ since: Date.now(), ids: {} })); } catch (e) { /* storage unavailable */ }
  function healthPending() { return pendingForHealth(state.history, healthSent()); }
  // Opens a Shortcut; `entries` count as sent once iOS has left the app for it (not on the Shortcut's own success).
  function openHealthShortcut(url, entries) {
    const n = entries.length;
    diag.log("info", "health", `Opening the Apple Health Shortcut with ${n} entr${n === 1 ? "y" : "ies"}`);
    let left = false;
    const onHide = () => {
      if (document.visibilityState !== "hidden" || left) return;
      left = true;
      try {
        store.setItem(HEALTH_SENT_KEY, JSON.stringify(markSent(healthSent(), entries)));
        store.setItem(HEALTH_SENT_AT_KEY, String(Date.now()));
      } catch (e) { diag.log("warn", "health", `Couldn't record what was sent: ${e && e.message}`); }
    };
    document.addEventListener("visibilitychange", onHide);
    setTimeout(() => document.removeEventListener("visibilitychange", onHide), 120000);
    try { window.location.href = url; } catch (e) { diag.log("warn", "health", `Couldn't open Shortcuts: ${e && e.message}`); }
    // iOS sometimes refuses to leave the app without a fresh tap. If we're still here, offer the tap instead of failing quietly.
    setTimeout(async () => {
      if (left) return;
      const go = await dialogs.confirm(`${n} entr${n === 1 ? "y hasn't" : "ies haven't"} been sent to Apple Health yet. Open the Shortcut to add ${n === 1 ? "it" : "them"}?`, { title: "Apple Health", confirmText: "Open Shortcut" });
      if (go) window.location.href = url;
      else diag.log("warn", "health", "Apple Health Shortcut not opened");
    }, 2500);
  }
  // Once a day (and the Send now button): everything not sent yet, to the Daily Shortcut.
  function sendPendingToHealth({ manual = false } = {}) {
    const entries = healthPending();
    const url = healthBatchUrl(entries);
    if (!url) { if (manual) dialogs.alert("Everything is already in Apple Health.", { title: "Apple Health" }); return; }
    openHealthShortcut(url, entries);
  }
  // After every dose: that entry only, in the one-entry format the first Shortcut reads.
  function sendToHealthShortcut(entry) {
    if (hkOutbox) return;   // 2.109.0: the iPhone app writes to Apple Health itself; the Shortcut would add everything twice
    const mode = healthMode();
    if (!triggersSend(mode, entry, state.settings.basalPlan)) return;
    if (mode === "nightly") { sendPendingToHealth(); return; }
    const url = healthShortcutUrl(entry);
    if (url) openHealthShortcut(url, [entry]);
  }
  function renderHealthShortcutStatus() {
    const sel = el("health-shortcut-mode"), status = el("health-shortcut-status");
    if (!sel || !status) return;
    const mode = healthMode();
    sel.value = mode;
    el("btn-health-send").hidden = mode !== "nightly";   // a list of entries needs the Daily Shortcut
    if (mode !== "nightly") { status.textContent = mode === "each" ? "Uses the Shortcut “Insulin Buddy to Health”." : ""; return; }
    const n = healthPending().length;
    let at = 0; try { at = Number(store.getItem(HEALTH_SENT_AT_KEY)) || 0; } catch (e) { /* none */ }
    status.textContent = `${n ? `${n} entr${n === 1 ? "y" : "ies"} waiting to be sent` : "Nothing waiting"}${at ? `, last sent ${new Date(at).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" })}` : ""}`;
  }
  function syncEntryToNightscout(entry) {
    for (const t of entryTargets) {
      if (!t.enabled()) continue;
      t.outbox.enqueueCreate(entry, t.opts());
      t.flush();
    }
  }
  // Edits/deletes only follow a meal that has actually been (or is about to be) sent.
  function queueNsUpdate(entry) {
    for (const t of entryTargets) {
      if (!t.enabled() || !t.followsEdits()) continue;
      if (!t.statusOf(entry) && !t.outbox.pendingFor(entry.id)) continue;
      t.outbox.enqueueUpdate(entry, t.opts());
      t.flush();
    }
  }
  function queueNsDelete(entry) {
    for (const t of entryTargets) {
      if (!t.enabled() || !t.followsEdits()) continue;
      const st = t.statusOf(entry);
      t.outbox.enqueueDelete(entry.id, st && st.ids);
      t.flush();
    }
  }
  // Undo of a delete: cancel the pending removal, or re-send if it already went out.
  function undoNsDelete(entry) {
    for (const t of entryTargets) {
      if (!t.enabled()) continue;
      if (t.outbox.cancelDelete(entry.id)) continue;
      const st = t.statusOf(entry);
      if (st && st.ids && Object.values(st.ids).some(Boolean)) { delete entry[t.outbox.target.statusKey]; t.outbox.enqueueCreate(entry, t.opts()); t.flush(); }
    }
  }
  // ---- the sync indicator: one small chip that always says whether what you did is saved and sent ----
  function currentSyncSummary() {
    const jobs = (nsOutbox && nsOutbox.jobs) || [];
    return summarizeSync({
      online: navigator.onLine !== false,
      cloud: { configured: !!supabaseClient, signedIn: !!currentUser, blocked: !!cloud.blocked, loadOk: cloudLoadStatus.ok, loadMessage: cloudLoadStatus.message, pending: cloudSyncPending, checkedAt: cloudLoadStatus.at },
      ns: { configured: nightscoutConfigured(), queued: jobs.length, lastError: nsOutbox ? nsOutbox.lastError() : null, oldestAt: jobs.length ? Math.min(...jobs.map(j => j.createdAt || Date.now())) : null, writeOk: nightscoutWriteStatus.ok, writeAt: nightscoutWriteStatus.at }
    });
  }
  function renderSyncChip() {
    try {
      const chip = el("sync-chip");
      if (!chip || !state) return;
      const sum = currentSyncSummary();
      chip.className = `sync-chip sync-chip--${sum.level}`;
      el("sync-chip-text").textContent = sum.short;
      chip.setAttribute("aria-label", `${sum.title}. Tap for details.`);
      chip.hidden = false;
      const body = document.getElementById("sync-sheet-body");
      if (body) { const html = syncSheetBodyHtml(sum); if (body.__html !== html) { body.innerHTML = html; body.__html = html; } }   // 2.129.1: unchanged = untouched
      updateSettingsDot(sum);
    } catch (e) { /* not ready yet */ }
  }
  // A red dot on the Settings tab when sending is genuinely stuck (a real problem, or waiting a long time while online).
  let syncStuckNow = false;
  function updateSettingsDot(sum) {
    const jobs = (nsOutbox && nsOutbox.jobs) || [];
    const waiting = [...jobs.map(j => j.createdAt || Date.now()), ...(cloudSyncPending && currentUser && cloudPendingSince != null ? [cloudPendingSince] : [])];
    syncStuckNow = isSyncStuck({ level: sum.level, online: navigator.onLine !== false, oldestWaitingAt: waiting.length ? Math.min(...waiting) : null });
    document.querySelectorAll('.tab[data-target="settings"]').forEach(tab => {
      let dot = tab.querySelector(".tab__dot");
      if (!dot) { dot = document.createElement("span"); dot.className = "tab__dot"; dot.setAttribute("aria-hidden", "true"); tab.appendChild(dot); }
      dot.hidden = !syncStuckNow;
      tab.setAttribute("aria-label", syncStuckNow ? "Settings. Sync needs attention." : "Settings");
    });
  }
  // (the sync chip is redrawn every minute by the main tick below: a long wait turns the dot on by itself)
  function syncSheetBodyHtml(sum) {
    const dot = { ok: "ok", pending: "warn", problem: "error", off: "off" };
    return `<p class="panel-card__hint" style="margin-top:0;"><b>${escapeHtml(sum.title)}.</b></p>` +
      sum.rows.map(r => statusRow(escapeHtml(r.name), dot[r.level] || "off", escapeHtml(r.text))).join("") +
      (sum.level === "pending" || sum.level === "problem" ? `<button class="btn btn--primary" id="sync-retry" type="button" style="margin-top:12px; width:100%;">Try again now</button>` : "");
  }
  function openSyncSheet() {
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet">
        <div class="sheet-head">
          <h2>Sync</h2>
          <button class="sheet-close" id="sync-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div id="sync-sheet-body">${syncSheetBodyHtml(currentSyncSummary())}</div>
        <p class="panel-card__hint" style="margin-top:12px;">Everything you log is saved on this device first, then sent on. More detail is in Settings &gt; Data &gt; Status.</p>
      </div>`;
    openSheet(backdrop);
    backdrop.addEventListener("click", async e => {
      if (e.target === backdrop || e.target.closest("#sync-close")) return closeSheet(backdrop);
      const retry = e.target.closest("#sync-retry");
      if (retry) {
        retry.disabled = true; retry.textContent = "Trying…";
        try { await attemptReconnectSync(); await flushNightscoutQueue(true); } catch (err) { /* the summary below says what is still wrong */ }
        renderSyncChip();
      }
    });
  }
  bind("sync-chip", "click", openSyncSheet);
  window.addEventListener("online", renderSyncChip);
  window.addEventListener("offline", renderSyncChip);

  // immediate = the user (or the network coming back) asked for a retry, so skip the back-off wait.
  async function flushNightscoutQueue(immediate) {
    // 2.84.2: not while start-up is still signing in (opened on the local copy): signed out, a send would skip the
    // Supabase proxy. The entry stays queued and goes as soon as the cloud has answered (cloudSettled).
    if (awaitingCloud) { refreshNsUi(); return { skipped: true }; }
    const r = immediate === true ? await nsOutbox.retryAll() : await nsOutbox.flush();
    refreshNsUi();
    return r;
  }
  function refreshNsUi() {
    renderSyncChip();
    try {
      if (!state) return;
      if (!el("view-settings").hidden) { renderNightscoutSection(); if (!el("panel-sync").hidden) renderStatusPanel(); }
      if (!el("view-history").hidden) renderHistoryBadges();
    } catch (e) { /* UI not ready yet */ }
  }


  async function testNightscoutConnection() {
    const cfg = nsCfg();
    if (!cfg) { renderNsStatus("Enter a URL and token first.", true); return; }
    renderNsStatus("Testing…");
    let read, write, cleaned = false;
    try { const r = await nsClient.read(cfg, 1); read = { ok: true, via: r.via }; }
    catch (e) { read = { ok: false, msg: friendlyNsError(e) }; }
    try {
      const w = await nsClient.create(cfg, { eventType: "Note", notes: "Insulin Buddy — connection test (safe to delete)", created_at: new Date().toISOString(), enteredBy: "Insulin Buddy" });
      write = { ok: true, via: w.via, id: w.id };
      if (w.id) { try { await nsClient.remove(cfg, w.id); cleaned = true; } catch (e) { /* not all servers allow deletes */ } }
    } catch (e) { write = { ok: false, msg: friendlyNsError(e) }; }

    const how = v => (v === "proxy" ? "via the Supabase proxy" : "directly");
    if (read.ok && write.ok) {
      const note = cleaned ? " The test note was created and removed again."
        : write.id ? ` A test note was created (record ${write.id}) — feel free to delete it.` : " A test note was created — feel free to delete it.";
      renderNsStatus(`Read works ${how(read.via)} and write works ${how(write.via)}.${note}`);
    } else if (read.ok || write.ok) {
      renderNsStatus(`Read: ${read.ok ? "working " + how(read.via) : "failed — " + read.msg}. Write: ${write.ok ? "working " + how(write.via) : "failed — " + write.msg}.`, true);
    } else {
      renderNsStatus(`Nothing is reaching Nightscout right now. Read: ${read.msg} Write: ${write.msg}`, true);
    }
    if (read.ok) refreshLiveGlucose();
  }

  function applyFetchedGlucoseEntries(data, statusEl) {
    if (!Array.isArray(data) || data.length === 0 || typeof data[0].sgv !== "number") {
      statusEl.textContent = "Reached Nightscout, but it didn't return a recent glucose reading.";
      statusEl.classList.add("correction-row__fetch-status--error");
      return;
    }
    const latest = data[0];
    const ageMin = Math.round((Date.now() - latest.date) / 60000);
    const ageText = ageMin <= 0 ? "just now" : ageMin === 1 ? "1 minute ago" : `${ageMin} minutes ago`;
    const converted = round1(convertGlucose(latest.sgv, "mgdl", draft.glucoseUnit || state.settings.units));
    glucoseInput.value = converted;
    glucoseEnteredAt = Number(latest.date) || Date.now();   // the reading's own time: a 25-minute-old reading has 5 minutes left
    glucoseInput.dispatchEvent(new Event("input", { bubbles: true }));
    if (ageMin > 15) {
      statusEl.textContent = `Loaded, but this reading is from ${ageText} — that's fairly stale. Worth double-checking before dosing.`;
      statusEl.classList.add("correction-row__fetch-status--error");
    } else {
      statusEl.textContent = `Loaded from ${ageText}. Double-check it looks right before dosing.`;
    }
  }

  // Tries the Supabase Edge Function proxy, which makes the Nightscout
  // request server-side (Deno), sidestepping browser CORS entirely. Requires
  // the user to be signed in to Cloud Sync, since the function verifies a
  // Supabase session by default.

  // Fetches recent glucose history (proxy first, falling back to direct) for
  // the trend graph -- same priority as the single-reading fetch elsewhere.

  function recordNightscoutStatus(kind, ok, via, message) {
    const rec = { ok, via, at: Date.now(), message };
    if (kind === "read") nightscoutReadStatus = rec;
    else nightscoutWriteStatus = rec;
    renderSyncChip();
    // Keep the System Status panel live if it's currently on screen.
    if (!el("view-settings").hidden && !el("panel-sync").hidden) renderStatusPanel();
  }

  bind("cc-fetch-glucose", "click", fetchCurrentGlucoseFromNightscout);



  function renderNsStatus(message, isError) {
    const box = el("ns-status");
    if (!box) return;
    box.textContent = message;
    box.style.color = isError ? "var(--brick)" : "";
  }



  // Nightscout's POST response normally echoes back the created document(s),
  // including the _id it assigned -- surfacing that here lets you search for
  // this exact record in the raw treatments.json data to confirm it actually
  // persisted, not just that the request returned success.




  window.addEventListener("online", () => { flushNightscoutQueue(true); refreshLiveGlucose(true); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { renderLiveGlucosePill(); flushNightscoutQueue(true); refreshLiveGlucose(true); } });   // 2.100.4: mark an old reading at once, before the network answers


  // ================= Undo toast =================
  let undoTimer = null;
  let undoAction = null;
  // Stays up 8 seconds (long enough to notice and reach for), shows how long is left, and holds still while a finger or the pointer is on it.
  let undoRemaining = 0, undoStartedAt = 0;
  function hideUndoToast() { clearTimeout(undoTimer); el("undo-toast").hidden = true; undoAction = null; }
  function startUndoTimer(ms) {
    clearTimeout(undoTimer);
    undoStartedAt = Date.now(); undoRemaining = ms;
    undoTimer = setTimeout(hideUndoToast, ms);
    el("undo-toast").classList.remove("is-paused");
  }
  function showUndoToast(message, onUndo, { ms = 8000 } = {}) {
    undoAction = onUndo;
    const toast = el("undo-toast");
    el("undo-toast-message").textContent = message;
    toast.style.setProperty("--toast-ms", ms + "ms");
    toast.hidden = false;
    toast.classList.remove("is-running"); void toast.offsetWidth; toast.classList.add("is-running");   // restart the countdown bar
    startUndoTimer(ms);
  }
  bind("undo-toast", "pointerenter", () => {
    if (!undoAction) return;
    clearTimeout(undoTimer); undoRemaining -= Date.now() - undoStartedAt; el("undo-toast").classList.add("is-paused");
  });
  bind("undo-toast", "pointerleave", () => { if (undoAction && !el("undo-toast").hidden) startUndoTimer(Math.max(1500, undoRemaining)); });
  bind("undo-toast-btn", "click", () => {
    const fn = undoAction;
    hideUndoToast();
    if (fn) fn();
  });

  // ================= Library =================
  let libSeg = "foods"; // 'foods' | 'recipes'
  const libSegmented = el("lib-segmented");
  const libFoodsList = el("lib-foods-list");
  const libRecipesList = el("lib-recipes-list");
  const libEmpty = el("lib-empty");
  const libSearch = el("lib-search");
  const libFilterBtn = el("lib-filter-btn");
  const libFilterPanel = el("lib-filter-panel");
  const libFavOnly = el("lib-fav-only");
  const libCatFilter = el("lib-cat-filter");
  const libSort = el("lib-sort");
  const libAddBtn = el("lib-add-btn");

  CATEGORIES.forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id; opt.textContent = c.label;
    libCatFilter.appendChild(opt);
  });

  libSegmented.addEventListener("click", e => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;
    libSeg = btn.dataset.seg;
    libSegmented.querySelectorAll(".segmented__btn").forEach(b => b.classList.toggle("is-active", b === btn));
    libSearch.placeholder = libSeg === "foods" ? "Search foods" : "Search recipes";
    renderLibrary();
  });

  libFilterBtn.addEventListener("click", () => {
    libFilterPanel.hidden = !libFilterPanel.hidden;
    libFilterBtn.classList.toggle("is-active", !libFilterPanel.hidden);
  });
  // A select fires "change" (some browsers no "input"), the switch fires "change": listen to both, a repaint is cheap.
  [libSearch, libFavOnly, libCatFilter, libSort].forEach(elx => { elx.addEventListener("input", renderLibrary); elx.addEventListener("change", renderLibrary); });

  // 2.106.0: Library rows match the Calculator's list: a food icon tile, the name, the figures, then quiet tags (category,
  // GI, times used; Estimate stays a coloured pill so it can't be missed), with the favourite star at the end of the name line.
  function categoryBadge(cat) {
    const c = CATEGORIES.find(x => x.id === cat) || CATEGORIES[CATEGORIES.length - 1];
    return `<span class="lib-item__badge cat-${c.id}">${c.label}</span>`;
  }
  const usageTag = n => n ? `<span class="lib-item__badge lib-item__usage" aria-label="Used ${n} times">Used ${n}×</span>` : "";
  const libStar = (id, fav) => `<button class="lib-item__star${fav ? " is-fav" : ""}" data-id="${escapeAttr(id)}" aria-label="${fav ? "Remove from favourites" : "Add to favourites"}" aria-pressed="${fav ? "true" : "false"}">
          <svg viewBox="0 0 24 24" fill="${fav ? "currentColor" : "none"}"><path d="M12 3.5l2.6 5.6 6 .7-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6-4.4-4.2 6-.7z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
        </button>`;

  function renderLibrary() {
    libFoodsList.hidden = libSeg !== "foods";
    libRecipesList.hidden = libSeg !== "recipes";
    libAddBtn.setAttribute("aria-label", libSeg === "foods" ? "Add food" : "Add recipe");

    if (libSeg === "foods") renderFoodsLibrary(); else renderRecipesLibrary();
  }

  function renderFoodsLibrary() {
    const q = libSearch.value.trim().toLowerCase();
    let items = state.library.slice();
    if (q) items = items.filter(f => foodNameMatches(f.name, q));
    if (libFavOnly.checked) items = items.filter(f => f.favorite);
    if (libCatFilter.value) items = items.filter(f => f.category === libCatFilter.value);
    items = sortLibraryItems(items, libSort.value);

    libFoodsList.innerHTML = "";
    libEmpty.hidden = items.length > 0;
    items.forEach(f => {
      const row = document.createElement("div");
      row.className = "lib-item";
      row.innerHTML = `
        ${foodTileHtml(f.name, f.category, false, "", f.icon)}
        ${libStar(f.id, f.favorite)}
        <div class="lib-item__main">
          <p class="lib-item__name">${escapeHtml(f.name)}</p>
          <p class="lib-item__meta"><span class="c-carbs">${f.carbs}g carbs</span>${f.kcal ? `<span class="lib-item__dot" aria-hidden="true">·</span><span class="c-kcal">${f.kcal} kcal</span>` : ""} per 100g</p>
          <div class="lib-item__badges">
            ${categoryBadge(f.category)}
            ${f.gi != null ? `<span class="lib-item__badge"${(f.estimated || []).includes("gi") ? ` title="Filled from a typical value"` : ""}>GI ${(f.estimated || []).includes("gi") ? "~" : ""}${f.gi}</span>` : ""}
            ${usageTag(f.usageCount)}
            ${f.source === "estimate" ? `<span class="lib-item__badge lib-item__badge--est" title="Figures are an estimate, not from a label">Estimate</span>` : ""}
          </div>
          ${f.unitBased ? `<p class="lib-item__note">1 ${escapeHtml(f.unitLabel)} = ${f.gramsPerUnit}g → ${round1(f.carbs * f.gramsPerUnit / 100)}g carbs</p>` : ""}
          ${f.notes ? `<p class="lib-item__note">${escapeHtml(f.notes)}</p>` : ""}
        </div>
        <div class="lib-item__actions">
          <button data-act="edit" data-id="${escapeAttr(f.id)}" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20l4-1 11-11-3-3L5 16z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>
          <button data-act="copy" data-id="${escapeAttr(f.id)}" aria-label="Duplicate"><svg viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M5 15V6a2 2 0 012-2h9" stroke="currentColor" stroke-width="1.6"/></svg></button>
          <button class="danger" data-act="delete" data-id="${escapeAttr(f.id)}" aria-label="Delete"><svg viewBox="0 0 24 24" fill="none"><path d="M5 7h14M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-9 0l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>
      `;
      libFoodsList.appendChild(row);
    });
  }

  // 2.119.0: tapping anywhere on a food or recipe opens it (the pencil still does, and is what the keyboard reaches).
  [libFoodsList, libRecipesList].forEach(list => list.addEventListener("click", e => {
    if (e.target.closest("button, a, input")) return;
    const row = e.target.closest(".lib-item"), edit = row && row.querySelector('[data-act="edit"]');
    if (edit) edit.click();
  }));
  libFoodsList.addEventListener("click", e => {
    const starBtn = e.target.closest(".lib-item__star");
    if (starBtn) {
      const f = state.library.find(x => x.id === starBtn.dataset.id);
      if (f) { f.favorite = !f.favorite; saveState(); renderFoodsLibrary(); }
      return;
    }
    const actBtn = e.target.closest("[data-act]");
    if (!actBtn) return;
    const id = actBtn.dataset.id;
    const f = state.library.find(x => x.id === id);
    if (!f) return;
    if (actBtn.dataset.act === "edit") openFoodSheet(f);
    if (actBtn.dataset.act === "copy") {
      const copy = { ...f, id: "food-" + Date.now(), name: f.name + " (copy)", usageCount: 0 };
      state.library.unshift(copy);
      saveState(); renderFoodsLibrary();
    }
    if (actBtn.dataset.act === "delete") {
      const idx = state.library.findIndex(x => x.id === id);
      const [removed] = state.library.splice(idx, 1);
      saveState(); renderFoodsLibrary();
      showUndoToast(`Deleted "${removed.name}"`, () => {
        state.library.splice(idx, 0, removed);
        saveState(); renderFoodsLibrary();
      });
    }
  });


  // 2.117.0: "7 Dec 2026" from a release's YYYY-MM-DD (read as a calendar day, so no time zone can move it)
  function releaseDate(d) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
  }
  function renderVersionCard() {
    const latest = CHANGELOG[0];
    el("version-badge-text").innerHTML = `v${latest.version}${latest.date ? ` \u00b7 ${releaseDate(latest.date)}` : ""} <svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    el("version-summary-text").textContent = `${latest.summary} Tap to see what's changed.`;
  }
  bind("btn-open-changelog", "click", openChangelogSheet);
  renderVersionCard();

  function openChangelogSheet() {
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet">
        <div class="sheet-head">
          <h2>What's changed</h2>
          <button class="sheet-close" id="cl-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        ${CHANGELOG.map((entry, i) => `
          <div class="changelog-entry">
            <div class="changelog-entry__head">
              <span class="changelog-entry__version">v${entry.version}</span>
              ${entry.date ? `<time class="changelog-entry__date" datetime="${entry.date}">${releaseDate(entry.date)}</time>` : ""}
              ${i === 0 ? '<span class="changelog-entry__current">Current</span>' : ""}
            </div>
            <ul class="changelog-entry__list">
              ${entry.changes.map(c => `<li>${escapeHtml(c)}</li>`).join("")}
            </ul>
          </div>
        `).join("")}
      </div>
    `;
    openSheet(backdrop);   // not appendChild: see openActiveDetailSheet
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop || e.target.closest("#cl-close")) closeSheet(backdrop);
    });
  }

  // 2.112.0: pick a food's or recipe's icon by hand (Francesco: "Please do", after asking where to manage the food icons).
  // A row shows the icon in use; tapping it opens a grid with "Automatic" first (from the name, else the category) and
  // every drawing after it. The choice lives in a hidden input (#<prefix>-icon, "" = automatic) so each sheet reads it
  // like any other field, and a change event lets the recipe sheet autosave it.
  function iconPickerHtml(prefix, chosen) {
    const opt = (icon, label, extra = "") => `<button type="button" class="icon-grid__opt${extra}" role="radio" aria-checked="false" data-icon="${icon}" aria-label="${escapeAttr(label)}" title="${escapeAttr(label)}">${iconTileHtml(icon || "plate")}</button>`;
    return `
        <div class="field icon-field">
          <span class="field__label" id="${prefix}-icon-label">Icon</span>
          <button type="button" class="icon-field__btn" id="${prefix}-icon-btn" aria-expanded="false" aria-controls="${prefix}-icon-grid" aria-describedby="${prefix}-icon-label">
            <span class="icon-field__tile"></span>
            <span class="icon-field__text"><span class="icon-field__name"></span><span class="icon-field__how"></span></span>
            <span class="icon-field__chev" aria-hidden="true"></span>
          </button>
          <input type="hidden" id="${prefix}-icon" value="${isFoodIcon(chosen) ? chosen : ""}">
          <div class="icon-grid" id="${prefix}-icon-grid" role="radiogroup" aria-labelledby="${prefix}-icon-label" hidden>
            ${opt("", "Automatic", " icon-grid__opt--auto")}
            ${FOOD_ICON_ORDER.map(i => opt(i, FOOD_ICON_LABELS[i])).join("")}
          </div>
        </div>`;
  }
  // autoNow() → the automatic icon name for what the sheet holds right now (name and category as typed).
  // 2.136.0: a long name at the top of Edit food / Edit recipe ("Classic chicken pad thai") was cut off. The text now
  // shrinks to fit, step by step, down to 17 px; past that it scrolls inside the box as before.
  function fitHeroName(input) {
    if (!input || !input.isConnected) return;
    input.style.fontSize = "";
    let size = parseFloat(getComputedStyle(input).fontSize) || 0;
    while (size > 17 && input.scrollWidth > input.clientWidth + 1) { size -= 1; input.style.fontSize = size + "px"; }
  }
  function wireIconPicker(root, prefix, autoNow) {
    const heroName = root.querySelector(`#${prefix}-name.fd-hero__name`);
    if (heroName) { heroName.addEventListener("input", () => fitHeroName(heroName)); requestAnimationFrame(() => fitHeroName(heroName)); }
    const input = root.querySelector(`#${prefix}-icon`), btn = root.querySelector(`#${prefix}-icon-btn`), grid = root.querySelector(`#${prefix}-icon-grid`);
    const autoOpt = grid.querySelector(".icon-grid__opt--auto");
    function refresh() {
      const auto = autoNow(), chosen = input.value, shown = isFoodIcon(chosen) ? chosen : auto;
      btn.querySelector(".icon-field__tile").innerHTML = iconTileHtml(shown);
      btn.querySelector(".icon-field__name").textContent = FOOD_ICON_LABELS[shown] || "";
      btn.querySelector(".icon-field__how").textContent = isFoodIcon(chosen) ? "Your choice" : "Automatic, from the name or category";
      autoOpt.innerHTML = iconTileHtml(auto) + '<span class="icon-grid__auto-label">Auto</span>';
      grid.querySelectorAll(".icon-grid__opt").forEach(b => {
        const on = b.dataset.icon === (isFoodIcon(chosen) ? chosen : "");
        b.classList.toggle("is-selected", on); b.setAttribute("aria-checked", on ? "true" : "false");
      });
    }
    btn.addEventListener("click", () => {
      const open = grid.hidden;
      grid.hidden = !open; btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    grid.addEventListener("click", e => {
      const b = e.target.closest(".icon-grid__opt");
      if (!b) return;
      input.value = b.dataset.icon;
      refresh();
      grid.hidden = true; btn.setAttribute("aria-expanded", "false");
      input.dispatchEvent(new Event("change", { bubbles: true }));
      btn.focus();
    });
    refresh();
    return refresh;   // call when the name or category changes
  }

  // 2.119.0: the top of the food and recipe sheets. The icon tile (tap to change it: the same icon grid as before), the name
  // as the title, a favourite star, and the categories as chips. The chips stand for a hidden <select id="<p>-cat"> and the
  // star for a hidden checkbox "<p>-fav", which is what saving reads; .icon-field__* are filled by wireIconPicker.
  function itemHeroHtml(p, { name, placeholder, icon, fav, category }) {
    const star = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.6 6 .7-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6-4.4-4.2 6-.7z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    return `
        <div class="fd-hero">
          <button type="button" class="fd-hero__tile icon-field__btn" id="${p}-icon-btn" aria-expanded="false" aria-controls="${p}-icon-grid" aria-label="Icon: change it">
            <span class="icon-field__tile"></span>
            <span class="fd-hero__pen" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20l4-1 11-11-3-3L5 16z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></span>
            <span class="icon-field__text" hidden><span class="icon-field__name"></span><span class="icon-field__how"></span></span>
          </button>
          <div class="fd-hero__main">
            <input type="text" class="fd-hero__name" id="${p}-name" value="${escapeAttr(name || "")}" placeholder="${escapeAttr(placeholder)}" autocomplete="off" autocorrect="off" aria-label="Name">
            <span class="fd-hero__how" id="${p}-icon-how"></span>
          </div>
          <button type="button" class="fd-fav${fav ? " is-on" : ""}" id="${p}-fav-btn" aria-pressed="${fav}" aria-label="Favourite">${star}</button>
          <input type="checkbox" id="${p}-fav" hidden ${fav ? "checked" : ""}>
        </div>
        <input type="hidden" id="${p}-icon" value="${isFoodIcon(icon) ? icon : ""}">
        <div class="icon-grid fd-icon-grid" id="${p}-icon-grid" role="radiogroup" aria-label="Icon" hidden>
          <button type="button" class="icon-grid__opt icon-grid__opt--auto" role="radio" aria-checked="false" data-icon="" aria-label="Automatic" title="Automatic">${iconTileHtml("plate")}</button>
          ${FOOD_ICON_ORDER.map(i => `<button type="button" class="icon-grid__opt" role="radio" aria-checked="false" data-icon="${i}" aria-label="${escapeAttr(FOOD_ICON_LABELS[i])}" title="${escapeAttr(FOOD_ICON_LABELS[i])}">${iconTileHtml(i)}</button>`).join("")}
        </div>
        <div class="fd-cats" role="radiogroup" aria-label="Category">
          ${CATEGORIES.map(c => `<button type="button" class="fd-cat" role="radio" data-cat="${escapeAttr(c.id)}" aria-checked="${c.id === category}">${iconTileHtml(autoFoodIcon("", c.id).icon, "fd-cat__tile")}<span>${escapeHtml(c.label)}</span></button>`).join("")}
        </div>
        <select id="${p}-cat" hidden aria-hidden="true" tabindex="-1">${CATEGORIES.map(c => `<option value="${escapeAttr(c.id)}" ${c.id === category ? "selected" : ""}>${escapeHtml(c.label)}</option>`).join("")}</select>`;
  }
  function wireItemHero(root, p, refreshIcon) {
    const $ = sel => root.querySelector(sel);
    const how = () => { $(`#${p}-icon-how`).textContent = `${$(`#${p}-icon-btn .icon-field__name`).textContent} icon, ${$(`#${p}-icon`).value ? "your choice" : "automatic"}`; };
    const refresh = () => { refreshIcon(); how(); };
    $(`#${p}-name`).addEventListener("input", refresh);
    $(`#${p}-icon`).addEventListener("change", how);
    $(".fd-cats").addEventListener("click", e => {
      const c = e.target.closest("[data-cat]");
      if (!c) return;
      $(`#${p}-cat`).value = c.dataset.cat;
      root.querySelectorAll("[data-cat]").forEach(b => b.setAttribute("aria-checked", String(b === c)));
      $(`#${p}-cat`).dispatchEvent(new Event("change", { bubbles: true }));
      refresh();
    });
    $(`#${p}-fav-btn`).addEventListener("click", () => {
      const box = $(`#${p}-fav`), on = !box.checked;
      box.checked = on;
      $(`#${p}-fav-btn`).classList.toggle("is-on", on); $(`#${p}-fav-btn`).setAttribute("aria-pressed", String(on));
      box.dispatchEvent(new Event("change", { bubbles: true }));
    });
    // the chosen category in view (a long row scrolls sideways on a phone)
    const sel = root.querySelector('.fd-cat[aria-checked="true"]');
    if (sel) sel.scrollIntoView({ block: "nearest", inline: "center" });
    how();
  }

  function openFoodSheet(food, opts = {}) {
    const isEdit = !!food;
    const f = food || { name: "", category: "other", carbs: "", kcal: "", fat: "", protein: "", salt: "", notes: "", favorite: false, unitBased: false, unitLabel: "", gramsPerUnit: "" };
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    const est = new Set(Array.isArray(f.estimated) ? f.estimated : []);
    const uses = isEdit ? recipesUsingFood(state.recipes, f.id).length : 0;
    // 2.119.0 (Francesco: the food and recipe screens were "old, a bit tired and not well laid out"): a header with the
    // food's icon, name and star; categories as chips; the figures per 100 g as tiles with a small energy bar; how it's
    // logged as a two-way switch with a live example. Same field ids as before, so saving is unchanged.
    const numTile = (id, label, unit, key, main = false) => `
          <label class="fd-num${main ? " fd-num--main" : ""}${est.has(key) ? " is-est" : ""}" for="${id}">
            <span class="fd-num__label">${label}${main ? '<span class="fd-num__req" aria-hidden="true">*</span>' : ""}</span>
            <span class="fd-num__row"><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" id="${id}" value="${escapeAttr(f[key] ?? "")}" placeholder="–" aria-label="${escapeAttr(label)} per 100 g${main ? "" : " (optional)"}">${unit ? `<span class="fd-num__unit">${unit}</span>` : ""}</span>
            ${est.has(key) ? '<span class="fd-num__est" title="Filled from a typical value">≈ typical</span>' : ""}
          </label>`;
    backdrop.innerHTML = `
      <div class="sheet fd-sheet">
        <div class="sheet-head">
          <h2>${isEdit ? "Edit food" : "New food"}</h2>
          <button class="sheet-close" id="fs-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        ${itemHeroHtml("fs", { name: f.name, placeholder: "Food name, e.g. Brown rice", icon: f.icon, fav: !!f.favorite, category: f.category || "other" })}

        <section class="fd-card" aria-labelledby="fs-per-title">
          <div class="fd-card__head"><h3 id="fs-per-title">Per 100 g</h3><span class="fd-card__sub">as on the pack</span></div>
          <div class="fd-nums" data-noclear>
            ${numTile("fs-carbs", "Carbs", "g", "carbs", true)}
            ${numTile("fs-kcal", "Calories", "kcal", "kcal")}
            ${numTile("fs-protein", "Protein", "g", "protein")}
            ${numTile("fs-fat", "Fat", "g", "fat")}
            ${numTile("fs-salt", "Salt", "g", "salt")}
            ${numTile("fs-gi", "GI", "", "gi")}
          </div>
          <div class="fd-split" id="fs-split" aria-live="polite"></div>
          ${est.size ? `<p class="fd-note">Filled from typical values: ${[...est].map(k => ({ gi: "GI", fat: "fat", protein: "protein", salt: "salt", kcal: "calories", carbs: "carbs" }[k] || k)).join(", ")} (marked \u2248). Change any you know better.</p>` : ""}
          <div class="fd-row">
            <span class="fd-row__label" id="fs-source-label">Figures from</span>
            <div class="fd-chips" role="radiogroup" aria-labelledby="fs-source-label">
              ${FOOD_SOURCES.map(o => `<button type="button" class="fd-chip" role="radio" data-src="${escapeAttr(o.id)}" aria-checked="${o.id === (f.source || "")}">${escapeHtml(o.id === "estimate" ? "Estimate" : o.label)}</button>`).join("")}
            </div>
            <select id="fs-source" hidden aria-hidden="true" tabindex="-1">${FOOD_SOURCES.map(o => `<option value="${escapeAttr(o.id)}" ${o.id === (f.source || "") ? "selected" : ""}>${escapeHtml(o.label)}</option>`).join("")}</select>
          </div>
        </section>

        <section class="fd-card" aria-labelledby="fs-log-title">
          <div class="fd-card__head"><h3 id="fs-log-title">How you log it</h3></div>
          <div class="segmented segmented--sub fd-seg" role="radiogroup" aria-labelledby="fs-log-title">
            <button type="button" class="segmented__btn" role="radio" data-unitmode="weight">By weight</button>
            <button type="button" class="segmented__btn" role="radio" data-unitmode="unit">By piece</button>
          </div>
          <input type="checkbox" id="fs-unit-based" hidden ${f.unitBased ? "checked" : ""}>
          <div class="unit-fields fd-unit" id="fs-unit-fields" ${f.unitBased ? "" : "hidden"}>
            <div class="field-grid">
              <div class="field"><label for="fs-unit-label">One piece is a…</label><input type="text" id="fs-unit-label" value="${escapeAttr(f.unitLabel || "")}" placeholder="e.g. slice" autocomplete="off"></div>
              <div class="field"><label for="fs-grams-per-unit">It weighs</label><div class="field__row"><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" id="fs-grams-per-unit" value="${escapeAttr(f.gramsPerUnit ?? "")}" placeholder="e.g. 30"><span class="field__unit">g</span></div></div>
            </div>
          </div>
          <p class="fd-example" id="fs-example" aria-live="polite"></p>
        </section>

        <div class="field fd-notes">
          <label for="fs-notes">Notes <span class="field__optional">(optional)</span></label>
          <textarea id="fs-notes" rows="2" placeholder="e.g. High fibre, good for breakfast…">${escapeHtml(f.notes || "")}</textarea>
        </div>
        ${isEdit && (f.usageCount || uses) ? `<p class="fd-usage">${[f.usageCount ? `Logged ${f.usageCount}×` : "", uses ? `in ${uses} recipe${uses === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ")}</p>` : ""}
        <div class="sheet-actions">
          <button class="btn btn--secondary" id="fs-cancel" type="button">Cancel</button>
          <button class="btn btn--primary" id="fs-save" type="button">${isEdit ? "Save" : "Add food"}</button>
        </div>
      </div>
    `;
    openSheet(backdrop);
    const $ = sel => backdrop.querySelector(sel);
    const refreshFoodIcon = wireIconPicker(backdrop, "fs", () => autoFoodIcon($("#fs-name").value, $("#fs-cat").value).icon);
    wireItemHero(backdrop, "fs", refreshFoodIcon);
    // Where the figures come from: chips standing for the hidden select the save reads.
    $(".fd-chips").addEventListener("click", e => {
      const c = e.target.closest("[data-src]");
      if (!c) return;
      $("#fs-source").value = c.dataset.src;
      backdrop.querySelectorAll("[data-src]").forEach(b => b.setAttribute("aria-checked", String(b === c)));
    });
    // By weight / By piece, and the live example under it.
    const num = id => { const t = $(id).value.trim(); return t === "" ? null : parseDecimalInput(t); };
    function drawLogMode() {
      const unit = $("#fs-unit-based").checked;
      backdrop.querySelectorAll("[data-unitmode]").forEach(b => { const on = (b.dataset.unitmode === "unit") === unit; b.classList.toggle("is-active", on); b.setAttribute("aria-checked", String(on)); });
      $("#fs-unit-fields").hidden = !unit;
      const carbs = num("#fs-carbs"), kcal = num("#fs-kcal"), g = num("#fs-grams-per-unit"), label = cleanUnitLabel($("#fs-unit-label").value);
      const r1 = v => Math.round(v * 10) / 10;
      const ex = $("#fs-example");
      if (unit) {
        ex.innerHTML = label && g > 0 && carbs >= 0 && carbs != null
          ? `1 ${escapeHtml(label)} = ${r1(g)} g → <strong>${r1(carbs * g / 100)} g carbs</strong>${kcal >= 0 && kcal != null ? `, ${Math.round(kcal * g / 100)} kcal` : ""}`
          : "On the Calculator you add it as 1, 2… pieces. Give the piece a name and its weight.";
      } else {
        ex.innerHTML = carbs >= 0 && carbs != null ? `e.g. 80 g → <strong>${r1(carbs * 0.8)} g carbs</strong>${kcal >= 0 && kcal != null ? `, ${Math.round(kcal * 0.8)} kcal` : ""}` : "On the Calculator you type the grams.";
      }
    }
    // Where the calories come from: carbs and protein 4 kcal/g, fat 9 kcal/g. Shown only with calories and at least one of them.
    function drawSplit() {
      const box = $("#fs-split");
      const c = num("#fs-carbs"), p = num("#fs-protein"), fa = num("#fs-fat"), k = num("#fs-kcal");
      const parts = [["carbs", "Carbs", (c || 0) * 4], ["protein", "Protein", (p || 0) * 4], ["fat", "Fat", (fa || 0) * 9]];
      const sum = parts.reduce((t, x) => t + x[2], 0);
      if (!(sum > 0) || [c, p, fa].filter(v => v != null && !isNaN(v)).length < 2) { box.hidden = true; box.innerHTML = ""; return; }
      box.hidden = false;
      const pct = parts.map(x => [x[0], x[1], Math.round(x[2] / sum * 100)]);
      box.innerHTML = `<div class="fd-split__bar" aria-hidden="true">${pct.filter(x => x[2] > 0).map(x => `<span class="fd-split__seg fd-split__seg--${x[0]}" style="flex:${x[2]}"></span>`).join("")}</div>
        <p class="fd-split__legend">${pct.map(x => `<span class="fd-split__key fd-split__key--${x[0]}">${x[1]} ${x[2]}%</span>`).join("")}<span class="fd-split__what">of the energy${k > 0 ? `, ${Math.round(k)} kcal` : ""}</span></p>`;
    }
    backdrop.querySelectorAll("[data-unitmode]").forEach(b => b.addEventListener("click", () => {
      $("#fs-unit-based").checked = b.dataset.unitmode === "unit";
      drawLogMode();
      if ($("#fs-unit-based").checked && !$("#fs-unit-label").value) $("#fs-unit-label").focus({ preventScroll: true });
    }));
    ["#fs-carbs", "#fs-kcal", "#fs-protein", "#fs-fat", "#fs-unit-label", "#fs-grams-per-unit"].forEach(id => $(id).addEventListener("input", () => { drawLogMode(); drawSplit(); }));
    // A tile you change is yours: its "typical" mark goes.
    backdrop.querySelectorAll(".fd-num.is-est input").forEach(i => i.addEventListener("input", () => i.closest(".fd-num").classList.remove("is-est"), { once: true }));
    // Each number box is as wide as its number, so the unit sits right after it ("70 g").
    backdrop.querySelectorAll(".fd-num input").forEach(i => { const fit = () => { i.style.width = `${Math.max(1, Math.min(7, i.value.length || 1)) + 0.2}ch`; }; i.addEventListener("input", fit); fit(); });
    drawLogMode(); drawSplit();
    const done = saved => { closeSheet(backdrop); if (opts.onClose) opts.onClose(saved ? f : null); };
    backdrop.addEventListener("click", e => { if (e.target === backdrop || e.target.id === "fs-cancel" || e.target.closest("#fs-close")) done(false); });
    backdrop.querySelector("#fs-save").addEventListener("click", () => {
      const name = backdrop.querySelector("#fs-name").value.trim();
      // Every amount is read with the decimal-comma parser: "12,5" is 12.5, never 125.
      const num = id => { const t = backdrop.querySelector(id).value.trim(); return t === "" ? null : parseDecimalInput(t); };
      const carbs = num("#fs-carbs");
      if (!name || carbs == null || isNaN(carbs)) { dialogs.alert("Please enter at least a name and carbs per 100g (for example 28 or 12,5)."); return; }
      const optional = { kcal: num("#fs-kcal"), fat: num("#fs-fat"), protein: num("#fs-protein"), salt: num("#fs-salt"), gi: num("#fs-gi") };
      const unreadable = Object.entries(optional).filter(([, v]) => v != null && isNaN(v)).map(([k]) => ({ kcal: "Calories", fat: "Fat", protein: "Protein", salt: "Salt", gi: "GI" })[k]);
      if (unreadable.length) { dialogs.alert(`${unreadable.join(", ")}: that isn't a number I can read. Try something like 1.5 or 1,5, or leave it empty.`); return; }
      const unitBased = backdrop.querySelector("#fs-unit-based").checked;
      // 2.69.0: the unit is a name ("bag"), not an amount: "1 bag" read as "50 1 bags" wherever a quantity is shown.
      const unitLabel = cleanUnitLabel(backdrop.querySelector("#fs-unit-label").value);
      const gramsPerUnit = num("#fs-grams-per-unit");
      if (unitBased && (!unitLabel || !gramsPerUnit || gramsPerUnit <= 0)) {
        dialogs.alert("For a quantity-based food, please give it a unit name and a weight per unit greater than 0.");
        return;
      }
      const payload = {
        name,
        category: backdrop.querySelector("#fs-cat").value,
        carbs,
        // 2.82.1: 0 is a real figure (no salt in a banana), not a gap, so it's kept; only an empty box is "unknown"
        kcal: optional.kcal ?? null,
        fat: optional.fat ?? null,
        protein: optional.protein ?? null,
        salt: optional.salt ?? null,
        gi: optional.gi || null,
        notes: backdrop.querySelector("#fs-notes").value.trim(),
        favorite: backdrop.querySelector("#fs-fav").checked,
        unitBased,
        unitLabel: unitBased ? unitLabel : null,
        gramsPerUnit: unitBased ? gramsPerUnit : null,
        source: foodSource(backdrop.querySelector("#fs-source").value),
        icon: backdrop.querySelector("#fs-icon").value || null   // 2.112.0: null = automatic
      };
      const figuresChanged = isEdit && (payload.carbs !== f.carbs || (payload.kcal ?? null) !== (f.kcal ?? null));
      if (isEdit) {
        // a value you changed is yours now, no longer an estimate
        if (Array.isArray(f.estimated)) { const keep = f.estimated.filter(k => payload[k] === f[k]); if (keep.length) payload.estimated = keep; else delete f.estimated; }
        Object.assign(f, payload);
      } else state.library.unshift({ id: "food-" + Date.now(), usageCount: 0, ...payload });
      saveState();
      renderFoodsLibrary();
      done(true);
      if (figuresChanged) offerRecipeUpdate(f);
    });
  }


  // 2.69.0: after a food's carbs or kcal change, offer to bring the recipes made with it up to date (never done silently:
  // a recipe's figures decide future doses). One Undo puts every updated recipe back.
  async function offerRecipeUpdate(food) {
    const affected = recipesUsingFood(state.recipes, food.id)
      .map(r => ({ r, stale: staleIngredients(r, state.library).filter(s => r.items[s.idx].foodId === food.id) }))
      .filter(x => x.stale.length);
    if (!affected.length) return;
    const names = affected.map(x => `"${x.r.name}"`);
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    const ok = await dialogs.confirm(`${food.name} is in ${affected.length === 1 ? "a recipe" : `${affected.length} recipes`}: ${list}. Update ${affected.length === 1 ? "it" : "them"} to the new figures? Meals already logged keep what they had.`,
      { title: "Update recipes too?", confirmText: affected.length === 1 ? "Update recipe" : "Update recipes", cancelText: "Not now" });
    if (!ok) return;
    const before = affected.map(x => ({ r: x.r, items: JSON.parse(JSON.stringify(x.r.items)) }));
    affected.forEach(x => { x.r.items = refreshIngredients(x.r.items, x.stale); });
    saveState(); renderRecipesLibrary();
    showUndoToast(`Updated ${affected.length === 1 ? `"${affected[0].r.name}"` : `${affected.length} recipes`}`, () => {
      before.forEach(b => { b.r.items = b.items; });
      saveState(); renderRecipesLibrary();
    });
  }

  function renderRecipesLibrary() {
    const q = libSearch.value.trim().toLowerCase();
    let items = state.recipes.slice();
    if (q) items = items.filter(r => foodNameMatches(r.name, q));
    if (libFavOnly.checked) items = items.filter(r => r.favorite);
    // 2.121.1: Category and Sort by now apply to recipes too (before, they were ignored and recipes stayed in saved order).
    if (libCatFilter.value) items = items.filter(r => (r.category || "other") === libCatFilter.value);
    const totals = new Map(items.map(r => [r, recipeTotals(r)]));
    items = sortLibraryItems(items, libSort.value, r => totals.get(r).carbsPer100g);
    libRecipesList.innerHTML = "";
    libEmpty.hidden = items.length > 0;
    items.forEach(r => {
      const t = totals.get(r);
      const stale = staleIngredients(r, state.library);
      const row = document.createElement("div");
      row.className = "lib-item";
      const perG = t.carbsPer100g != null
        ? `<span class="c-carbs">${t.totalCarbs}g carbs</span>${t.totalKcal ? `<span class="lib-item__dot" aria-hidden="true">·</span><span class="c-kcal">${t.totalKcal} kcal</span>` : ""} whole dish<span class="lib-item__dot" aria-hidden="true">·</span>${t.carbsPer100g}g carbs per 100g`
        : `<span style="color:var(--brick);">Set a final weight to use this in the Calculator</span>`;
      row.innerHTML = `
        ${foodTileHtml(r.name, r.category || "other", true, "", r.icon)}
        ${libStar(r.id, r.favorite)}
        <div class="lib-item__main">
          <p class="lib-item__name">${escapeHtml(r.name)}</p>
          <p class="lib-item__meta">${perG}</p>
          <div class="lib-item__badges">${categoryBadge(r.category || "other")}${usageTag(r.usageCount)}</div>
          ${stale.length ? `<p class="lib-item__stale" data-stale-recipe="${escapeAttr(r.id)}">Changed in your Library since saved: ${escapeHtml(stale.map(s => s.foodName).join(", "))}. Edit to update.</p>` : ""}
          <p class="lib-item__note">${r.items.map(it => {
            const name = it.name || (state.library.find(x => x.id === it.foodId) || {}).name;
            return name ? `${escapeHtml(name)} (${escapeHtml(it.grams)}g)` : "";
          }).filter(Boolean).join(", ")}${r.finalWeight ? ` — final weight ${r.finalWeight}g` : ""}</p>
        </div>
        <div class="lib-item__actions">
          <button data-act="edit" data-id="${escapeAttr(r.id)}" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20l4-1 11-11-3-3L5 16z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>
          <button class="danger" data-act="delete" data-id="${escapeAttr(r.id)}" aria-label="Delete"><svg viewBox="0 0 24 24" fill="none"><path d="M5 7h14M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-9 0l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>
      `;
      libRecipesList.appendChild(row);
    });
    // 2.135.0: a ready-made recipe that was deleted can be brought back (before, it was gone for good).
    const missing = missingSeedRecipes();
    if (missing.length && !q && !libFavOnly.checked && !libCatFilter.value) {
      const more = document.createElement("div");
      more.className = "lib-restore";
      more.innerHTML = `<button type="button" class="btn btn--ghost-full lib-restore__btn" data-restore-seeds>Bring back ${missing.length} ready-made recipe${missing.length === 1 ? "" : "s"}</button>
        <p class="lib-restore__note">${escapeHtml(missing.map(r => r.name).join(", "))}</p>`;
      libRecipesList.appendChild(more);
      libEmpty.hidden = true;
    }
  }
  function missingSeedRecipes() {
    return SEED_RECIPES.filter(sr => !state.recipes.some(r => r.id === "recipe-seed-" + sr.key || r.name.toLowerCase() === sr.name.toLowerCase()));
  }

  libRecipesList.addEventListener("click", e => {
    if (e.target.closest("[data-restore-seeds]")) {
      const keys = missingSeedRecipes().map(sr => sr.key);
      state.settings.seededRecipes = (state.settings.seededRecipes || []).filter(k => !keys.includes(k));
      const before = new Set(state.recipes.map(r => r.id));
      const n = seedMealRecipes();
      linkRecipeFoods();
      renderRecipesLibrary();
      const added = state.recipes.filter(r => !before.has(r.id)).map(r => r.id);
      if (n) showUndoToast(`Brought back ${n} ready-made recipe${n === 1 ? "" : "s"}`, () => {
        state.recipes = state.recipes.filter(r => !added.includes(r.id));
        saveState(); renderRecipesLibrary();
      });
      return;
    }
    const starBtn = e.target.closest(".lib-item__star");
    if (starBtn) {
      const r = state.recipes.find(x => x.id === starBtn.dataset.id);
      if (r) { r.favorite = !r.favorite; saveState(); renderRecipesLibrary(); }
      return;
    }
    const actBtn = e.target.closest("[data-act]");
    if (!actBtn) return;
    const r = state.recipes.find(x => x.id === actBtn.dataset.id);
    if (!r) return;
    if (actBtn.dataset.act === "edit") openRecipeSheet(r);
    if (actBtn.dataset.act === "delete") {
      const idx = state.recipes.findIndex(x => x.id === r.id);
      const [removed] = state.recipes.splice(idx, 1);
      saveState(); renderRecipesLibrary();
      showUndoToast(`Deleted "${removed.name}"`, () => {
        state.recipes.splice(idx, 0, removed);
        saveState(); renderRecipesLibrary();
      });
    }
  });

  // 2.67.0: the recipe sheet saves as you go (Francesco: "make sure recipes are autosaved when playing with the dosage even
  // before pressing save recipe"). A complete recipe is written to the library a moment after each change; an incomplete one
  // (no final weight yet, an empty amount) is kept on this device as a draft and comes back when the sheet is opened again.
  // One draft per recipe ("new" for one not in the library yet), so an unfinished new recipe survives editing another one.
  const recipeDraftKey = id => `${RECIPE_DRAFT_KEY}.${id || "new"}`;
  function readRecipeDraft(id) {
    try { const t = store.getItem(recipeDraftKey(id)); return t ? parseRecipeDraft(t) : null; } catch (e) { return null; }
  }
  function writeRecipeDraft(id, d) { try { store.setItem(recipeDraftKey(id), JSON.stringify(d)); } catch (e) { /* storage unavailable: the library copy still saves */ } }
  function clearRecipeDraft(id) { try { store.removeItem(recipeDraftKey(id)); } catch (e) { /* nothing to clear */ } }

  function openRecipeSheet(recipe, opts = {}) {
    // A draft left by an earlier visit: a new recipe that was never complete, or unfinished changes to this recipe.
    const draftHere = readRecipeDraft(recipe ? recipe.id : null);
    let saved = recipe || null;
    const isEdit = !!recipe;
    const original = recipe ? JSON.parse(JSON.stringify(recipe)) : null;   // what Undo / Discard put back
    const r = recipe || { name: "", category: "other", notes: "", favorite: false, items: [], rawWeight: null, finalWeight: "" };
    let items = r.items.length ? r.items.map(it => ({ ...it })) : [];
    const init = {
      name: r.name, category: r.category || "other", notes: r.notes || "", favorite: !!r.favorite, icon: isFoodIcon(r.icon) ? r.icon : "",
      rawText: r.rawWeight ?? "", finalText: r.finalWeight ?? "", slicesText: r.slices > 0 ? r.slices : ""
    };
    if (draftHere) { Object.assign(init, draftHere.form); items = draftHere.items.map(it => ({ ...it })); }
    let ingredientSelection = null; // { foodId, name }

    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    // 2.119.0: same look as the food sheet: header with icon, name and star, category chips; then a live summary of the
    // dish, the ingredients with their icon, carbs and share, and the weights as tiles. Same ids, same autosave.
    const wTile = (id, label, unit, value, opts2 = {}) => `
          <label class="fd-num${opts2.main ? " fd-num--main" : ""}" for="${id}">
            <span class="fd-num__label">${label}${opts2.main ? '<span class="fd-num__req" aria-hidden="true">*</span>' : ""}</span>
            <span class="fd-num__row"><input type="text" inputmode="${opts2.numeric ? "numeric" : "decimal"}" autocomplete="off" spellcheck="false" id="${id}" value="${escapeAttr(value)}" placeholder="–" aria-label="${escapeAttr(opts2.aria || label)}">${unit ? `<span class="fd-num__unit">${unit}</span>` : ""}</span>
          </label>`;
    backdrop.innerHTML = `
      <div class="sheet fd-sheet rc-sheet">
        <div class="sheet-head sheet-head--recipe">
          <button class="sheet-back" id="rs-back" type="button" aria-label="Back">
            <svg viewBox="0 0 24 24" fill="none"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <h2>${isEdit ? "Edit recipe" : "New recipe"}</h2>
          <button class="sheet-close" id="rs-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        ${itemHeroHtml("rs", { name: init.name, placeholder: "Recipe name, e.g. Lasagne", icon: init.icon, fav: init.favorite, category: init.category })}

        <section class="rc-summary" id="rs-summary" aria-live="polite"></section>
        <div class="recipe-stale" id="rs-stale" role="status" hidden></div>

        <section class="fd-card" aria-labelledby="rs-ing-title">
          <div class="fd-card__head"><h3 id="rs-ing-title">Ingredients</h3><span class="fd-card__sub" id="rs-ing-count"></span></div>
          <div class="ingredient-box rc-ing-box">
            <div class="ingredient-search-wrap">
              <input type="text" id="rs-ing-search" placeholder="Add an ingredient…" autocomplete="off" aria-label="Search your foods for an ingredient">
              <div class="ingredient-dropdown" id="rs-ing-dropdown" hidden></div>
            </div>
            <div class="ingredient-add-row">
              <input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" id="rs-ing-weight" placeholder="g" aria-label="Grams">
              <button type="button" id="rs-ing-add" aria-label="Add ingredient">
                <svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              </button>
            </div>
            <p class="ingredient-hint" id="rs-ing-hint" role="status" hidden></p>
            <div id="rs-ing-list" class="ingredient-list"></div>
            <div id="rs-total" class="ingredient-total" hidden></div>
          </div>
        </section>

        <section class="fd-card" aria-labelledby="rs-w-title">
          <div class="fd-card__head"><h3 id="rs-w-title">Weights</h3><span class="fd-card__sub">weigh the dish once it's cooked</span></div>
          <div class="fd-nums" data-noclear>
            ${wTile("rs-raw-weight", "Raw", "g", init.rawText, { aria: "Raw weight in grams (optional)" })}
            ${wTile("rs-final-weight", "Cooked", "g", init.finalText, { main: true, aria: "Final (cooked) weight in grams" })}
            ${wTile("rs-slices", "Slices", "", init.slicesText, { numeric: true, aria: "Slices (optional)" })}
          </div>
          <p class="fd-example" id="rs-loss" aria-live="polite"></p>
          <p class="fd-note">Slices are optional: with them the Calculator offers “1 slice” instead of grams.</p>
        </section>

        <div class="field fd-notes">
          <label for="rs-notes">Notes <span class="field__optional">(optional)</span></label>
          <textarea id="rs-notes" rows="2" placeholder="Cooking instructions, tips…">${escapeHtml(init.notes)}</textarea>
        </div>

        <div class="sheet-actions sheet-actions--status">
          <p class="rs-autosave" id="rs-autosave" role="status" aria-live="polite">${draftHere ? "Picked up where you left off." : "Changes save as you go."}</p>
          <button class="btn btn--secondary" id="rs-cancel" type="button">${isEdit ? "Undo changes" : "Discard"}</button>
          <button class="btn btn--primary" id="rs-save" type="button">Done</button>
        </div>
      </div>
    `;
    openSheet(backdrop);
    const refreshRecipeIcon = wireIconPicker(backdrop, "rs", () => autoFoodIcon(backdrop.querySelector("#rs-name").value, backdrop.querySelector("#rs-cat").value, true).icon);
    wireItemHero(backdrop, "rs", refreshRecipeIcon);
    backdrop.querySelectorAll(".fd-num input").forEach(i => { const fit = () => { i.style.width = `${Math.max(1, Math.min(7, i.value.length || 1)) + 0.2}ch`; }; i.addEventListener("input", fit); fit(); });

    // The dish at a glance: carbs and calories of the whole dish, per 100 g and per slice, and what cooking did.
    function renderSummary() {
      const box = backdrop.querySelector("#rs-summary");
      const fin = parseDecimalInput(backdrop.querySelector("#rs-final-weight").value);
      const raw = parseDecimalInput(backdrop.querySelector("#rs-raw-weight").value);
      const slices = parseInt(backdrop.querySelector("#rs-slices").value, 10);
      const t = recipeTotals({ items, finalWeight: fin > 0 ? fin : null });
      const n = items.length;
      backdrop.querySelector("#rs-ing-count").textContent = n ? `${n} ingredient${n === 1 ? "" : "s"}` : "";
      if (!n) { box.innerHTML = `<p class="rc-summary__empty">Add the ingredients and the cooked weight: the carbs per 100 g and per slice appear here.</p>`; }
      else {
        const per = t.carbsPer100g != null;
        const slice = per && slices > 0 ? Math.round(t.totalCarbs / slices * 10) / 10 : null;
        box.innerHTML = `
          <div class="rc-summary__main"><span class="rc-summary__big">${t.totalCarbs}<small> g carbs</small></span><span class="rc-summary__sub">whole dish${t.totalKcal ? `, ${t.totalKcal} kcal` : ""}</span></div>
          <div class="rc-summary__stats">
            <span class="rc-stat${per ? "" : " is-missing"}"><strong>${per ? `${t.carbsPer100g} g` : "–"}</strong><span>per 100 g</span></span>
            ${slices > 0 ? `<span class="rc-stat${slice != null ? "" : " is-missing"}"><strong>${slice != null ? `${slice} g` : "–"}</strong><span>per slice</span></span>` : ""}
          </div>
          ${per ? "" : `<p class="rc-summary__warn">Add the cooked weight to use it in the Calculator.</p>`}`;
      }
      const base = raw > 0 ? raw : Math.round(items.reduce((a, i) => a + (i.grams > 0 ? i.grams : 0), 0) * 10) / 10;
      const loss = backdrop.querySelector("#rs-loss");
      if (fin > 0 && base > 0 && Math.abs(base - fin) >= 1) {
        const d = Math.round(Math.abs(base - fin)), pc = Math.round(Math.abs(base - fin) / base * 100);
        loss.textContent = fin < base ? `Cooking took off ${d} g (${pc}%) from ${raw > 0 ? "the raw weight" : "the ingredients"}.` : `${d} g heavier than ${raw > 0 ? "raw" : "the ingredients"} (+${pc}%): water taken up, or something not listed.`;
      } else loss.textContent = "";
    }
    ["#rs-raw-weight", "#rs-final-weight", "#rs-slices"].forEach(id => backdrop.querySelector(id).addEventListener("input", renderSummary));

    // The listed ingredients are the check on the weights typed below: their sum is the raw weight, and the finished
    // dish can only be lighter than that (water cooks off) unless something unlisted went in.
    // Each ingredient's carbs and its share of the dish's carbs (a thin bar), updated as grams change.
    function renderShares() {
      const carbsOf = it => { const f = state.library.find(x => x.id === it.foodId); const c = it.carbsPer100g != null ? it.carbsPer100g : (f ? f.carbs : 0); return (c || 0) * (it.grams > 0 ? it.grams : 0) / 100; };
      const all = items.map(carbsOf), sum = all.reduce((a, b) => a + b, 0);
      items.forEach((it, i) => {
        const c = backdrop.querySelector(`[data-carbs="${i}"]`), bar = backdrop.querySelector(`[data-share="${i}"]`);
        if (c) c.textContent = `${Math.round(all[i] * 10) / 10} g carbs${sum > 0 ? `, ${Math.round(all[i] / sum * 100)}%` : ""}`;
        if (bar) bar.style.width = `${sum > 0 ? Math.max(all[i] > 0 ? 2 : 0, all[i] / sum * 100) : 0}%`;
      });
    }
    function renderTotal() {
      renderSummary(); renderShares();
      const box = backdrop.querySelector("#rs-total");
      const total = Math.round(items.reduce((a, i) => a + (i.grams > 0 ? i.grams : 0), 0) * 10) / 10;
      if (!total) { box.hidden = true; box.innerHTML = ""; return; }
      const raw = parseDecimalInput(backdrop.querySelector("#rs-raw-weight").value);
      const fin = parseDecimalInput(backdrop.querySelector("#rs-final-weight").value);
      const notes = [];
      if (raw > 0 && Math.abs(raw - total) > Math.max(1, total * 0.01)) notes.push(`Raw weight says ${raw} g but the ingredients add up to ${total} g`);
      if (fin > 0 && fin > total * 1.02) notes.push(`Final weight is more than the ingredients weigh. Is something missing from the list?`);
      box.hidden = false;
      box.classList.toggle("is-warn", notes.length > 0);
      box.innerHTML = `<div class="ingredient-total__row"><span>Ingredients total</span><strong>${total} g</strong></div>` +
        notes.map(n => `<p class="ingredient-total__note">${escapeHtml(n)}</p>`).join("") +
        (raw > 0 && Math.abs(raw - total) > Math.max(1, total * 0.01) ? `<button type="button" class="ingredient-total__fix" data-fix="raw">Set raw weight to ${total} g</button>` : "");
    }
    backdrop.querySelector("#rs-total").addEventListener("click", e => {
      if (!e.target.closest('[data-fix="raw"]')) return;
      const total = Math.round(items.reduce((a, i) => a + (i.grams > 0 ? i.grams : 0), 0) * 10) / 10;
      backdrop.querySelector("#rs-raw-weight").value = total; renderTotal();
    });
    backdrop.querySelector("#rs-raw-weight").addEventListener("input", renderTotal);
    backdrop.querySelector("#rs-final-weight").addEventListener("input", renderTotal);

    // 2.69.0: ingredients whose food has different figures in the Library now. The recipe keeps its own copy until updated here.
    function renderStale() {
      const box = backdrop.querySelector("#rs-stale");
      const stale = staleIngredients({ items }, state.library);
      if (!stale.length) { box.hidden = true; box.innerHTML = ""; return; }
      const fin = parseDecimalInput(backdrop.querySelector("#rs-final-weight").value);
      const { before, after } = refreshEffect({ items, finalWeight: fin > 0 ? fin : null }, stale, state.library);
      const effect = before.totalCarbs !== after.totalCarbs
        ? `Whole dish ${before.totalCarbs} → ${after.totalCarbs} g carbs${before.carbsPer100g != null ? ` (${before.carbsPer100g} → ${after.carbsPer100g} g per 100 g)` : ""}.`
        : "The carbs stay the same.";
      box.hidden = false;
      box.innerHTML = `<p class="recipe-stale__title">Your Library has different figures for ${stale.length === 1 ? "this ingredient" : "these ingredients"}</p>` +
        stale.map(s => `<p class="recipe-stale__row">${escapeHtml(staleText(s))}</p>`).join("") +
        `<p class="recipe-stale__effect">${escapeHtml(effect)} Meals already logged keep what they had.</p>` +
        `<button type="button" class="recipe-stale__btn" data-stale="update">Use the Library figures</button>`;
    }
    backdrop.querySelector("#rs-stale").addEventListener("click", e => {
      if (!e.target.closest('[data-stale="update"]')) return;
      items = refreshIngredients(items, staleIngredients({ items }, state.library));
      renderIngredientList();
      autosaveNow();
    });
    backdrop.querySelector("#rs-final-weight").addEventListener("input", () => renderStale());

    function renderIngredientList() {
      renderTotal();
      renderStale();
      const box = backdrop.querySelector("#rs-ing-list");
      if (items.length === 0) { box.innerHTML = ""; return; }
      box.innerHTML = items.map((it, idx) => {
        const food = state.library.find(x => x.id === it.foodId) || {};
        const name = it.name || food.name || "(missing food)";
        return `
          <div class="ingredient-row rc-ing">
            ${foodTileHtml(name, food.category || "other", false, "rc-ing__tile", food.icon)}
            <span class="rc-ing__main"><span class="ingredient-row__name">${escapeHtml(name)}</span><span class="rc-ing__carbs" data-carbs="${idx}"></span><span class="rc-ing__bar" aria-hidden="true"><span data-share="${idx}"></span></span></span>
            <span class="ingredient-row__grams"><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" class="ingredient-row__input" data-gidx="${idx}" value="${escapeAttr(it.grams)}" aria-label="Grams of ${escapeAttr(name)}">g</span>
            <button type="button" data-idx="${idx}" aria-label="Remove ${escapeAttr(name)}">
              <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            </button>
          </div>
        `;
      }).join("");
      renderShares();
    }
    renderIngredientList();

    function renderDropdown() {
      const dd = backdrop.querySelector("#rs-ing-dropdown");
      const q = backdrop.querySelector("#rs-ing-search").value.trim().toLowerCase();
      if (!q) { dd.hidden = true; dd.innerHTML = ""; return; }
      const matches = state.library.filter(f => foodNameMatches(f.name, q)).slice(0, 8);
      if (matches.length === 0) { dd.hidden = true; dd.innerHTML = ""; return; }
      dd.innerHTML = matches.map(f => `<button type="button" class="ingredient-dropdown__item" data-id="${escapeAttr(f.id)}">${foodTileHtml(f.name, f.category, false, "rc-dd__tile", f.icon)}<span class="rc-dd__name">${escapeHtml(f.name)}</span> <span>${f.carbs}g carbs/100g</span></button>`).join("");
      dd.hidden = false;
    }

    const hint = msg => { const h = backdrop.querySelector("#rs-ing-hint"); h.textContent = msg || ""; h.hidden = !msg; };
    const closeDropdown = () => { const dd = backdrop.querySelector("#rs-ing-dropdown"); dd.hidden = true; dd.innerHTML = ""; };
    function pickFood(f) {
      ingredientSelection = { foodId: f.id, name: f.name };
      backdrop.querySelector("#rs-ing-search").value = f.name;
      closeDropdown(); hint("");
    }
    // A typed name counts without tapping the suggestion: an exact name (any case), or the only food that matches.
    function resolveTypedFood() {
      if (ingredientSelection) return state.library.find(f => f.id === ingredientSelection.foodId) || null;
      const q = backdrop.querySelector("#rs-ing-search").value.trim().toLowerCase();
      if (!q) return null;
      const exact = state.library.filter(f => f.name.toLowerCase() === q);
      if (exact.length === 1) return exact[0];
      const partial = state.library.filter(f => f.name.toLowerCase().includes(q));
      return partial.length === 1 ? partial[0] : null;
    }
    backdrop.querySelector("#rs-ing-search").addEventListener("input", () => { ingredientSelection = null; hint(""); renderDropdown(); });
    backdrop.querySelector("#rs-ing-search").addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); const f = resolveTypedFood() || state.library.find(x => x.name.toLowerCase().includes(e.target.value.trim().toLowerCase()) && e.target.value.trim()); if (f) { pickFood(f); backdrop.querySelector("#rs-ing-weight").focus(); } }
      if (e.key === "Escape") { const dd = backdrop.querySelector("#rs-ing-dropdown"); if (dd && !dd.hidden) e.preventDefault(); closeDropdown(); }   // only the list closes, not the sheet
    });
    // Leaving the search box closes the suggestions (a tap on a suggestion still lands: it keeps the focus, see below).
    backdrop.querySelector("#rs-ing-search").addEventListener("blur", () => setTimeout(closeDropdown, 0));
    ["pointerdown", "mousedown"].forEach(t => backdrop.querySelector("#rs-ing-dropdown").addEventListener(t, e => e.preventDefault()));
    backdrop.querySelector("#rs-ing-dropdown").addEventListener("click", e => {
      const btn = e.target.closest(".ingredient-dropdown__item");
      if (!btn) return;
      const f = state.library.find(x => x.id === btn.dataset.id);
      if (!f) return;
      pickFood(f);
      backdrop.querySelector("#rs-ing-weight").focus();
    });

    function addIngredient() {
      const weight = parseDecimalInput(backdrop.querySelector("#rs-ing-weight").value);
      const typed = backdrop.querySelector("#rs-ing-search").value.trim();
      const picked = resolveTypedFood();
      if (!picked) {
        hint(typed ? `No single food called "${typed}" in your library: pick one from the list.` : "Search for an ingredient first.");
        if (typed) renderDropdown();
        backdrop.querySelector("#rs-ing-search").focus(); return;
      }
      pickFood(picked);
      if (!(weight > 0)) { hint("Enter the grams for this ingredient (for example 87 or 87,5)."); backdrop.querySelector("#rs-ing-weight").focus(); return; }
      const food = state.library.find(f => f.id === ingredientSelection.foodId);
      items.push({
        foodId: ingredientSelection.foodId, name: ingredientSelection.name, grams: weight,
        carbsPer100g: food ? food.carbs : 0, kcalPer100g: food ? food.kcal : null
      });
      ingredientSelection = null;
      backdrop.querySelector("#rs-ing-search").value = "";
      backdrop.querySelector("#rs-ing-weight").value = "";
      hint("");
      renderIngredientList();
      scheduleAutosave();
      backdrop.querySelector("#rs-ing-search").focus({ preventScroll: true });   // ready for the next ingredient
    }
    backdrop.querySelector("#rs-ing-add").addEventListener("click", addIngredient);
    backdrop.querySelector("#rs-ing-weight").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); addIngredient(); } });
    // Tweak an amount in place: no need to remove and re-add the ingredient.
    backdrop.querySelector("#rs-ing-list").addEventListener("input", e => {
      const inp = e.target.closest("input[data-gidx]");
      if (!inp) return;
      const g = parseDecimalInput(inp.value);   // "87,5" is 87.5, never 875
      if (items[+inp.dataset.gidx]) items[+inp.dataset.gidx].grams = g > 0 ? g : 0;
      inp.classList.toggle("is-invalid", inp.value.trim() !== "" && !(g >= 0));
      renderTotal();
      scheduleAutosave();
    });
    backdrop.querySelector("#rs-ing-list").addEventListener("click", e => {
      const btn = e.target.closest("button[data-idx]");
      if (!btn) return;
      items.splice(parseInt(btn.dataset.idx, 10), 1);
      renderIngredientList();
      scheduleAutosave();
    });

    // ---- Saving as you go ----
    const formNow = () => ({
      name: backdrop.querySelector("#rs-name").value,
      category: backdrop.querySelector("#rs-cat").value,
      icon: backdrop.querySelector("#rs-icon").value,
      notes: backdrop.querySelector("#rs-notes").value,
      favorite: backdrop.querySelector("#rs-fav").checked,
      rawText: backdrop.querySelector("#rs-raw-weight").value,
      finalText: backdrop.querySelector("#rs-final-weight").value,
      slicesText: backdrop.querySelector("#rs-slices").value
    });
    const statusEl = backdrop.querySelector("#rs-autosave");
    let createdHere = false;   // this sheet added the recipe to the library (Discard / Undo take it out again)
    let timer = null;
    function autosaveNow() {
      clearTimeout(timer); timer = null;
      const form = formNow();
      const { payload, problem } = readRecipeForm(form, items);
      if (payload) {
        if (saved) {
          if (recipeFingerprint(saved) !== recipeFingerprint(payload)) { Object.assign(saved, payload); saveState(); renderRecipesLibrary(); }
        } else {
          saved = { id: "recipe-" + Date.now(), usageCount: 0, ...payload };
          state.recipes.unshift(saved); createdHere = true;
          clearRecipeDraft(null);   // from now on it is a library recipe, with its own draft slot
          saveState(); renderRecipesLibrary();
        }
        clearRecipeDraft(saved.id);
        statusEl.textContent = "Saved.";
        statusEl.classList.remove("is-pending");
        return null;
      }
      if (formHasContent(form, items)) {
        writeRecipeDraft(saved ? saved.id : null, { recipeId: saved ? saved.id : null, form, items, at: Date.now() });
        statusEl.textContent = saved ? `Last complete version saved. Not saved yet: ${problem}` : `Kept as a draft on this device. To save it: ${problem.charAt(0).toLowerCase()}${problem.slice(1)}`;
        statusEl.classList.add("is-pending");
      } else {
        clearRecipeDraft(saved ? saved.id : null);
        statusEl.textContent = "Changes save as you go.";
        statusEl.classList.remove("is-pending");
      }
      return problem;
    }
    function scheduleAutosave() { clearTimeout(timer); timer = setTimeout(autosaveNow, RECIPE_AUTOSAVE_MS); }
    backdrop.querySelector(".sheet").addEventListener("input", e => { if (!e.target.closest("#rs-ing-search, #rs-ing-weight, #rs-ing-list")) scheduleAutosave(); });
    backdrop.querySelector(".sheet").addEventListener("change", e => { if (!e.target.closest("#rs-ing-search, #rs-ing-weight, #rs-ing-list")) scheduleAutosave(); });
    // iOS can close the app as soon as it goes to the background: save on the way out.
    const onHide = () => { if (document.hidden) autosaveNow(); };
    const onPageHide = () => autosaveNow();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    const shut = () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      closeSheet(backdrop);
      if (opts.onClose) opts.onClose(saved || null);
    };

    function putBack() {
      if (original && saved) { Object.keys(saved).forEach(k => { if (!(k in original)) delete saved[k]; }); Object.assign(saved, JSON.parse(JSON.stringify(original))); }
      else if (createdHere && saved) { const i = state.recipes.indexOf(saved); if (i >= 0) state.recipes.splice(i, 1); }
      saveState(); renderRecipesLibrary();
    }

    // Done (and tapping outside / X / back): everything is already saved; say what happened, with an Undo.
    async function done() {
      const problem = autosaveNow();
      if (problem && saved && formHasContent(formNow(), items)) {
        const close = await dialogs.confirm(`Your last change isn't saved: ${problem} The recipe keeps its last complete version, and the change waits as a draft for next time.`, { title: "Close the recipe?", confirmText: "Close", cancelText: "Keep editing" });
        if (!close) return;
      }
      const changed = original ? recipeFingerprint(original) !== recipeFingerprint(saved) : createdHere;
      shut();
      if (changed && saved) {
        const label = createdHere ? `Saved "${saved.name}"` : `Saved changes to "${saved.name}"`;
        const id = saved.id;
        showUndoToast(label, () => { putBack(); clearRecipeDraft(id); });
      } else if (problem && !saved && formHasContent(formNow(), items)) {
        showUndoToast("Recipe kept as a draft: tap + in Recipes to carry on", () => clearRecipeDraft(null));
      }
    }
    async function discard() {
      clearTimeout(timer);
      const form = formNow();
      const changed = (original ? recipeFingerprint(original) !== recipeFingerprint(saved) : createdHere) || !!readRecipeDraft(saved ? saved.id : null) || (formHasContent(form, items) && !original);
      if (changed && !(await dialogs.confirm(isEdit ? "Put this recipe back the way it was when you opened it?" : "Throw away this recipe?", { title: isEdit ? "Undo changes" : "Discard recipe", confirmText: isEdit ? "Undo changes" : "Discard", danger: true }))) return;
      putBack();
      clearRecipeDraft(saved ? saved.id : null);
      shut();
    }

    backdrop.addEventListener("click", e => {
      if (e.target.id === "rs-cancel") { discard(); return; }
      if (e.target === backdrop || e.target.closest("#rs-close") || e.target.closest("#rs-back")) done();
    });
    backdrop.querySelector("#rs-save").addEventListener("click", done);
    if (draftHere) scheduleAutosave();   // a restored draft may already be complete (or its recipe changed meanwhile)
  }

  libAddBtn.addEventListener("click", () => { if (libSeg === "foods") openFoodSheet(null); else openRecipeSheet(null); });

  // ================= History =================
  const historyGroups = el("history-groups");
  const historyEmpty = el("history-empty");
  const histCountPill = el("hist-count-pill");
  const historySearch = el("history-search");
  const historyMore = el("history-more");
  const historyNoMatch = el("history-nomatch");
  let historyLimit = PAGE_SIZE;   // how many meals the Log shows before "Show older"

  function formatDateHeader(ts) {
    return new Date(ts).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  }
  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  function dateKey(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }

  let expandedHistoryId = null;

  // ---- hs a History row left to reveal Edit and Delete ----
  // The buttons ride along on the right edge of the row itself, so they are never drawn behind it. They reuse the same
  // data-edit / data-del handlers as the buttons in the expanded row. Only touch listeners, no timers: nothing runs while idle.
  const HS_W = 144;            // tray with Edit + Delete
  const HS_W_USE = 216;        // tray with Use Again + Edit + Delete (meals; basal doses can't be used again)
  const hsW = wrap => Number(wrap.dataset.w) || HS_W;
  function wrapSwipe(row, id, { useAgain = false } = {}) {
    const wrap = document.createElement("div");
    wrap.className = "hs-row"; wrap.dataset.id = id; wrap.dataset.w = useAgain ? HS_W_USE : HS_W;
    const actions = document.createElement("div");
    actions.className = "hs-actions" + (useAgain ? " hs-actions--three" : "");
    // Each button carries its word (shown on touch, where the row swipes) and an icon (shown with a mouse, where the
    // buttons are small round ones beside the dose and carbs, so nothing on the row is covered: 2.131.2).
    const ico = d => `<svg class="hs-actions__ico" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const btn = (cls, attr, label, d) => `<button type="button" class="${cls}" ${attr}="${escapeAttr(id)}" title="${label}" aria-label="${label}">${ico(d)}<span class="hs-actions__lbl">${label}</span></button>`;
    actions.innerHTML = (useAgain ? btn("hs-actions__use", "data-use", "Use again", "M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5") : "") +
      btn("hs-actions__edit", "data-edit", "Edit", "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4") +
      btn("hs-actions__del", "data-del", "Delete", "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3");
    row.appendChild(actions);
    wrap.appendChild(row);
    return wrap;
  }
  let hs = null, hsLastAt = 0;
  const hsRowOf = e => e.target.closest && e.target.closest(".hs-row");
  function hsSet(wrap, open) {
    const r = wrap.querySelector(".history-entry");
    wrap.classList.toggle("is-open", open);
    r.style.transition = ""; r.style.transform = open ? `translateX(-${hsW(wrap)}px)` : "";
  }
  function hsCloseOthers(except) { historyGroups.querySelectorAll(".hs-row.is-open").forEach(w => { if (w !== except) hsSet(w, false); }); }
  // Swipe a row left to reveal Use again (meals) / Edit / Delete. The rules (direction, rubber band, flick or distance) live in js/swipe.js.
  historyGroups.addEventListener("touchstart", e => {
    const wrap = hsRowOf(e);
    if (mergeSel || !wrap || e.touches.length !== 1 || e.target.closest(".hs-actions")) { hs = null; return; }
    hsCloseOthers(wrap);
    const t = e.touches[0];
    hs = { wrap, row: wrap.querySelector(".history-entry"), x: t.clientX, y: t.clientY, base: wrap.classList.contains("is-open") ? -hsW(wrap) : 0, w: hsW(wrap), pos: 0, mode: null, x0: 0, samples: [] };
  }, { passive: true });
  historyGroups.addEventListener("touchmove", e => {
    if (!hs) return;
    if (e.touches.length !== 1) { hsSet(hs.wrap, hs.base !== 0); hs = null; return; }   // a second finger: put the row back
    const t = e.touches[0];
    if (!hs.mode) {
      const axis = swipeAxis(t.clientX - hs.x, t.clientY - hs.y);
      if (!axis) return;
      if (axis === "v") { hs = null; return; }         // a normal scroll: leave it alone
      hs.mode = "h"; hs.x0 = t.clientX;                // follow the finger from here, so the row doesn't jump
      hs.row.style.transition = "none";
    }
    e.preventDefault();
    const now = e.timeStamp || performance.now();
    hs.samples.push({ x: t.clientX, t: now }); if (hs.samples.length > 8) hs.samples.shift();
    hs.pos = swipePos(hs.base, t.clientX - hs.x0, hs.w);
    hs.row.style.transform = `translateX(${hs.pos}px)`;
  }, { passive: false });
  const hsEnd = e => {
    if (!hs) return;
    if (hs.mode === "h") {
      hsLastAt = Date.now();
      const v = swipeVelocity(hs.samples, (e && e.timeStamp) || performance.now());
      hsSet(hs.wrap, swipeSettle({ pos: hs.pos, velocity: v, width: hs.w }));
    }
    hs = null;
  };
  historyGroups.addEventListener("touchend", hsEnd);
  historyGroups.addEventListener("touchcancel", () => { if (hs && hs.mode === "h") hsSet(hs.wrap, hs.base !== 0); hs = null; });
  // The tap the browser sends at the end of a swipe is ignored (it would expand the row); a tap on an opened row closes it.
  // Edit and Delete always work, even straight after the swipe that revealed them.
  historyGroups.addEventListener("click", e => {
    const wrap = hsRowOf(e);
    if (e.target.closest(".hs-actions")) return;
    if (Date.now() - hsLastAt < 300) { e.stopPropagation(); return; }
    if (wrap && wrap.classList.contains("is-open")) { e.stopPropagation(); hsSet(wrap, false); }
  }, true);

  // 2.110.0: what the opened meal says about sport after it (found by itself, or marked by hand in Edit Meal)
  function sportDetailHtml(entry, sport) {
    if (!sport.is(entry)) return "";
    const w = sport.workoutAfter(entry);
    const what = w && entry.sportAfter !== true
      ? `${w.acts.map(a => escapeHtml(activityLabel(a))).join(" + ")}, ${escapeHtml(formatMinutes(Math.round(w.covered / 60000)))}, ${escapeHtml(sportGapText(entry.ts, w.start))}`
      : "marked by you";
    const counts = sport.retro(entry) && sport.sportName && ratioWasApplied(entry) ? ` Counted with ${escapeHtml(sport.sportName)} in Trends; the ratio used stays as logged.` : "";
    return `<p class="history-entry__ratio history-entry__sport">Sport after this meal: ${what}.${counts}</p>`;
  }

  function renderHistory(opts = {}) {
    // 2.108.0: a dose logged, edited, deleted or synced in changes whether the Calculator's basal card shows.
    // A fault in the card must never stop the log from drawing.
    try { renderBasalDue(); } catch (err) { console.error("Basal card:", err); }
    renderPenNotice();   // 2.87.0: a logged, edited, deleted or synced dose changes what is left in the pens
    renderSupplySettings();   // 2.91.0: ...and the needles
    const mealCount = state.history.filter(e => !isNonMealEntry(e)).length;   // a basal dose or an activity isn't a meal
    histCountPill.textContent = `${mealCount} meal${mealCount === 1 ? "" : "s"}`;
    historyEmpty.hidden = state.history.length > 0;
    historyGroups.innerHTML = "";
    historyGroups.classList.toggle("is-selecting", !!mergeSel);
    if (state.history.length === 0) {
      historyMore.hidden = true; historyNoMatch.hidden = true;
      if (!opts.skipTrends) renderTrends(trendsRange);
      return;
    }

    // Search, then page: only the newest days are drawn until "Show older" is tapped,
    // so the list stays fast however long the history gets.
    const query = historySearch.value.trim();
    const filtered = query ? state.history.filter(e => matchesQuery(e, query, ts => formatDateHeader(ts))) : state.history;
    if (query) histCountPill.textContent = `${filtered.filter(e => !isNonMealEntry(e)).length} of ${mealCount}`;
    historyNoMatch.hidden = filtered.length > 0;
    const { visible, hidden } = takeEntries(filtered, historyLimit);
    const groups = groupByDay(visible);
    const sport = sportAfterIndex(state.history, state.settings);   // 2.110.0: meals followed by a workout
    historyMore.hidden = hidden === 0;
    historyMore.textContent = `Show older meals (${hidden} more)`;

    groups.forEach(group => {
      const groupEl = document.createElement("div");
      groupEl.className = "history-group";
      const header = document.createElement("p");
      header.className = "history-group__date";
      header.textContent = formatDateHeader(group.ts);
      if (!mergeSel && group.entries.filter(x => !isNonMealEntry(x)).length >= 2) {
        header.insertAdjacentHTML("beforeend", `<button type="button" class="history-group__select" data-merge-start aria-label="Select meals to merge">Select</button>`);
      }
      groupEl.appendChild(header);

      group.entries.forEach(entry => {
        if (isBasalEntry(entry)) { const r = buildBasalRow(entry); if (mergeSel) r.classList.add("is-unselectable"); groupEl.appendChild(wrapSwipe(r, entry.id)); return; }
        if (isActivityEntry(entry)) { const r = buildActivityRow(entry); if (mergeSel) r.classList.add("is-unselectable"); groupEl.appendChild(wrapSwipe(r, entry.id)); return; }
        const meal = MEAL_TYPES[entry.mealType] || MEAL_TYPES.snack;
        const row = document.createElement("div");
        row.className = "history-entry history-entry--meal";
        row.style.borderLeftColor = meal.color;
        row.dataset.id = entry.id;
        const badge = doseBadge(entry);
        const DROP = `<svg viewBox="0 0 24 24" fill="none"><path d="M12 2C12 2 5 10.5 5 15.5C5 19.6 8.13 22 12 22C15.87 22 19 19.6 19 15.5C19 10.5 12 2 12 2Z" stroke="currentColor" stroke-width="2"/></svg>`;
        const PULSE = `<svg viewBox="0 0 24 24" fill="none"><path d="M3 12h4l2.5-6 4 12 2.5-6H21" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        const DOWN = `<svg viewBox="0 0 24 24" fill="none"><path d="M12 19V5M12 19l-5-5M12 19l5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        const dosePillHtml = `<span class="dose-badge dose-badge--${badge.kind}"><span class="dose-pill${badge.kind === "low" ? " dose-pill--warn" : badge.kind === "correction" ? " dose-pill--corr" : ""}">${badge.kind === "low" ? DOWN : badge.kind === "correction" ? PULSE : DROP}${escapeHtml(badge.main)}</span>${badge.sub ? `<span class="dose-badge__sub">${escapeHtml(badge.sub)}</span>` : ""}</span>`;
        row.innerHTML = `
          <div class="history-entry__icon" style="background:${meal.color}">${meal.icon}${mergeSel ? `<span class="merge-tick" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M6 12.5l4 4 8-9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>` : ""}</div>
          <div class="history-entry__main">
            <p class="history-entry__title"><span class="history-entry__name">${meal.label}</span> <span class="muted">${formatTime(entry.ts)}${ratioWasApplied(entry) ? `, ${entry.periodName && entry.periodName.toLowerCase() !== String(meal.label).toLowerCase() ? `${escapeHtml(entry.periodName)} ` : ""}${ratioText(round1(entry.ratioValue))}` : ""}</span>${nsBadgeHtml(entry)}</p>
            <p class="history-entry__foods"><span class="history-entry__food-names">${entry.items.length ? entry.items.map(i => escapeHtml(i.name)).join(", ") : (entry.carbsUnknown ? "Eating out — carbs not logged" : "No food — correction only")}</span>${entry.glycemicLoad ? `<span class="gl-indicator gl-indicator--${entry.glycemicLoad.value >= 70 ? "high" : entry.glycemicLoad.value >= 56 ? "medium" : "low"} gl-indicator--compact">GI ${entry.glycemicLoad.value}${entry.glycemicLoad.partial ? "*" : ""}</span>` : ""}${isCarbGuess(entry) ? `<span class="guess-chip" title="Carbs are a best guess">Guess</span>` : ""}${sport.is(entry) ? `<span class="guess-chip sport-chip" title="Sport after this meal">Sport</span>` : ""}</p>
            <div class="history-entry__detail" hidden>
              ${entry.items.map(i => {
                const isUnit = i.quantity != null && i.unitLabel;
                const qtyLabel = isUnit ? `${i.portion ? escapeHtml(i.portion) : formatQty(i.quantity)} ${escapeHtml(i.unitLabel)}${i.quantity > 1 ? "s" : ""}` : (i.grams ? escapeHtml(i.grams) + "g" : "");
                return `<div class="history-entry__item"><span class="history-entry__item-name">${escapeHtml(i.name)}</span><span class="history-entry__item-amt"><span class="history-entry__item-qty">${qtyLabel}</span><span class="history-entry__item-carbs">${round1(i.carbs)}g<span class="history-entry__item-unit"> carbs</span></span>${Number(i.kcal) > 0 ? `<span class="history-entry__item-kcal">${kcalText(Number(i.kcal))}<span class="history-entry__item-unit"> kcal</span></span>` : `<span class="history-entry__item-kcal" aria-hidden="true"></span>`}</span></div>`;
              }).join("")}
              ${ratioWasApplied(entry) ? `<p class="history-entry__ratio">Ratio used: ${escapeHtml(entry.ratioLabel || "")} ${ratioText(round1(entry.ratioValue))}${entry.profile ? `, ${escapeHtml(entry.profile)} profile` : ""}</p>` : ""}
              ${sportDetailHtml(entry, sport)}
              ${isCarbGuess(entry) ? `<p class="history-entry__ratio">Carbs are a best guess: left out of the ratio and glucose statistics (Trends &gt; Meals used).</p>` : ""}
              ${entry.cappedFrom ? `<p class="history-entry__cap">Capped at your maximum dose (calculated ${entry.cappedFrom}u)</p>` : ""}
              ${canSwapFoods(entry) ? `<button type="button" class="history-entry__swap" data-swap="${escapeAttr(entry.id)}"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 7h12m0 0l-3.5-3.5M19 7l-3.5 3.5M17 17H5m0 0l3.5-3.5M5 17l3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Swap foods</button>` : ""}
              <div class="history-entry__row-actions">
                <button data-use="${escapeAttr(entry.id)}" type="button">Use Again</button>
                <button data-edit="${escapeAttr(entry.id)}" type="button">Edit</button>
                <button class="danger" data-del="${escapeAttr(entry.id)}" type="button">Delete</button>
              </div>
            </div>
          </div>
          <div class="history-entry__stats">
            ${dosePillHtml}
            ${entry.carbsUnknown ? `<span class="stat-line"><span class="stat-grams">Carbs not logged</span>${Number(entry.knownKcal) > 0 ? `<span class="stat-kcal">${kcalText(entry.knownKcal)} kcal</span>` : ""}</span>` : `<span class="stat-line"><span class="stat-grams">${isCarbGuess(entry) ? "\u2248" : ""}${entry.totalCarbs}g carbs</span><span class="stat-kcal">${entry.totalKcal || 0} kcal</span></span>`}
          </div>
        `;
        if (mergeSel) { row.classList.add("is-selectable"); row.classList.toggle("is-selected", mergeSel.has(entry.id)); row.setAttribute("aria-pressed", String(mergeSel.has(entry.id))); }
        groupEl.appendChild(wrapSwipe(row, entry.id, { useAgain: true }));
      });
      historyGroups.appendChild(groupEl);
    });
    if (!opts.skipTrends) renderTrends(trendsRange);
  }

  // ---- Trends ----
  let historySeg = "log"; // 'log' | 'trends' | 'glucose'
  let trendsRange = 14;
  let glucoseRange = 14;
  const historySegmented = el("history-segmented");
  const historyLogPanel = el("history-log-panel");
  const historyTrendsPanel = el("history-trends-panel");
  const historyGlucosePanel = el("history-glucose-panel");
  const trendsRangeSegmented = el("trends-range-segmented");
  const glucoseRangeSegmented = el("glucose-range-segmented");

  historySegmented.addEventListener("click", e => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;
    if (!restoringPlace) rememberPlace();   // the sub-tab we are leaving keeps its own position for reopening
    historySeg = btn.dataset.seg;
    if (historySeg !== "log") endMergeSelect();
    historySegmented.querySelectorAll(".segmented__btn").forEach(b => b.classList.toggle("is-active", b === btn));
    if (!restoringPlace) toTop();   // 2.56.2: a sub-tab opens at the top too
    historyLogPanel.hidden = historySeg !== "log";
    historyTrendsPanel.hidden = historySeg !== "trends";
    historyGlucosePanel.hidden = historySeg !== "glucose";
    if (historySeg === "trends") renderTrends(trendsRange);
    if (historySeg === "glucose") renderGlucoseTab(glucoseRange);
  });
  glucoseRangeSegmented.addEventListener("click", e => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;
    glucoseRange = parseInt(btn.dataset.range, 10);
    glucoseRangeSegmented.querySelectorAll(".segmented__btn").forEach(b => b.classList.toggle("is-active", b === btn));
    renderGlucoseTab(glucoseRange);
  });
  bind("btn-generate-report", "click", () => renderClinicReport(glucoseRange));
  bind("btn-report-close", "click", () => { el("report-overlay").hidden = true; });
  bind("btn-report-print", "click", () => window.print());
  // Saving: a real PDF made in the app (printing does nothing in a home-screen app), shared to Files/Mail or downloaded.
  async function savePdfFrom(btnId, contentId, days) {
    const btn = el(btnId), label = btn.textContent;
    btn.disabled = true; btn.textContent = "Making PDF\u2026";
    try {
      const stamp = new Date().toISOString().slice(0, 10);
      const how = await saveReportPdf(el(contentId), { title: `Insulin Buddy report, last ${days} days`, fileName: `insulin-buddy-report-${stamp}.pdf` });
      if (how === "downloaded") dialogs.alert("The PDF was saved to your downloads.", { title: "Report saved" });
    } catch (e) {
      diag.log("error", "report", `PDF failed: ${e && e.message}`);
      dialogs.alert(`The PDF could not be made (${(e && e.message) || "unknown error"}). You can still use Print.`, { title: "Could not save" });
    } finally { btn.disabled = false; btn.textContent = label; }
  }
  bind("btn-report-save", "click", () => savePdfFrom("btn-report-save", "report-content", glucoseRange));
  bind("clinic-report-save", "click", () => savePdfFrom("clinic-report-save", "clinic-report-content", glucoseRange));

  const glucoseViewSegmented = el("glucose-view-segmented");
  glucoseViewSegmented.addEventListener("click", e => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;
    glucoseView = btn.dataset.glview;
    glucoseViewSegmented.querySelectorAll(".segmented__btn").forEach(b => b.classList.toggle("is-active", b === btn));
    renderGlucoseTab(glucoseRange); // readings are cached -- this re-render is instant, no re-fetch
  });
  trendsRangeSegmented.addEventListener("click", e => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;
    trendsRange = parseInt(btn.dataset.range, 10);
    trendsRangeSegmented.querySelectorAll(".segmented__btn").forEach(b => b.classList.toggle("is-active", b === btn));
    renderTrends(trendsRange);
  });


  // "Nice" axis scale: picks a round step (1/2/5 x 10^k) so the gridlines land
  // on readable numbers, and rounds the max up to the next step.

  function trendGeometry(n, maxVal, containerWidth) {
    const W = Math.max(containerWidth || 320, 220), H = 172;
    const padL = 30, padR = 6, padT = 10, padB = 30;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const slotW = plotW / n;
    const barW = Math.min(26, Math.max(3, slotW * 0.68));
    const { max, step } = niceScale(maxVal, 3);
    return {
      W, H, padL, padR, padT, padB, plotW, plotH, n, slotW, barW, max, step,
      yFor: v => padT + plotH - (v / max) * plotH,
      xSlot: i => padL + i * slotW,
      xBar: i => padL + i * slotW + (slotW - barW) / 2
    };
  }

  // Everything that isn't a bar: weekend shading, gridlines + value labels,
  // the dashed average line, and the date / weekday labels.
  function trendFrameSvg(g, buckets, avgValue, avgText, unit = "") {
    const fmtAxis = v => Number.isInteger(v) ? String(v) : v.toFixed(1);
    let weekend = "", grid = "", labels = "";
    const labelStep = g.n <= 14 ? 1 : 5; // anchored on today so it's always labeled
    buckets.forEach((b, i) => {
      const d = new Date(b.key);
      const dow = d.getDay();
      if (dow === 0 || dow === 6) {
        weekend += `<rect class="trend-chart__weekend" x="${g.xSlot(i).toFixed(1)}" y="${g.padT}" width="${g.slotW.toFixed(1)}" height="${g.plotH}"></rect>`;
      }
      if ((g.n - 1 - i) % labelStep === 0) {
        const isToday = i === g.n - 1;
        const cx = (g.xSlot(i) + g.slotW / 2).toFixed(1);
        const todayCls = isToday ? " trend-chart__axis-label--today" : "";
        labels += `<text class="trend-chart__axis-label${todayCls}" x="${cx}" y="${g.H - 17}" text-anchor="middle">${d.getDate()}</text>`;
        if (g.n <= 14) {
          labels += `<text class="trend-chart__axis-label trend-chart__axis-label--dow${todayCls}" x="${cx}" y="${g.H - 6}" text-anchor="middle">${d.toLocaleDateString(undefined, { weekday: "narrow" })}</text>`;
        }
      }
    });
    const ticks = Math.round(g.max / g.step);
    for (let k = 0; k <= ticks; k++) {
      const v = k * g.step, y = g.yFor(v);
      grid += `<line class="trend-chart__grid${k === 0 ? " is-base" : ""}" x1="${g.padL}" y1="${y.toFixed(1)}" x2="${g.W - g.padR}" y2="${y.toFixed(1)}"></line>`;
      grid += `<text class="trend-chart__axis-label" x="${g.padL - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end">${fmtAxis(v)}${k === ticks && k > 0 ? unit : ""}</text>`;
    }
    let avg = "";
    if (avgValue > 0) {
      const y = g.yFor(avgValue);
      avg = `<line class="trend-chart__avg" x1="${g.padL}" y1="${y.toFixed(1)}" x2="${g.W - g.padR}" y2="${y.toFixed(1)}"></line>` +
            `<text class="trend-chart__avg-label" x="${g.W - g.padR - 2}" y="${(y - 4).toFixed(1)}">${avgText}</text>`;
    }
    return { under: weekend + grid, over: avg + labels };
  }

  // Invisible full-height column per day, so a tap anywhere in the column
  // selects that day (much easier than hitting a thin bar on a phone).
  function trendHitAreas(g) {
    let out = "";
    for (let i = 0; i < g.n; i++) {
      out += `<rect class="trend-chart__hit" data-idx="${i}" x="${g.xSlot(i).toFixed(1)}" y="${g.padT}" width="${g.slotW.toFixed(1)}" height="${g.plotH}"></rect>`;
    }
    return out;
  }

  // Stacked: carbs eaten as meals on the bottom, carbs eaten to treat a low (no insulin) on top.
  function buildCarbsChartSvg(buckets, avg, width) {
    const g = trendGeometry(buckets.length, Math.max(...buckets.map(b => b.carbs)), width);
    const frame = trendFrameSvg(g, buckets, avg, `avg ${Math.round(avg)}g`, "g");
    const base = g.padT + g.plotH;
    const bars = buckets.map((b, i) => {
      const todayCls = i === g.n - 1 ? " trend-chart__bar--today" : "";
      if (!(b.carbs > 0)) {
        return `<rect class="trend-chart__bar trend-chart__bar--empty${todayCls}" data-idx="${i}" x="${g.xBar(i).toFixed(1)}" y="${(base - 1).toFixed(1)}" width="${g.barW.toFixed(1)}" height="1" rx="2"></rect>`;
      }
      const hMeal = b.mealCarbs > 0 ? Math.max(2, (b.mealCarbs / g.max) * g.plotH) : 0;
      const hLow = b.lowCarbs > 0 ? Math.max(2, (b.lowCarbs / g.max) * g.plotH) : 0;
      let out = "";
      if (hMeal > 0) out += `<rect class="trend-chart__bar${todayCls}" data-idx="${i}" x="${g.xBar(i).toFixed(1)}" y="${(base - hMeal).toFixed(1)}" width="${g.barW.toFixed(1)}" height="${hMeal.toFixed(1)}" rx="${hLow > 0 ? 0 : 2}"></rect>`;
      if (hLow > 0) out += `<rect class="trend-chart__bar trend-chart__bar--low${todayCls}" data-idx="${i}" x="${g.xBar(i).toFixed(1)}" y="${(base - hMeal - hLow).toFixed(1)}" width="${g.barW.toFixed(1)}" height="${hLow.toFixed(1)}" rx="2"></rect>`;
      return out;
    }).join("");
    return `<svg class="trend-chart" viewBox="0 0 ${g.W} ${g.H}" style="width:100%;height:${g.H}px;display:block;">${frame.under}${bars}${frame.over}${trendHitAreas(g)}</svg>`;
  }

  // Stacked: meal insulin on the bottom, correction insulin on top.
  function buildDoseChartSvg(buckets, avg, width) {
    const g = trendGeometry(buckets.length, Math.max(...buckets.map(b => b.dose)), width);
    const frame = trendFrameSvg(g, buckets, avg, `avg ${round1(avg)}u`, "u");
    const base = g.padT + g.plotH;
    const bars = buckets.map((b, i) => {
      const todayCls = i === g.n - 1 ? " trend-chart__bar--today" : "";
      if (b.dose <= 0) {
        return `<rect class="trend-chart__bar trend-chart__bar--empty${todayCls}" data-idx="${i}" x="${g.xBar(i).toFixed(1)}" y="${(base - 1).toFixed(1)}" width="${g.barW.toFixed(1)}" height="1" rx="2"></rect>`;
      }
      const hMeal = b.meal > 0 ? Math.max(2, (b.meal / g.max) * g.plotH) : 0;
      const hCorr = b.corr > 0 ? Math.max(2, (b.corr / g.max) * g.plotH) : 0;
      let out = "";
      if (hMeal > 0) {
        out += `<rect class="trend-chart__bar${todayCls}" data-idx="${i}" x="${g.xBar(i).toFixed(1)}" y="${(base - hMeal).toFixed(1)}" width="${g.barW.toFixed(1)}" height="${hMeal.toFixed(1)}" rx="${hCorr > 0 ? 0 : 2}"></rect>`;
      }
      if (hCorr > 0) {
        out += `<rect class="trend-chart__bar trend-chart__bar--corr${todayCls}" data-idx="${i}" x="${g.xBar(i).toFixed(1)}" y="${(base - hMeal - hCorr).toFixed(1)}" width="${g.barW.toFixed(1)}" height="${hCorr.toFixed(1)}" rx="2"></rect>`;
      }
      return out;
    }).join("");
    return `<svg class="trend-chart" viewBox="0 0 ${g.W} ${g.H}" style="width:100%;height:${g.H}px;display:block;">${frame.under}${bars}${frame.over}${trendHitAreas(g)}</svg>`;
  }

  // Basal insulin per day. Stacked like the dose chart: the morning dose on the bottom (light blue) and the evening dose
  // on top (dark blue), so with variable doses you can see which of the two is moving, not just the daily total.
  function buildBasalChartSvg(buckets, avg, width) {
    const g = trendGeometry(buckets.length, Math.max(1, ...buckets.map(b => b.basal)), width);
    const frame = trendFrameSvg(g, buckets, avg, `avg ${round1(avg)}u`, "u");
    const base = g.padT + g.plotH;
    const bars = buckets.map((b, i) => {
      const todayCls = i === g.n - 1 ? " trend-chart__bar--today" : "";
      const x = g.xBar(i).toFixed(1), w = g.barW.toFixed(1);
      if (b.basal <= 0) return `<rect class="trend-chart__bar trend-chart__bar--empty${todayCls}" data-idx="${i}" x="${x}" y="${(base - 1).toFixed(1)}" width="${w}" height="1" rx="2"></rect>`;
      const hAm = b.bAm > 0 ? Math.max(2, (b.bAm / g.max) * g.plotH) : 0;
      const hPm = b.bPm > 0 ? Math.max(2, (b.bPm / g.max) * g.plotH) : 0;
      let out = "";
      if (hAm > 0) out += `<rect class="trend-chart__bar trend-chart__bar--basal-am${todayCls}" data-idx="${i}" x="${x}" y="${(base - hAm).toFixed(1)}" width="${w}" height="${hAm.toFixed(1)}" rx="${hPm > 0 ? 0 : 2}"></rect>`;
      if (hPm > 0) out += `<rect class="trend-chart__bar trend-chart__bar--basal-pm${todayCls}" data-idx="${i}" x="${x}" y="${(base - hAm - hPm).toFixed(1)}" width="${w}" height="${hPm.toFixed(1)}" rx="2"></rect>`;
      return out;
    }).join("");
    return `<svg class="trend-chart" viewBox="0 0 ${g.W} ${g.H}" style="width:100%;height:${g.H}px;display:block;">${frame.under}${bars}${frame.over}${trendHitAreas(g)}</svg>`;
  }

  // Tapping a day highlights it in BOTH charts and shows its exact numbers,
  // so carbs and insulin for the same day can be compared at a glance.
  const trendChartCtx = {};   // container id -> { defaultText, describe(idx) }
  let trendSelectedIdx = null;
  function setTrendSelection(idx) {
    trendSelectedIdx = idx;
    Object.keys(trendChartCtx).forEach(id => {
      const box = el(id);
      const svg = box && box.querySelector("svg");
      const readout = box && box.querySelector(".trend-readout");
      if (!svg || !readout) return;
      if (typeof trendChartCtx[id].onSelect === "function") trendChartCtx[id].onSelect(idx);   // 2.72.0: the Calories card's day button
      box.querySelectorAll(".is-selected").forEach(n => n.classList.remove("is-selected"));
      if (idx == null) {
        svg.classList.remove("has-selection");
        readout.textContent = trendChartCtx[id].defaultText;
        return;
      }
      svg.classList.add("has-selection");
      box.querySelectorAll(`.trend-chart__bar[data-idx="${idx}"]`).forEach(n => n.classList.add("is-selected"));
      readout.textContent = trendChartCtx[id].describe(idx);
    });
  }
  ["trend-chart-carbs", "trend-chart-calories", "trend-chart-dose", "trend-chart-basal"].forEach(id => {
    const box = el(id);
    if (!box) return;
    box.addEventListener("click", e => {
      const hit = e.target.closest("[data-idx]");
      if (!hit) return;
      const idx = parseInt(hit.dataset.idx, 10);
      setTrendSelection(idx === trendSelectedIdx ? null : idx);
    });
  });

  function renderTrendMealBreakdown(entries, skip = () => false) {
    const box = el("trend-meal-breakdown");
    if (!box) return;
    const rows = mealTypeBreakdown(entries, ["breakfast", "lunch", "dinner", "snack"], { skip });   // js/calc.js (2.113.1)
    if (!rows.length) {
      box.innerHTML = `<p class="panel-card__hint">No regular meals logged in this period.</p>`;
      return;
    }
    const maxCarbs = Math.max(...rows.map(r => r.avgCarbs));
    const notes = [activityFilterNote(), guessFilterNote()].filter(Boolean).join(" ");
    box.innerHTML = `<p class="panel-card__hint">Average per meal over this period.${notes ? ` Carbs per unit follows the choice at the top: ${escapeHtml(notes)}` : ""}</p>` + rows.map(r => {
      const m = MEAL_TYPES[r.type];
      const pct = Math.max(4, Math.round((r.avgCarbs / maxCarbs) * 100));
      return `
        <div class="meal-break-row">
          <div class="meal-break-row__head">
            <span class="meal-break-row__dot" style="background:${m.color};"></span>
            <span class="meal-break-row__name">${m.label}</span>
            <span class="meal-break-row__count">${r.count} meal${r.count === 1 ? "" : "s"}</span>
            <span class="meal-break-row__vals">${Math.round(r.avgCarbs)} g carbs</span>
          </div>
          <div class="meal-break-row__track"><span class="meal-break-row__fill" style="width:${pct}%;background:${m.color};"></span></div>
          <div class="meal-break-row__sub">${round1(r.avgDose)} u avg dose${r.gPerU ? `, ${round1(r.gPerU)} g carbs per unit` : ""}</div>
        </div>`;
    }).join("");
  }

  // ---- Nightscout sync badge shown on each logged meal ----
  function nsBadgeHtml(entry) {
    if (!nightscoutConfigured()) return "";
    const pending = nsOutbox.pendingFor(entry.id);
    let cls, label, title;
    if (pending) { cls = "pending"; label = "NS ↻"; title = pending.lastError ? `Waiting to sync — ${pending.lastError}` : "Waiting to sync to Nightscout"; }
    else if (entry.ns && entry.ns.status === "failed") { cls = "failed"; label = "NS !"; title = `Couldn't sync: ${entry.ns.error || "unknown error"}. Tap to retry.`; }
    else if (entry.ns && entry.ns.status === "synced") { cls = entry.ns.warn ? "warn" : "ok"; label = "NS ✓"; title = entry.ns.warn || "Synced to Nightscout"; }
    else return "";
    return `<button type="button" class="ns-badge ns-badge--${cls}" data-nsbadge="${escapeAttr(entry.id)}" title="${escapeAttr(title)}">${label}</button>`;
  }
  function renderHistoryBadges() {
    historyGroups.querySelectorAll(".history-entry").forEach(row => {
      const entry = state.history.find(h => h.id === row.dataset.id);
      const title = row.querySelector(".history-entry__title");
      if (!entry || !title) return;
      const old = title.querySelector(".ns-badge");
      if (old) old.remove();
      const html = nsBadgeHtml(entry);
      if (html) title.insertAdjacentHTML("beforeend", html);
    });
  }
  async function onNsBadgeClick(entry) {
    const pending = nsOutbox.pendingFor(entry.id);
    if (!pending && entry.ns && entry.ns.status === "failed") {
      const retry = await dialogs.confirm(`This meal couldn't be sent to Nightscout:\n${entry.ns.error || "unknown error"}\n\nTry again?`, { title: "Nightscout sync", confirmText: "Retry" });
      if (!retry) return;
      const hasIds = entry.ns.ids && Object.values(entry.ns.ids).some(Boolean);
      if (hasIds) nsOutbox.enqueueUpdate(entry, { format: nsFormat(), units: state.settings.units });
      else nsOutbox.enqueueCreate(entry, { format: nsFormat(), units: state.settings.units });
      flushNightscoutQueue(true);
      return;
    }
    if (pending) { await dialogs.alert(pending.lastError ? `Still waiting to sync.\nLast problem: ${pending.lastError}` : "Waiting to sync to Nightscout.", { title: "Nightscout sync" }); return; }
    await dialogs.alert(entry.ns && entry.ns.warn ? entry.ns.warn : "This meal is in Nightscout.", { title: "Nightscout sync" });
  }
  historySearch.addEventListener("input", () => { historyLimit = PAGE_SIZE; renderHistory({ skipTrends: true }); });
  historyMore.addEventListener("click", () => { historyLimit += PAGE_SIZE; renderHistory({ skipTrends: true }); });

  // The "Daily basal insulin" card. Shown only when a basal dose was logged in the period; it joins the tap-a-day
  // selection shared by the other charts (see setTrendSelection) while it is showing.
  // ---- Protein, carbs, fat and salt against a daily guide (2.81.0) ----
  // One row per nutrient: what was eaten, the guide, and a bar running to 150% of the guide with a mark at 100%. Lower /
  // about right (within 10%) / higher for protein, carbs and fat; within / higher than the 6 g maximum for salt. js/nutrients.js
  // does the maths. Estimates, never used for a dose.
  const NUTRIENT_LABEL = { protein: "Protein", carbs: "Carbs", fat: "Fat", salt: "Salt" };
  function nutrientRowsHtml(totals, guide, { soFar = false } = {}) {
    return NUTRIENTS.map(n => {
      const v = totals[n], g = guide[n];
      if (v == null || !(g > 0)) return "";
      const cmp = soFar && n !== "salt" ? null : compareToGuide(n, v, g);
      const pct = Math.round(v / g * 100);
      const fill = Math.min(1, v / g / 1.5) * 100;
      const cls = cmp === "higher" ? "is-high" : cmp === "about right" || cmp === "within" ? "is-ok" : "is-low";   // so far: neutral
      const fmtG = x => (n === "salt" ? round1(x).toFixed(1) : Math.round(x).toLocaleString());
      const word = cmp == null ? `${pct}% so far` : cmp === "within" ? `within the ${fmtG(g)} g maximum` : cmp === "higher" && n === "salt" ? `above the ${fmtG(g)} g maximum` : `${cmp} (${pct}%)`;
      return `<div class="nut-row ${cls}" data-nutrient="${n}">
        <div class="nut-row__top"><span class="nut-row__name">${NUTRIENT_LABEL[n]}</span><span class="nut-row__val"><b>${fmtG(v)} g</b> of ${n === "salt" ? "max " : ""}${fmtG(g)} g</span></div>
        <div class="nut-row__bar" role="img" aria-label="${NUTRIENT_LABEL[n]}: ${fmtG(v)} grams of ${fmtG(g)}, ${escapeAttr(word)}"><span class="nut-row__fill" style="width:${fill.toFixed(1)}%"></span><span class="nut-row__mark" style="left:${(100 / 1.5).toFixed(1)}%"></span></div>
        <div class="nut-row__word">${escapeHtml(word)}</div>
      </div>`;
    }).join("");
  }
  function nutrientNotes(missing, estimated, { avg = false } = {}) {
    const notes = [];
    if (estimated) notes.push(avg ? `${estimated} day${estimated === 1 ? "" : "s"} include eating out, estimated from its calories (carbs from the insulin; the rest 70% fat, 30% protein; salt 2.5 g per 1,000 kcal).` : "Eating out is estimated from its calories (carbs from the insulin; the rest 70% fat, 30% protein; salt 2.5 g per 1,000 kcal).");
    const gaps = ["protein", "fat", "salt"].filter(n => missing[n] > 0).map(n => `${missing[n]} ${missing[n] === 1 ? "food" : "foods"} without ${n}`);
    if (gaps.length) notes.push(`Not counted: ${gaps.join(", ")} (add the figures in Settings > Library).`);
    if (missing.recipeGaps) notes.push(`${missing.recipeGaps} recipe${missing.recipeGaps === 1 ? " has" : "s have"} ingredients without some figures.`);
    if (missing.extras && missing.extras.length) notes.push(`Extras without a breakdown: ${[...new Set(missing.extras)].map(escapeHtml).join(", ")} (add them from your library to include them).`);
    return notes.join(" ");
  }
  // ---- Missing figures (2.82.0) ----
  // Everything that keeps calories and nutrients from being complete, most eaten first: library foods without kcal /
  // protein / fat / salt, recipes whose ingredients lack them (or aren't linked to a library food), logged foods no longer
  // in the library, and extras without a breakdown. A food or recipe opens its editor; js/nutrients.js builds the list.
  function missingCount() {
    return missingReport(state.history, state.library, state.recipes, calorieRule(state.settings.calories).extras, { days: 30 }).total;
  }
  // 2.82.1: after editing a food or recipe from the panel, come straight back to it (refreshed) and say what the save did,
  // so a saved food visibly drops off, or it's clear what's still missing. Trends and the calories bar are redrawn too.
  function backFromMissing(saved, kind) {
    refreshAfterLibraryEdit();
    if (!saved) { openMissingSheet(); return; }
    const name = escapeHtml(saved.name || (kind === "recipe" ? "Recipe" : "Food"));
    let note = `Saved ${name}.`;
    if (kind === "food") {
      const still = CHECKED_FIELDS.filter(k => saved[k] == null || saved[k] === "" || !Number.isFinite(Number(saved[k]))).map(k => (k === "kcal" ? "calories" : k));
      note += still.length ? ` Still missing: ${still.join(", ")} (type 0 if it has none).` : " It's complete now.";
    } else {
      const rep = missingReport(state.history, state.library, state.recipes, [], { days: 30 });
      note += rep.recipes.some(r => r.id === saved.id) ? " Some ingredients still lack figures (see below)." : " It's complete now.";
    }
    openMissingSheet(note);
  }
  function refreshAfterLibraryEdit() {
    try { if (historySeg === "trends") renderTrends(trendsRange, { keepInsights: true }); } catch (e) { /* the panel is still right */ }
    try { if (typeof renderDayKcal === "function") renderDayKcal(); } catch (e) { /* drawn again on the next change */ }
  }
  // A recipe's problems grouped by kind, so a dish with 11 typed-in ingredients reads as one line, not eleven.
  function recipeProblemsText(problems) {
    const groups = new Map();
    for (const p of problems) { const g = groups.get(p.issue) || []; g.push(p.name || "an ingredient"); groups.set(p.issue, g); }
    return [...groups].map(([issue, names]) => {
      const shown = names.slice(0, 3).map(escapeHtml).join(", ") + (names.length > 3 ? ` and ${names.length - 3} more` : "");
      if (issue === "not linked to a library food") return names.length === 1 ? `${shown}: typed in, so no protein, fat or salt` : `${names.length} ingredients typed in, so no protein, fat or salt (${shown})`;
      return `${shown}: ${escapeHtml(issue)}`;
    }).join(", ");
  }
  function openMissingSheet(note) {
    const rep = missingReport(state.history, state.library, state.recipes, calorieRule(state.settings.calories).extras, { days: 30 });
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    const when = ts => (ts ? new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "");
    const fieldsText = m => m.map(k => (k === "kcal" ? "calories" : k)).join(", ");
    const foodRow = f => `<button type="button" class="miss-row" data-miss-food="${escapeAttr(f.id)}"><span class="miss-row__main"><span class="miss-row__name">${escapeHtml(f.name)}</span><span class="miss-row__sub">No ${escapeHtml(fieldsText(f.missing))}${f.times ? `, eaten ${f.times}× in 30 days` : ""}</span></span><span class="miss-row__go" aria-hidden="true"></span></button>`;
    const sec = (title, hint, rows) => `<section class="dc-section"><h3 class="dc-section__title"><span>${title}</span></h3>${hint ? `<p class="panel-card__hint miss-hint">${hint}</p>` : ""}${rows}</section>`;
    let html = "";
    if (!rep.total) html = `<p class="miss-none">Nothing missing: every food, recipe and extra has calories, protein, fat and salt.</p>`;
    if (rep.eatenFoods.length) html += sec(`Eaten in the last 30 days (${rep.eatenFoods.length})`, "These affect your figures now. Tap one to fill in what's on its label.", rep.eatenFoods.map(foodRow).join(""));
    if (rep.recipes.length) html += sec(`Recipes (${rep.recipes.length})`, "Their ingredients need figures (or a link to a library food) for the recipe's protein, fat and salt.", rep.recipes.map(r =>
      `<button type="button" class="miss-row" data-miss-recipe="${escapeAttr(r.id)}"><span class="miss-row__main"><span class="miss-row__name">${escapeHtml(r.name)}</span><span class="miss-row__sub">${recipeProblemsText(r.problems)}${r.times ? `, eaten ${r.times}× in 30 days` : ""}</span></span><span class="miss-row__go" aria-hidden="true"></span></button>`).join(""));
    if (rep.extras.length) html += sec(`Daily extras (${rep.extras.length})`, "Typed by hand, so no protein, fat or salt. Add them again with “+ From your library” to include them.", rep.extras.map(x =>
      `<button type="button" class="miss-row" data-miss-extras="1"><span class="miss-row__main"><span class="miss-row__name">${escapeHtml(x.name)}</span><span class="miss-row__sub">Calories only</span></span><span class="miss-row__go" aria-hidden="true"></span></button>`).join(""));
    if (rep.gone.length) html += sec(`Logged but no longer in your library (${rep.gone.length})`, "Their calories were saved with the meal, but protein, fat and salt can't be looked up. Add the food to your library again to count them in future.", rep.gone.map(g =>
      `<div class="miss-row miss-row--static"><span class="miss-row__main"><span class="miss-row__name">${escapeHtml(g.name || "A food")}</span><span class="miss-row__sub">eaten ${g.times}×, last on ${escapeHtml(when(g.lastTs))}</span></span></div>`).join(""));
    if (rep.otherFoods.length) html += `<details class="miss-more"><summary>Other library foods missing figures (${rep.otherFoods.length})</summary>${rep.otherFoods.map(foodRow).join("")}</details>`;
    backdrop.innerHTML = `
      <div class="sheet miss-sheet" role="dialog" aria-modal="true" aria-labelledby="miss-title">
        <div class="sheet-head">
          <h2 id="miss-title">Missing figures</h2>
          <button class="sheet-close" id="miss-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <p class="panel-card__hint miss-intro">Calories, protein, fat and salt that can't be counted. Fixing the ones you eat most makes the biggest difference.</p>
        ${note ? `<p class="miss-saved" role="status">${note}</p>` : ""}
        <div id="miss-body">${html}</div>
      </div>`;
    const close = () => closeSheet(backdrop);
    backdrop.querySelector("#miss-close").addEventListener("click", close);
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop) { close(); return; }
      const f = e.target.closest("[data-miss-food]"), r = e.target.closest("[data-miss-recipe]"), x = e.target.closest("[data-miss-extras]");
      if (f) { const food = state.library.find(y => String(y.id) === f.dataset.missFood); if (food) { close(); openFoodSheet(food, { onClose: saved => backFromMissing(saved, "food") }); } }
      else if (r) { const rec = state.recipes.find(y => String(y.id) === r.dataset.missRecipe); if (rec) { close(); openRecipeSheet(rec, { onClose: saved => backFromMissing(saved, "recipe") }); } }
      else if (x) { close(); openSettingsPanel("calories"); }
    });
    backdrop.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    openSheet(backdrop);
  }
  bind("nut-missing-btn", "click", () => openMissingSheet());

  function renderNutrientTrend(days, show) {
    const card = el("trend-card-nutrients"), box = el("trend-nutrients");
    if (!card || !box) return;
    const ns = nutrientSummary(state.history, state.settings, state.library, state.recipes, { days });
    const a = ns.avg;
    card.hidden = !show || !a.daysUsed;
    if (card.hidden) { box.innerHTML = ""; return; }
    const missing = { protein: 0, fat: 0, salt: 0, recipeGaps: 0, extras: [] };
    for (const d of ns.days) if (d.logged && !d.isToday && d.unknownMeals === 0) { for (const k of ["protein", "fat", "salt", "recipeGaps"]) missing[k] += d.missing[k] || 0; missing.extras.push(...d.missing.extras); }
    const g = a.guide;
    const mb = el("nut-missing-btn"), mc = missingCount();
    if (mb) { mb.hidden = mc === 0; mb.textContent = `Check missing figures (${mc})`; }
    box.innerHTML = `<p class="trend-readout">Daily average over ${a.daysUsed} full day${a.daysUsed === 1 ? "" : "s"} with meals</p>` +
      `<div class="nut-rows">${nutrientRowsHtml(a.totals, g)}</div>` +
      `<p class="trend-caption trend-caption--tight">Guide: UK Reference Intakes. All figures are estimates. ${moreHtml(`Fat 70 g, carbs 260 g and salt 6 g a day for 2,000 kcal, with fat and carbs scaled to what you needed each day (about ${kcalText(g.carbs / 260 * 2000)} kcal on average), protein ${ns.rule.weightKg ? `0.75 g per kg of your weight (${round1(g.protein)} g)` : "50 g (add your weight in Settings > Calories for your own figure)"}. A general guide for adults, not a diabetes plan: your carbs follow what you and your team agreed. ${nutrientNotes(missing, a.daysEstimated, { avg: true })}`)}</p>`;
  }

  // ---- Calories card (2.62.0; redrawn as a daily balance in 2.62.2) ----
  // Each day's balance: eaten (food logged + daily extras) minus what the day needed (resting x everyday moving + logged
  // activity). Bars rise for over and fall for under around the "needed" line, so the question "how did the day go" is read
  // straight off the bar. Eating-out days (calories unknown) and today (still going) are outlines, never in the averages.
  // Without body details there is no "needed", so it falls back to plain eaten bars. js/calories.js does the maths.
  function kcalText(v) { return Math.round(v).toLocaleString(); }   // a function declaration: usable however early Trends draws
  const unitPlural = (unit, n) => (!unit || n <= 1 || /s$|^(tbsp|tsp|g|kg|ml|l|oz|kcal)$/i.test(unit) ? unit : unit + "s");
  function calDayLabels(days, g) {
    let under = "", over = "";
    const step = days.length <= 14 ? 1 : 5;
    days.forEach((d, i) => {
      const dt = new Date(d.key), dow = dt.getDay();
      if (dow === 0 || dow === 6) under += `<rect class="trend-chart__weekend" x="${g.xSlot(i).toFixed(1)}" y="${g.padT}" width="${g.slotW.toFixed(1)}" height="${g.plotH}"></rect>`;
      if ((days.length - 1 - i) % step) return;
      const cx = (g.xSlot(i) + g.slotW / 2).toFixed(1), cls = d.isToday ? " trend-chart__axis-label--today" : "";
      over += `<text class="trend-chart__axis-label${cls}" x="${cx}" y="${g.H - 17}" text-anchor="middle">${dt.getDate()}</text>`;
      if (days.length <= 14) over += `<text class="trend-chart__axis-label trend-chart__axis-label--dow${cls}" x="${cx}" y="${g.H - 6}" text-anchor="middle">${dt.toLocaleDateString(undefined, { weekday: "narrow" })}</text>`;
    });
    return { under, over };
  }
  function calHits(days, g) {
    return days.map((d, i) => `<rect class="trend-chart__hit" data-idx="${i}" x="${g.xSlot(i).toFixed(1)}" y="${g.padT}" width="${g.slotW.toFixed(1)}" height="${g.plotH}"></rect>`).join("");
  }
  function calGeometry(n, width) {
    const W = Math.max(width || 320, 220), H = 196, padL = 40, padR = 6, padT = 12, padB = 30;
    const plotW = W - padL - padR, plotH = H - padT - padB, slotW = plotW / n;
    return { W, H, padL, padR, padT, padB, plotW, plotH, slotW, barW: Math.min(26, Math.max(3, slotW * 0.62)),
      xSlot: i => padL + i * slotW, xBar(i) { return padL + i * slotW + (slotW - this.barW) / 2; } };
  }
  // Balance chart: eaten - needed per day.
  function buildCalorieBalanceSvg(days, avgDiff, width) {
    const g = calGeometry(days.length, width);
    const vals = days.filter(d => d.logged && d.target != null).map(d => Math.abs(d.eaten - d.target));
    const { max, step } = niceScale(Math.max(200, ...vals), 3);
    const mid = g.padT + g.plotH / 2;
    const yFor = v => mid - (v / max) * (g.plotH / 2);
    const sign = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString();
    let grid = "";
    for (let v = -max; v <= max + 1e-9; v += step) {
      const y = yFor(v).toFixed(1);
      grid += `<line class="trend-chart__grid${v === 0 ? " cal-zero" : ""}" x1="${g.padL}" y1="${y}" x2="${g.W - g.padR}" y2="${y}"></line>` +
        `<text class="trend-chart__axis-label" x="${g.padL - 5}" y="${(+y + 3).toFixed(1)}" text-anchor="end">${v === 0 ? "0" : sign(v)}</text>`;
    }
    const lab = calDayLabels(days, g);
    const bars = days.map((d, i) => {
      if (!d.logged || d.target == null) return "";
      const diff = d.eaten - d.target, x = g.xBar(i).toFixed(1), w = g.barW.toFixed(1);
      const y0 = yFor(0), y1 = yFor(Math.max(-max, Math.min(max, diff)));
      const top = Math.min(y0, y1), h = Math.max(2, Math.abs(y1 - y0));
      const partial = d.isToday || d.unknownMeals > 0;
      const cls = `cal-bar ${diff >= 0 ? "cal-bar--over" : "cal-bar--under"}${partial ? " cal-bar--partial" : ""}`;
      let out = `<rect class="trend-chart__bar ${cls}" data-idx="${i}" x="${x}" y="${top.toFixed(1)}" width="${w}" height="${h.toFixed(1)}" rx="2"></rect>`;
      if (d.unknownMeals > 0) out += `<text class="cal-unknown" x="${(g.xBar(i) + g.barW / 2).toFixed(1)}" y="${(diff >= 0 ? top - 4 : top + h + 11).toFixed(1)}" text-anchor="middle">?</text>`;
      return out;
    }).join("");
    let avg = "";
    if (avgDiff != null) {
      const y = yFor(Math.max(-max, Math.min(max, avgDiff))).toFixed(1);
      avg = `<line class="trend-chart__avg" x1="${g.padL}" y1="${y}" x2="${g.W - g.padR}" y2="${y}"></line>`;
    }
    const words = `<text class="trend-chart__axis-label cal-side" x="${g.padL + 4}" y="${g.padT + 9}">over</text><text class="trend-chart__axis-label cal-side" x="${g.padL + 4}" y="${g.padT + g.plotH - 4}">under</text>`;
    return `<svg class="trend-chart cal-chart" viewBox="0 0 ${g.W} ${g.H}" style="width:100%;height:${g.H}px;display:block;" role="img" aria-label="Calories eaten compared with needed, per day">${lab.under}${grid}${words}${bars}${avg}${lab.over}${calHits(days, g)}</svg>`;
  }
  // Without body details: what was eaten per day (food + extras), nothing to compare with.
  function buildCaloriesEatenSvg(days, width) {
    const g = trendGeometry(days.length, Math.max(1, ...days.map(d => d.eaten)), width);
    const frame = trendFrameSvg(g, days, 0, "", "");
    const base = g.padT + g.plotH;
    const bars = days.map((d, i) => {
      if (!d.logged) return "";
      const h = Math.max(2, (d.eaten / g.max) * g.plotH);
      return `<rect class="trend-chart__bar cal-bar cal-bar--eaten${d.isToday || d.unknownMeals ? " cal-bar--partial" : ""}" data-idx="${i}" x="${g.xBar(i).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${g.barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2"></rect>`;
    }).join("");
    const unit = `<text class="trend-chart__axis-label cal-side" x="${g.padL + 4}" y="${g.padT + 9}">kcal</text>`;
    return `<svg class="trend-chart cal-chart" viewBox="0 0 ${g.W} ${g.H}" style="width:100%;height:${g.H}px;display:block;">${frame.under}${unit}${bars}${frame.over}${trendHitAreas(g)}</svg>`;
  }
  function renderCalorieTrend(days, show, fallbackWidth) {
    const card = el("trend-card-calories"), box = el("trend-chart-calories");
    if (!card || !box) return;
    delete trendChartCtx["trend-chart-calories"];
    if (el("cal-day-extras-btn")) el("cal-day-extras-btn").hidden = true;   // until a day is picked again
    const sum = calorieSummary(state.history, state.settings, { days });
    const any = sum.days.some(d => d.logged);
    card.hidden = !show || !any;
    if (card.hidden) { box.innerHTML = ""; return; }
    const r = sum.rule, a = sum.avg, hasTarget = !missingDetails(r).length;
    const fmtDay = ts => new Date(ts).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    const gap = diff => `${kcalText(Math.abs(diff))} ${diff >= 0 ? "over" : "under"}`;
    const defaultText = hasTarget
      ? (a.daysUsed ? `On average ${gap(a.diff)} a day, tap a day for details` : "Tap a day for details")
      : "Tap a day for details";   // 2.139.0: the average is the headline above
    trendChartCtx["trend-chart-calories"] = {
      defaultText,
      // 2.72.0: with a day picked, a button under the chart opens that day's extras (today included).
      onSelect: i => {
        const b = el("cal-day-extras-btn");
        if (!b) return;
        const d = i == null ? null : sum.days[i];
        if (!d) { b.hidden = true; return; }
        b.hidden = false;
        b.dataset.day = dayKeyOf(d.key);
        b.textContent = d.isToday ? "Change today's extras" : `Change extras for ${new Date(d.key).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}`;
      },
      describe: i => {
        const d = sum.days[i];
        if (!d.logged) return `${fmtDay(d.key)}, nothing logged`;
        const acts = d.activities.map(x => `${activityLabel(x.entry)} ${kcalText(x.kcal)}${x.from === "watch" ? " (Watch)" : ""}`);
        let t = `${fmtDay(d.key)}${d.isToday ? " so far" : ""}, ate ${kcalText(d.eaten)} (food ${kcalText(d.food)} + extras ${kcalText(d.extras)}${d.extrasAdjusted ? ", changed that day" : ""})`;
        if (d.target != null) t += `, needed ${kcalText(d.target)} (everyday ${kcalText(d.life)}${acts.length ? " + " + acts.join(", ") : ""})` + (d.isToday ? "" : `, ${gap(d.diff)}`);
        for (const x of d.eatingOutMeals) t += x.from === "insulin"
          ? `, eating out \u2248${kcalText(x.kcal)} kcal (${round1(x.units + x.corrUnits)}u${x.corrUnits ? `, incl. ${round1(x.corrUnits)}u correction` : ""} at ${ratioText(round1(x.ratio))} \u2192 ${Math.round(x.carbs)} g carbs \u00d7${KCAL_PER_G_CARB}\u00d7${r.eatingOutMultiplier})`
          : x.from === "logged" ? `, eating out ${kcalText(x.kcal)} kcal (as you logged it)` : `, eating out ${kcalText(x.kcal)} kcal (fixed figure)`;
        if (d.unknownMeals) t += `, ${d.unknownMeals} eating-out meal${d.unknownMeals === 1 ? "" : "s"} not counted, so it was really more`;
        for (const x of d.later || []) t += `, ${MEAL_TYPES[x.mealType] ? MEAL_TYPES[x.mealType].label.toLowerCase() : "a meal"} at ${formatTime(x.ts)} (${kcalText(x.kcal)} kcal) counts from then`;
        return t;
      }
    };
    const stat = (value, label, icon) => statTile(value, "", label, false, icon);
    // 2.139.0: with no details set there is only one figure, so it is a headline (like Apple Health), not one tile a third wide.
    const stats = !a.daysUsed ? ""
      : hasTarget
        ? `<div class="trend-stats cal-stats">${stat(kcalText(a.eaten), "Avg eaten", "eaten")}${stat(kcalText(a.target), "Avg needed", "needed") + stat((a.diff >= 0 ? "+" : "−") + kcalText(Math.abs(a.diff)), "Avg balance", "balance")}</div>`
        : `<p class="cal-headline"><span class="cal-headline__label">Average eaten</span><span class="cal-headline__value">${kcalText(a.eaten)}<span class="cal-headline__unit">kcal / day</span></span></p>`;
    const ex = sum.extras.items.filter(x => x.perDay > 0);
    const notes = [];
    if (!hasTarget) notes.push("Add your details to compare each day with what you needed.");
    notes.push(ex.length ? `Includes extras of ${kcalText(sum.extras.total)} kcal a day (${ex.map(x => escapeHtml(`${x.name.toLowerCase()} ${round1(x.perDay)} ${unitPlural(x.unit, x.perDay)}`.trim())).join(", ")}).` : "No daily extras set (oil, coffees…).");
    if (sum.days.some(d => d.eatingOutMeals.length)) notes.push(r.eatingOutMultiplier != null
      ? `Eating out worked out from its insulin and later corrections (carbs \u00d7 ${KCAL_PER_G_CARB} kcal \u00d7 ${r.eatingOutMultiplier}).`
      : `Eating out counted as ${kcalText(r.eatingOutKcal)} kcal a meal.`);
    const partial = [];
    if (a.daysEatingOut) partial.push(`? = eating out, calories not known (${a.daysEatingOut} day${a.daysEatingOut === 1 ? "" : "s"})`);
    partial.push("today is still going");
    notes.push(`Outlines aren't in the averages: ${partial.join("; ")}.`);
    const how = [];
    how.push(hasTarget ? `Needed = resting needs from your sex, age, height and weight (Mifflin-St Jeor, about ${kcalText(sum.resting)} kcal) × everyday moving (${r.lifeFactor}) + logged activity: the Watch's calories for Apple Health workouts, otherwise estimated from type, minutes and intensity.` : "Needed would be resting needs from your details × everyday moving + logged activity.");
    const unest = sum.days.reduce((n, d) => n + d.unestimated, 0);
    if (unest) how.push(`${unest} activit${unest === 1 ? "y isn't" : "ies aren't"} counted: add your weight to estimate ${unest === 1 ? "it" : "them"}.`);
    const missing = sum.days.reduce((n, d) => n + d.missingKcal, 0);
    if (missing) how.push(`${missing} food${missing === 1 ? "" : "s"} logged with carbs but no calorie figure count as 0 (add kcal to them in the Library).`);
    how.push("All figures are estimates.");
    const legend = hasTarget
      ? `<span><span class="trend-legend__dot cal-dot--over"></span>Ate more than needed</span><span><span class="trend-legend__dot cal-dot--under"></span>Ate less</span>`
      : `<span><span class="trend-legend__dot cal-dot--eaten"></span>Eaten (food + extras)</span>`;
    box.innerHTML = stats +
      `<p class="trend-readout">${escapeHtml(defaultText)}</p>` +
      (hasTarget ? buildCalorieBalanceSvg(sum.days, a.daysUsed ? a.diff : null, box.clientWidth || fallbackWidth) : buildCaloriesEatenSvg(sum.days, box.clientWidth || fallbackWidth)) +
      `<div class="trend-legend">${legend}</div>` +
      `<p class="trend-caption trend-caption--tight">${notes.join(" ")}</p>` +
      `<details class="cal-how"><summary>How it's worked out</summary><p class="trend-caption trend-caption--tight">${how.join(" ")}</p></details>`;
  }
  bind("cal-open-settings", "click", () => openSettingsPanel("calories"));
  bind("cal-day-extras-btn", "click", e => {
    const day = e.currentTarget.dataset.day;
    if (!day) return;
    const keep = trendSelectedIdx;
    openDayExtrasSheet({ dayKey: day, fromTrends: true, trigger: el("cal-day-extras-btn"), onClose: changed => {
      if (!changed) return;
      renderTrends(trendsRange);                      // the day's balance changed
      if (keep != null) setTrendSelection(keep);      // keep the same day picked
    } });
  });

  function renderBasalTrend(buckets, sum, fallbackWidth) {
    const card = el("trend-card-basal"), box = el("trend-chart-basal"), panel = el("history-trends-panel");
    if (!card || !box) return;
    delete trendChartCtx["trend-chart-basal"];
    card.hidden = !sum.hasData;
    if (panel) panel.classList.toggle("has-basal", sum.hasData);
    if (!sum.hasData) { box.innerHTML = ""; return; }
    const fmtDay = ts => new Date(ts).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    trendChartCtx["trend-chart-basal"] = {
      defaultText: `Avg ${round1(sum.avg)} u / day, tap a day for details`,
      describe: i => {
        const b = buckets[i];
        if (b.basal <= 0) return `${fmtDay(b.key)}, no basal logged`;
        const parts = [];
        if (b.bAm > 0) parts.push(`morning ${round1(b.bAm)} u`);
        if (b.bPm > 0) parts.push(`evening ${round1(b.bPm)} u`);
        return `${fmtDay(b.key)}, ${round1(b.basal)} u basal (${parts.join(" + ")})`;
      }
    };
    const averages = [];
    if (sum.avgAm > 0) averages.push(`Morning avg ${round1(sum.avgAm)} u`);
    if (sum.avgPm > 0) averages.push(`Evening avg ${round1(sum.avgPm)} u`);
    box.innerHTML =
      `<p class="trend-readout">${trendChartCtx["trend-chart-basal"].defaultText}</p>` +
      buildBasalChartSvg(buckets, sum.avg, box.clientWidth || fallbackWidth) +
      `<div class="trend-legend"><span><span class="trend-legend__dot" style="background:#8DB9DE;"></span>Morning</span><span><span class="trend-legend__dot" style="background:#356E9C;"></span>Evening</span></div>` +
      (averages.length ? `<p class="trend-caption trend-caption--tight">${averages.join(", ")}</p>` : "");
  }

  function renderTrends(days, opts = {}) {
    const chartCarbsBox = el("trend-chart-carbs");
    { const tp = el("history-trends-panel"); if (tp && !tp.hidden && tp.clientWidth) tp.dataset.drawnW = tp.clientWidth; }   // drawn for this width (read by the resize handler)
    const chartDoseBox = el("trend-chart-dose");
    const statsBox = el("trend-stats");
    const emptyBox = el("trends-empty");
    if (!chartCarbsBox) return; // view not in the DOM yet on first boot
    const cards = ["trend-card-carbs", "trend-card-dose", "trend-card-meals"].map(id => el(id));
    const captionBox = el("trend-caption");

    // Day buckets and the tile figures come from js/calc.js (2.113.1: this screen had its own copy, which had drifted:
    // a tapped day never said how much was a best guess). Same rule for what counts as a meal: basal and activity don't.
    const { buckets, inRange } = buildTrendBuckets(state.history, days);
    // Basal (long-acting) insulin per day, over these same day buckets.
    const bucketKeys = buckets.map(b => b.key);
    const basalMap = basalByDay(state.history, bucketKeys);
    buckets.forEach(b => { const x = basalMap.get(b.key); b.bAm = x.am; b.bPm = x.pm; b.basal = x.total; b.bCount = x.count; });
    const basalSummary = summarizeBasal(basalMap, bucketKeys, buckets[buckets.length - 1].key);

    trendSelectedIdx = null;
    if (inRange.length === 0) {
      cards.forEach(c => { if (c) c.hidden = true; });
      statsBox.innerHTML = "";
      if (captionBox) captionBox.textContent = "";
      chartCarbsBox.innerHTML = "";
      chartDoseBox.innerHTML = "";
      Object.keys(trendChartCtx).forEach(k => delete trendChartCtx[k]);
      // No meals in this period, but basal doses are still worth charting, so only call it empty if there's neither.
      emptyBox.hidden = basalSummary.hasData;
      renderBasalTrend(buckets, basalSummary, 320);
      renderCalorieTrend(days, false, 320);
      renderNutrientTrend(days, false);
      if (el("trend-card-ideal")) el("trend-card-ideal").hidden = true;
      renderGuessFilter([]); renderActivityFilter([]);   // 2.113.1: hide the chips, not leave the last period's counts showing
      renderRatioTime(days);   // a ratio changed in Settings in this period is still worth showing
      renderBolusTrend();   // 2.132.0: months of bolus, whatever this short period holds
      return;
    }
    emptyBox.hidden = true;
    cards.forEach(c => { if (c) c.hidden = false; });

    // Averages use complete days with logs (today is still in progress); carbs per unit follows the chips (2.113.1).
    const todayKey = buckets[buckets.length - 1].key;
    renderGuessFilter(inRange);   // 2.104.0: carbs per unit, like the ratio cards, leaves best-guess meals out unless asked
    renderActivityFilter(inRange);   // 2.113.1: before the tiles, so carbs per unit follows the activity chips too
    const tileSkip = anySkip(guessSkip(effectiveGuessFilter()), mealSkip());
    const sum = summarizeTrends(buckets, inRange, todayKey, { skip: tileSkip });
    const { avgCarbs, avgDose, usingToday, regularMeals, corrections, lows, gPerU } = sum;

    const card = (value, unit, label, warn, icon) => statTile(value, unit, label, warn, icon);
    statsBox.innerHTML =
      card(regularMeals, "", "Meals logged", false, "meals") +
      card(round1(avgCarbs), "g", "Avg carbs / day", false, "carbs") +
      card(round1(avgDose), "u", "Avg dose / day", false, "dose") +
      card(gPerU == null ? "&mdash;" : gPerU, gPerU == null ? "" : "g/u", "Carbs per unit", false, "perUnit") +
      card(corrections, "", "Corrections", false, "corrections") +
      card(lows, "", "Lows treated", lows > 0, "lows");

    const fmtShort = ts => new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" });
    if (captionBox) {
      // 2.139.0: just the dates and the days averaged; the activity chips above already say which meals are in.
      captionBox.textContent = `${fmtShort(buckets[0].key)} \u2013 ${fmtShort(todayKey)} \u00b7 ` +
        (usingToday ? "includes today so far" : `${sum.avgDays} full day${sum.avgDays === 1 ? "" : "s"} averaged`);
    }

    const fmtDay = ts => new Date(ts).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    const width = chartCarbsBox.clientWidth || 320;

    trendChartCtx["trend-chart-carbs"] = {
      defaultText: `Avg ${Math.round(avgCarbs)} g / day, tap a day for details`,
      describe: i => {
        const b = buckets[i];
        if (b.entries === 0) return `${fmtDay(b.key)}, nothing logged`;
        const split = b.lowCarbs > 0 ? ` (meals ${Math.round(b.mealCarbs)} + low treatment ${Math.round(b.lowCarbs)})` : "";
        const guess = b.guessCarbs > 0 ? `, \u2248${Math.round(b.guessCarbs)} g a guess` : "";   // 2.104.0
        return `${fmtDay(b.key)}, ${b.carbs > 0 ? Math.round(b.carbs) + " g carbs" + split + guess : "no carbs"}, ${b.entries} entr${b.entries === 1 ? "y" : "ies"}`;
      }
    };
    trendChartCtx["trend-chart-dose"] = {
      defaultText: `Avg ${round1(avgDose)} u / day, tap a day for details`,
      describe: i => {
        const b = buckets[i];
        if (b.entries === 0) return `${fmtDay(b.key)}, nothing logged`;
        if (b.dose <= 0) return `${fmtDay(b.key)}, no insulin logged`;
        return `${fmtDay(b.key)}, ${round1(b.dose)} u ` + (b.corr > 0 ? `(meal ${round1(b.meal)} + correction ${round1(b.corr)})` : "(all meal insulin)");
      }
    };

    const totalCarbsAll = buckets.reduce((s, b) => s + b.carbs, 0), totalLowCarbs = buckets.reduce((s, b) => s + b.lowCarbs, 0);
    const { totalCorrIns, totalIns, corrPct } = sum;

    chartCarbsBox.innerHTML =
      `<p class="trend-readout">${trendChartCtx["trend-chart-carbs"].defaultText}</p>` +
      buildCarbsChartSvg(buckets, avgCarbs, width) +
      `<div class="trend-legend"><span><span class="trend-legend__dot" style="background:var(--acc-1);"></span>Meals</span><span><span class="trend-legend__dot" style="background:#FF8D28;"></span>Low treatment</span></div>` +
      (totalCarbsAll > 0 ? `<p class="trend-caption trend-caption--tight">${totalLowCarbs > 0 ? `${Math.round(totalLowCarbs)} g of the ${Math.round(totalCarbsAll)} g logged (${Math.round(totalLowCarbs / totalCarbsAll * 100)}%) was eaten to treat lows.` : "No carbs were eaten to treat lows in this period."}${guessCounts.guessed ? ` ${Math.round(guessCounts.guessedCarbs)} g (${guessCounts.pct}%) ${guessCounts.guessed === 1 ? "was a best guess, in 1 meal" : `were best guesses, in ${guessCounts.guessed} meals`}; they count in these totals.` : ""}</p>` : "");
    chartDoseBox.innerHTML =
      `<p class="trend-readout">${trendChartCtx["trend-chart-dose"].defaultText}</p>` +
      buildDoseChartSvg(buckets, avgDose, width) +
      `<div class="trend-legend"><span><span class="trend-legend__dot" style="background:var(--acc-1);"></span>Meal insulin</span><span><span class="trend-legend__dot" style="background:#FF383C;"></span>Correction</span></div>` +
      (totalIns > 0 ? `<p class="trend-caption trend-caption--tight">Corrections were ${corrPct}% of logged insulin (${round1(totalCorrIns)} of ${round1(totalIns)} u).</p>` : "");

    renderBasalTrend(buckets, basalSummary, width);
    renderCalorieTrend(days, true, width);
    renderNutrientTrend(days, true);
    renderTrendMealBreakdown(inRange, tileSkip);
    renderRatioTime(days);
    renderBolusTrend();
    idealDays = days;
    if (opts.keepInsights && lastInsights && lastInsights.days === days) idealReadings = { days, status: lastInsights.readings.length ? "ok" : "none", readings: lastInsights.readings };
    renderIdealRatioTrend(inRange);
    if (opts.keepInsights && lastInsights && lastInsights.days === days) drawInsights(); else renderInsights(inRange, days);
  }

  // "Average ratio by time of day": for each of your brackets, the insulin-to-carb ratio actually used in this period.
  // "Ratio over time" (2.60.0): the ratio each meal was dosed with, per bracket, through the Trends period, and (dashed) what
  // the bracket was set to, from the changes recorded since 2.60.0. js/ratio-history.js has the data; this draws it.
  const RATIO_TIME_KEY = "insulinBuddy.ratioTimeBracket";
  let ratioTimePick = "all";
  try { ratioTimePick = store.getItem(RATIO_TIME_KEY) || "all"; } catch (e) { /* storage unavailable: show all */ }
  let ratioTimeDays = 30;
  function renderRatioTime(days) {
    if (days) ratioTimeDays = days;
    const card = el("trend-card-ratio-time"), chart = el("ratio-time-chart");
    if (!card || !chart) return;
    const now = Date.now();
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (ratioTimeDays - 1));
    const from = start.getTime();
    const { brackets, unrecorded } = ratioTimeline(state.history, state.settings, { from, to: now });
    card.hidden = brackets.length === 0;
    if (!brackets.length) { chart.innerHTML = ""; return; }
    if (ratioTimePick !== "all" && !brackets.some(b => b.name === ratioTimePick)) ratioTimePick = "all";
    const colourOf = b => (b.color && /^#[0-9a-fA-F]{3,8}$/.test(b.color) ? b.color : "var(--acc-1)");
    el("ratio-time-chips").innerHTML = [["all", "All"], ...brackets.map(b => [b.name, b.name])].map(([k, label]) =>
      `<button type="button" class="glucose-range-btn${k === ratioTimePick ? " is-active" : ""}" data-ratiotime="${escapeAttr(k)}" aria-pressed="${k === ratioTimePick}">${escapeHtml(label)}</button>`).join("");
    const shown = ratioTimePick === "all" ? brackets : brackets.filter(b => b.name === ratioTimePick);
    const single = shown.length === 1 && ratioTimePick !== "all";

    // Scale: every value drawn, with a little room; whole numbers on the axis.
    const vals = shown.flatMap(b => [...b.used.map(u => u.ratio), ...(single ? b.set.map(x => x.ratio).filter(v => v != null) : []), ...(single && b.current ? [b.current] : [])]);
    let lo = Math.floor(Math.min(...vals) - 1), hi = Math.ceil(Math.max(...vals) + 1);
    if (hi - lo < 4) { const mid = (hi + lo) / 2; lo = Math.floor(mid - 2); hi = Math.ceil(mid + 2); }
    lo = Math.max(0, lo);
    const W = Math.max(chart.clientWidth || 320, 220), H = 180, padL = 28, padR = 8, padT = 10, padB = 24;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const x = t => padL + ((t - from) / Math.max(1, now - from)) * plotW;
    const y = v => padT + plotH - ((v - lo) / (hi - lo)) * plotH;
    const stepY = Math.max(1, Math.ceil((hi - lo) / 4));
    let grid = "";
    for (let v = Math.ceil(lo / stepY) * stepY; v <= hi; v += stepY)
      grid += `<line class="trend-chart__grid" x1="${padL}" x2="${W - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"></line><text class="trend-chart__axis-label" x="${padL - 5}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end">${v}</text>`;
    const fmtShort = t => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
    const ticks = ratioTimeDays <= 7 ? ratioTimeDays : 4;
    for (let i = 0; i < ticks; i++) {
      const t = from + (i / Math.max(1, ticks - 1)) * (now - from);
      const anchor = i === 0 ? "start" : i === ticks - 1 ? "end" : "middle";
      grid += `<text class="trend-chart__axis-label" x="${x(t).toFixed(1)}" y="${H - 6}" text-anchor="${anchor}">${escapeHtml(fmtShort(t))}</text>`;
    }
    // Used: a step line through each meal's ratio (it holds until the next meal), with a dot per meal.
    const stepPath = pts => pts.map((p, i) => i === 0 ? `M${x(p.ts).toFixed(1)},${y(p.ratio).toFixed(1)}` : `H${x(p.ts).toFixed(1)}V${y(p.ratio).toFixed(1)}`).join("");
    let lines = "";
    for (const b of shown) {
      const c = colourOf(b);
      if (single) {
        // What it was set to, dashed, from each recorded change to the end of the period.
        const set = b.set.filter(s => s.ratio != null);
        if (set.length) lines += `<path class="ratio-time__set" d="${stepPath(set)}H${x(now).toFixed(1)}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 4"></path>`;
      }
      if (b.used.length) {
        lines += `<path d="${stepPath(b.used)}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"></path>`;
        lines += b.used.map(u => `<circle class="ratio-time__dot" cx="${x(u.ts).toFixed(1)}" cy="${y(u.ratio).toFixed(1)}" r="${single ? 3 : 2.2}" fill="${c}"></circle>`).join("");
      }
    }
    const fmt = v => String(round1(v));
    const describe = b => {
      const ch = ratioChanges(b.used);
      const last = b.used.length ? b.used[b.used.length - 1].ratio : null;
      const parts = [];
      if (b.used.length) parts.push(`${ratioText(fmt(last))} in the latest of ${b.count} meal${b.count === 1 ? "" : "s"}`);
      if (ch.length) parts.push(`changed ${ch.length} time${ch.length === 1 ? "" : "s"} (${[b.used[0].ratio, ...ch.map(c => c.to)].map(fmt).join(" → ")})`);
      else if (b.used.length) parts.push("the same throughout");
      return parts.join(", ");
    };
    chart.innerHTML = `<svg class="trend-chart ratio-time" viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block;" role="img" aria-label="${escapeAttr(shown.map(b => `${b.name}: ${describe(b) || "no meals"}${b.current ? `, set now to ${ratioText(fmt(b.current))}` : ""}`).join(". "))}">${grid}${lines}</svg>`;
    el("ratio-time-readout").textContent = single
      ? `${shown[0].name}: ${describe(shown[0]) || "no meals in this period"}.${shown[0].current ? ` Set now: ${ratioText(fmt(shown[0].current))}.` : " No longer in Settings."}`
      : "The ratio each meal was dosed with, by time range. Pick one to compare it with what it was set to.";
    el("ratio-time-legend").innerHTML = single
      ? `<span><span class="trend-legend__dot" style="background:${colourOf(shown[0])};"></span>Used for each meal</span><span><span class="ratio-time__dash"></span>Set in Settings</span>`
      : shown.map(b => `<span><span class="trend-legend__dot" style="background:${colourOf(b)};"></span>${escapeHtml(b.name)}</span>`).join("");
    const hasSet = shown.some(b => b.set.some(s => s.ratio != null));
    el("ratio-time-caption").textContent = "Grams of carbs per unit of insulin." +
      (single && !hasSet ? " Changes made in Settings are recorded from now on, and will show here as a dashed line." : single ? ` Changes made in Settings are recorded from ${(() => { const h = (state.settings.ratioHistory || [])[0]; return h ? new Date(h.ts).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "now"; })()}.` : "") +
      (unrecorded > 0 ? ` ${unrecorded} older meal${unrecorded === 1 ? " has" : "s have"} no ratio saved.` : "");
  }
  bind("ratio-time-chips", "click", e => {
    const b = e.target.closest("[data-ratiotime]");
    if (!b) return;
    ratioTimePick = b.dataset.ratiotime;
    try { store.setItem(RATIO_TIME_KEY, ratioTimePick); } catch (err) { /* storage unavailable: just this time */ }
    renderRatioTime();
  });

  // "Bolus over time" (2.132.0; redrawn 2.133.0, Francesco: "Graph look a bit flat and the time range is to be brought
  // closer to today matching the freestyle time"): the daily average as a headline with the change on the previous period,
  // then the days. Up to 90 days: a bar per day (meal insulin in the theme gradient, corrections on top in red, as in
  // Daily insulin dose) with the smoothed 7-day average over them from 30 days. 6 months and 1 year: the 7-day average as
  // a smooth line over a soft area, each day a faint dot. Tap (or hover with a mouse) to read a day. Data: js/bolus-trend.js.
  const BOLUS_RANGE_KEY = "insulinBuddy.bolusRange";
  let bolusRangePick = DEFAULT_BOLUS_RANGE;
  try { bolusRangePick = bolusRangeId(store.getItem(BOLUS_RANGE_KEY)); } catch (e) { /* storage unavailable: the default */ }
  let bolusSeries = null, bolusSel = null, bolusGeo = null;
  const bolusDay = (k, opts) => new Date(k).toLocaleDateString(undefined, opts);
  // Monotone cubic through the points (no overshoot below zero or above a peak), split where the log has a gap.
  function smoothPath(pts, gapMs) {
    let d = "";
    const runs = [];
    for (const p of pts) { if (!runs.length || p.key - runs[runs.length - 1].at(-1).key > gapMs) runs.push([]); runs[runs.length - 1].push(p); }
    for (const run of runs) {
      const n = run.length;
      if (n === 1) { d += `M${run[0].x.toFixed(1)},${run[0].y.toFixed(1)}h0.1`; continue; }
      const dx = [], m = [], t = [];
      for (let i = 0; i < n - 1; i++) { dx[i] = run[i + 1].x - run[i].x; m[i] = (run[i + 1].y - run[i].y) / (dx[i] || 1); }
      t[0] = m[0]; t[n - 1] = m[n - 2];
      for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
      d += `M${run[0].x.toFixed(1)},${run[0].y.toFixed(1)}`;
      for (let i = 0; i < n - 1; i++) {
        const h = dx[i] / 3;
        d += `C${(run[i].x + h).toFixed(1)},${(run[i].y + t[i] * h).toFixed(1)} ${(run[i + 1].x - h).toFixed(1)},${(run[i + 1].y - t[i + 1] * h).toFixed(1)} ${run[i + 1].x.toFixed(1)},${run[i + 1].y.toFixed(1)}`;
      }
    }
    return { d, runs };
  }
  function renderBolusTrend() {
    const card = el("trend-card-bolus"), chart = el("bolus-chart");
    if (!card || !chart) return;
    card.hidden = !hasAnyBolus(state.history);
    if (card.hidden) { chart.innerHTML = ""; return; }
    bolusRangePick = bolusRangeId(bolusRangePick);
    const range = BOLUS_RANGES.find(r => r.id === bolusRangePick);
    const s = bolusOverTime(state.history, { days: range.days });
    bolusSeries = s; bolusSel = null;
    el("bolus-range").innerHTML = BOLUS_RANGES.map(r =>
      `<button type="button" class="glucose-range-btn${r.id === bolusRangePick ? " is-active" : ""}" data-bolusrange="${r.id}" aria-pressed="${r.id === bolusRangePick}" aria-label="${r.long}">${r.label}</button>`).join("");
    const sum = el("bolus-summary");
    if (!s.hasData) {
      sum.innerHTML = "";
      chart.innerHTML = `<p class="panel-card__hint">Not enough days logged in the last ${range.long} yet.</p>`;
      el("bolus-readout").textContent = "";
      return;
    }
    let delta = "";
    if (s.change != null) {
      const pct = Math.round(s.change * 100);
      delta = Math.abs(pct) < 3
        ? `<span class="bolus-sum__delta is-flat">About the same as the ${range.long} before</span>`
        : `<span class="bolus-sum__delta ${pct > 0 ? "is-up" : "is-down"}"><span aria-hidden="true">${pct > 0 ? "▲" : "▼"}</span> ${Math.abs(pct)}% vs the ${range.long} before (${round1(s.prevAvg)} u)</span>`;
    }
    sum.innerHTML = `<div class="bolus-sum__big"><span class="bolus-sum__num">${round1(s.avg)}</span><span class="bolus-sum__unit">u / day</span></div>${delta}` +
      `<div class="bolus-sum__sub">Average of ${s.days.length} logged day${s.days.length === 1 ? "" : "s"} in the last ${range.long}` +
      (s.highest ? ` · highest ${round1(s.highest.dose)} u on ${escapeHtml(bolusDay(s.highest.key, { day: "numeric", month: "short" }))}` : "") + `</div>`;

    const bars = range.days <= 90;
    const W = Math.max(chart.clientWidth || 320, 220), H = bars ? 200 : 190, padL = 28, padR = 10, padT = 14, padB = range.days <= 14 ? 30 : 20;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const n = s.all.length, slot = plotW / n;
    const hi = Math.max(1, ...s.days.map(d => d.dose), ...s.rolling.map(p => p.avg));
    const step = [1, 2, 5, 10, 15, 20, 25, 50, 100].find(v => hi / v <= 4) || 100;
    const top = Math.ceil((hi * 1.04) / step) * step;
    const y = v => padT + plotH - (v / top) * plotH;
    const xMid = i => padL + slot * (i + 0.5);
    const idxOf = key => Math.round((key - s.startKey) / 86400000);
    let svg = `<defs><linearGradient id="bolus-g-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc-1)"/><stop offset="1" stop-color="var(--acc-2)" stop-opacity="0.85"/></linearGradient>` +
      `<linearGradient id="bolus-g-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc-1)" stop-opacity="0.38"/><stop offset="1" stop-color="var(--acc-1)" stop-opacity="0"/></linearGradient></defs>`;
    for (let v = 0; v <= top + 1e-9; v += step)
      svg += `<line class="trend-chart__grid${v === 0 ? " is-base" : ""}" x1="${padL}" x2="${W - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"></line><text class="trend-chart__axis-label" x="${padL - 5}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end">${v}${v >= top - 1e-9 ? "u" : ""}</text>`;
    // Day labels: every day up to 14 days (date + weekday), otherwise a handful of dates.
    if (n <= 14) {
      const every = n <= 7 ? 1 : 2;
      s.all.forEach((d, i) => {
        if ((n - 1 - i) % every) return;
        const dt = new Date(d.key);
        svg += `<text class="trend-chart__axis-label" x="${xMid(i).toFixed(1)}" y="${H - 17}" text-anchor="middle">${dt.getDate()}</text>` +
          `<text class="trend-chart__axis-label trend-chart__axis-label--dow" x="${xMid(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${escapeHtml(dt.toLocaleDateString(undefined, { weekday: "narrow" }))}</text>`;
      });
    } else {
      const k = W < 500 ? 4 : 6;
      for (let j = 0; j < k; j++) {
        const i = Math.round((j / (k - 1)) * (n - 1));
        svg += `<text class="trend-chart__axis-label" x="${xMid(i).toFixed(1)}" y="${H - 5}" text-anchor="${j === 0 ? "start" : j === k - 1 ? "end" : "middle"}">${escapeHtml(range.days > 200 ? `${bolusDay(s.all[i].key, { month: "short" })} \u2019${String(new Date(s.all[i].key).getFullYear()).slice(2)}` : bolusDay(s.all[i].key, { day: "numeric", month: "short" }))}</text>`;
      }
    }
    const linePts = s.rolling.map(p => ({ key: p.key, x: xMid(idxOf(p.key)), y: y(p.avg) }));
    const line = smoothPath(linePts, 7.5 * 86400000);
    if (bars) {
      const bw = Math.max(1.2, Math.min(slot * (n <= 30 ? 0.62 : 0.72), 26)), r = Math.min(bw / 2, n <= 30 ? 5 : 1.5);
      const topRounded = (x, yTop, h) => h <= r ? `M${x},${yTop + h}v${-h}h${bw}v${h}z`
        : `M${x},${(yTop + h).toFixed(1)}V${(yTop + r).toFixed(1)}q0,${-r} ${r},${-r}h${(bw - 2 * r).toFixed(2)}q${r},0 ${r},${r}V${(yTop + h).toFixed(1)}z`;
      s.all.forEach((d, i) => {
        const x = +(xMid(i) - bw / 2).toFixed(2);
        if (!d.logged) { svg += `<circle class="bolus-trend__none" cx="${xMid(i).toFixed(1)}" cy="${(y(0) - 1.5).toFixed(1)}" r="${Math.min(1.6, bw / 2)}" data-i="${i}"></circle>`; return; }
        const hMeal = Math.max(0, (Math.max(0, d.dose - d.corr) / top) * plotH), hCorr = (d.corr / top) * plotH, base = y(0);
        if (d.corr > 0) svg += `<path class="bolus-trend__bar bolus-trend__bar--corr" data-i="${i}" d="${topRounded(x, base - hMeal - hCorr, hMeal + hCorr)}"></path>`;
        if (hMeal > 0) svg += `<path class="bolus-trend__bar" data-i="${i}" d="${d.corr > 0 ? `M${x},${base.toFixed(1)}v${(-hMeal).toFixed(1)}h${bw}v${hMeal.toFixed(1)}z` : topRounded(x, base - hMeal, hMeal)}"></path>`;
      });
      if (n >= 30 && line.d) svg += `<path class="bolus-trend__line bolus-trend__line--halo" d="${line.d}"></path><path class="bolus-trend__line bolus-trend__line--over" d="${line.d}"></path>`;
    } else {
      const base = y(0).toFixed(1);
      for (const run of line.runs) {
        if (run.length < 2) continue;
        const one = smoothPath(run, Infinity).d;
        svg += `<path class="bolus-trend__area" d="${one}L${run.at(-1).x.toFixed(1)},${base}L${run[0].x.toFixed(1)},${base}Z"></path>`;
      }
      svg += s.days.map(d => `<circle class="bolus-trend__dot" cx="${xMid(idxOf(d.key)).toFixed(1)}" cy="${y(d.dose).toFixed(1)}" r="${n > 200 ? 1.5 : 1.9}"></circle>`).join("");
      if (line.d) svg += `<path class="bolus-trend__line" d="${line.d}"></path>`;
    }
    const avgY = y(s.avg);
    svg += `<line class="bolus-trend__avg" x1="${padL}" x2="${W - padR}" y1="${avgY.toFixed(1)}" y2="${avgY.toFixed(1)}"></line>` +
      // The label only where no average line runs through it (the headline already gives the figure).
      (bars && !(n >= 30 && line.d) ? `<text class="bolus-trend__avg-label" x="${W - padR - 2}" y="${(avgY - 5).toFixed(1)}" text-anchor="end">avg ${round1(s.avg)}u</text>` : "") +
      `<line class="bolus-trend__guide" x1="0" x2="0" y1="${padT}" y2="${y(0).toFixed(1)}" visibility="hidden"></line>` +
      `<circle class="bolus-trend__sel" r="4.5" cx="0" cy="0" visibility="hidden"></circle>` +
      `<rect class="bolus-trend__hit" x="${padL}" y="0" width="${plotW}" height="${H}" fill="transparent"></rect>`;
    chart.innerHTML = `<svg class="trend-chart bolus-trend${bars ? " bolus-trend--bars" : " bolus-trend--area"}" viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block;" role="img" aria-label="${escapeAttr(`Bolus per day, last ${range.long}: average ${round1(s.avg)} u a day`)}">${svg}</svg>`;
    bolusGeo = { padL, slot, n, y, xMid, bars };
    card.dataset.mode = bars ? (n >= 30 && line.d ? "bars-line" : "bars") : "area";
    el("bolus-readout").textContent = "Tap a day to read it.";
  }
  function selectBolusDay(i, toggle) {
    const s = bolusSeries, g = bolusGeo, svg = el("bolus-chart").querySelector("svg");
    if (!s || !g || !svg) return;
    const sel = svg.querySelector(".bolus-trend__sel"), guide = svg.querySelector(".bolus-trend__guide");
    // The nearest logged day to where the finger is.
    let best = null;
    s.all.forEach((d, k) => { if (d.logged && (best == null || Math.abs(k - i) < Math.abs(best - i))) best = k; });
    if (best == null) return;
    if (toggle && bolusSel === best) best = null;
    bolusSel = best;
    svg.classList.toggle("has-selection", best != null);
    svg.querySelectorAll(".is-selected").forEach(b => b.classList.remove("is-selected"));
    if (best == null) {
      sel.setAttribute("visibility", "hidden"); guide.setAttribute("visibility", "hidden");
      el("bolus-readout").textContent = "Tap a day to read it.";
      return;
    }
    const d = s.all[best], x = g.xMid(best).toFixed(1);
    guide.setAttribute("x1", x); guide.setAttribute("x2", x); guide.setAttribute("visibility", "visible");
    if (g.bars) { svg.querySelectorAll(`.bolus-trend__bar[data-i="${best}"]`).forEach(b => b.classList.add("is-selected")); sel.setAttribute("visibility", "hidden"); }
    else { sel.setAttribute("cx", x); sel.setAttribute("cy", g.y(d.dose).toFixed(1)); sel.setAttribute("visibility", "visible"); }
    const roll = s.rolling.find(p => p.key === d.key);
    el("bolus-readout").textContent = `${bolusDay(d.key, { weekday: "short", day: "numeric", month: "short" })}: ${round1(d.dose)} u` +
      (d.corr > 0 ? ` (meal ${round1(d.meal)} + correction ${round1(d.corr)})` : "") + (roll ? ` · 7-day average ${round1(roll.avg)} u` : "");
  }
  function bolusIndexAt(e) {
    const svg = el("bolus-chart").querySelector("svg"), g = bolusGeo;
    if (!svg || !g) return null;
    const box = svg.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * svg.viewBox.baseVal.width;
    return Math.max(0, Math.min(g.n - 1, Math.floor((vx - g.padL) / g.slot)));
  }
  bind("bolus-range", "click", e => {
    const b = e.target.closest("[data-bolusrange]");
    if (!b) return;
    bolusRangePick = bolusRangeId(b.dataset.bolusrange);
    try { store.setItem(BOLUS_RANGE_KEY, bolusRangePick); } catch (err) { /* storage unavailable: just this time */ }
    renderBolusTrend();
  });
  bind("bolus-chart", "click", e => { const i = bolusIndexAt(e); if (i != null) selectBolusDay(i, true); });
  bind("bolus-chart", "pointermove", e => {
    if (e.pointerType !== "mouse") return;   // touch reads a day on tap; a mouse reads it as it moves
    const i = bolusIndexAt(e); if (i != null) selectBolusDay(i, false);
  });

  // "Ideal ratio by time of day": the ratio that would have matched each meal if the carbs eaten to treat a low shortly
  // afterwards had been counted into it. The look-back window is the person's choice (2, 3 or 4 hours; 3 by default).
  // "Meals near activity" (2.50.0): exercise lowers glucose for hours, so a meal eaten from 2 h before to 4 h after a logged
  // activity ends lower and makes its ratio look stronger than it is. This switch decides which meals the ideal ratio and the
  // meal-based glucose insights use: without activity (the default), only those near activity, or all. It is shown only when
  // the period has meals near an activity. js/activity-stats.js has the rule; the statistics take it as a `skip` option.
  // "Guessed carbs" (2.104.0): meals logged with "Not sure of the carbs" ticked. Their dose followed a guess, so how much
  // insulin those carbs needed says little: by default the ratio and glucose cards (and carbs per unit) leave them out. Carb
  // and calorie totals keep them. Shown only when the period has a guessed meal. js/carb-guess.js has the rule.
  const GUESS_FILTER_KEY = "insulinBuddy.guessFilter";
  let guessFilter = DEFAULT_GUESS_FILTER;
  try { const v = store.getItem(GUESS_FILTER_KEY); if (GUESS_FILTERS.includes(v)) guessFilter = v; } catch (e) { /* storage unavailable: keep the default */ }
  let guessCounts = guessSummary([]);
  const effectiveGuessFilter = () => (guessCounts.guessed > 0 ? guessFilter : "all");
  function guessFilterNote() {
    const n = guessCounts.guessed;
    return effectiveGuessFilter() === "counted" ? `${n} meal${n === 1 ? "" : "s"} with carbs a best guess left out.` : "";
  }
  function renderGuessFilter(inRange) {
    guessCounts = guessSummary(inRange);
    const card = el("trend-card-guess-filter"), hint = el("trend-guess-filter-hint"), box = el("trend-guess-filter");
    if (!card) return;
    const c = guessCounts;
    card.hidden = c.guessed === 0;
    if (c.guessed === 0) return;
    hint.textContent = `${c.guessed} of ${c.meals} meals in this period had their carbs logged as a best guess. Carbs per unit and the ratio and glucose cards below use:`;
    const counts = { counted: c.counted, all: c.meals };
    box.querySelectorAll("[data-guessfilter]").forEach(b => {
      const on = b.dataset.guessfilter === guessFilter;
      b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on));
      let small = b.querySelector("small");
      if (!small) { small = document.createElement("small"); b.append(" ", small); }
      small.textContent = String(counts[b.dataset.guessfilter]);
    });
  }
  const guessFilterBox = el("trend-guess-filter");
  if (guessFilterBox) guessFilterBox.addEventListener("click", ev => {
    const b = ev.target.closest("[data-guessfilter]"); if (!b || !GUESS_FILTERS.includes(b.dataset.guessfilter)) return;
    guessFilter = b.dataset.guessfilter;
    try { store.setItem(GUESS_FILTER_KEY, guessFilter); } catch (e) { /* not essential */ }
    renderTrends(trendsRange, { keepInsights: true });
  });

  const ACTIVITY_FILTER_KEY = "insulinBuddy.activityFilter";
  let activityFilter = "without";
  try { const v = store.getItem(ACTIVITY_FILTER_KEY); if (ACTIVITY_FILTERS.includes(v)) activityFilter = v; } catch (e) { /* storage unavailable: keep the default */ }
  let activityFilterCounts = { near: 0, other: 0 };
  // The filter in force: with no meals near activity in the period, every choice gives the same figures, so it is "all".
  const effectiveActivityFilter = () => (activityFilterCounts.near > 0 ? activityFilter : "all");
  const mealSkip = () => activitySkip(effectiveActivityFilter(), nearActivity(state.history));
  function activityFilterNote() {
    const f = effectiveActivityFilter(), c = activityFilterCounts;
    if (f === "without") return `${c.near} meal${c.near === 1 ? "" : "s"} near a logged activity left out.`;
    if (f === "only") return `Only the ${c.near} meal${c.near === 1 ? "" : "s"} near a logged activity.`;
    return "";
  }
  function renderActivityFilter(inRange) {
    const card = el("trend-card-activity-filter"), hint = el("trend-activity-filter-hint"), box = el("trend-activity-filter");
    activityFilterCounts = countNearActivity(tileMeals(inRange), nearActivity(state.history));   // 2.113.1: same meals as "Meals logged"
    if (!card) return;
    const c = activityFilterCounts;
    card.hidden = c.near === 0;
    if (c.near === 0) return;
    hint.innerHTML = moreHtml(`Near a workout means moderate or hard, 30+ min, ${NEAR_BEFORE_HOURS}\u00a0h before to ${NEAR_AFTER_HOURS}\u00a0h after. This choice changes carbs per unit and the ratio and glucose cards; daily totals, corrections and lows always count every meal.`, "What counts as near a workout?");
    const counts = { without: c.other, only: c.near, all: c.near + c.other };
    box.querySelectorAll("[data-actfilter]").forEach(b => {
      const on = b.dataset.actfilter === activityFilter;
      b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on));
      let small = b.querySelector("small");
      if (!small) { small = document.createElement("small"); b.append(" ", small); }
      small.textContent = String(counts[b.dataset.actfilter]);
    });
  }
  const activityFilterBox = el("trend-activity-filter");
  if (activityFilterBox) activityFilterBox.addEventListener("click", ev => {
    const b = ev.target.closest("[data-actfilter]"); if (!b || !ACTIVITY_FILTERS.includes(b.dataset.actfilter)) return;
    activityFilter = b.dataset.actfilter;
    try { store.setItem(ACTIVITY_FILTER_KEY, activityFilter); } catch (e) { /* not essential */ }
    renderTrends(trendsRange, { keepInsights: true });   // 2.113.1: redraw the tiles too, not just the cards further down
  });

  const IDEAL_WINDOWS = [2, 3, 4], IDEAL_WINDOW_KEY = "insulinBuddy.idealWindowHours";
  let idealWindowHours = 3;
  try { const v = Number(store.getItem(IDEAL_WINDOW_KEY)); if (IDEAL_WINDOWS.includes(v)) idealWindowHours = v; } catch (e) { /* storage unavailable: keep the default */ }
  let lastIdealEntries = [];
  // 2.130.0: carbs with no insulin count as a low treatment only when glucose was low (Settings > Dosing > Ratio suggestions
  // in Trends). The readings come with the glucose insights below; until they arrive the card says it's checking.
  let idealDays = null, idealReadings = null;   // idealReadings: { days, status: "ok" | "none", readings }
  const idealRuleNow = () => idealRule(state.settings.idealRule);
  function idealGlucoseFor(days) {
    if (idealReadings && idealReadings.days === days) return idealReadings;
    const canLoad = !!(supabaseClient && currentUser && nightscoutConfigured());
    return { days, status: canLoad ? "pending" : "none", readings: null };
  }
  const idealPicker = el("trend-ideal-window");
  if (idealPicker) idealPicker.addEventListener("click", ev => {
    const b = ev.target.closest("[data-hours]"); if (!b) return;
    idealWindowHours = Number(b.dataset.hours);
    try { store.setItem(IDEAL_WINDOW_KEY, String(idealWindowHours)); } catch (e) { /* not essential */ }
    renderIdealRatioTrend(lastIdealEntries);
  });

  // How a bracket's ideal ratio came about (2.52.1): lows treated and corrections given after its meals.
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  function idealAffectedText(r) {
    const what = r.withLows && r.withCorrections ? "a low or a correction" : r.withLows ? "a low" : "a correction";
    return `${r.affected} of ${plural(r.count, "meal", "meals")} followed by ${what}`;
  }
  function idealCaption(res) {
    const w = res.windowHours, out = [];
    if (res.lowsCounted || res.correctionsCounted) {
      const bits = [];
      if (res.lowsCounted) bits.push(`${plural(res.lowsCounted, "low", "lows")} treated (${round1(res.rescueCarbs)} g of carbs, added to the meal's carbs)`);
      if (res.correctionsCounted) bits.push(`${plural(res.correctionsCounted, "correction", "corrections")} (${round1(res.correctionUnits)} u, added to the meal's insulin)`);
      out.push(`Within ${w} h after a ratio-dosed meal: ${bits.join(" and ")}. Each is counted into the meal before it.`);
    } else out.push(`No lows were treated and no corrections given within ${w} h after a meal in this period${res.rows.some(r => r.withExtra) ? "" : ", so the ideal ratio equals the ratio used"}.`);
    const withExtra = res.rows.reduce((n, r) => n + (r.withExtra || 0), 0);
    if (withExtra) out.push(`${plural(withExtra, "meal", "meals")} had insulin added or taken off by hand at the time, counted into that meal's insulin too.`);
    const left = [];
    if (res.lowsUnattached) left.push(plural(res.lowsUnattached, "low", "lows"));
    if (res.correctionsUnattached) left.push(plural(res.correctionsUnattached, "correction", "corrections"));
    if (left.length) out.push(`${left.join(" and ")} had no ratio-dosed meal in the ${w} h before, so ${left.length > 1 || res.lowsUnattached + res.correctionsUnattached > 1 ? "aren't" : "isn't"} counted.`);
    return out.join(" ");
  }

  // 2.130.0: the assumptions in force, in words, with what they left out in this period.
  function idealRuleCaption(res, glu) {
    const r = res.rule || idealRuleNow(), out = [];
    if (r.lowCheck === "all") out.push("Every carb eaten with no insulin is counted as a low treatment.");
    else {
      out.push(`Carbs eaten with no insulin count as a low treatment only when glucose was ${fmtGluU(r.lowBelowMgdl)} or lower in the ${r.lookBeforeMin} min before.`);
      if (res.notLowSkipped) out.push(`${plural(res.notLowSkipped, "snack", "snacks")} eaten without insulin at a higher reading ${res.notLowSkipped === 1 ? "wasn't" : "weren't"} counted.`);
      if (glu.status !== "ok") out.push(`No glucose readings could be checked, so every one is ${r.noReading === "count" ? "counted as a low" : "left out"}.`);
      else if (res.noReadingCounted) out.push(`${plural(res.noReadingCounted, "one", "ones")} with no reading near ${res.noReadingCounted === 1 ? "was" : "were"} counted as a low.`);
      else if (res.noReadingSkipped) out.push(`${plural(res.noReadingSkipped, "one", "ones")} with no reading near ${res.noReadingSkipped === 1 ? "was" : "were"} left out.`);
    }
    const off = [!r.countCorrections && "standalone corrections", !r.countNextMealCorrection && "the correction part of the next meal", !r.countExtras && "insulin added or taken off by hand"].filter(Boolean);
    if (off.length) out.push(`Not counted, as you chose: ${off.join(", ")}.`);
    out.push(`A change is offered from ${plural(r.minMeals, "meal", "meals")}, "About right" means within ${r.closePct}%, and a halfway step is offered from ${r.stepPct}%.`);
    if (!isDefaultIdealRule(r)) out.push("These are your own settings.");
    return out.join(" ");
  }

  function renderIdealRatioTrend(inRange) {
    lastIdealEntries = inRange;
    const card = el("trend-card-ideal"), box = el("trend-ideal");
    if (!card || !box) return;
    const skipGuess = guessSkip(effectiveGuessFilter());
    const sport = sportAfterIndex(state.history, state.settings);   // 2.110.0: meals followed by a workout count with Sport
    const rule = idealRuleNow(), glu = idealGlucoseFor(idealDays);
    if (rule.lowCheck === "glucose" && glu.status === "pending") {
      card.hidden = false;
      box.innerHTML = `<p class="trend-caption trend-caption--tight">Checking your glucose readings, to tell lows from snacks\u2026</p>`;
      return;
    }
    const res = idealRatioByBracket(inRange, state.settings, idealWindowHours, { skip: anySkip(skipGuess, keepActivityRatioMeals(mealSkip(), state.settings, sport.retro)), bracketOf: sport.bracketOf, rule, lowCheck: glu.status === "ok" ? lowReadingCheck(rule, glu.readings) : null });
    res.unrecorded = ratioByBracket(inRange, state.settings).unrecorded;   // dosed meals with no ratio saved (older entries)
    // Best-guess meals left out, per bracket (2.104.0), so "hidden" can say why
    const guessHidden = new Map();
    for (const e of inRange) if (ratioWasApplied(e) && skipGuess(e)) { const k = sport.bracketOf(e); guessHidden.set(k, (guessHidden.get(k) || 0) + 1); }
    const filterNotes = [guessFilterNote(), activityFilterNote()].filter(Boolean).join(" ");
    card.hidden = res.total === 0 && effectiveActivityFilter() === "all" && effectiveGuessFilter() === "all";
    if (idealPicker) idealPicker.querySelectorAll("[data-hours]").forEach(b => { const on = Number(b.dataset.hours) === idealWindowHours; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
    if (res.total === 0) { box.innerHTML = card.hidden ? "" : `<p class="trend-caption trend-caption--tight">No ratio-dosed meals with this choice. ${escapeHtml(filterNotes)}</p>`; return; }
    // 2.103.0 (Francesco: "not easy to read and hard to understand"): one block per range, full width. It says in words
    // whether the meals needed less or more insulin, shows "Set now → Ideal" side by side, and, for a range still in
    // Settings with enough meals, offers to change the ratio (ideal, or halfway for a big step), asked first, with Undo.
    const fmt = n => String(round1(n));
    const VERDICT = { less: "Less insulin needed", more: "More insulin needed", close: "About right", few: "Too few meals", none: "No meals" };
    const arrow = `<svg class="idr__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
    box.innerHTML = res.rows.map(r => {
      const a = ratioAdvice(r, { minMeals: rule.minMeals, closePct: rule.closePct, stepPct: rule.stepPct });
      const hours = r.start ? `${escapeHtml(r.start)}\u2013${escapeHtml(r.end)}${daysLabel(r) ? ", " + escapeHtml(daysLabel(r)) : ""}` : (r.kind === "activity" ? "Activity ratio" : "No longer in Settings");
      const colour = r.color && /^#[0-9a-fA-F]{3,8}$/.test(r.color) ? r.color : "var(--acc-1)";
      const meals = r.count > 0 ? `, ${plural(r.count, "meal", "meals")}` : "";
      const head = `<div class="idr__top"><span class="idr__dot" style="background:${colour};" aria-hidden="true"></span>
          <div class="idr__name"><span class="rtrend__name">${escapeHtml(r.label)}</span><span class="idr__sub">${hours}${meals}</span></div>
          <span class="idr__verdict">${VERDICT[a.state]}</span></div>`;
      if (r.count === 0) {
        const g = Math.min(r.skipped, guessHidden.get(r.kind === "other" && r.label === "Unnamed" ? "" : r.label) || 0), a = r.skipped - g;
        const parts = [a ? `${plural(a, "meal", "meals")} hidden near an activity (choose All meals above)` : "", g ? `${plural(g, "meal", "meals")} with carbs a best guess hidden (choose With guesses above)` : ""].filter(Boolean);
        const why = parts.length ? `<p class="idr__why">${parts.join(". ")}.</p>` : "";
        return `<div class="idr idr--none">${head}${why}</div>`;
      }
      const baseLbl = a.baseIsSetting ? "Set now" : "Used";
      const compare = `<div class="idr__compare">
          <div class="idr__fig"><span class="idr__lbl">${baseLbl}</span><span class="idr__num">${a.base != null ? ratioText(fmt(a.base)) : "\u2014"}</span></div>
          ${arrow}
          <div class="idr__fig idr__fig--ideal"><span class="idr__lbl">Ideal</span><span class="rtrend__value idr__num">${ratioText(fmt(r.ideal))}</span></div></div>`;
      const pctText = a.pct == null ? "" : `${Math.abs(a.pct)}% ${a.pct < 0 ? "less" : "more"} insulin`;
      const lead = a.state === "less" || a.state === "more" ? `About ${pctText} for the same carbs would have suited these meals. `
        : a.state === "close" ? (a.pct ? `Within ${Math.abs(a.pct)}% of what suited these meals. ` : "Matches what suited these meals. ")
        : "Too few meals to suggest a change yet. ";
      // How the meals were actually dosed, only when it tells something new: a different average than the setting, or a spread
      const range = r.count > 1 && r.minUsed !== r.maxUsed ? `, between ${ratioText(fmt(r.minUsed))} and ${ratioText(fmt(r.maxUsed))}` : "";
      const usedDiffers = a.baseIsSetting && Math.abs(insulinPct(a.base, r.used)) >= 5;
      const usedLine = usedDiffers || range ? `<p class="idr__used">Meals were dosed at ${ratioText(fmt(r.used))} on average${range}.</p>` : "";
      const btn = (v, cls, text) => `<button type="button" class="idr__btn${cls}" data-idr-label="${escapeAttr(r.label)}" data-idr-kind="${r.kind}" data-idr-to="${v}" data-idr-pct="${insulinPct(a.base, v)}" data-idr-meals="${r.count}">${text}</button>`;
      const actions = a.suggest ? `<div class="idr__actions">${a.halfway ? btn(a.halfway, " idr__btn--soft", `Halfway to ${ratioText(fmt(a.halfway))}`) : ""}${btn(a.suggest, "", `Change to ${ratioText(fmt(a.suggest))}`)}</div>` : "";
      return `<div class="idr idr--${a.state}" role="group" aria-label="${escapeAttr(r.label)}">${head}${compare}
        <p class="idr__why">${lead}${escapeHtml(adviceReason(r))}</p>${usedLine}${actions}</div>`;
    }).join("") +
      `<p class="trend-caption trend-caption--tight idr__note">A guide from your own logs, not a dosing instruction. A bigger number after "1u:" means less insulin for the same carbs. Make big changes a step at a time, and talk them through with your care team.</p>` +
      `<details class="idr__how"><summary>How it's worked out</summary><p class="trend-caption trend-caption--tight">The ideal ratio is the one that would have matched each meal once what followed it is counted in: carbs eaten to treat a low are added to the meal's carbs, and correction insulin to its insulin. ${idealCaption(res)}` +
      (res.unrecorded > 0 ? ` ${res.unrecorded} older meal${res.unrecorded === 1 ? " has" : "s have"} no ratio saved, so ${res.unrecorded === 1 ? "isn't" : "aren't"} counted.` : "") +
      (guessFilterNote() ? ` ${guessFilterNote()} Their dose followed a guess, so they say little about what the carbs needed.` : "") +
      (activityFilterNote() ? ` ${activityFilterNote()} Exercise lowers glucose for hours, so those meals can make a ratio look stronger than it is.${effectiveActivityFilter() === "without" && res.rows.some(r => r.kind === "activity") ? " Meals eaten at an activity ratio (such as Sport) are always included." : ""}` : "") +
      (sport.sportName ? ` A meal followed by a workout (moderate or hard, 30 min or more, starting within 3 h) counts with ${escapeHtml(sport.sportName)}, even when it was logged at an everyday ratio. Edit a meal to change this.` : "") +
      `</p><p class="trend-caption trend-caption--tight">${escapeHtml(idealRuleCaption(res, glu))}</p>` +
      `<button type="button" class="idr__btn idr__btn--soft idr__rules-btn" id="idr-rules-btn">Change these assumptions</button></details>`;
  }


  // 2.103.0: change a range's ratio from the card. Asked first (with the size of the change), then Undo.
  function insulinPct(from, to) { const a = Number(from), b = Number(to); return a > 0 && b > 0 ? Math.round((a / b - 1) * 100) : 0; }
  function refreshAfterRatioChange() {
    recompute(); renderActivePanel(); renderRatioPicker(); renderTimeline(); renderTimeRatioList(); renderActivityRatioList(); queueDosingSummaries();
    renderIdealRatioTrend(lastIdealEntries);
  }
  const idealBox = el("trend-ideal");
  if (idealBox) idealBox.addEventListener("click", async ev => {
    if (ev.target.closest("#idr-rules-btn")) { openIdealRuleSettings(); return; }
    const b = ev.target.closest("[data-idr-to]"); if (!b) return;
    const kind = b.dataset.idrKind, label = b.dataset.idrLabel, to = Number(b.dataset.idrTo), pct = Number(b.dataset.idrPct), n = Number(b.dataset.idrMeals);
    const list = kind === "activity" ? state.settings.activityRatios : kind === "time" ? state.settings.timeRatios : null;
    const r = list && list.find(x => x.name === label);
    if (!r || !(to >= 0.1)) { await dialogs.alert(`${label} isn't in Settings any more, so its ratio can't be changed from here.`, { title: "Ratio not found" }); return; }
    const from = r.ratio;
    if (from === to) return;
    const where = kind === "time" ? `${r.start}\u2013${r.end}${daysLabel(r) ? ", " + daysLabel(r) : ""}` : "when this activity ratio is chosen";
    const size = `${Math.abs(pct)}% ${pct < 0 ? "less" : "more"} insulin`;
    const step = Math.abs(pct) >= 25 ? "\n\nThis is a big step. A smaller change first, then checking again after a week or two, is the safer way." : "";
    const ok = await dialogs.confirm(`${label} (${where}): from ${ratioText(from)} to ${ratioText(to)}.\n\nMeals in this range will get about ${size} for the same carbs. Based on ${plural(n, "meal", "meals")} in this period, counting what followed within ${idealWindowHours} h.${step}`,
      { title: `Change the ${label} ratio?`, confirmText: `Change to ${ratioText(to)}` });
    if (!ok) return;
    const before = from;
    r.ratio = to;
    try { await saveState(); }
    catch (err) {
      r.ratio = before;
      diag.log("error", "ratio", "saving a ratio change from Trends failed: " + (err && err.message));
      await dialogs.alert(`The change couldn't be saved, so ${label} stays at ${ratioText(before)}. ${err && err.message ? err.message : ""}`, { title: "Not saved" });
      refreshAfterRatioChange();
      return;
    }
    refreshAfterRatioChange();
    showUndoToast(`${label} ratio set to ${ratioText(to)}`, async () => { r.ratio = before; await saveState(); refreshAfterRatioChange(); });
  });

  // ---- Glucose insights (Trends): patterns from stored CGM readings around the logged meals ----
  // All of these read the same data the Glucose tab does (stored Nightscout readings) and never change anything.
  let insightsToken = 0;
  let insightsCurveGroup = "All meals";
  let lastInsights = null; // { entries, readings, days } so a bracket button can redraw without refetching
  const fmtGlu = v => v == null || !Number.isFinite(v) ? "—" : (state.settings.units === "mmol" ? String(round1(convertGlucose(v, "mgdl", "mmol"))) : String(Math.round(v)));
  const fmtGluU = v => { const t = fmtGlu(v); return t === "—" ? t : `${t} ${gluUnit()}`; };   // with its unit
  const gluUnit = () => (state.settings.units === "mmol" ? "mmol/L" : "mg/dL");
  const pctTxt = v => (v == null ? "—" : Math.round(v) + "%");
  const INS_WIDE = new Set(["Glucose after meals", "Where glucose is 3 hours after a meal", "Activity summary"]);   // full width in the two-column wide layout (2.73.2)
  // 2.122.0 (Apple HIG, Charts: "summarize the main message"): each card opens with one plain sentence saying what the data
  // shows (lead, already escaped), then what the card measures (hint), then the figures. Facts in the figures are joined
  // with commas or put on their own line, never " · " strings.
  const insCard = (title, hint, body, lead = "") => `<div class="panel-card ins-card${INS_WIDE.has(title) ? " ins-card--wide" : ""}"><h2 class="panel-card__title">${titleBadge(title)}${title}</h2>${lead ? `<p class="ins-lead">${lead}</p>` : ""}${hint ? `<p class="ins-how">${hint}</p>` : ""}${body.replace(/ \u00B7 | · /g, ", ")}</div>`;
  const hoursText = min => { const h = Math.round(min / 30) / 2; return h === 1 ? "1 hour" : `${h} hours`; };

  async function renderInsights(inRange, days) {
    const box = el("trend-insights");
    if (!box) return;
    const token = ++insightsToken;
    if (!inRange.length) { box.innerHTML = ""; idealReadings = { days, status: "none", readings: null }; return; }
    box.innerHTML = `<h3 class="ins-heading">Glucose insights</h3><p class="trend-caption">Loading your glucose readings…</p>`;
    const result = await fetchStoredGlucoseReadings(days);
    if (token !== insightsToken) return; // a newer render took over
    // 2.130.0: the ratio card waits for these to tell lows from snacks
    const hadGlu = idealReadings && idealReadings.days === days;
    idealReadings = { days, status: result.ok && result.readings.length ? "ok" : "none", readings: result.ok ? result.readings : null };
    if (!hadGlu && idealDays === days && idealRuleNow().lowCheck === "glucose") renderIdealRatioTrend(lastIdealEntries);
    if (!result.ok || !result.readings.length) {
      box.innerHTML = `<h3 class="ins-heading">Glucose insights</h3><p class="trend-caption">${escapeHtml(result.reason || "No stored glucose readings for this period yet.")} These cards compare your meals with what your glucose did afterwards.</p>`;
      return;
    }
    lastInsights = { entries: inRange, readings: result.readings, days };
    drawInsights();
  }

  function insCurveSvg(group, hours) {
    // drawn at the card's inside width (2.61.2: a 640 cap stretched it, and its text, on a desktop)
    const W = Math.max(280, (el("trend-insights").clientWidth || 340) - 34), H = 190, L = 34, R = 8, T = 8, B = 22;
    const pts = group.points.filter(p => p.p50 != null);
    if (pts.length < 2) return `<p class="trend-caption">Not enough readings after these meals yet.</p>`;
    const vals = pts.flatMap(p => [p.p25, p.p50, p.p75]).filter(v => v != null).concat([70, 180]);
    const lo = Math.floor((Math.min(...vals) - 5) / 10) * 10, hi = Math.ceil((Math.max(...vals) + 5) / 10) * 10;
    const x = m => L + (m / (hours * 60)) * (W - L - R), y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const band = pts.filter(p => p.p25 != null && p.p75 != null);
    const area = band.length > 1 ? `<path d="M${band.map(p => `${x(p.minute).toFixed(1)},${y(p.p75).toFixed(1)}`).join(" L")} L${band.slice().reverse().map(p => `${x(p.minute).toFixed(1)},${y(p.p25).toFixed(1)}`).join(" L")} Z" fill="var(--acc-1)" opacity="0.18"/>` : "";
    const line = `<path d="M${pts.map(p => `${x(p.minute).toFixed(1)},${y(p.p50).toFixed(1)}`).join(" L")}" fill="none" stroke="var(--acc-1)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
    const target = `<rect x="${L}" y="${y(180).toFixed(1)}" width="${W - L - R}" height="${(y(70) - y(180)).toFixed(1)}" fill="#34C759" opacity="0.10"/>`;
    const xt = []; for (let h = 0; h <= hours; h++) xt.push(`<text x="${x(h * 60).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="var(--ink-soft)">${h}h</text>`);
    const yt = [lo, Math.round((lo + hi) / 2 / 10) * 10, hi].map(v => `<text x="${L - 4}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--ink-soft)">${fmtGlu(v)}</text><line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line, rgba(128,128,128,.25))" stroke-width="0.6"/>`);
    const yUnit = `<text x="${L + 4}" y="${(y(hi) + 11).toFixed(1)}" font-size="10" fill="var(--ink-soft)">${gluUnit()}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Typical glucose after a meal, ${escapeAttr(group.label)}">${target}${yt.join("")}${area}${line}${xt.join("")}${yUnit}</svg>`;
  }

  function curveLead(g) {
    const pts = g.points.filter(p => p.p50 != null);
    if (pts.length < 2) return "";
    const peak = pts.reduce((a, b) => (b.p50 > a.p50 ? b : a)), last = pts[pts.length - 1];
    return `${escapeHtml(g.label)}: glucose typically peaks at <b>${fmtGluU(peak.p50)}</b> about ${hoursText(peak.minute)} after eating, and is at ${fmtGluU(last.p50)} by ${hoursText(last.minute)}.`;
  }
  function drawInsights() {
    const box = el("trend-insights");
    if (!box || !lastInsights) return;
    const { entries, readings } = lastInsights;
    const cards = [];
    const skip = anySkip(guessSkip(effectiveGuessFilter()), mealSkip());   // meals near a logged activity, per the meal-choice chips at the top of Trends (2.50.0, 2.83.7); best-guess carbs (2.104.0)

    // 1. Glucose after meals
    const cur = postMealCurves(entries, readings, { hours: 4, stepMin: 15, skip });
    if (cur.groups.length) {
      if (!cur.groups.some(g => g.label === insightsCurveGroup)) insightsCurveGroup = "All meals";
      const g = cur.groups.find(x => x.label === insightsCurveGroup);
      const btns = cur.groups.map(x => `<button type="button" class="glucose-range-btn${x.label === insightsCurveGroup ? " is-active" : ""}" data-insgroup="${escapeAttr(x.label)}">${escapeHtml(x.label)} <small>${x.count}</small></button>`).join("");
      cards.push(insCard("Glucose after meals", "The typical curve for the 4 hours after an injection: the line is the median, the shaded band the middle half of meals, the green strip your target range.",
        `<div class="ideal-window ins-groups">${btns}</div>${insCurveSvg(g, cur.hours)}<p class="trend-caption trend-caption--tight">${g.count} meal${g.count === 1 ? "" : "s"}${g.enough ? "" : " — too few to trust the shape yet"}. Starting reading: ${fmtGlu(g.points[0].p50)} ${gluUnit()}; highest typical reading ${fmtGlu(Math.max(...g.points.map(p => p.p50 || 0)))} ${gluUnit()}.</p>`, curveLead(g)));
    }

    // 2. Outcome by bracket
    const out = outcomeByBracket(entries, readings, { afterHours: 3, skip });
    if (out.total) {
      const row = r => `<div class="ins-row"><div class="ins-row__head"><span class="rtrend__name">${escapeHtml(r.label)}</span><span class="rtrend__n">${r.n} meal${r.n === 1 ? "" : "s"}, avg ${fmtGlu(r.avgStart)} → ${fmtGluU(r.avgEnd)}</span></div>
        <div class="ins-bar" role="img" aria-label="${escapeAttr(r.label)}: ${r.low} low, ${r.inRange} in range, ${r.high} high"><span class="ins-bar__low" style="width:${(r.low / r.n) * 100}%"></span><span class="ins-bar__in" style="width:${(r.inRange / r.n) * 100}%"></span><span class="ins-bar__high" style="width:${(r.high / r.n) * 100}%"></span></div>
        <div class="rtrend__n">${pctTxt((r.low / r.n) * 100)} low, ${pctTxt((r.inRange / r.n) * 100)} in range, ${pctTxt((r.high / r.n) * 100)} high${r.anyLow ? `, ${r.anyLow} dipped below 70 at some point` : ""}</div></div>`;
      cards.push(insCard("Where glucose is 3 hours after a meal", "Per ratio bracket: how many meals ended low (under 70 mg/dL), in range, or high (over 180 mg/dL).",
        out.rows.map(row).join("") + (out.rows.length > 1 ? row(out.all) : "") + `<div class="trend-legend"><span><span class="trend-legend__dot" style="background:#FF383C;"></span>Low</span><span><span class="trend-legend__dot" style="background:#34C759;"></span>In range</span><span><span class="trend-legend__dot" style="background:#FF8D28;"></span>High</span></div>`,
        `<b>${pctTxt((out.all.inRange / out.all.n) * 100)}</b> of meals end in range 3 hours later` + (out.all.low ? `, ${pctTxt((out.all.low / out.all.n) * 100)} end low.` : out.all.high ? `, ${pctTxt((out.all.high / out.all.n) * 100)} end high.` : ".")));
    }

    // 3. Foods to watch
    const foods = foodImpact(entries, readings, { minMeals: 2, skip });
    if (foods.rows.length) {
      const li = r => `<li><span class="ins-li__name">${escapeHtml(r.name)}</span><span class="ins-li__val">+${fmtGlu(r.avgRise)} ${gluUnit()}</span><span class="rtrend__n">${r.n} meals, peak ${fmtGluU(r.avgPeak)}${r.lowPct ? `, low after ${pctTxt(r.lowPct)}` : ""}</span></li>`;
      cards.push(insCard("Foods to watch", "Average rise (highest reading in the 3 hours minus the starting reading) for foods that made up most of a meal's carbs. Needs at least 2 such meals.",
        `<ol class="ins-list">${foods.biggestRise.map(li).join("")}</ol>` + (foods.mostLows.length ? `<p class="trend-caption trend-caption--tight"><b>Lows afterwards:</b> ${foods.mostLows.map(r => `${escapeHtml(r.name)} (${pctTxt(r.lowPct)} of ${r.n})`).join(", ")}.</p>` : ""),
        foods.biggestRise.length ? `<b>${escapeHtml(foods.biggestRise[0].name)}</b> raises glucose the most: +${fmtGluU(foods.biggestRise[0].avgRise)} on average.` : ""));
    }

    // 4. Correction effectiveness
    const isf = isfToMgdl(state.settings.isf, state.settings.units);
    const cor = correctionEffectiveness(entries, readings, { isfMgdl: isf, skip });
    if (cor.n) {
      const eff = cor.medianPerUnit;
      cards.push(insCard("How well corrections work", "Corrections given on their own, with no food or other insulin within the following 4 hours: how far glucose fell per unit by 3 hours later.",
        `<div class="ins-big"><span class="ins-big__num">${fmtGlu(eff)}</span><span class="ins-big__unit">${gluUnit()} per unit (median of ${cor.n})</span></div>
         <p class="trend-caption trend-caption--tight">Your correction factor is set to ${fmtGlu(isf)} ${gluUnit()} per unit${isf && eff != null ? `, so corrections have been ${eff > isf * 1.15 ? "stronger than set" : eff < isf * 0.85 ? "weaker than set" : "close to what's set"}${eff > isf * 1.15 || eff < isf * 0.85 ? ` (${Math.round((eff / isf) * 100)}% of it)` : ""}` : ""}.</p>
         <ul class="ins-list ins-list--plain">${cor.events.slice(0, 5).map(ev => `<li><span class="ins-li__name">${new Date(ev.ts).toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${round1(ev.units)} u</span><span class="ins-li__val">${fmtGlu(ev.start)} → ${fmtGluU(ev.end)}</span></li>`).join("")}</ul>`,
        eff == null || !isf ? "" : eff > isf * 1.15 ? "Corrections have worked <b>stronger</b> than your correction factor expects." : eff < isf * 0.85 ? "Corrections have worked <b>weaker</b> than your correction factor expects." : "Corrections have worked <b>as expected</b> from your correction factor."));
    }

    // 5. Stacking
    const stk = iobStacking(entries, readings, { skip });
    if (stk.stacked.n && stk.clean.n) {
      const col = (t, s) => `<div class="ins-col"><div class="ins-col__title">${t}</div><div class="ins-col__num">${fmtGlu(s.avgEnd)}<span class="ins-col__unit"> ${gluUnit()}</span></div><div class="rtrend__n">avg at 3 h, ${s.n} meals</div><div class="rtrend__n">${pctTxt(s.lowPct)} dipped low, ${pctTxt(s.highPct)} high</div></div>`;
      cards.push(insCard("Meals taken with insulin still active", `Meals eaten within ${stk.windowHours} hours of an earlier dose, compared with meals taken with no recent insulin.`,
        `<div class="ins-cols">${col("Insulin still active", stk.stacked)}${col("No recent insulin", stk.clean)}</div><p class="trend-caption trend-caption--tight">Stacked meals had on average ${round1(stk.stacked.avgPriorUnits)} u from earlier doses still working.</p>`,
        (() => { const d = (stk.stacked.avgEnd ?? NaN) - (stk.clean.avgEnd ?? NaN); if (!Number.isFinite(d)) return ""; return Math.abs(d) < 10 ? "3 hours later glucose ends up about the same either way." : `With insulin still active, glucose ends <b>${fmtGluU(Math.abs(d))} ${d < 0 ? "lower" : "higher"}</b> 3 hours later.`; })()));
    }

    // 6. Overnight
    const ov = overnightStats(entries, readings);
    if (ov.n) {
      const sign = v => signedChange(v, fmtGlu);   // never "−0" (2.61.2)
      cards.push(insCard("Overnight (00:00–06:00)", "Quiet nights only: no food or mealtime insulin in the 3 hours before midnight or during the night.",
        `<div class="ins-cols"><div class="ins-col"><div class="ins-col__title">Average drift</div><div class="ins-col__num">${sign(ov.avgDrift)}</div><div class="rtrend__n">${gluUnit()} by 06:00, ${ov.n} nights</div></div><div class="ins-col"><div class="ins-col__title">Nights with a low</div><div class="ins-col__num">${ov.lowNights}</div><div class="rtrend__n">of ${ov.n}</div></div></div>` +
        (ov.byBasal.length > 1 ? `<ul class="ins-list ins-list--plain">${ov.byBasal.map(b => `<li><span class="ins-li__name">Basal ${round1(b.dose)} u</span><span class="ins-li__val">${sign(b.avgDrift)} ${gluUnit()}</span><span class="rtrend__n">${b.n} nights${b.lows ? `, ${b.lows} with a low` : ""}</span></li>`).join("")}</ul>` : `<p class="trend-caption trend-caption--tight">Log basal doses in more than one amount to compare how the night went for each.</p>`),
        (Math.abs(ov.avgDrift || 0) < 10 ? "On quiet nights glucose <b>stays steady</b>" : `On quiet nights glucose <b>${ov.avgDrift < 0 ? "falls" : "rises"} ${fmtGluU(Math.abs(ov.avgDrift))}</b> by 06:00`) + (ov.lowNights ? `, and ${ov.lowNights} of ${ov.n} nights went low.` : ", with no lows.")));
    }

    // 7. Weekday vs weekend, and activity
    const wk = weekdayWeekend(entries, readings, state.settings, { bracketOf: sportAfterIndex(state.history, state.settings).bracketOf });
    if (wk.weekday.days && wk.weekend.days) {
      const col = (t, s) => `<div class="ins-col"><div class="ins-col__title">${t}</div><div class="ins-col__num">${s.carbsPerDay == null ? "—" : Math.round(s.carbsPerDay)} g</div><div class="rtrend__n">carbs a day, ${s.days} day${s.days === 1 ? "" : "s"}</div><div class="rtrend__n">${s.insulinPerDay == null ? "—" : round1(s.insulinPerDay)} u a day, ${s.mealsPerDay == null ? "—" : round1(s.mealsPerDay)} meals</div><div class="rtrend__n">${s.avgRatio ? "avg ratio " + ratioText(round1(s.avgRatio)) : ""}</div><div class="rtrend__n">${s.n3h ? "3 h after: avg " + fmtGluU(s.avg3h) + ", " + pctTxt(s.lowPct) + " low, " + pctTxt(s.highPct) + " high" : "no glucose data"}</div></div>`;
      const wd = wk.weekday.carbsPerDay, we = wk.weekend.carbsPerDay;
      cards.push(insCard("Weekdays vs weekends", "", `<div class="ins-cols">${col("Weekdays", wk.weekday)}${col("Weekends", wk.weekend)}</div>`,
        wd == null || we == null ? "" : Math.abs(we - wd) < 10 ? `You eat about the same carbs on weekdays and weekends, <b>${Math.round(wd)} g</b> a day.` : `You eat <b>${Math.round(Math.abs(we - wd))} g ${we > wd ? "more" : "less"}</b> carbs a day at weekends.`));
    }
    if (wk.activity.length && wk.everyday.n) {
      const ar = r => `<li><span class="ins-li__name">${escapeHtml(r.label)}</span><span class="ins-li__val">${ratioText(round1(r.avgRatio))}</span><span class="rtrend__n">${r.n} meals${r.found ? ` (${r.found} followed by a workout)` : ""}${r.n3h ? `, 3 h after avg ${fmtGluU(r.avg3h)}, ${pctTxt(r.lowPct)} low` : ""}</span></li>`;
      cards.push(insCard("Activity ratios vs everyday", "How meals logged with an activity ratio, or followed by a workout, compare with ones at your everyday time-of-day ratios.",
        `<ul class="ins-list ins-list--plain"><li><span class="ins-li__name">Everyday</span><span class="ins-li__val">${ratioText(round1(wk.everyday.avgRatio))}</span><span class="rtrend__n">${wk.everyday.n} meals${wk.everyday.n3h ? `, 3 h after avg ${fmtGluU(wk.everyday.avg3h)}, ${pctTxt(wk.everyday.lowPct)} low` : ""}</span></li>${wk.activity.map(ar).join("")}</ul>`,
        `${escapeHtml(wk.activity[0].label)} meals average <b>${ratioText(round1(wk.activity[0].avgRatio))}</b>, everyday meals ${ratioText(round1(wk.everyday.avgRatio))}.`));
    }

    // 8. Logged physical activity (2.48.0): what glucose did during and after each kind of activity
    const since = Date.now() - (lastInsights.days || 14) * 86400000;
    const acts = activityImpact(state.history.filter(e => isActivityEntry(e) && e.ts >= since), readings);
    if (acts.length) {
      const sign = v => signedChange(v, fmtGlu);   // never "−0" (2.61.2)
      const row = a => {
        const ints = a.byIntensity.length > 1 ? `<span class="rtrend__n">${a.byIntensity.map(b => `${escapeHtml(intensityLabel(b.intensity))} ${sign(b.avgChange)} (${b.n})`).join(", ")}</span>` : "";
        return `<li><span class="ins-li__name">${escapeHtml(a.label)}</span><span class="ins-li__val">${sign(a.avgChange)} ${gluUnit()}</span><span class="rtrend__n">${a.n} time${a.n === 1 ? "" : "s"}, about ${escapeHtml(formatMinutes(a.avgMinutes))}, started at ${fmtGluU(a.avgStart)}</span><span class="rtrend__n">lowest in the ${ACTIVITY_AFTER_HOURS} h after: ${fmtGluU(a.avgLowest)} on average${a.lows ? `, ${a.lows} went below ${fmtGluU(70)}` : ""}</span>${ints}</li>`;
      };
      cards.push(insCard("Activity and glucose", `The change from the start to the end of each logged activity, and the lowest reading up to ${ACTIVITY_AFTER_HOURS} hours after.`,
        `<ul class="ins-list ins-list--plain">${acts.map(row).join("")}</ul>`,
        (() => { const a = acts.reduce((x, y) => ((y.avgChange ?? 0) < (x.avgChange ?? 0) ? y : x)); return a.avgChange < 0 ? `<b>${escapeHtml(a.label)}</b> lowers glucose the most: ${sign(a.avgChange)} ${gluUnit()} on average.` : `Glucose changes ${sign(a.avgChange)} ${gluUnit()} on average during ${escapeHtml(a.label.toLowerCase())}.`; })()));
    }

    // 9. Activity summary and breakfast comparison (2.50.0)
    const days = lastInsights.days || 14;
    const summ = activitySummary(state.history, readings, { days });
    if (summ.sessions) {
      const dayCol = (t, s) => `<div class="ins-col"><div class="ins-col__title">${t}</div><div class="ins-col__num">${pctTxt(s.tir)}</div><div class="rtrend__n">in range, ${s.days} day${s.days === 1 ? "" : "s"}</div><div class="rtrend__n">${s.readings ? `${pctTxt(s.lowPct)} low, avg ${fmtGluU(s.avg)}` : "not enough readings"}</div><div class="rtrend__n">${s.nights ? `night after: ${s.lowNights} of ${s.nights} went low, lowest avg ${fmtGluU(s.avgNightLowest)}` : "no nights with readings yet"}</div></div>`;
      const types = summ.byType.map(t => `<li><span class="ins-li__name">${escapeHtml(t.label)}</span><span class="ins-li__val">${escapeHtml(formatMinutes(t.minutes))}</span><span class="rtrend__n">${t.n} time${t.n === 1 ? "" : "s"}</span></li>`).join("");
      cards.push(insCard("Activity summary", `Logged activity in the last ${days} days, and glucose on days with activity compared with days without.`,
        `<div class="ins-cols"><div class="ins-col"><div class="ins-col__title">A week</div><div class="ins-col__num">${Math.round(summ.minutesPerWeek)}<span class="ins-col__unit"> min</span></div><div class="rtrend__n">${summ.sessions} session${summ.sessions === 1 ? "" : "s"}, ${escapeHtml(formatMinutes(summ.totalMinutes))} in all</div></div><div class="ins-col"><div class="ins-col__title">Active days</div><div class="ins-col__num">${summ.activeDays}<span class="ins-col__unit"> of ${summ.days}</span></div><div class="rtrend__n">typical session ${escapeHtml(formatMinutes(summ.medianMinutes || 0))}</div></div></div>` +
        `<ul class="ins-list ins-list--plain">${types}</ul>` +
        (summ.restDayStats.days ? `<div class="ins-cols">${dayCol("Active days", summ.activeDayStats)}${dayCol("Rest days", summ.restDayStats)}</div>` : "") +
        `<p class="trend-caption trend-caption--tight">Exercise can lower glucose into the night, so the night after each day is shown too (00:00–06:00).</p>`,
        `<b>${Math.round(summ.minutesPerWeek)} min</b> of activity a week, on ${summ.activeDays} of ${summ.days} days.`));
    }
    const actsInPeriod = state.history.filter(e => isActivityEntry(e) && e.ts >= since);
    if (actsInPeriod.length) {
      const bf = breakfastByActivity(entries.concat(actsInPeriod), readings);
      if (bf.active.n || bf.quiet.n) {
        const col = (t, s) => s.n ? `<div class="ins-col"><div class="ins-col__title">${t}</div><div class="ins-col__num">${fmtGlu(s.avg3h)}<span class="ins-col__unit"> ${gluUnit()}</span></div><div class="rtrend__n">avg 3 h after, ${s.n} breakfast${s.n === 1 ? "" : "s"}</div><div class="rtrend__n">rise ${s.avgRise == null ? "—" : (s.avgRise >= 0 ? "+" : "−") + fmtGluU(Math.abs(s.avgRise))}, lowest ${fmtGluU(s.avgLowest)}</div><div class="rtrend__n">${s.lows} went below ${fmtGluU(70)}</div><div class="rtrend__n">${s.avgRatio ? `ratio ${ratioText(round1(s.avgRatio))}${s.ratioLabels.length ? " (" + s.ratioLabels.map(escapeHtml).join(", ") + ")" : ""}, ` : ""}${Math.round(s.avgCarbs || 0)} g carbs, ${round1(s.avgDose || 0)} u</div></div>`
          : `<div class="ins-col"><div class="ins-col__title">${t}</div><div class="ins-col__num">—</div><div class="rtrend__n">none in this period yet</div></div>`;
        cards.push(insCard("Breakfast: active vs quiet mornings", `Breakfast is the first meal with insulin from ${String(bf.fromHour).padStart(2, "0")}:00 to ${bf.toHour}:00. Active means a logged activity from ${NEAR_BEFORE_HOURS}\u00a0h before to ${NEAR_AFTER_HOURS}\u00a0h after it.`,
          `<div class="ins-cols">${col("Active mornings", bf.active)}${col("Quiet mornings", bf.quiet)}</div>` +
          `<p class="trend-caption trend-caption--tight">${bf.active.n && bf.quiet.n ? (bf.active.n < 3 || bf.quiet.n < 3 ? "Too few breakfasts on one side to read much into yet. " : "") + "If quiet mornings run clearly higher than active ones at the same ratio, that is worth talking through with your care team." : "Needs breakfasts on both kinds of morning to compare."}</p>`,
          bf.active.n && bf.quiet.n ? `3 hours after breakfast: <b>${fmtGluU(bf.active.avg3h)}</b> on active mornings, ${fmtGluU(bf.quiet.avg3h)} on quiet ones.` : `${bf.active.n ? "Only active" : "Only quiet"} mornings so far.`));
      }
    }

    const filterNote = [guessFilterNote(), activityFilterNote()].filter(Boolean).join(" ");
    if (filterNote && cards.length) cards.unshift(`<p class="trend-caption">Meal cards: ${escapeHtml(filterNote)} Change this with the meal choice at the top.</p>`);
    box.innerHTML = `<h3 class="ins-heading">Glucose insights</h3>` + (cards.length ? cards.join("") + `<p class="trend-caption">These describe what happened after past meals and doses. They are patterns to talk through with your care team, not dosing instructions.</p>` : `<p class="trend-caption">Not enough overlap between logged meals and glucose readings in this period yet. Insights need readings around each meal (the Nightscout history that Insulin Buddy stores).</p>`);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-insgroup]");
    if (!b) return;
    insightsCurveGroup = b.dataset.insgroup;
    drawInsights();
  });

  // Redraw the Trends charts only when the panel's WIDTH changes (2.73.2). Height-only resizes (a keyboard, an address bar,
  // the iPad dock) used to redraw everything, and a hidden panel was redrawn too. A resize reuses the glucose readings
  // already loaded for the insight cards instead of fetching them again.
  let trendResizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(trendResizeTimer);
    trendResizeTimer = setTimeout(() => {
      const w = historyTrendsPanel.hidden ? 0 : historyTrendsPanel.clientWidth;
      if (!w || String(w) === historyTrendsPanel.dataset.drawnW) return;
      renderTrends(trendsRange, { keepInsights: true });
    }, 150);
  }, { passive: true });

  historyGroups.addEventListener("click", e => {
    if (mergeSel) {   // picking meals to merge: a tap picks or drops a meal and does nothing else
      const row = e.target.closest(".history-entry--meal");
      if (row) {
        const id = row.dataset.id;
        if (mergeSel.has(id)) mergeSel.delete(id); else mergeSel.add(id);
        row.classList.toggle("is-selected", mergeSel.has(id));
        row.setAttribute("aria-pressed", String(mergeSel.has(id)));
        updateMergeBar();
      }
      return;
    }
    if (e.target.closest("[data-merge-start]")) { startMergeSelect(); return; }
    const badgeBtn = e.target.closest("[data-nsbadge]");
    if (badgeBtn) {
      const entry = state.history.find(h => h.id === badgeBtn.dataset.nsbadge);
      if (entry) onNsBadgeClick(entry);
      return;
    }
    const delBtn = e.target.closest("[data-del]");
    if (delBtn) {
      const idx = state.history.findIndex(h => h.id === delBtn.dataset.del);
      const [removed] = state.history.splice(idx, 1);
      saveState();
      mergeSources(removed).forEach(queueNsDelete);   // a merged meal: Nightscout holds the meals it was made from
      renderHistory();
      renderActivePanel();
      renderRecentMeals();
      showUndoToast(isBasalEntry(removed) ? "Basal dose deleted" : isActivityEntry(removed) ? "Activity deleted" : "Meal deleted", () => {
        state.history.splice(idx, 0, removed);
        saveState();
        mergeSources(removed).forEach(undoNsDelete);
        renderHistory();
        renderActivePanel();
        renderRecentMeals();
      });
      return;
    }
    const useBtn = e.target.closest("[data-use]");
    if (useBtn) {
      const entry = state.history.find(h => h.id === useBtn.dataset.use);
      if (entry) useMealAgain(entry);
      return;
    }
    const swapBtn = e.target.closest("[data-swap]");
    if (swapBtn) {
      const entry = state.history.find(h => h.id === swapBtn.dataset.swap);
      if (entry) openSwapSheet(entry);
      return;
    }
    const editBtn = e.target.closest("[data-edit]");
    if (editBtn) {
      const entry = state.history.find(h => h.id === editBtn.dataset.edit);
      if (entry) (isBasalEntry(entry) ? openBasalSheet : isActivityEntry(entry) ? openActivitySheet : openEditMealSheet)(entry);
      return;
    }
    const row = e.target.closest(".history-entry");
    if (!row) return;
    const detail = row.querySelector(".history-entry__detail");
    const summary = row.querySelector(".history-entry__foods");
    detail.hidden = !detail.hidden;
    summary.hidden = !detail.hidden;
    row.classList.toggle("is-expanded", !detail.hidden);   // 2.65.1: an opened meal moves its totals to the top right
    if (!detail.hidden && row.classList.contains("history-entry--activity")) {
      const entry = state.history.find(h => h.id === row.dataset.id);
      if (entry) fillActivityGlucose(row, entry);
    }
  });

  // ---- Merging meals (2.83.0): "Select" on a day, pick meals, Merge. The logic is in js/merge-meals.js ----
  function startMergeSelect() {
    mergeSel = new Set();
    hsCloseOthers(null);
    renderHistory({ skipTrends: true });
    updateMergeBar();
  }
  function endMergeSelect() {
    if (!mergeSel) return;
    mergeSel = null;
    updateMergeBar();
    renderHistory({ skipTrends: true });
  }
  function updateMergeBar() {
    const bar = el("merge-bar");
    if (!bar) return;
    bar.hidden = !mergeSel;
    if (!mergeSel) return;
    const n = mergeSel.size;
    el("merge-count").textContent = n === 0 ? "Pick the meals to merge" : `${n} meal${n === 1 ? "" : "s"} picked`;
    el("merge-go").disabled = n < 2;
  }
  bind("merge-cancel", "click", () => endMergeSelect());
  bind("merge-go", "click", async () => {
    if (!mergeSel) return;
    const picked = state.history.filter(h => mergeSel.has(h.id)).sort((a, b) => a.ts - b.ts);
    const why = mergeBlockReason(picked);
    if (why) { await dialogs.alert(why, { title: "Can't merge these" }); return; }
    const merged = mergeMeals(picked, { id: makeId("h") });
    const first = picked[0], last = picked[picked.length - 1];
    const sameDay = dateKey(first.ts) === dateKey(last.ts);
    const when = t => sameDay ? formatTime(t) : `${formatDateHeader(t)} ${formatTime(t)}`;
    const units = Math.round(((merged.mealDose || 0) + (merged.correctionDose || 0)) * 100) / 100;
    const label = (MEAL_TYPES[merged.mealType] || MEAL_TYPES.snack).label;
    const msg = `${picked.length} meals (${when(first.ts)} to ${when(last.ts)}) become one ${label.toLowerCase()} at ${when(merged.ts)}: ${merged.totalCarbs} g carbs and ${merged.noInsulin ? "no insulin" : `${units} u`}.\n\n` +
      `The insulin is the doses you took, added up; nothing is recalculated. Active insulin still counts each dose from when you took it.` +
      (nightscoutConfigured() ? `\n\nNightscout keeps its separate entries at their real times.` : "");
    if (!(await dialogs.confirm(msg, { title: `Merge ${picked.length} meals?`, confirmText: "Merge" }))) return;
    if (!mergeSel) return;   // cancelled while the question was open
    const ids = new Set(picked.map(p => p.id));
    for (let i = state.history.length - 1; i >= 0; i--) if (ids.has(state.history[i].id)) state.history.splice(i, 1);
    state.history.push(merged);
    state.history.sort((a, b) => b.ts - a.ts);
    mergeSel = null;
    saveState();
    updateMergeBar();
    renderHistory(); renderActivePanel(); renderRecentMeals();
    showUndoToast(`${picked.length} meals merged`, () => {
      const i = state.history.findIndex(h => h.id === merged.id);
      if (i >= 0) state.history.splice(i, 1);
      state.history.push(...picked);
      state.history.sort((a, b) => b.ts - a.ts);
      saveState();
      renderHistory(); renderActivePanel(); renderRecentMeals();
    });
  });

  // Recently logged meals: one-tap re-add for the repeats that make up most real usage
  // (the same handful of breakfasts/snacks over and over) -- reuses useMealAgain below,
  // the same path History's own "repeat this meal" button already takes.
  function renderRecentMeals() {
    const meals = state.settings.showRecentMeals === false ? [] : recentDistinctMeals(state.history, 6);
    el("recent-meals-header").hidden = meals.length === 0;
    el("recent-meals-row").hidden = meals.length === 0;
    el("recent-meals-row").innerHTML = meals.map(entry => `
      <button class="recent-meal-chip" data-id="${escapeAttr(entry.id)}" type="button">
        <span class="recent-meal-chip__name">${escapeHtml(mealLabel(entry))}</span>
        <span class="recent-meal-chip__meta">${round1(entry.totalCarbs)}g carbs</span>
      </button>
    `).join("");
  }
  bind("recent-meals-row", "click", e => {
    const chip = e.target.closest(".recent-meal-chip");
    if (!chip) return;
    const entry = state.history.find(h => h.id === chip.dataset.id);
    if (entry) useMealAgain(entry);
  });

  function useMealAgain(entry) {
    if (isNonMealEntry(entry)) return;   // a basal dose or an activity isn't a meal; nothing to put back in the calculator
    // Not a question: do it, and offer Undo (the previous calculator contents come straight back).
    const hadWork = !draftIsEmpty();
    const previous = hadWork ? snapshotDraft() : null;
    draft = {
      items: entry.items.map(i => ({
        refType: i.refType, refId: i.refId, name: i.name, grams: i.grams,
        quantity: i.quantity ?? null, unitLabel: i.unitLabel ?? null, gramsPerUnit: i.gramsPerUnit ?? null,
        carbsPer100g: i.carbsPer100g, kcalPer100g: i.kcalPer100g, gi: i.gi ?? null, carbs: i.carbs, kcal: i.kcal
      })),
      correctionOn: false, correctionManual: false, noInsulinOn: false, eatingOutOn: false, glucose: "", glucoseUnit: null, manualRatioId: null
    };
    searchInput.value = ""; searchClearBtn.hidden = true; gramsInput.value = ""; gramsInput.disabled = false;
    glucoseInput.value = ""; glucoseEnteredAt = 0; correctionToggle.classList.remove("is-active"); correctionRow.hidden = true;
    // These two weren't being reset here before (a pre-existing gap, not new): switching to a
    // past meal while Treating a Low was active left its pill looking on even though the fresh
    // draft had already turned it off underneath.
    el("cc-no-insulin-toggle").classList.remove("is-active"); el("cc-no-insulin-note").hidden = true; el("quick-carb-row").hidden = true;
    el("cc-eating-out-toggle").classList.remove("is-active"); el("cc-eating-out-note").hidden = true;
    el("cc-eating-out-row").hidden = true; el("cc-eating-out-dose").value = ""; el("cc-eating-out-kcal").value = ""; el("cc-food-section").hidden = false;
    setExtraMode(false);   // an extra is decided fresh each time, never copied from the old meal
    ratioPicker.hidden = true; selectedPickId = null; modeOpen = false;
    renderFoodPickList(); renderMealItems(); recompute();
    showView("calculator");
    if (previous) showUndoToast("Calculator replaced", () => { resetDraft(); restoreDraftSnapshot(previous); });
  }

  function toDatetimeLocalValue(ts) {
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // Doses read the same way everywhere, with one decimal like the dose card: "1.0 units", "1.5 units" (2.60.1: a correction said "1 units").
  const unitsText = u => `${round1(Number(u) || 0).toFixed(1)} units`;
  function openEditMealSheet(entry) {
    let items = entry.items.map(i => ({ ...i }));
    let mealType = entry.mealType;
    let glucose = entry.glucose;
    const allRatios = [
      ...state.settings.timeRatios.map(r => ({ ...r, kind: "time" })),
      ...state.settings.activityRatios.map(r => ({ ...r, kind: "activity" }))
    ];
    const matchedRatio = allRatios.find(r => r.name === entry.ratioLabel);
    let selectedRatioValue = entry.ratioValue;
    let selectedRatioLabel = entry.ratioLabel;
    // What the entry IS: a meal that was injected for, a correction on its own, or carbs taken to treat a low (no insulin).
    // The person can change it after the fact (a "meal" that was really a treated low, say) without deleting and re-entering.
    // An Eating Out entry is insulin taken for food whose carbs were never counted: it keeps its own kind, so editing it
    // never runs the "needs at least one item" check or recalculates the dose from its 0 g of carbs.
    const wasEatOut = !!entry.carbsUnknown;
    let kind = entry.noInsulin ? "low" : entry.mealType === "correction" ? "correction" : wasEatOut ? "eatout" : "meal";
    const emSport = sportAfterIndex(state.history, state.settings);   // 2.110.0
    let lastMealType = entry.mealType === "correction" ? "snack" : entry.mealType;
    const entryTotalDose = Math.max(0, (Number(entry.mealDose) || 0) + (Number(entry.correctionDose) || 0));

    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet em-sheet">
        <div class="sheet-head">
          <h2 id="em-title">Edit meal</h2>
          <button class="sheet-close" id="em-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="em-summary" id="em-summary">
          <div class="em-sum__fig em-sum__fig--dose"><span class="em-sum__icon tint--blue" aria-hidden="true">${iconSvg("drop")}</span><span class="em-sum__num" id="em-sum-dose">–</span><span class="em-sum__lbl" id="em-sum-dose-lbl">insulin</span></div>
          <div class="em-sum__fig em-sum__fig--carbs"><span class="em-sum__icon tint--green" aria-hidden="true">${iconSvg("grain")}</span><span class="em-sum__num" id="em-sum-carbs">–</span><span class="em-sum__lbl" id="em-sum-carbs-lbl">carbs</span></div>
          <p class="em-sum__line" id="em-preview" aria-live="polite"></p>
        </div>
        <div class="segmented em-kind" id="em-kind" role="group" aria-label="What this entry is">
          <button type="button" class="segmented__btn" data-kind="meal">Meal dose</button>
          <button type="button" class="segmented__btn" data-kind="correction">Correction</button>
          <button type="button" class="segmented__btn" data-kind="low">Treated low</button>
          ${wasEatOut ? `<button type="button" class="segmented__btn" data-kind="eatout">Eating out</button>` : ""}
        </div>
        <p class="em-hint" id="em-kind-hint"></p>

        <section class="em-group" id="em-meal-part" aria-label="Meal">
          <div class="em-meals" id="em-meal-types" role="radiogroup" aria-label="Meal type">
            ${Object.entries(MEAL_TYPES).map(([key, m]) => `
              <button class="em-meal" data-meal="${escapeAttr(key)}" type="button" role="radio" aria-checked="${key === mealType}" style="--mc:${m.color}">
                <span class="em-meal__icon" aria-hidden="true">${m.icon}</span><span class="em-meal__name">${m.label}</span>
              </button>`).join("")}
          </div>
          <div class="em-card" id="em-ratio-card">
            <label class="em-row" for="em-ratio">
              <span class="em-row__icon tint--orange" aria-hidden="true">${iconSvg("ratio")}</span>
              <span class="em-row__label" id="em-ratio-label">Ratio</span>
              <select id="em-ratio" class="em-row__value">
                ${!matchedRatio ? `<option value="__original__" selected>Original: ${escapeHtml(entry.ratioLabel || "—")} (${ratioText(entry.ratioValue)})</option>` : ""}
                ${allRatios.map(r => `<option value="${escapeAttr(r.id)}" ${matchedRatio && matchedRatio.id === r.id ? "selected" : ""}>${escapeHtml(r.name)} (${ratioText(r.ratio)})</option>`).join("")}
              </select>
              <span class="em-row__chev" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M8 10l4 4 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
            </label>
          </div>
          <div id="em-items-part">
            <div class="em-group__head"><h3>Foods</h3><span id="em-items-count"></span></div>
            <div id="em-items" class="em-card em-items"></div>
          </div>
          <div class="em-card">
            <label class="em-row em-toggle" id="em-guess-row">
              <span class="em-row__icon tint--yellow" aria-hidden="true">${iconSvg("sparkle")}</span>
              <span class="em-row__text"><span class="em-row__label">Not sure of the carbs</span><span class="em-row__sub">A best guess: left out of ratio and glucose stats</span></span>
              <span class="switch"><input type="checkbox" id="em-guess"${entry.carbsEstimated === true ? " checked" : ""}><span class="switch__track"></span></span>
            </label>
            <label class="em-row em-toggle" id="em-sport-row">
              <span class="em-row__icon tint--teal" aria-hidden="true">${iconSvg("stopwatch")}</span>
              <span class="em-row__text"><span class="em-row__label">Sport after this meal</span><span class="em-row__sub">${emSport.sportName ? `Counts with ${escapeHtml(emSport.sportName)} in Trends. ` : ""}${emSport.workoutAfter(entry) ? "A logged workout followed it" : "Ticks itself when a workout follows"}</span></span>
              <span class="switch"><input type="checkbox" id="em-sport"${emSport.is(entry) ? " checked" : ""}><span class="switch__track"></span></span>
            </label>
          </div>
        </section>

        <section class="em-group" id="em-dose-group" aria-label="Insulin and glucose">
          <div class="em-group__head"><h3>Insulin and glucose</h3></div>
          <div class="fd-nums em-nums">
            <label class="fd-num em-num em-num--dose" id="em-eatout-field" hidden><span class="fd-num__label">Insulin taken</span><span class="fd-num__row"><input type="text" id="em-eatout-dose" inputmode="decimal" autocomplete="off" data-noclear value="${round1(Number(entry.mealDose) || 0)}"><span class="fd-num__unit">u</span></span></label>
            <label class="fd-num em-num" id="em-eatout-kcal-field" hidden><span class="fd-num__label">Calories</span><span class="fd-num__row"><input type="text" id="em-eatout-kcal" inputmode="numeric" autocomplete="off" data-noclear placeholder="auto" value="${Number(entry.knownKcal) > 0 ? Math.round(Number(entry.knownKcal)) : ""}"><span class="fd-num__unit">kcal</span></span></label>
            <label class="fd-num em-num em-num--dose" id="em-corr-field" hidden><span class="fd-num__label">Correction</span><span class="fd-num__row"><input type="number" id="em-corr-dose" min="0" step="0.5" inputmode="decimal" data-noclear value="${round1(entry.mealType === "correction" ? (Number(entry.correctionDose) || 0) : entryTotalDose)}"><span class="fd-num__unit">u</span></span></label>
            <label class="fd-num em-num" id="em-extra-field"><span class="fd-num__label">Adjusted by hand</span><span class="fd-num__row"><input type="text" id="em-extra-dose" inputmode="text" autocomplete="off" spellcheck="false" data-noclear placeholder="0" value="${cleanExtraUnits(entry.extraDose) !== 0 ? escapeAttr(cleanExtraUnits(entry.extraDose)) : ""}"><span class="fd-num__unit">u</span></span></label>
            ${entry.glucose != null ? `<label class="fd-num em-num em-num--glu" id="em-glucose-field"><span class="fd-num__label">Glucose then</span><span class="fd-num__row"><input type="number" id="em-glucose" value="${entry.glucose}" step="0.1" inputmode="decimal" data-noclear><span class="fd-num__unit">${unitLabel()}</span></span></label>` : ""}
          </div>
          <p class="em-group__foot" id="em-eatout-note" hidden>Leave Calories empty to estimate them from the insulin.</p>
          <p class="em-group__foot" id="em-extra-note">Adjusted by hand adds units to the ratio dose; a minus takes them off.</p>
        </section>

        <section class="em-group" aria-label="When">
          <div class="em-card">
            <label class="em-row" for="em-logged-time">
              <span class="em-row__icon tint--indigo" aria-hidden="true">${iconSvg("clock")}</span>
              <span class="em-row__label">Logged</span>
              <input type="datetime-local" id="em-logged-time" class="em-row__value" value="${toDatetimeLocalValue(entry.ts)}">
            </label>
          </div>
          <p class="em-group__foot">Changing the time updates Active insulin, carbs and Trends to match.</p>
        </section>
        <div class="sheet-actions">
          <button class="btn btn--secondary" id="em-cancel" type="button">Cancel</button>
          <button class="btn btn--primary" id="em-save" type="button">Save</button>
        </div>
      </div>
    `;
    openSheet(backdrop);

    // 2.122.0: each food as a list row (icon, name, its carbs, the amount in a box), as in the Library and Calculator.
    function itemSub(it) {
      const c = round1(Number(it.carbs) || 0), k = Math.round(Number(it.kcal) || 0);
      return `${c} g carbs` + (k > 0 ? `, ${k} kcal` : "");
    }
    function itemTile(it) {
      const src = it.refType === "recipe" ? state.recipes.find(r => r.id === it.refId) : it.refType === "food" ? state.library.find(f => f.id === it.refId) : null;
      return foodTileHtml(it.name, (src && src.category) || "other", it.refType === "recipe", "em-item__tile", src ? src.icon : null);
    }
    function renderItems() {
      const box = backdrop.querySelector("#em-items");
      box.innerHTML = items.length ? items.map((it, idx) => {
        const isUnit = it.quantity != null && it.unitLabel;
        const val = isUnit ? formatQty(it.quantity) : it.grams;
        const suffix = isUnit ? escapeHtml(it.unitLabel) + (it.quantity > 1 ? "s" : "") : "g";
        return `
        <div class="em-item">
          ${itemTile(it)}
          <span class="em-item__main"><span class="em-item__name">${escapeHtml(it.name)}</span><span class="em-item__sub">${itemSub(it)}</span></span>
          <label class="em-item__amt"><input type="number" min="0" step="${isUnit ? "0.5" : "1"}" value="${val}" data-idx="${idx}" class="em-grams-input" data-noclear aria-label="Amount of ${escapeAttr(it.name)}"><span class="em-item__unit">${suffix}</span></label>
          <button type="button" data-idx="${idx}" class="em-remove" aria-label="Remove ${escapeAttr(it.name)}">
            <svg viewBox="0 0 24 24" fill="none"><path d="M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
          </button>
        </div>`;
      }).join("") : `<p class="em-items__empty">No foods on this entry</p>`;
      const n = backdrop.querySelector("#em-items-count");
      n.textContent = items.length ? `${items.length} ${items.length === 1 ? "food" : "foods"}` : "";
      updatePreview();
    }

    // ONE calculation for both the preview and the save, so the preview can never promise a dose that saving then
    // stores differently. (It used to cap the number it showed but save the uncapped parts: preview 15.0u, stored
    // 19.5u -- and re-saving an already-capped meal would have quietly put the 19.5u back.)
    // Eating Out: the units typed here, through the same dose plan (no ratio, so the typed meal units are used as they are).
    function eatOutUnits() { const v = parseDecimalInput(backdrop.querySelector("#em-eatout-dose").value); return isNaN(v) ? NaN : v; }
    function eatOutParts() {
      const glucoseEl = backdrop.querySelector("#em-glucose");
      const plan = planEditDose({ entry: { ...entry, noInsulin: false, extraDose: 0, mealDose: Math.max(0, eatOutUnits() || 0) }, totalCarbs: 0, ratio: 0, glucoseText: glucoseEl ? glucoseEl.value : null, settings: state.settings, extraUnits: 0 });
      return { meal: plan.mealDose, correction: plan.correctionDose, total: plan.finalDose, requested: plan.requested, capped: plan.capped, overMax: plan.overMax };
    }
    // Extra insulin (2.67.0): only on a meal dose; the box is read like every dose box ("0,5" is 0.5).
    const extraText = () => backdrop.querySelector("#em-extra-dose").value.trim();
    const extraUnreadable = () => kind === "meal" && extraText() !== "" && !/^[-\u2212+]?[.,]?$/.test(extraText()) && !/^[-\u2212+]?0*([.,]0*)?$/.test(extraText()) && cleanExtraUnits(extraText()) === 0;
    const extraNow = () => (kind === "meal" ? cleanExtraUnits(extraText()) : 0);
    function editDoseParts(totalCarbs) {
      const glucoseEl = backdrop.querySelector("#em-glucose");
      const plan = planEditDose({ entry: { ...entry, noInsulin: kind === "low" }, totalCarbs, ratio: selectedRatioValue, glucoseText: glucoseEl ? glucoseEl.value : null, settings: state.settings, extraUnits: extraNow() });
      return { meal: plan.mealDose, correction: plan.correctionDose, total: plan.finalDose, requested: plan.requested, capped: plan.capped, overMax: plan.overMax, extra: plan.extraDose };
    }

    const KIND_HINTS = {
      meal: "Insulin for the food below, worked out from the ratio.",
      correction: "Insulin on its own to bring glucose down, with no food. Any food on the entry is removed.",
      low: "Carbs eaten to treat a low. They are logged, but no insulin is recorded.",
      eatout: "Insulin taken for a meal eaten out. Carbs weren't counted, so the dose is kept as you entered it."
    };
    function applyKind() {
      backdrop.querySelectorAll("#em-kind [data-kind]").forEach(b => { const on = b.dataset.kind === kind; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", on); });
      backdrop.querySelector("#em-kind-hint").textContent = KIND_HINTS[kind];
      backdrop.querySelector("#em-title").textContent = { meal: "Edit meal", correction: "Edit correction", low: "Edit treated low", eatout: "Edit eating out" }[kind];
      backdrop.querySelector("#em-corr-field").hidden = kind !== "correction";
      backdrop.querySelector("#em-meal-part").hidden = kind === "correction";
      backdrop.querySelector("#em-eatout-field").hidden = kind !== "eatout";
      backdrop.querySelector("#em-eatout-kcal-field").hidden = kind !== "eatout";
      backdrop.querySelector("#em-items-part").hidden = kind === "eatout";
      backdrop.querySelector("#em-guess-row").hidden = kind === "eatout";   // 2.104.0 (a correction hides the whole meal part)
      backdrop.querySelector("#em-sport-row").hidden = kind === "low";      // 2.110.0: a treated low isn't a meal dosed for sport
      backdrop.querySelectorAll("#em-meal-types [data-meal]").forEach(b => {
        // The meal's colour is in the outline, tint and icon (CSS, --mc); the label stays ink so it is readable (2.52.6).
        b.setAttribute("aria-checked", b.dataset.meal === mealType ? "true" : "false");
        b.hidden = b.dataset.meal === "correction";             // "Correction" is now picked above, not as a meal type
      });
      backdrop.querySelector("#em-extra-field").hidden = kind !== "meal";
      backdrop.querySelector("#em-ratio-card").hidden = kind !== "meal";
      backdrop.querySelector("#em-eatout-note").hidden = kind !== "eatout";
      backdrop.querySelector("#em-extra-note").hidden = kind !== "meal";
      // The Insulin and glucose group shows only when it has a box to show (a treated low without glucose has none).
      backdrop.querySelector("#em-dose-group").hidden = ![...backdrop.querySelectorAll("#em-dose-group .em-num")].some(el => !el.hidden);
      updatePreview();
    }

    // 2.122.0: the result first, in big figures (HIG: most important at the top); the sentence under it says the rest.
    function setSummary(units, unitsLbl, carbs, carbsLbl) {
      const fmtU = u => u == null ? "\u2013" : `${round1(u).toFixed(1)} u`;
      backdrop.querySelector("#em-sum-dose").textContent = fmtU(units);
      backdrop.querySelector("#em-sum-dose-lbl").textContent = unitsLbl;
      backdrop.querySelector("#em-sum-carbs").textContent = carbs == null ? "\u2013" : `${round1(carbs)} g`;
      backdrop.querySelector("#em-sum-carbs-lbl").textContent = carbsLbl;
      backdrop.querySelector(".em-sum__fig--dose").classList.toggle("is-off", units == null || units === 0);
      backdrop.querySelector(".em-sum__fig--carbs").classList.toggle("is-off", carbs == null);
    }
    function updatePreview() {
      const carbsNow = items.reduce((s, i) => s + (Number(i.carbs) || 0), 0);
      if (kind === "eatout") {
        const u = eatOutUnits();
        if (isNaN(u)) { setSummary(null, "insulin", null, "not counted"); backdrop.querySelector("#em-preview").textContent = "That isn't a number I can read. Try something like 1.5 or 1,5"; return; }
        const parts = eatOutParts();
        setSummary(parts.total, "insulin", null, "not counted");
        const capText = parts.capped ? ` — capped at your ${state.settings.maxDose} u maximum (entered ${parts.requested} u)` : "";
        backdrop.querySelector("#em-preview").textContent = `Saved as eating out: ${unitsText(parts.total)}, carbs not logged.${capText}`;
        return;
      }
      if (kind === "correction") {
        const d = parseDecimalInput(backdrop.querySelector("#em-corr-dose").value) || 0;
        setSummary(d, "correction", null, "no food");
        backdrop.querySelector("#em-preview").textContent = `Saved as a correction of ${unitsText(d)}, no food.`;
        return;
      }
      if (kind === "low") {
        const c = round1(items.reduce((s, i) => s + i.carbs, 0));
        setSummary(0, "no insulin", c, "to treat a low");
        backdrop.querySelector("#em-preview").textContent = `Saved as treating a low: ${c}g carbs, no insulin.`;
        return;
      }
      if (extraUnreadable()) { setSummary(null, "insulin", carbsNow, "carbs"); backdrop.querySelector("#em-preview").textContent = "Adjusted by hand: that isn't a number I can read. Try something like 0.5, 0,5 or -0.5"; return; }
      const totalCarbs = round1(items.reduce((s, i) => s + i.carbs, 0));
      // The dose comes from the exact carb total, as in the Calculator; only the shown/saved total is rounded (2.52.4:
      // rounding first made a meal logged at 2.0 u re-save as 2.5 u when its carbs sat on a rounding boundary).
      const parts = editDoseParts(items.reduce((s, i) => s + (Number(i.carbs) || 0), 0));
      setSummary(parts.total, parts.capped ? "insulin, capped" : "insulin", totalCarbs, "carbs");
      const capText = parts.capped ? ` — capped at your ${state.settings.maxDose} u maximum (calculated ${parts.requested} u)`
        : parts.overMax ? ` — above your ${state.settings.maxDose} u maximum` : "";
      backdrop.querySelector("#em-preview").textContent =
        `New total: ${round1(totalCarbs)}g carbs → ${unitsText(parts.total)}` +
        (selectedRatioValue ? ` (using ${selectedRatioLabel ? selectedRatioLabel + " " : ""}${ratioText(selectedRatioValue)})` : "") +
        (parts.extra > 0 ? `, including ${unitsText(parts.extra)} extra` : parts.extra < 0 ? `, with ${unitsText(-parts.extra)} taken off by hand` : "") + capText;
    }

    backdrop.querySelector("#em-meal-types").addEventListener("click", e => {
      const btn = e.target.closest("[data-meal]");
      if (!btn || btn.dataset.meal === "correction") return;
      mealType = lastMealType = btn.dataset.meal;
      applyKind();
    });
    backdrop.querySelector("#em-kind").addEventListener("click", e => {
      const btn = e.target.closest("[data-kind]");
      if (!btn || btn.dataset.kind === kind) return;
      kind = btn.dataset.kind;
      mealType = kind === "correction" ? "correction" : lastMealType;
      applyKind();
    });
    backdrop.querySelector("#em-corr-dose").addEventListener("input", updatePreview);
    for (const [gid, rid] of [["#em-guess", "#em-guess-row"], ["#em-sport", "#em-sport-row"]]) { const g = backdrop.querySelector(gid), row = backdrop.querySelector(rid); row.classList.toggle("is-on", g.checked); g.addEventListener("change", () => row.classList.toggle("is-on", g.checked)); }
    backdrop.querySelector("#em-eatout-dose").addEventListener("input", updatePreview);
    backdrop.querySelector("#em-extra-dose").addEventListener("input", updatePreview);
    backdrop.querySelector("#em-items").addEventListener("input", e => {
      if (!e.target.classList.contains("em-grams-input")) return;
      const idx = parseInt(e.target.dataset.idx, 10);
      const entered = parseDecimalInput(e.target.value) || 0;
      const it = items[idx];
      if (it) delete it.portion;   // changed by hand: no longer "1/2" or "1/8"
      let grams;
      if (it.quantity != null && it.gramsPerUnit) {
        it.quantity = entered;
        grams = entered * it.gramsPerUnit;
      } else {
        grams = entered;
      }
      it.grams = grams;
      it.carbs = it.carbsPer100g != null ? Math.round(it.carbsPer100g * grams) / 100 : it.carbs;
      it.kcal = it.kcalPer100g ? Math.round(it.kcalPer100g * grams) / 100 : it.kcal;
      const sub = e.target.closest(".em-item")?.querySelector(".em-item__sub");   // in place: rebuilding would drop the keyboard
      if (sub) sub.textContent = itemSub(it);
      updatePreview();
    });
    backdrop.querySelector("#em-items").addEventListener("click", e => {
      const btn = e.target.closest(".em-remove");
      if (!btn) return;
      items.splice(parseInt(btn.dataset.idx, 10), 1);
      renderItems();
    });
    const glucoseEl = backdrop.querySelector("#em-glucose");
    if (glucoseEl) glucoseEl.addEventListener("input", updatePreview);
    backdrop.querySelector("#em-ratio").addEventListener("change", e => {
      const chosen = allRatios.find(r => r.id === e.target.value);
      if (chosen) { selectedRatioValue = chosen.ratio; selectedRatioLabel = chosen.name; }
      else { selectedRatioValue = entry.ratioValue; selectedRatioLabel = entry.ratioLabel; } // "__original__"
      updatePreview();
    });

    renderItems();
    applyKind();
    backdrop.addEventListener("click", e => { if (e.target === backdrop || e.target.id === "em-cancel" || e.target.closest("#em-close")) closeSheet(backdrop); });
    backdrop.querySelector("#em-save").addEventListener("click", async () => {
      if (kind === "eatout" && isNaN(eatOutUnits())) { dialogs.alert("Enter the insulin you took, in units (for example 1.5 or 1,5)."); return; }
      if (extraUnreadable()) { dialogs.alert("Adjusted by hand isn't a number I can read. Try something like 0.5, 0,5 or -0.5, or leave it empty."); return; }
      if (items.length === 0 && kind !== "correction" && kind !== "eatout") { dialogs.alert(kind === "low" ? "A treated low needs the food or drink you had — add an item, or delete the entry." : "A meal needs at least one item — delete it instead if you want it gone."); return; }
      let corrDose = 0;
      if (kind === "correction") {
        corrDose = parseDecimalInput(backdrop.querySelector("#em-corr-dose").value);
        if (!(corrDose >= 0)) { dialogs.alert("Enter the correction dose in units."); return; }
        if (items.length && entry.mealType !== "correction" && !(await dialogs.confirm("Saving as a correction removes the food from this entry and keeps only the insulin.", { title: "Turn into a correction?", confirmText: "Turn into correction" }))) return;
      }
      const before = structuredClone(entry);
      const totalCarbs = round1(items.reduce((s, i) => s + i.carbs, 0));
      const totalKcal = Math.round(items.reduce((s, i) => s + (i.kcal || 0), 0));
      // The same calculation the preview just showed, so what it promised is what gets saved.
      const parts = kind === "eatout" ? eatOutParts() : editDoseParts(items.reduce((s, i) => s + (Number(i.carbs) || 0), 0));   // exact total, as in the preview
      const mealDose = parts.meal;
      const correctionDose = parts.correction;
      const glucoseInputEl2 = backdrop.querySelector("#em-glucose");
      let newGlucose = entry.glucose;
      if (glucoseInputEl2) newGlucose = parseDecimalInput(glucoseInputEl2.value) || null;
      entry.mealType = mealType;
      if (kind === "correction") {
        // insulin on its own: no food, no carbs, no ratio
        entry.items = []; entry.totalCarbs = 0; entry.totalKcal = 0;
        entry.mealDose = 0; entry.correctionDose = round1(corrDose);
        delete entry.extraDose;   // the dose typed here is the whole correction
        delete entry.cappedFrom; delete entry.noInsulin; delete entry.carbsUnknown; delete entry.eatingOut; delete entry.knownKcal;
        delete entry.ratioValue; delete entry.ratioLabel; delete entry.periodName; delete entry.glycemicLoad;
        entry.glucose = newGlucose;
      } else if (kind === "eatout") {
        // still Eating Out: no food list, carbs not counted, the typed insulin kept
        entry.items = []; entry.totalCarbs = 0; entry.totalKcal = 0; entry.glycemicLoad = null;
        entry.carbsUnknown = true; delete entry.noInsulin; delete entry.extraDose;
        entry.mealDose = mealDose; entry.correctionDose = correctionDose;
        if (parts.capped) entry.cappedFrom = parts.requested; else delete entry.cappedFrom;
        entry.glucose = newGlucose;
        // 2.76.0: calories typed for it (empty = not known: back to the estimate from its insulin)
        const kc = parseKcalInput(backdrop.querySelector("#em-eatout-kcal").value);
        if (Number.isFinite(kc) && kc > 0 && kc <= 10000) entry.knownKcal = Math.round(kc); else delete entry.knownKcal;
      } else {
        entry.items = items;
        entry.totalCarbs = totalCarbs;
        entry.totalKcal = totalKcal;
        delete entry.knownKcal;   // 2.76.0: only an eating-out entry keeps typed calories
        entry.mealDose = mealDose;
        entry.correctionDose = correctionDose;
        if (kind === "low") entry.noInsulin = true; else delete entry.noInsulin;
        if (kind === "meal" && parts.extra !== 0) entry.extraDose = parts.extra; else delete entry.extraDose;
        if (parts.capped) entry.cappedFrom = parts.requested; else delete entry.cappedFrom;
        entry.glucose = newGlucose;
        entry.ratioValue = selectedRatioValue;
        entry.ratioLabel = selectedRatioLabel;
        entry.glycemicLoad = compoundGiInfo(items);   // was left stale, which skewed carb absorption after an edit
      }
      // 2.104.0: carbs a best guess, kept only on an entry with counted food
      if (keepGuessFlag({ ticked: backdrop.querySelector("#em-guess").checked, eatingOut: kind === "eatout" || kind === "correction", totalCarbs: entry.totalCarbs })) entry.carbsEstimated = true;
      else delete entry.carbsEstimated;
      const timeInputEl = backdrop.querySelector("#em-logged-time");
      if (timeInputEl && timeInputEl.value) {
        const newTs = new Date(timeInputEl.value).getTime();
        if (!isNaN(newTs)) {
          entry.ts = newTs;
          state.history.sort((a, b) => b.ts - a.ts);
        }
      }
      // 2.110.0: sport after the meal. Saved only when the tick disagrees with what the app finds by itself (worked out
      // at the meal's time as saved), so a workout logged later can still mark it. Never on a treated low or a correction.
      {
        const sportTick = backdrop.querySelector("#em-sport").checked;
        delete entry.sportAfter;
        const ov = kind === "low" || kind === "correction" ? undefined : sportOverride(sportTick, sportAfterIndex(state.history, state.settings).auto(entry));
        if (ov !== undefined) entry.sportAfter = ov;
      }
      saveState();
      queueNsUpdate(entry);
      renderHistory();
      renderActivePanel();
      renderRecentMeals();
      closeSheet(backdrop);
      showUndoToast(kind === "correction" ? "Saved as a correction" : kind === "low" ? "Saved as treating a low" : kind === "eatout" ? "Eating out updated" : "Meal updated", () => {
        for (const k of Object.keys(entry)) delete entry[k];
        Object.assign(entry, before);
        state.history.sort((a, b) => b.ts - a.ts);
        saveState(); queueNsUpdate(entry);
        renderHistory(); renderActivePanel(); renderRecentMeals();
      });
    });
  }

  // ================= Swap foods (2.58.0) =================
  // For a meal already injected for: change the foods and let ONE food the person picks take up the carbs that are left,
  // so the total still matches what the bolus covered. No dose is worked out (the insulin is already taken); the maths is
  // js/swap.js. "Update meal" replaces the foods; total carbs, insulin and ratio stay exactly as they were.
  function canSwapFoods(entry) {
    return !!entry && !isBasalEntry(entry) && !isActivityEntry(entry) && !entry.noInsulin && !entry.carbsUnknown &&
      entry.mealType !== "correction" && (Number(entry.mealDose) || 0) > 0 && (Number(entry.totalCarbs) || 0) > 0 &&
      Array.isArray(entry.items) && entry.items.some(canAdjust);
  }
  // 2.122.0: the food's icon, as in every other food list
  function swapTile(it) {
    const src = it.refType === "recipe" ? state.recipes.find(r => r.id === it.refId) : it.refType === "food" ? state.library.find(f => f.id === it.refId) : null;
    return foodTileHtml(it.name, (src && src.category) || it.category || "other", it.refType === "recipe", "swap-row__tile", src ? src.icon : (it.icon || null));
  }
  function openSwapSheet(entry) {
    const target = Number(entry.totalCarbs) || 0;
    const units = round1(Number(entry.mealDose) || 0);
    let items = entry.items.map(i => ({ ...i }));
    let adjustIdx = -1;
    let solved = null;
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet swap-sheet">
        <div class="sheet-head">
          <h2>Swap foods</h2>
          <button class="sheet-close" id="sw-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <p class="swap-sheet__target">Your <b>${units} u</b> covered <b>${round1(target)} g carbs</b>.</p>
        <p class="panel-card__hint swap-sheet__hint">Change the amounts or add a food, then tap <b>Adjust</b> on the food that should make up the difference. The insulin stays as it is.</p>
        <div id="sw-items" class="swap-list"></div>
        <div class="field swap-add">
          <label for="sw-search">Add a food</label>
          <input type="search" id="sw-search" placeholder="Search your foods" autocomplete="off" enterkeyhint="search">
          <div id="sw-results" class="swap-results" hidden></div>
        </div>
        <p class="swap-status" id="sw-status" role="status" aria-live="polite"></p>
        <div class="sheet-actions">
          <button class="btn btn--secondary" id="sw-cancel" type="button">Close</button>
          <button class="btn btn--primary" id="sw-save" type="button" disabled>Update meal</button>
        </div>
      </div>`;
    openSheet(backdrop);
    const listEl = backdrop.querySelector("#sw-items"), statusEl = backdrop.querySelector("#sw-status"), saveBtn = backdrop.querySelector("#sw-save");

    function solve() {
      solved = adjustIdx >= 0 ? solveSwap({ target, items, adjustIdx }) : null;
      return solved;
    }
    function shown() { return solved && solved.status !== "none" ? solved.items : items; }
    function renderRows() {
      const rows = shown();
      listEl.innerHTML = rows.map((it, idx) => {
        const isAdj = idx === adjustIdx, adjustable = canAdjust(it);
        const per = it.carbsPer100g != null ? `${round1(it.carbsPer100g)} g carbs / 100 g` : "carbs as entered";
        return `<div class="swap-row${isAdj ? " is-adjusting" : ""}" data-idx="${idx}">
            ${swapTile(it)}
            <div class="swap-row__main"><span class="swap-row__name">${escapeHtml(it.name)}</span><span class="swap-row__per">${escapeHtml(per)}</span></div>
            <div class="swap-row__amt">
              <input class="swap-row__grams" type="text" inputmode="decimal" autocomplete="off" aria-label="Grams of ${escapeAttr(it.name)}" data-idx="${idx}" value="${escapeAttr(String(Math.round(Number(it.grams) || 0)))}"${isAdj || it.carbsPer100g == null ? " readonly" : ""}><span class="swap-row__g">g</span>
            </div>
            <span class="swap-row__carbs" data-carbs="${idx}">${round1(Number(it.carbs) || 0)} g</span>
            <button type="button" class="swap-row__adjust${isAdj ? " is-on" : ""}" data-adjust="${idx}" aria-pressed="${isAdj}"${adjustable ? "" : ` disabled title="This food has no carbs to adjust with"`}>Adjust</button>
            <button type="button" class="swap-row__remove" data-remove="${idx}" aria-label="Remove ${escapeAttr(it.name)}">
              <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            </button>
          </div>`;
      }).join("");
    }
    function renderStatus() {
      const rows = shown();
      const total = round1(rows.reduce((s, i) => s + (Number(i.carbs) || 0), 0));
      const changed = JSON.stringify(rows.map(i => [i.name, Math.round(Number(i.grams) || 0)])) !== JSON.stringify(entry.items.map(i => [i.name, Math.round(Number(i.grams) || 0)]));
      let html, ok = false;
      if (!solved || solved.status === "none") {
        const diff = round1(total - target);
        html = `Now <b>${total} g carbs</b>${diff === 0 ? ", the same as your bolus covered." : `, ${Math.abs(diff)} g ${diff > 0 ? "more" : "less"} than your bolus covered.`} Tap <b>Adjust</b> on the food that should make up the difference.`;
      } else if (solved.status === "over") {
        const name = escapeHtml(rows[adjustIdx].name);
        html = `Even with no ${name}, the other foods have <b>${round1(solved.others)} g carbs</b>, ${round1(solved.over)} g more than your ${units} u covered. Have less of them, or pick a different food to adjust.`;
        statusEl.className = "swap-status swap-status--warn";
      } else {
        const it = rows[adjustIdx];
        html = solved.adjustGrams === 0
          ? `Leave out the ${escapeHtml(it.name)}: the other foods already make <b>${round1(target)} g carbs</b>.`
          : `Have <b>${solved.adjustGrams} g of ${escapeHtml(it.name)}</b>. Total <b>${round1(target)} g carbs</b>, the same as your ${units} u covered.`;
        ok = true;
      }
      if (!solved || solved.status !== "over") statusEl.className = "swap-status" + (ok ? " swap-status--ok" : "");
      statusEl.innerHTML = html;
      saveBtn.disabled = !(ok && changed);
    }
    function refresh({ rows = true } = {}) {
      solve();
      if (rows) renderRows();
      else shown().forEach((it, idx) => {   // typing in a field: update the figures without redrawing (keeps the keyboard up)
        const c = listEl.querySelector(`[data-carbs="${idx}"]`); if (c) c.textContent = `${round1(Number(it.carbs) || 0)} g`;
        if (idx === adjustIdx) { const g = listEl.querySelector(`.swap-row__grams[data-idx="${idx}"]`); if (g) g.value = String(Math.round(Number(it.grams) || 0)); }
      });
      renderStatus();
    }

    listEl.addEventListener("input", e => {
      const inp = e.target.closest(".swap-row__grams");
      if (!inp || inp.readOnly) return;
      const idx = Number(inp.dataset.idx), it = items[idx];
      const g = parseDecimalInput(inp.value);
      setGrams(it, Number.isFinite(g) ? g : 0);
      it.carbs = carbsForGrams(it, it.grams);
      refresh({ rows: false });
    });
    listEl.addEventListener("click", e => {
      const a = e.target.closest("[data-adjust]");
      if (a) { const idx = Number(a.dataset.adjust); if (adjustIdx >= 0 && solved && solved.status !== "none") items = solved.items; adjustIdx = adjustIdx === idx ? -1 : idx; refresh(); return; }
      const r = e.target.closest("[data-remove]");
      if (r) {
        if (adjustIdx >= 0 && solved && solved.status !== "none") items = solved.items;
        const idx = Number(r.dataset.remove);
        items.splice(idx, 1);
        adjustIdx = adjustIdx === idx ? -1 : adjustIdx > idx ? adjustIdx - 1 : adjustIdx;
        refresh();
      }
    });

    // Adding a food: the same foods and recipes the Calculator offers, matched on the name.
    const searchEl = backdrop.querySelector("#sw-search"), resultsEl = backdrop.querySelector("#sw-results");
    function renderResults() {
      const q = searchEl.value.trim().toLowerCase();
      if (!q) { resultsEl.hidden = true; resultsEl.innerHTML = ""; return; }
      const found = pickableItems().filter(p => p.carbsPer100g != null && foodNameMatches(p.name, q))
        .sort((a, b) => (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) || (b.usageCount - a.usageCount) || a.name.localeCompare(b.name))
        .slice(0, 6);
      resultsEl.hidden = false;
      resultsEl.innerHTML = found.length
        ? found.map(p => `<button type="button" class="swap-result" data-pick="${escapeAttr(p.id)}">${foodTileHtml(p.name, p.category, p.refType === "recipe", "swap-result__tile", p.icon)}<span class="swap-result__name">${escapeHtml(p.name)}</span><span class="swap-result__per">${round1(p.carbsPer100g)} g carbs per 100 g</span></button>`).join("")
        : `<p class="panel-card__hint">No food matches “${escapeHtml(searchEl.value.trim())}”.</p>`;
    }
    searchEl.addEventListener("input", renderResults);
    resultsEl.addEventListener("click", e => {
      const b = e.target.closest("[data-pick]");
      if (!b) return;
      const p = pickableItems().find(x => x.id === b.dataset.pick);
      if (!p) return;
      if (adjustIdx >= 0 && solved && solved.status !== "none") items = solved.items;
      const [type, id] = p.id.split(":");
      items.push({ refType: type, refId: id, name: p.name, grams: 0, quantity: null, unitLabel: null, gramsPerUnit: p.unitBased ? p.gramsPerUnit : null,
        carbsPer100g: p.carbsPer100g, kcalPer100g: p.kcalPer100g, gi: p.gi || null, carbs: 0, kcal: p.kcalPer100g ? 0 : null });
      searchEl.value = ""; renderResults();
      refresh();
      const inp = listEl.querySelector(`.swap-row__grams[data-idx="${items.length - 1}"]`);
      if (inp && !inp.readOnly) { inp.value = ""; inp.focus(); }
    });

    refresh();
    backdrop.addEventListener("click", e => { if (e.target === backdrop || e.target.id === "sw-cancel" || e.target.closest("#sw-close")) closeSheet(backdrop); });
    saveBtn.addEventListener("click", () => {
      if (!solved || solved.status !== "ok") return;
      const before = structuredClone(entry);
      const newItems = solved.items.filter(i => (Number(i.grams) || 0) > 0 || (i.carbsPer100g == null && (Number(i.carbs) || 0) > 0));
      entry.items = newItems;
      // Carbs and insulin stay exactly as they were: the bolus is already taken and still covers the same carbs.
      entry.totalCarbs = before.totalCarbs;
      entry.totalKcal = Math.round(newItems.reduce((s, i) => s + (Number(i.kcal) || 0), 0));
      entry.glycemicLoad = compoundGiInfo(newItems);
      saveState();
      queueNsUpdate(entry);
      renderHistory(); renderActivePanel(); renderRecentMeals();
      closeSheet(backdrop);
      showUndoToast("Meal updated with the new foods", () => {
        for (const k of Object.keys(entry)) delete entry[k];
        Object.assign(entry, before);
        saveState(); queueNsUpdate(entry);
        renderHistory(); renderActivePanel(); renderRecentMeals();
      });
    });
  }

  // ================= Settings =================
  let settingsSeg = "ratios";
  const settingsSegmented = el("settings-segmented");
  const panelRatios = el("panel-ratios");
  const panelLibrary = el("panel-library");
  const panelSync = el("panel-sync");
  const panelData = el("panel-data");
  const panelGeneral = el("panel-general");
  const panelCalories = el("panel-calories");   // 2.64.3: its own tab (was the bottom of Dosing)

  settingsSegmented.addEventListener("click", e => {
    const btn = e.target.closest(".segmented__btn");
    if (!btn) return;
    if (!restoringPlace) rememberPlace();
    settingsSeg = btn.dataset.seg;
    settingsSegmented.querySelectorAll(".segmented__btn").forEach(b => b.classList.toggle("is-active", b === btn));
    showSettingsPanel();
    if (!restoringPlace) toTop();
    if (settingsSeg === "library") renderLibrary();
    if (settingsSeg === "sync") { renderNightscoutSection(); renderStatusPanel(); }
  });
  // Other screens (the Calculator's Browse sheet) open Settings straight on a given panel.
  function openSettingsPanel(seg) {
    settingsSeg = seg;
    settingsSegmented.querySelectorAll(".segmented__btn").forEach(b => b.classList.toggle("is-active", b.dataset.seg === seg));
    showView("settings");
    if (seg === "library") renderLibrary();
  }
  function showSettingsPanel() {
    panelRatios.hidden = settingsSeg !== "ratios";
    panelLibrary.hidden = settingsSeg !== "library";
    panelSync.hidden = settingsSeg !== "sync";
    panelData.hidden = settingsSeg !== "sync";   // 2.64.3: one "Data" tab shows sync, then backups
    panelGeneral.hidden = settingsSeg !== "general";
    if (panelCalories) panelCalories.hidden = settingsSeg !== "calories";
  }

  // ================= Dosing sections (2.92.1) =================
  // Settings > Dosing is five sections (meal and correction, basal, pens, needles and spare pens, reminders), each a
  // coloured header with a one-line summary that opens and closes its cards. Which are open is kept on this device. Long
  // explanations show their first sentence, with More for the rest. Nothing here changes a setting.
  function readDosingOpen() { try { const o = JSON.parse(store.getItem(DOSING_OPEN_KEY) || "null"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function dosingIsOpen(key, o = readDosingOpen()) { return o.all === true || o[key] === true; }
  function setDosingOpen(key, open) {
    const o = readDosingOpen();
    const next = {};
    for (const k of DOSE_SECS) next[k] = dosingIsOpen(k, o);
    next[key] = !!open;
    try { store.setItem(DOSING_OPEN_KEY, JSON.stringify(next)); } catch (e) { /* not kept: it opens as before next time */ }
  }
  function dosingSummaries() {
    const st = state.settings, u = unitLabel();
    const n = (st.timeRatios || []).length;
    const out = { meal: { text: `${n} meal ${n === 1 ? "ratio" : "ratios"}, 1u lowers ${st.isf} ${u}, target ${st.target} ${u}` } };
    const p = basalPlan(st.basalPlan), b = basalBaseline(st.basalBaseline);
    const usual = planSlots(p).map(sl => b[sl]).filter(v => v != null);
    out.basal = { text: p.insulin ? `${planName(p)}, ${p.perDay === 1 ? "once" : "twice"} a day${usual.length ? `, usual ${usual.map(v => `${v}u`).join(" + ")}` : ""}` : "Which insulin: not set yet" };
    const pens = ["bolus", "basal"].map(k => ({ k, s: penStatusFor(k) }));
    const tracked = pens.filter(x => x.s.tracking);
    out.pens = { text: tracked.length ? pens.map(x => `${x.k === "bolus" ? "Bolus" : "Basal"} ${x.s.tracking ? leftText(x.s) : "off"}`).join(", ") : "Not tracked", warn: tracked.some(x => x.s.reason) };
    const r = supRule();
    if (!r.enabled) out.supplies = { text: "Not tracked" };
    else {
      const sp = supStock().byPlace[r.active];
      const spare = sp ? sp.bolusPen.left + sp.basalPen.left : 0;
      const stashSum = supStashPlan().plan;   // 2.101.0
      out.supplies = { text: `${r.active === TRAVEL_ID ? "Using the travel kit" : `In ${placeName(r, r.active)}`}${sp && sp.needles.stocked ? `, ${supCount("needles", sp.needles.left)}` : ""} ${sp && (sp.bolusPen.stocked || sp.basalPen.stocked) ? `, ${spare} spare ${spare === 1 ? "pen" : "pens"}` : ""}${sp && sp.sensors.stocked ? `, ${supCount("sensors", sp.sensors.left)}` : ""}${stashSum.next ? stashSum.due.length ? ", time to ask for more" : `, ask for more by ${stashDay(stashSum.next)}` : ""}`, warn: stashSum.due.length > 0 || supplyAlertsNow().some(a => a.level === "bad" || a.key.startsWith("needles")) };
    }
    const sn = sensorStatus(st.sensor);   // 2.95.0
    out.sensor = sn.tracking ? { text: `${sensorTypeName(sn.rule.type).replace(/^FreeStyle /, "")}, ${sensorLeftText(sn)}`, warn: !!(sn.soon || sn.inGrace || sn.ended) } : { text: "Not tracked" };
    const hrs = Number(st.checkAfterHours) || 0;
    out.reminders = { text: hrs > 0 ? `Glucose check ${hrs} ${hrs === 1 ? "hour" : "hours"} after meals` : "Glucose check off" };
    return out;
  }
  function renderDosingSections() {
    if (!el("dose-head-meal")) return;
    const o = readDosingOpen();
    let sums = {};
    try { sums = dosingSummaries(); } catch (e) { diag.log("warn", "settings", "Dosing summary: " + ((e && e.message) || e)); }
    for (const k of DOSE_SECS) {
      const open = dosingIsOpen(k, o);
      const head = el(`dose-head-${k}`), body = el(`dose-sec-${k}`), sum = el(`dose-sum-${k}`);
      if (!body.querySelector(":scope > .dose-sec__close")) {   // a way to close a long section from its end
        const c = document.createElement("button");
        c.type = "button"; c.className = "dose-sec__close"; c.dataset.doseClose = k;
        c.innerHTML = `Close ${escapeHtml(head.querySelector(".dose-sec__title").textContent)} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>`;
        c.addEventListener("click", () => { setDosingOpen(k, false); renderDosingSections(); const sec = head.closest(".dose-sec"); if (sec.getBoundingClientRect().top < 0) sec.scrollIntoView({ block: "start" }); });
        body.appendChild(c);
      }
      head.setAttribute("aria-expanded", String(open));
      body.hidden = !open;
      head.closest(".dose-sec").classList.toggle("is-open", open);
      const sm = sums[k] || { text: "" };
      sum.textContent = sm.text;
      sum.classList.toggle("dose-sec__sum--warn", !!sm.warn);
    }
  }
  function queueDosingSummaries() {
    if (dosingSumQueued) return;
    dosingSumQueued = true;
    requestAnimationFrame(() => { dosingSumQueued = false; renderDosingSections(); });
  }
  // Long explanations: the first sentence, then More
  function shortenDosingHints() {
    // 2.138.0: every Settings tab and the Insights cards, and from 110 characters (was Settings only, from 150), so long
    // explanations sit behind More instead of filling the screen. Dynamic hints (with an id) are left alone.
    document.querySelectorAll("#view-settings .settings-panel .panel-card__hint:not([id]), #view-history .panel-card__hint:not([id]), #view-history .ins-how:not([id])").forEach(p => {
      if (p.dataset.short || [...p.childNodes].some(n => n.nodeType !== 3)) return;
      const text = p.textContent.trim();
      if (text.length < 110) return;
      const m = /^(.{30,}?[.:])\s+(?=[A-Z(])/.exec(text);
      if (!m || text.length - m[1].length < 40) return;
      p.dataset.short = "1";
      p.textContent = m[1] + " ";
      const rest = document.createElement("span");
      rest.className = "hint-more"; rest.hidden = true; rest.textContent = text.slice(m[0].length);
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "hint-more-btn"; btn.textContent = "More"; btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", () => { const open = rest.hidden; rest.hidden = !open; btn.textContent = open ? "Less" : "More"; btn.setAttribute("aria-expanded", String(open)); });
      p.append(rest, " ", btn);
    });
  }
  shortenDosingHints();
  // Insights, Trends and some Settings cards are drawn again on every change of range or tab; shorten their new hints once the frame settles.
  if ("MutationObserver" in window) {
    let q = false;
    const mo = new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; shortenDosingHints(); }); });
    ["view-history", "view-settings"].forEach(id => { const v = document.getElementById(id); if (v) mo.observe(v, { childList: true, subtree: true }); });
  }
  document.querySelectorAll("[data-dose-sec]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.doseSec, open = !dosingIsOpen(k);
    setDosingOpen(k, open);
    renderDosingSections();
    // Opening one brings its header to the top, so its cards follow it on screen; closing leaves the page where it is
    const sec = b.closest(".dose-sec");
    if (open && sec && sec.getBoundingClientRect().top < 0) sec.scrollIntoView({ block: "start", behavior: "smooth" });
  }));
  if (panelRatios) { panelRatios.addEventListener("change", queueDosingSummaries); panelRatios.addEventListener("click", queueDosingSummaries); }

  // ================= Dosing profiles (2.115.0) =================
  // Meal ratios and usual basal kept per place (London, Bologna…). Switched by hand only: from this card or the Calculator's
  // ratio pill. Every switch shows what changes and can be undone. Doses still come only from the live settings.
  function renderProfilesCard() {
    const body = el("profiles-body");
    if (!body) return;
    const list = profileList(state.settings);
    if (!list.length) {
      body.innerHTML = `<p class="panel-card__hint">Keep separate meal ratios and usual basal doses for different places, for example London, where you cycle, and Bologna or travelling, where you move less. Correction factor, target and maximum dose stay the same in every profile.</p>
        <button type="button" class="btn btn--secondary profiles-start" id="profiles-start">Set up ${STARTING_PROFILES.map(escapeHtml).join(" and ")}</button>`;
      return;
    }
    const act = list.find(p => p.active);
    body.innerHTML = `<div class="segmented segmented--sub profiles-switch" role="group" aria-label="Dosing profile in use">${list.map(p => `<button type="button" class="segmented__btn${p.active ? " is-active" : ""}" aria-pressed="${p.active}" data-profile-switch="${escapeAttr(p.id)}">${escapeHtml(p.name)}</button>`).join("")}</div>
      <p class="panel-card__hint" role="status">In use: <b>${escapeHtml(act.name)}</b>. The time-based ratios, activity ratios and usual basal doses below belong to ${escapeHtml(act.name)}; changing them changes only this profile. Switching is always by hand.</p>
      <div class="supply-lots profiles-list">${list.map(p => `<div class="supply-lot"><div class="supply-lot__text"><b>${escapeHtml(p.name)}</b>${p.active ? "<span>In use</span>" : ""}</div>
        <div class="supply-lot__btns"><button type="button" class="reminder-btn" data-profile-copy="${escapeAttr(p.id)}">Copy from…</button><button type="button" class="reminder-btn" data-profile-rename="${escapeAttr(p.id)}">Rename</button>${p.active ? "" : `<button type="button" class="reminder-btn" data-profile-remove="${escapeAttr(p.id)}">Remove</button>`}</div></div>`).join("")}</div>
      ${list.length < MAX_PROFILES ? `<button class="dashed-btn" id="profiles-add" type="button"><svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg> Add profile</button>` : ""}
      <button type="button" class="link-btn profiles-stop" id="profiles-stop">Stop using profiles</button>`;
  }
  function afterProfileChange() {
    draft.manualRatioId = null;   // a range picked by hand belonged to the other profile's ratios
    recompute();
    refreshFoodOrderForSlot();
    saveDraftLocal();
    if (!el("view-settings").hidden) renderSettings();
    else renderProfilesCard();
  }
  async function askSwitchProfile(id) {
    const prof = activeProfile(state.settings);
    const target = profileList(state.settings).find(p => p.id === id);
    if (!prof || !target || target.active) return;
    let lines = [];
    try { lines = dosingChanges(state.settings, profilePreview(state.settings, id), { glucoseUnit: unitLabel() }); } catch (e) { diag.log("warn", "settings", "Couldn't compare profiles: " + ((e && e.message) || e)); }
    const what = lines.length ? `These change:\n\n${lines.slice(0, 14).join("\n")}${lines.length > 14 ? `\n…and ${lines.length - 14} more` : ""}` : `Nothing changes yet: ${target.name} has the same ratios and basal doses as ${prof.name}. Change them in Settings > Dosing once you've switched.`;
    const ok = await dialogs.confirm(`${what}\n\nCorrection factor, target and maximum dose stay the same.`, { title: `Switch to ${target.name}?`, confirmText: `Use ${target.name}`, cancelText: "Cancel" });
    if (!ok) return;
    const fromId = prof.id;
    const done = switchProfile(state.settings, id);
    if (!done) return;
    diag.log("info", "settings", `Dosing profile ${done.from} → ${done.to}`);
    await saveState();
    afterProfileChange();
    showUndoToast(`Using ${done.to}`, async () => {
      if (!switchProfile(state.settings, fromId)) return;
      await saveState();
      afterProfileChange();
    });
  }
  bind("profiles-card", "click", async e => {
    if (e.target.closest("#profiles-start")) {
      if (!startProfiles(state.settings)) return;
      await saveState();
      afterProfileChange();
      return;
    }
    const sw = e.target.closest("[data-profile-switch]");
    if (sw) return askSwitchProfile(sw.dataset.profileSwitch);
    if (e.target.closest("#profiles-add")) {
      const act = activeProfile(state.settings);
      const name = await dialogs.prompt(`Name of the new profile, e.g. Holiday. It starts as a copy of ${act ? act.name : "the one in use"}.`, { title: "Add a profile", confirmText: "Add" });
      if (name == null) return;
      const problem = profileNameProblem(state.settings, name);
      if (problem) return dialogs.alert(problem, { title: "Add a profile" });
      if (!addProfile(state.settings, name)) return dialogs.alert(`There can be at most ${MAX_PROFILES} profiles.`, { title: "Add a profile" });
      await saveState(); renderProfilesCard(); renderAfterProfileEdit();
      return;
    }
    const cp = e.target.closest("[data-profile-copy]");
    if (cp) return askCopyProfile(cp.dataset.profileCopy);
    const rn = e.target.closest("[data-profile-rename]");
    if (rn) {
      const id = rn.dataset.profileRename, cur = profileList(state.settings).find(p => p.id === id);
      if (!cur) return;
      const name = await dialogs.prompt("New name for this profile.", { title: "Rename", value: cur.name, confirmText: "Save" });
      if (name == null) return;
      const problem = profileNameProblem(state.settings, name, id);
      if (problem) return dialogs.alert(problem, { title: "Rename" });
      renameProfile(state.settings, id, name);
      await saveState(); renderProfilesCard(); renderAfterProfileEdit();
      return;
    }
    const rm = e.target.closest("[data-profile-remove]");
    if (rm) {
      const id = rm.dataset.profileRemove, cur = profileList(state.settings).find(p => p.id === id);
      if (!cur) return;
      const last = profileList(state.settings).length <= 2;
      const ok = await dialogs.confirm(`Its ratios and usual basal doses will be deleted.${last ? " With only one profile left, profiles are switched off and the settings in use stay as they are." : ""}`, { title: `Remove ${cur.name}?`, confirmText: "Remove", cancelText: "Cancel" });
      if (!ok || !removeProfile(state.settings, id)) return;
      await saveState(); afterProfileChange();
      return;
    }
    if (e.target.closest("#profiles-stop")) {
      const act = activeProfile(state.settings);
      const ok = await dialogs.confirm(`You'll keep ${act ? act.name + "'s" : "the"} ratios and usual basal doses; the other profiles are deleted.`, { title: "Stop using profiles?", confirmText: "Stop using", cancelText: "Cancel" });
      if (!ok || !stopProfiles(state.settings)) return;
      await saveState(); afterProfileChange();
    }
  });
  // 2.116.0: make one profile the same as another (e.g. Bologna back to London). Pick the source (straight away when there is
  // only one other), see what changes, confirm, Undo.
  async function askCopyProfile(targetId) {
    const list = profileList(state.settings), target = list.find(p => p.id === targetId);
    const others = list.filter(p => p.id !== targetId);
    if (!target || !others.length) return;
    let sourceId = others.length === 1 ? others[0].id : null;
    if (!sourceId) {
      sourceId = await new Promise(resolve => {
        let picked = null;
        const api = supplySheet({
          id: "profcopy", title: `Copy into ${target.name}`,
          body: `<p class="basal-hint">Which profile's ratios and usual basal doses should ${escapeHtml(target.name)} take? You'll see what changes before anything is saved.</p>${supChoices("profile-src", others.map(o => ({ id: o.id, label: o.name })), "Copy from")}`,
          onClose() { resolve(picked); }
        });
        api.backdrop.addEventListener("click", e => { const b = e.target.closest("[data-profile-src]"); if (b) { picked = b.dataset.profileSrc; api.close(); } });
      });
      if (!sourceId) return;
    }
    const source = list.find(p => p.id === sourceId);
    if (!source) return;
    const tv = valuesOf(state.settings, targetId), sv = valuesOf(state.settings, sourceId);
    let lines = [];
    try { lines = dosingChanges({ ...state.settings, ...tv }, { ...state.settings, ...sv }, { glucoseUnit: unitLabel() }); } catch (e) { diag.log("warn", "settings", "Couldn't compare profiles: " + ((e && e.message) || e)); }
    if (!lines.length && JSON.stringify(tv) === JSON.stringify(sv)) return dialogs.alert(`${target.name} already has the same ratios and usual basal doses as ${source.name}.`, { title: "Nothing to copy" });
    const what = lines.length ? `In ${target.name}, these change:\n\n${lines.slice(0, 14).join("\n")}${lines.length > 14 ? `\n…and ${lines.length - 14} more` : ""}` : `Only range times, days or colours change.`;
    const inUse = target.active ? `\n\n${target.name} is in use, so your next dose uses these.` : "";
    const ok = await dialogs.confirm(`${what}${inUse}`, { title: `Copy ${source.name} into ${target.name}?`, confirmText: "Copy", cancelText: "Cancel" });
    if (!ok) return;
    if (!copyProfile(state.settings, targetId, sourceId)) return;
    diag.log("info", "settings", `Dosing profile ${source.name} copied into ${target.name}`);
    await saveState();
    afterProfileChange();
    showUndoToast(`${target.name} now matches ${source.name}`, async () => {
      if (!profilesOn(state.settings)) return;
      const t = state.settings.dosingProfiles.list.find(x => x.id === targetId);
      if (!t) return;
      for (const k of Object.keys(tv)) t[k] = structuredClone(tv[k]);
      if (state.settings.dosingProfiles.active === targetId) for (const k of Object.keys(tv)) state.settings[k] = structuredClone(tv[k]);
      await saveState();
      afterProfileChange();
    });
  }
  function renderAfterProfileEdit() { recompute(); }   // the Calculator's pill shows the profile's name

  function renderSettings() {
    if (el("set-check-after")) el("set-check-after").value = String(Number(state.settings.checkAfterHours) || 0);
    showSettingsPanel();
    renderDosingSections();   // 2.92.1
    renderProfilesCard();     // 2.115.0
    renderTimeline();
    renderTimeRatioList();
    renderActivityRatioList();
    fillCorrectionForm();
    el("export-count-label").textContent = `${state.library.length} foods, ${state.recipes.length} recipes`;
    renderPaletteGrid();
    renderBackgroundSection();
    renderLayoutSection();
    renderStatusPanel();
    renderInsulinCarbSettings();
    el("dark-mode-toggle").checked = state.settings.darkMode;
    el("dark-mode-toggle").disabled = state.settings.darkModeAuto;
    el("show-recent-meals-toggle").checked = state.settings.showRecentMeals !== false;
    el("dark-mode-auto-toggle").checked = state.settings.darkModeAuto;
    renderAccountSection();
    renderNightscoutSection();
    renderBackupsSection();
    renderDiagSection();

    renderPrivacySection();
  }

  const BG_PRESETS = ["#F4F5F7", "#E1EDF7", "#EDE5F5", "#E5EFE7", "#F7E8E6", "#E7E9EC"];


  // 2.102.0: a summary tile with a small coloured icon (Trends, Glucose, Day, Calories). The value takes the icon's colour,
  // except a warning, which stays amber.
  function statTile(value, unit, label, warn, icon) {
    const spec = icon && CARD_ICONS[icon];
    const zero = value === 0 || value === "0";   // nothing to flag: shown soft, never in an alarm colour
    return `<div class="trend-stat-card${warn ? " trend-stat-card--warn" : ""}${spec ? ` trend-stat-card--tinted tint--${spec[1]}` : ""}${zero && !warn ? " trend-stat-card--zero" : ""}">${spec ? `<span class="trend-stat-card__icon" aria-hidden="true">${iconSvg(spec[0])}</span>` : ""}<div class="trend-stat-card__value">${value}${unit ? `<span class="trend-stat-card__unit">${unit}</span>` : ""}</div><div class="trend-stat-card__label">${label}</div></div>`;
  }
  function statusRow(label, dotClass, detail) {
    return `<div class="status-row">${statusIcon(label, dotClass)}<div><p class="status-row__title">${label}</p><p class="status-row__detail">${detail}</p></div></div>`;
  }

  // ---- Automatic local backups ----
  async function renderBackupsSection() {
    const box = el("backups-list");
    if (!box) return;
    if (!backups.available()) { box.innerHTML = '<p class="panel-card__hint">Local backups aren\'t available in this browser.</p>'; return; }
    let list = [];
    try { list = await backups.list(); } catch (e) { box.innerHTML = '<p class="panel-card__hint">Couldn\'t read the backup store.</p>'; return; }
    if (list.length === 0) { box.innerHTML = '<p class="panel-card__hint">No snapshots yet. One is taken automatically as you use the app.</p>'; return; }
    const reasonText = { auto: "Automatic", manual: "Manual", "before-merge": "Before a sync merge", "before-sign-in-merge": "Before signing in", "before-restore": "Before a restore", "before-import": "Before an import", "before-delete": "Before delete-all" };
    box.innerHTML = list.map(b => `
      <div class="backup-row">
        <div class="backup-row__main">
          <p class="backup-row__title">${escapeHtml(new Date(b.ts).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}, ${escapeHtml(reasonText[b.reason] || b.reason)}</p>
          <p class="backup-row__sub">${b.meals} meals, ${b.foods} foods${b.encrypted ? ", encrypted" : ""}</p>
        </div>
        <button type="button" data-restore="${b.ts}">Restore</button>
      </div>`).join("");
  }
  bind("backups-list", "click", e => {
    const btn = e.target.closest("[data-restore]");
    if (btn) restoreSnapshot(Number(btn.dataset.restore));
  });
  bind("btn-backup-now", "click", async () => {
    await snapshotNow("manual");
    renderBackupsSection();
    dialogs.alert("Snapshot saved on this device.", { title: "Backed up" });
  });
  async function restoreSnapshot(ts) {
    const snap = await backups.get(ts);
    if (!snap) { await dialogs.alert("That snapshot is no longer available."); return; }
    const when = new Date(ts).toLocaleString();
    const ok = await dialogs.confirm(`Go back to how everything was on ${when}?\n\nMeals, foods and settings added or changed since then will be undone (a snapshot of the current state is taken first, so you can undo this).`, { title: "Restore backup", confirmText: "Restore", danger: true });
    if (!ok) return;
    let json = snap.data;
    try {
      if (snap.encrypted) {
        if (!encryptionKey) { await dialogs.alert("That snapshot is encrypted with your passphrase, which isn't unlocked right now.", { title: "Can't restore" }); return; }
        json = await decryptString(encryptionKey, JSON.parse(snap.data));
      }
      const parsed = JSON.parse(json);
      await snapshotNow("before-restore");
      state = prepareRestoredState(parsed, state, defaultState);
      stateFp = makeFingerprint(state);
      await saveStateRaw(state, encryptionKey);
      if (currentUser) await saveStateCloud(true);
      diag.log("info", "backup", `Restored snapshot from ${when}: ${state.history.length} meals`);
      renderEverything();
      await dialogs.alert(`Restored: ${entryCountText(state.history)}, ${state.library.length} foods.`, { title: "Backup restored" });
    } catch (e) {
      diag.log("error", "backup", "Restore failed: " + ((e && e.message) || e));
      await dialogs.alert("That snapshot couldn't be read, so nothing was changed.", { title: "Restore failed" });
    }
  }

  // ---- Diagnostics ----
  async function diagContext() {
    let nsHost = "not set up";
    try { if (nightscoutConfigured()) nsHost = new URL(nightscoutBaseUrl()).host; } catch (e) { nsHost = "invalid URL"; }
    const sw = "serviceWorker" in navigator ? (navigator.serviceWorker.controller ? "controlled" : "not controlling") : "unsupported";
    let glucoseRows = "n/a (signed out)";
    if (supabaseClient && currentUser) {
      try {
        const { count, error } = await supabaseClient.from("glucose_readings").select("*", { count: "exact", head: true }).eq("user_id", currentUser.id);
        glucoseRows = error ? `error: ${error.message}` : String(count);
      } catch (e) { glucoseRows = `error: ${(e && e.message) || e}`; }
    }
    return {
      version: CHANGELOG[0].version,
      "schema": SCHEMA_VERSION,
      "user agent": navigator.userAgent,
      "online": navigator.onLine,
      "installed app": (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true,
      "time zone offset (min)": new Date().getTimezoneOffset(),
      "cloud": currentUser ? "signed in" : (supabaseClient ? "signed out" : "not configured"),
      "cloud sync pending": cloudSyncPending,
      "cloud row updated_at": cloud.lastUpdatedAt || "unknown",
      "meals / foods / recipes": `${state.history.length} / ${state.library.length} / ${state.recipes.length}`,
      "data check": summarizeProblems(validateState(state)),
      "nightscout host": nsHost,
      "nightscout format": nsFormat(),
      "nightscout read": nightscoutReadStatus.at ? `${nightscoutReadStatus.ok ? "ok" : "failed"} via ${nightscoutReadStatus.via} - ${nightscoutReadStatus.message}` : "not checked",
      "nightscout write": nightscoutWriteStatus.at ? `${nightscoutWriteStatus.ok ? "ok" : "failed"} via ${nightscoutWriteStatus.via} - ${nightscoutWriteStatus.message}` : "not checked",
      "outbox jobs": nsOutbox.count(),
      "outbox last error": nsOutbox.lastError() || "none",
      "glucose readings stored": glucoseRows,
      "service worker": sw
    };
  }
  function renderDiagSection() {
    const n = diag.count(), errs = diag.errorCount();
    const stuck = syncStuckNow ? `Sync needs attention: ${currentSyncSummary().rows.filter(r => r.level === "problem" || r.level === "pending").map(r => r.text).join(" ")} ` : "";
    el("diag-summary").textContent = stuck + (n === 0 ? "Nothing logged yet." : `${n} recent events recorded${errs ? `, ${errs} of them errors` : ""}. The report never includes your meals, glucose or tokens.`);
  }
  function copyText(text) { return platform.clipboard.copy(text); }
  // A readable view of the log: newest first, repeats folded together, errors and warnings picked out.
  function openLogSheet() {
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    const draw = errorsOnly => {
      const entries = diag.entries(), health = logHealth(entries);
      const rows = groupEvents(entries, { errorsOnly });
      backdrop.innerHTML = `
        <div class="sheet">
          <div class="sheet-head">
            <h2>Event log</h2>
            <button class="sheet-close" id="lg-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
          </div>
          <p class="panel-card__hint">${health.errors} error${health.errors === 1 ? "" : "s"}, ${health.warnings} warning${health.warnings === 1 ? "" : "s"} recorded. Your meals, glucose and tokens are never logged.</p>
          <label class="toggle-row log-filter"><span>Problems only</span><span class="switch"><input type="checkbox" id="lg-errors" ${errorsOnly ? "checked" : ""}><span class="switch__track"></span></span></label>
          ${rows.length ? rows.map(r => `
            <div class="log-row log-row--${escapeAttr(r.level)}">
              <div class="log-row__head"><span class="log-row__area">${escapeHtml(r.areaName)}</span>${r.count > 1 ? `<span class="log-row__count">×${r.count}</span>` : ""}<span class="log-row__ago">${escapeHtml(r.ago)}</span></div>
              <div class="log-row__msg">${escapeHtml(r.msg)}</div>
            </div>`).join("") : `<p class="panel-card__hint">${errorsOnly ? "No problems recorded." : "Nothing logged yet."}</p>`}
        </div>`;
    };
    draw(false);
    openSheet(backdrop);
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop || e.target.closest("#lg-close")) closeSheet(backdrop);
    });
    backdrop.addEventListener("change", e => { if (e.target.id === "lg-errors") draw(e.target.checked); });
  }
  bind("btn-diag-view", "click", openLogSheet);
  bind("btn-diag-copy", "click", async () => {
    const ok = await copyText(diag.report(await diagContext()));
    dialogs.alert(ok ? "Copied. Paste it into a message to share it." : "Couldn't copy automatically on this device.", { title: ok ? "Report copied" : "Copy failed" });
  });
  bind("btn-diag-clear", "click", async () => {
    if (await dialogs.confirm("Clear the diagnostics log?", { confirmText: "Clear" })) { diag.clear(); renderDiagSection(); }
  });

  async function renderStatusPanel() {
    const rows = [];

    // Cloud sync
    if (!supabaseClient) {
      rows.push(statusRow("Cloud sync", "off", "Not set up — everything stays only on this device."));
    } else if (!currentUser) {
      rows.push(statusRow("Cloud sync", "off", "Not signed in — everything stays only on this device."));
    } else if (cloud.blocked) {
      rows.push(`<div class="status-row">${statusIcon("Cloud sync", "error")}<div><p class="status-row__title">Cloud Sync</p><p class="status-row__detail">Paused — your history would have dropped from ${cloud.blocked.fromCount} to ${cloud.blocked.toCount} entries, which looks like a bug rather than something you did on purpose. Nothing has been synced to protect your data. If you genuinely meant to clear your history, you can override this below.</p><button class="dashed-btn" id="btn-force-sync" type="button" style="margin-top:8px;">Sync anyway</button></div></div>`);
    } else if (!cloudLoadStatus.ok) {
      rows.push(statusRow("Cloud sync", "error", cloudLoadStatus.message));
    } else if (cloudSyncPending) {
      rows.push(statusRow("Cloud sync", "warn", `Offline — changes saved on this device, will sync automatically.`));
    } else {
      rows.push(statusRow("Cloud sync", "ok", `Signed in as ${escapeHtml(currentUser.email || "")}${cloudLoadStatus.at ? ", checked " + timeAgo(cloudLoadStatus.at) : ""}<br>Account ID: ${escapeHtml(currentUser.id || "unknown")}<br>${entryCountText(state.history)} loaded, ${state.library.length} food${state.library.length === 1 ? "" : "s"} in library`));
    }

    // Nightscout -- read and write tracked separately, reflecting the most
    // recent REAL attempt (not just a manual test), including which path
    // (Supabase proxy vs. direct) actually worked.
    if (!nightscoutConfigured()) {
      rows.push(statusRow("Nightscout read", "off", "Not set up."));
      rows.push(statusRow("Nightscout write", "off", "Not set up."));
    } else {
      if (!nightscoutReadStatus.at) {
        rows.push(statusRow("Nightscout read", "off", `Not checked yet — use "Fetch from Nightscout" on the Calculator, or Test Connection below.`));
      } else if (nightscoutReadStatus.ok) {
        const via = nightscoutReadStatus.via === "proxy" ? "via Supabase proxy" : "via direct request";
        rows.push(statusRow("Nightscout read", "ok", `Working ${via}, checked ${timeAgo(nightscoutReadStatus.at)}`));
      } else {
        rows.push(statusRow("Nightscout read", "error", `${escapeHtml(nightscoutReadStatus.message)}, checked ${timeAgo(nightscoutReadStatus.at)}`));
      }

      const queueLen = nsOutbox.count();
      if (!nightscoutWriteStatus.at) {
        rows.push(statusRow("Nightscout write", "off", "Not checked yet — log a meal, or use Test Connection below."));
      } else if (queueLen > 0) {
        rows.push(statusRow("Nightscout write", "warn", `${queueLen} entr${queueLen === 1 ? "y" : "ies"} waiting to sync, last attempt ${timeAgo(nightscoutWriteStatus.at)}: ${escapeHtml(nightscoutWriteStatus.message)}`));
      } else if (nightscoutWriteStatus.ok) {
        const via = nightscoutWriteStatus.via === "proxy" ? "via Supabase proxy" : "via direct request";
        rows.push(statusRow("Nightscout write", "ok", `Working ${via}, last synced ${timeAgo(nightscoutWriteStatus.at)}`));
      } else {
        rows.push(statusRow("Nightscout write", "error", `${escapeHtml(nightscoutWriteStatus.message)}, checked ${timeAgo(nightscoutWriteStatus.at)}`));
      }
    }

    // Apple Health workouts (Health Webhook)
    if (currentUser && healthImportStatus.setUp !== false && healthImportStatus.at) {
      const last = healthImportStatus.lastAt ? `, last added ${timeAgo(healthImportStatus.lastAt)}` : "";
      if (healthImportStatus.ok) rows.push(statusRow("Apple Health workouts", "ok", `Checked ${timeAgo(healthImportStatus.at)}${last}`));
      else rows.push(statusRow("Apple Health workouts", "error", `${escapeHtml(healthImportStatus.message)}, checked ${timeAgo(healthImportStatus.at)}`));
    }

    // Offline app cache (service worker)
    if (!("serviceWorker" in navigator)) {
      rows.push(statusRow("Offline access", "off", "Not supported in this browser."));
    } else {
      const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
      if (reg && reg.active) rows.push(statusRow("Offline access", "ok", "Active — the app can open without a connection."));
      else rows.push(statusRow("Offline access", "warn", "Not active yet — open the app once more with a connection to enable it."));
    }

    el("status-panel-list").innerHTML = rows.join("");
    const forceBtn = document.getElementById("btn-force-sync");
    if (forceBtn) forceBtn.addEventListener("click", forceSyncNow);
  }
  bind("btn-status-refresh", "click", async () => { renderStatusPanel(); await importHealthWorkouts({ force: true }); renderStatusPanel(); });

  const INSULIN_PRESETS = {
    rapid: { peakMinutes: 75, diaMinutes: 360 },
    fiasp: { peakMinutes: 55, diaMinutes: 360 }
  };

  function renderInsulinCarbSettings() {
    const im = state.settings.insulinModel;
    const ca = state.settings.carbAbsorptionMinutes;
    document.querySelectorAll("#insulin-preset-buttons .insulin-preset-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.preset === im.preset);
    });
    el("insulin-peak-input").value = im.peakMinutes;
    el("insulin-dia-input").value = im.diaMinutes;
    el("carb-abs-high").value = ca.high;
    el("carb-abs-medium").value = ca.medium;
    el("carb-abs-low").value = ca.low;
    el("carb-abs-unknown").value = ca.unknown;
    el("iob-aware-correction-toggle").checked = state.settings.iobAwareCorrection;
    el("reduce-below-target-toggle").checked = !!state.settings.reduceBelowTarget;
    renderBasalPlanSettings();
    renderBasalUsualSettings();
    renderBasalActivitySettings();
    renderIdealRuleSettings();
    renderPenSettings();
    renderCalorieSettings();
    el("use-learned-abs-toggle").checked = !!state.settings.useLearnedAbsorption;
    const L = state.settings.learnedAbsorption;
    const names = { high: "High GI", medium: "Medium GI", low: "Low GI", unknown: "No GI data" };
    el("learned-abs-result").innerHTML = !L ? "Nothing learned yet." :
      Object.keys(names).map(k => L[k] ? `${names[k]}: <b>${L[k].minutes} min</b> (from ${L[k].n} meals)` : `${names[k]}: not enough yet (${(L.counts && L.counts[k]) || 0} of 3 meals)`).join("<br>") +
      `<br><span style="opacity:.8">Learned ${new Date(L.at).toLocaleDateString()}</span>`;
  }
  bind("use-learned-abs-toggle", "change", e => {
    state.settings.useLearnedAbsorption = e.target.checked;
    saveState();
    renderActivePanel();
    if (e.target.checked && !state.settings.learnedAbsorption) el("btn-learn-abs").click();
  });
  bind("btn-learn-abs", "click", async () => {
    const btn = el("btn-learn-abs"), label = btn.textContent;
    btn.disabled = true; btn.textContent = "Reading your history…";
    const r = await refreshLearnedAbsorption().catch(e => ({ ok: false, reason: String(e && e.message || e) }));
    btn.disabled = false; btn.textContent = label;
    if (!r.ok) el("learned-abs-result").textContent = `Couldn't learn: ${r.reason}`;
  });

  bind("iob-aware-correction-toggle", "change", e => {
    state.settings.iobAwareCorrection = e.target.checked;
    saveState();
    recompute();
  });
  bind("reduce-below-target-toggle", "change", e => {
    state.settings.reduceBelowTarget = e.target.checked;
    saveState();
    recompute();
  });

  // ---- Suggest less basal after activity (2.56.0) ----
  // His own rule: a percentage, a minimum activity length and how far back to look. Read through basalActivityRule so a
  // missing or odd value can never reach the sheet. Off, or on without a percentage, means no suggestion is ever shown.
  // ---- Usual basal doses (2.61.0) ----
  // ---- Basal insulin and schedule (2.89.1) ----
  // Which insulin, twice or once a day, and for once a day which time. Buttons and the select update in place.
  function renderBasalPlanSettings() {
    const sel = el("basal-plan-insulin");
    if (!sel) return;
    const p = basalPlan(state.settings.basalPlan);
    sel.value = p.insulin || "";
    el("basal-plan-other-field").hidden = p.insulin !== "other";
    const other = el("basal-plan-other");
    if (document.activeElement !== other) other.value = p.customName;
    document.querySelectorAll("#basal-plan-perday [data-perday]").forEach(b => { const on = Number(b.dataset.perday) === p.perDay; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
    document.querySelectorAll("#basal-plan-once [data-once]").forEach(b => { const on = b.dataset.once === p.onceSlot; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
    el("basal-plan-once-field").hidden = p.perDay !== 1;
    const name = planName(p);
    el("basal-plan-status").textContent = !name
      ? "Not set: basal doses are logged morning and evening, with no insulin name."
      : `${name}, ${p.perDay === 1 ? `once a day in the ${p.onceSlot === "am" ? "morning" : "evening"}` : "twice a day (morning and evening)"}. New basal doses are saved as ${name}.` +
        (p.legacyInsulin && p.legacyInsulin !== p.insulin ? ` Doses logged before you chose an insulin count as ${insulinName(p.legacyInsulin)}.` : "");
  }
  async function saveBasalPlan(patch) {
    const before = basalPlan(state.settings.basalPlan);
    const next = updatePlan(before, patch);
    if (JSON.stringify(next) === JSON.stringify(before)) { renderBasalPlanSettings(); return; }
    state.settings.basalPlan = next;
    saveState();
    renderBasalPlanSettings(); renderBasalUsualSettings(); renderPenNotice(); renderPenSettings(); renderHistory();
    // A different insulin comes in a different pen: offer to start one, at that insulin's usual pen size
    const pen = pensRule(state.settings.pens).basal;
    if (next.insulin && next.insulin !== before.insulin && pen.enabled && pen.insulin !== next.insulin) {
      const info = insulinInfo(next.insulin), size = info && next.insulin !== "other" ? info.pen : pen.capacity;
      if (await dialogs.confirm(`Start a new ${insulinName(next.insulin, next.customName)} pen now (${size} units)? Choose Not yet if you're finishing the old pen first: tap New pen in Insulin pens when you start it.`, { title: "New basal pen?", confirmText: "Start new pen", cancelText: "Not yet" })) {
        const all = pensRule(state.settings.pens);
        const at = Date.now();
        all.basal = { ...newPen({ ...all.basal, capacity: size }, at), insulin: next.insulin };
        state.settings.pens = all;
        supplyUsePen("basal", next.insulin, at);   // 2.91.0
        saveState(); renderPenSettings(); renderPenNotice();
      }
    }
  }
  bind("basal-plan-insulin", "change", e => saveBasalPlan({ insulin: e.target.value || null }));
  bind("basal-plan-other", "change", e => saveBasalPlan({ customName: e.target.value }));
  bind("basal-plan-perday", "click", e => { const b = e.target.closest("[data-perday]"); if (b) saveBasalPlan({ perDay: Number(b.dataset.perday) }); });
  bind("basal-plan-once", "click", e => { const b = e.target.closest("[data-once]"); if (b) saveBasalPlan({ onceSlot: b.dataset.once }); });

  function renderBasalUsualSettings() {
    const b = basalBaseline(state.settings.basalBaseline);
    const p = basalPlan(state.settings.basalPlan), slots = planSlots(p);
    for (const slot of ["am", "pm"]) {
      const inp = el(`basal-usual-${slot}`);
      if (!inp) continue;
      inp.value = b[slot] == null ? "" : String(b[slot]);   // drawn after each change, so it always shows what is saved
      const field = inp.closest(".field");
      if (field) field.hidden = !slots.includes(slot);   // 2.89.1: once a day shows only that dose
    }
    const title = el("basal-usual-card") && el("basal-usual-card").querySelector(".panel-card__title-text");   // 2.92.1: beside its badge
    if (title) title.textContent = p.insulin ? `Usual ${planName(p)} ${p.perDay === 1 ? "dose" : "doses"}` : "Usual basal doses";
    const status = el("basal-usual-status");
    if (!status) return;
    const match = sameBasalKind(p);
    const last = sl => lastBasalDose(state.history, sl, match);
    const lastText = slots.map(sl => { const l = last(sl); return l && `${sl === "am" ? "morning" : "evening"} ${l.units}u`; }).filter(Boolean).join(", ");
    const set = slots.filter(sl => b[sl] != null);
    status.textContent = !set.length
      ? (lastText ? `Not set yet: the basal sheet starts from your last ${slots.length === 1 ? "dose" : "doses"} (${lastText}).` : "Not set yet.")
      : `Total ${Math.round(set.reduce((t, sl) => t + b[sl], 0) * 100) / 100}u a day${set.length < slots.length ? ` (only the ${set[0] === "am" ? "morning" : "evening"} one is set)` : ""}.`;
  }
  // Empty clears it (back to "start from the last dose"); something that isn't a dose above 0 keeps what is saved.
  const saveBasalUsual = slot => {
    const inp = el(`basal-usual-${slot}`);
    const raw = inp.value.trim();
    const cur = basalBaseline(state.settings.basalBaseline);
    let v;
    if (raw === "") v = null;
    else { v = basalBaseline({ [slot]: parseDecimalInput(raw) })[slot]; if (v == null) { renderBasalUsualSettings(); return; } }
    if (cur[slot] !== v) { state.settings.basalBaseline = { ...cur, [slot]: v }; saveState(); }
    renderBasalUsualSettings();
    renderBasalActivitySettings();
    renderIdealRuleSettings();
  };
  bind("basal-usual-am", "change", () => saveBasalUsual("am"));
  bind("basal-usual-pm", "change", () => saveBasalUsual("pm"));

  // ---- Pen picture (2.93.0) ----
  // A drawn insulin pen whose window holds what is left: full when new, emptying toward the needle as doses are taken.
  // Colour: the section's blue, amber when running low, red when probably empty. The level glides to a new value (CSS
  // transition, once per change: nothing loops, so no extra battery use; off with Reduce Motion).
  // 2.100.2: pens in their maker's colours. The bolus pen is NovoRapid (orange on Novo blue); a basal pen follows its insulin:
  // Levemir green on Novo blue, Lantus purple on SoloStar grey; any other basal keeps the app's purple.
  // (declarations only, no const: the start-up pen notice draws pens before this line runs)
  function isPenBrand(insulin) { return insulin === "levemir" || insulin === "lantus"; }
  function penBrand(kind, insulin) { return kind === "bolus" ? "novorapid" : isPenBrand(insulin) ? insulin : ""; }
  function basalTone(insulin, i) { return isPenBrand(insulin) ? insulin : i % 2 ? "basal2" : "basal"; }
  function penBrandClass(kind) { const b = penBrand(kind, kind === "basal" ? basalPlan(state.settings.basalPlan).insulin : ""); return b ? ` pen-graphic--${b}` : ""; }
  function penPictureSvg(fraction, kind) {
    const ticks = Array.from({ length: 9 }, (_, i) => { const x = 62 + i * 14; return `<line x1="${x}" y1="${i % 2 ? 31 : 29}" x2="${x}" y2="37" class="pen-svg__tick"/>`; }).join("");
    const grooves = [258, 264, 270, 276].map(x => `<line x1="${x}" y1="17" x2="${x}" y2="39" class="pen-svg__groove"/>`).join("");
    return `<svg class="pen-svg" viewBox="0 0 300 56" role="presentation" focusable="false">
      <line x1="2" y1="28" x2="22" y2="28" class="pen-svg__needle"/>
      <rect x="20" y="21" width="14" height="14" rx="3" class="pen-svg__hub"/>
      <rect x="32" y="11" width="220" height="34" rx="12" class="pen-svg__body"/>
      <rect x="50" y="18" width="150" height="20" rx="6" class="pen-svg__window"/>
      <rect x="50" y="18" width="150" height="20" rx="6" class="pen-svg__liquid" style="transform: scaleX(${Math.max(0, Math.min(1, fraction))})"/>
      <rect x="50" y="18" width="150" height="7" rx="3.5" class="pen-svg__shine"/>
      ${ticks}
      <rect x="250" y="13" width="34" height="30" rx="7" class="pen-svg__dial"/>
      ${grooves}
      <rect x="283" y="19" width="12" height="18" rx="4" class="pen-svg__button"/>
    </svg>`;
  }
  function penFraction(s) { const cap = s && s.rule && s.rule.capacity; return s && s.tracking && cap > 0 ? Math.max(0, Math.min(1, s.left / cap)) : 0; }   // a declaration: the start-up notice uses it
  function drawPenPicture(kind, s) {
    const box = el(`pen-${kind}-graphic`);
    if (!box) return;
    const f = penFraction(s);
    box.hidden = !(s && s.tracking);
    box.classList.toggle("pen-graphic--low", !!(s && s.tracking && s.reason && !s.empty));
    box.classList.toggle("pen-graphic--empty", !!(s && s.empty));
    for (const b of ["novorapid", "levemir", "lantus"]) box.classList.toggle(`pen-graphic--${b}`, penBrandClass(kind) === ` pen-graphic--${b}`);
    if (!box.firstElementChild) {
      box.innerHTML = penPictureSvg(0, kind);   // drawn empty, then filled: the level rises the first time it is seen
      requestAnimationFrame(() => requestAnimationFrame(() => { const l = box.querySelector(".pen-svg__liquid"); if (l) l.style.transform = `scaleX(${f})`; }));
    } else {
      const l = box.querySelector(".pen-svg__liquid");
      if (l) l.style.transform = `scaleX(${f})`;
    }
  }

  // ---- Insulin pens (2.87.0) ----
  // Fields are updated in place (never rebuilt from their own handlers, 2.45.3); a value that isn't valid keeps what is saved.
  const penDay = ts => `${new Date(ts).toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${formatTime(ts)}`;
  function savePen(kind, patch) {
    const all = pensRule(state.settings.pens);
    const next = { ...all, [kind]: penRule({ ...all[kind], ...patch }) };
    if (JSON.stringify(next) !== JSON.stringify(all)) { state.settings.pens = next; saveState(); }
    renderPenNotice();
  }
  function renderPenSettings(skip = null) {
    renderSupplySettings();
    renderSensorSettings();   // 2.95.0
    queueDosingSummaries();   // 2.92.1: the section summaries follow the pens and supplies   // 2.91.0: spare pens and needles follow the pens
    for (const kind of ["bolus", "basal"]) {
      const tg = el(`pen-${kind}-toggle`);
      if (!tg) continue;
      const r = pensRule(state.settings.pens)[kind];
      tg.checked = r.enabled;
      el(`pen-${kind}-fields`).hidden = !r.enabled;
      const sizeSel = el(`pen-${kind}-size`);
      if (skip !== sizeSel) sizeSel.value = PEN_SIZES.includes(r.capacity) && !penOtherOpen[kind] ? String(r.capacity) : "other";
      el(`pen-${kind}-other-field`).hidden = sizeSel.value !== "other";
      const set = (id, v) => { const f = el(id); if (f && f !== skip) f.value = v; };
      set(`pen-${kind}-other`, String(r.capacity));
      set(`pen-${kind}-started`, r.startedAt ? toDatetimeLocalValue(r.startedAt) : "");
      set(`pen-${kind}-discard`, r.discardDays == null ? "" : String(r.discardDays));
      set(`pen-${kind}-alert`, String(r.alertDays));   // 2.124.0
      const s = penStatusFor(kind);
      const statusEl = el(`pen-${kind}-status`), det = el(`pen-${kind}-detail`);
      statusEl.classList.toggle("pen-status--low", !!(s.tracking && s.reason));
      drawPenPicture(kind, s);   // 2.93.0
      if (!s.tracking) { statusEl.textContent = "Tap New pen when you start one."; det.textContent = ""; continue; }
      statusEl.textContent = penSummary(s);
      const n = s.injections;
      const penIns = kind === "basal" && r.insulin ? `${insulinName(r.insulin, basalPlan(state.settings.basalPlan).customName)} pen. ` : "";
      det.textContent = `${penIns}Started ${penDay(s.startedAt)} with ${s.start}u (day ${s.daysInUse + 1}). Since then: ${n} ${n === 1 ? "injection" : "injections"}, ${s.used}u of insulin.` +
        (s.perDay ? ` You use about ${Math.round(s.perDay * 10) / 10}u a day.` : "");
    }
  }
  for (const kind of ["bolus", "basal"]) {
    bind(`pen-${kind}-toggle`, "change", e => {
      const r = pensRule(state.settings.pens)[kind];
      // Switching on for the first time counts from a full pen started now; "Set units left" fixes a pen already in use.
      savePen(kind, e.target.checked ? (r.startedAt ? { enabled: true } : { ...newPen(r, Date.now()), insulin: penInsulin(kind) }) : { enabled: false });
      renderPenSettings();
    });
    bind(`pen-${kind}-size`, "change", e => {
      const v = e.target.value;
      penOtherOpen[kind] = v === "other";
      if (v !== "other") savePen(kind, { capacity: Number(v) });
      renderPenSettings(e.target);
      if (v === "other") { const f = el(`pen-${kind}-other`); f.focus(); }
    });
    bind(`pen-${kind}-other`, "change", e => {
      const n = parseDecimalInput(e.target.value);
      const ok = n >= 1 && n <= 3000;
      if (ok) savePen(kind, { capacity: n });
      renderPenSettings(ok && document.activeElement === e.target ? e.target : null);   // not a size: show the saved one again
    });
    bind(`pen-${kind}-started`, "change", e => {
      const ts = new Date(e.target.value).getTime();
      if (Number.isFinite(ts) && ts <= Date.now() + 5 * 60000) savePen(kind, { startedAt: ts });
      renderPenSettings(e.target);   // the iPhone wheel fires change while open: leave this field alone until it is left
    });
    // Leaving a box always shows what is saved (a cleared or invalid value is never kept, 2.45.4)
    for (const f of ["other", "started", "discard", "alert"]) bind(`pen-${kind}-${f}`, "focusout", () => renderPenSettings());
    bind(`pen-${kind}-discard`, "change", e => {
      const raw = e.target.value.trim(), n = parseDecimalInput(raw);
      const ok = raw === "" || (n >= 1 && n <= 365);
      if (ok) savePen(kind, { discardDays: raw === "" ? null : n });
      renderPenSettings(ok && document.activeElement === e.target ? e.target : null);
    });
    // 2.124.0: how many days ahead the "running low" notice comes up (whole days, 0 to 30; 0 = no days warning)
    bind(`pen-${kind}-alert`, "change", e => {
      const raw = e.target.value.trim(), n = parseDecimalInput(raw);
      const ok = Number.isInteger(n) && n >= 0 && n <= PEN_ALERT_MAX;
      if (ok) savePen(kind, { alertDays: n });
      renderPenSettings(ok && document.activeElement === e.target ? e.target : null);
    });
    bind(`pen-${kind}-new`, "click", () => startNewPen(kind));
    bind(`pen-${kind}-set`, "click", async () => {
      const r = pensRule(state.settings.pens)[kind], s = penStatusFor(kind);
      const raw = await dialogs.prompt(`How many units are in your ${kind} pen right now? Read it off the pen, up to ${r.capacity}u.`, {
        title: "Units left in the pen", value: s.tracking ? String(Math.max(0, Math.floor(s.left))) : String(r.capacity), confirmText: "Save" });
      if (raw == null) return;
      const next = setUnitsLeft(r, parseDecimalInput(String(raw)), Date.now());
      if (!next) { await dialogs.alert(`That isn't a number from 0 to ${r.capacity}. Nothing was changed.`, { title: "Units left in the pen" }); return; }
      const before = structuredClone(pensRule(state.settings.pens));
      savePen(kind, next); renderPenSettings();
      showUndoToast(`${PEN_NAMES[kind]}: ${next.startUnits}u left`, () => { state.settings.pens = before; saveState(); renderPenNotice(); renderPenSettings(); });
    });
  }

  function renderBasalActivitySettings() {
    const rule = basalActivityRule(state.settings.basalActivity);
    el("basal-activity-toggle").checked = rule.enabled;
    el("basal-activity-fields").hidden = !rule.enabled;
    el("basal-activity-pct").value = rule.reducePct == null ? "" : rule.reducePct;
    el("basal-activity-min").value = rule.minMinutes;
    el("basal-activity-lookback").value = rule.lookbackMin;
    const status = el("basal-activity-status");
    if (rule.reducePct == null) { status.textContent = "Set the percentage to start seeing suggestions."; return; }
    const nowSlot = basalSlotForTime(Date.now());
    const start = basalStartDose(state.settings.basalBaseline, lastBasalDose(state.history, nowSlot), nowSlot);
    const base = start ? start.units : 10;
    const s = basalActivitySuggestion(base, rule, state.settings.rounding);
    status.textContent = `Example: after ${rule.minMinutes} min or more of moderate or hard activity in the ${rule.lookbackMin} min before a dose, ${s.fromUnits}u would be suggested as ${s.units}u (${rule.reducePct}% less, rounded to your ${state.settings.rounding}-unit step).`;
  }
  // ---- Ratio suggestions in Trends (2.130.0) ----
  // The assumptions behind the ideal ratio (js/ideal-rules.js cleans every value). Fields are updated in place; a value that
  // doesn't read as a number keeps what is saved. Nothing here feeds a dose.
  function renderIdealRuleSettings() {
    if (!el("ideal-rule-card")) return;
    const r = idealRuleNow(), units = state.settings.units;
    const press = (sel, attr, v) => document.querySelectorAll(`${sel} [${attr}]`).forEach(b => { const on = b.getAttribute(attr) === v; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
    press("#ideal-rule-lowcheck", "data-lowcheck", r.lowCheck);
    press("#ideal-rule-noreading", "data-noreading", r.noReading);
    el("ideal-rule-glucose-fields").hidden = r.lowCheck !== "glucose";
    const put = (id, v) => { const f = el(id); if (document.activeElement !== f) f.value = String(v); };
    put("ideal-rule-below", lowThresholdIn(r, units));
    el("ideal-rule-below-unit").textContent = units === "mmol" ? "mmol/L" : "mg/dL";
    put("ideal-rule-look", r.lookBeforeMin);
    put("ideal-rule-min", r.minMeals);
    put("ideal-rule-close", r.closePct);
    put("ideal-rule-step", r.stepPct);
    el("ideal-rule-corr").checked = r.countCorrections;
    el("ideal-rule-nextcorr").checked = r.countNextMealCorrection;
    el("ideal-rule-extras").checked = r.countExtras;
    el("ideal-rule-reset").hidden = isDefaultIdealRule(r);
    const lim = IDEAL_RULE_LIMITS.lowBelowMgdl.map(v => lowThresholdIn({ lowBelowMgdl: v }, units));
    el("ideal-rule-status").textContent = (r.lowCheck === "glucose"
      ? `A snack eaten with no insulin at a higher reading is left out, so it no longer makes a ratio look too strong. Low can be set from ${lim[0]} to ${lim[1]} ${units === "mmol" ? "mmol/L" : "mg/dL"}.`
      : "Every carb eaten with no insulin is counted as a low treatment, as before version 2.130.0.") +
      (isDefaultIdealRule(r) ? " These are the defaults." : "");
  }
  function saveIdealRule(patch) {
    const before = idealRuleNow();
    const next = idealRule({ ...before, ...patch });
    if (JSON.stringify(next) !== JSON.stringify(before)) {
      state.settings.idealRule = next;
      saveState();
      if (lastIdealEntries && lastIdealEntries.length) renderIdealRatioTrend(lastIdealEntries);
    }
    renderIdealRuleSettings();
  }
  function openIdealRuleSettings() {
    setDosingOpen("meal", true);
    openSettingsPanel("ratios");
    renderDosingSections();
    renderIdealRuleSettings();
    const c = el("ideal-rule-card");
    if (c) requestAnimationFrame(() => c.scrollIntoView({ block: "start", behavior: "smooth" }));
  }

  // ---- Calories (2.62.0) ----
  // Body details, everyday-moving factor and the daily extras (never logged, no carbs) for the Trends Calories card.
  // js/calories.js cleans every value; fields are updated in place (never a list rebuild from a field's own handler, 2.45.3),
  // and a value that doesn't read as a valid one keeps what is saved.
  const calRule = () => calorieRule(state.settings.calories);
  function saveCalories(patch) {
    const before = calRule();
    const next = calorieRule({ ...before, ...patch });
    if (JSON.stringify(next) !== JSON.stringify(before)) { state.settings.calories = next; saveState(); }
    return next;
  }
  function renderCalorieStatus() {
    const r = calRule();
    renderEatingOutExample(r);
    const status = el("cal-status"), tot = el("cal-extras-total");
    const miss = missingDetails(r);
    const rest = restingKcal(r);
    if (status) status.textContent = miss.length
      ? `Add your ${miss.join(", ").replace(/, ([^,]*)$/, " and $1")} to estimate what you need each day.`
      : `Resting about ${kcalText(rest)} kcal a day; with everyday moving (×${r.lifeFactor}) about ${kcalText(rest * r.lifeFactor)} kcal, before any logged activity. An estimate (Mifflin-St Jeor).`;
    const ex = extrasKcal(r);
    const mealPart = r.extras.filter(x => x.meals && x.meals.length).reduce((s, x) => s + x.kcalPerUnit * x.perDay, 0);
    const dayPart = r.extras.filter(x => x.days && x.days.length && !(x.meals && x.meals.length)).reduce((s, x) => s + x.kcalPerUnit * x.perDay, 0);   // 2.78.0
    if (tot) tot.textContent = r.extras.length ? `Extras: ${kcalText(ex.total)} kcal a day${mealPart > 0 ? `, ${kcalText(mealPart)} of it only with the meals you picked` : ""}${dayPart > 0 ? `${mealPart > 0 ? " and" : ","} ${kcalText(dayPart)} only on the days you picked` : ""}.` : "No extras.";
    r.extras.forEach(x => {
      const row = document.querySelector(`#cal-extras [data-xid="${CSS.escape(x.id)}"]`);
      if (!row) return;
      const out = row.querySelector(".cal-extra__kcal");
      if (out) out.textContent = `${kcalText(x.kcalPerUnit * x.perDay)} kcal`;
      const effDays = x.days && x.days.length ? x.days : WEEK_ORDER;   // 2.80.2: no days saved = every day, shown as all seven lit
      row.querySelectorAll("[data-xday]").forEach(b => { const on = effDays.includes(Number(b.dataset.xday)); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
      const sn = row.querySelector(".cal-extra__sum-name"), sa = row.querySelector(".cal-extra__sum-amt"), sw = row.querySelector(".cal-extra__sum-when");
      if (sn) sn.textContent = x.name;
      if (sa) sa.textContent = extraAmountText(x);
      if (sw) sw.textContent = extraWhenShort(x);
      row.querySelectorAll("[data-xmeal]").forEach(b => { const on = x.meals.includes(b.dataset.xmeal); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
      const w = row.querySelector(".cal-extra__when-text");
      if (w) w.textContent = extraWhenText(x);
      renderNotWith(row, x);
    });
  }
  // "Not with" (2.111.0; 2.118.0 picked from the library): the foods that take a meal extra's place, as chips with their
  // food tile and an x, and a button opening a list of his foods and recipes to tick. Only for an extra that goes with meals.
  const notWithCount = x => (x.notWithFoods || []).length + (x.notWith || []).length;
  function notWithNames(x) { return [...(x.notWithFoods || []).map(f => f.name), ...(x.notWith || []).map(w => `\u201c${w}\u201d`)]; }
  function notWithTile(key, name) {
    const it = pickableItems().find(p => p.id === key);
    return it ? foodTileHtml(it.name, it.category, it.refType === "recipe", "nw-tile", it.icon) : foodTileHtml(name, "other", key.startsWith("recipe:"), "nw-tile");
  }
  function renderNotWith(row, x) {
    const box = row.querySelector("[data-xnot-box]");
    if (!box) return;
    const ms = x.meals || [];
    box.hidden = !ms.length;
    if (!ms.length) return;
    const foods = x.notWithFoods || [], words = x.notWith || [];
    const x16 = `<svg class="nw-chip__x" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    box.querySelector(".cal-extra__not-list").innerHTML = foods.length || words.length
      ? foods.map(f => `<button type="button" class="nw-chip" data-xnot-del-key="${escapeAttr(f.key)}" aria-label="Remove ${escapeAttr(f.name)}">${notWithTile(f.key, f.name)}<span class="nw-chip__name">${escapeHtml(f.name)}</span>${x16}</button>`).join("")
        + words.map((w, i) => `<button type="button" class="nw-chip nw-chip--word" data-xnot-del-word="${i}" aria-label="Remove ${escapeAttr(w)}"><span class="nw-chip__name">Any \u201c${escapeHtml(w)}\u201d</span>${x16}</button>`).join("")
      : `<span class="cal-extra__not-none">None yet: it counts whatever the meal is.</span>`;
    const btn = box.querySelector("[data-xnot-pick]");
    btn.querySelector(".nw-pick__text").textContent = foods.length || words.length ? "Change foods" : "Choose foods";
  }
  function saveNotWith(id, patch) {
    const r = calRule();
    saveCalories({ extras: r.extras.map(y => (y.id === id ? { ...y, ...patch } : y)) });
    renderCalorieStatus();
    renderDayKcal();
  }
  // The list to tick: foods usual in those meals first, then every food and recipe (most used first), with a search.
  function openNotWithSheet(x, trigger) {
    const items = pickableItems().sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0) || a.name.localeCompare(b.name));
    const byKey = new Map(items.map(it => [it.id, it]));
    const usual = usualMealFoods(state.history, x.meals || [], { limit: 8 }).filter(u => byKey.has(u.key));
    const picked = new Map((x.notWithFoods || []).map(f => [f.key, f.name]));
    const mealsText = (x.meals || []).map(m => MEAL_TYPES[m].label.toLowerCase()).join(" or ");
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet nw-sheet" role="dialog" aria-modal="true" aria-labelledby="nw-title">
        <div class="sheet-head">
          <h2 id="nw-title">Not with ${escapeHtml(x.name)}</h2>
          <button class="sheet-close" id="nw-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <p class="panel-card__hint nw-intro">Tick the foods that take its place. On a day your ${escapeHtml(mealsText)} has one of them, ${escapeHtml(x.name)} isn't counted.</p>
        <div class="field"><input type="text" id="nw-search" placeholder="Search foods and recipes" autocomplete="off" aria-label="Search your library"></div>
        <div class="nw-list" id="nw-list"></div>
        <div class="dx-actions nw-actions">
          <button class="btn btn--secondary" id="nw-cancel" type="button">Cancel</button>
          <button class="btn btn--primary" id="nw-save" type="button">Save</button>
        </div>
      </div>`;
    const $ = sel => backdrop.querySelector(sel);
    const tick = `<span class="nw-row__tick" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M6 12.5l4 4 8-9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
    const rowHtml = (it, sub) => `<button type="button" class="nw-row${picked.has(it.id) ? " is-on" : ""}" data-nw="${escapeAttr(it.id)}" aria-pressed="${picked.has(it.id)}">${foodTileHtml(it.name, it.category, it.refType === "recipe", "nw-tile", it.icon)}<span class="nw-row__text"><span class="nw-row__name">${escapeHtml(it.name)}</span>${sub ? `<span class="nw-row__sub">${escapeHtml(sub)}</span>` : ""}</span>${tick}</button>`;
    function draw() {
      const q = $("#nw-search").value.trim().toLowerCase();
      let html = "";
      if (!q) {
        const chosenElsewhere = [...picked.keys()].filter(k => byKey.has(k) && !usual.some(u => u.key === k));
        if (usual.length) html += `<p class="nw-list__head">Usual at ${escapeHtml(mealsText)}</p>` + usual.map(u => rowHtml(byKey.get(u.key), `${u.count}\u00d7 in the last 2 months`)).join("");
        if (chosenElsewhere.length) html += `<p class="nw-list__head">Chosen</p>` + chosenElsewhere.map(k => rowHtml(byKey.get(k))).join("");
        const skip = new Set([...usual.map(u => u.key), ...chosenElsewhere]);
        html += `<p class="nw-list__head">All foods and recipes</p>` + items.filter(it => !skip.has(it.id)).map(it => rowHtml(it)).join("");
      } else {
        const shown = items.filter(it => foodNameMatches(it.name, q));
        html = shown.length ? shown.map(it => rowHtml(it)).join("")
          : `<p class="panel-card__hint">Nothing in your library matches \u201c${escapeHtml($("#nw-search").value.trim())}\u201d. Search in English or Italian.</p>`;
      }
      $("#nw-list").innerHTML = html;
      $("#nw-save").textContent = picked.size ? `Save (${picked.size})` : "Save";
    }
    const close = () => { closeSheet(backdrop); if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true }); };
    $("#nw-search").addEventListener("input", draw);
    $("#nw-list").addEventListener("click", e => {
      const b = e.target.closest("[data-nw]");
      if (!b) return;
      const k = b.dataset.nw, it = byKey.get(k);
      if (picked.has(k)) picked.delete(k);
      else if (picked.size < NOT_WITH_FOODS_MAX && it) picked.set(k, it.name);
      const on = picked.has(k);
      backdrop.querySelectorAll(`[data-nw="${CSS.escape(k)}"]`).forEach(r => { r.classList.toggle("is-on", on); r.setAttribute("aria-pressed", String(on)); });
      $("#nw-save").textContent = picked.size ? `Save (${picked.size})` : "Save";
    });
    $("#nw-save").addEventListener("click", () => {
      saveNotWith(x.id, { notWithFoods: [...picked].map(([key, name]) => ({ key, name })) });
      close();
    });
    $("#nw-cancel").addEventListener("click", close);
    backdrop.addEventListener("click", e => { if (e.target === backdrop || e.target.closest("#nw-close")) close(); });
    draw();
    openSheet(backdrop);
  }
  // A worked example from the latest eating-out meal in the log (else a made-up one), so the multiplier means something.
  function renderEatingOutExample(r) {
    const box = el("cal-eating-out-example");
    if (!box) return;
    if (r.eatingOutMultiplier == null) {
      box.textContent = r.eatingOutKcal == null ? "Eating-out meals aren't counted: those days are left out of the averages." : `Every eating-out meal counts ${kcalText(r.eatingOutKcal)} kcal.`;
      return;
    }
    const est = eatingOutEstimates(state.history, r);
    const lastId = [...est.entries()].filter(([, v]) => v.from === "insulin").map(([id]) => id).pop();
    const e = lastId && state.history.find(x => x.id === lastId);
    const v = e && est.get(lastId);
    const fmtU = u => `${round1(u)}u`;
    if (v) {
      const when = new Date(e.ts).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
      box.textContent = `Your last one (${when}): ${fmtU(v.units)}${v.corrUnits ? ` + ${fmtU(v.corrUnits)} of correction${v.corrections === 1 ? "" : "s"}` : ""} at ${ratioText(round1(v.ratio))} = ${Math.round(v.carbs)} g carbs \u00d7 ${KCAL_PER_G_CARB} kcal = ${kcalText(v.carbs * KCAL_PER_G_CARB)} kcal, \u00d7 ${r.eatingOutMultiplier} = ${kcalText(v.kcal)} kcal.`;
    } else {
      const k = eatingOutKcalFromInsulin(10, 9, r.eatingOutMultiplier);
      box.textContent = `For example, 10u at ${ratioText(9)} = 90 g carbs \u00d7 ${KCAL_PER_G_CARB} kcal = 360 kcal, \u00d7 ${r.eatingOutMultiplier} = ${kcalText(k)} kcal.`;
    }
  }
  // 2.75.0: "Every day", "Only with lunch", or "Split over breakfast and lunch: 1 cup each".
  function extraWhenText(x) {
    const ms = x.meals || [], mn = m => MEAL_TYPES[m].label.toLowerCase();
    const days = x.days || [];
    const on = days.length ? `${daysText(days)} only. ` : "";   // 2.78.0
    if (!ms.length) return days.length ? `${on}Counted on those days when you log a meal.` : "Every day you log a meal. Pick meals or days to count it only with them.";
    const nwn = notWithNames(x);
    const nw = nwn.length ? ` Not on a day the meal has ${nwn.length === 1 ? nwn[0] : nwn.slice(0, -1).join(", ") + " or " + nwn[nwn.length - 1]}.` : "";   // 2.111.0
    if (ms.length === 1) return `${on}${days.length ? "On" : "Only on"} days you log ${mn(ms[0])}.${nw}`;
    const each = Math.round(x.perDay / ms.length * 100) / 100;
    const names = ms.map(mn), list = names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
    return `${on}Split over ${list}: ${each}${x.unit ? ` ${/^\d/.test(x.unit) ? "\u00d7 " + x.unit : unitPlural(x.unit, each)}` : ""} each. A day with only some of them counts their share.${nw}`;
  }
  // 2.78.0: weekdays, Monday first. [1,2,3,4,5] -> "Weekdays", [0,6] -> "Weekends", else "Mon, Wed and Fri".
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const dayShort = n => new Date(2026, 10, 1 + n).toLocaleDateString(undefined, { weekday: "short" });   // 1 Nov 2026 is a Sunday
  const dayLong = n => new Date(2026, 10, 1 + n).toLocaleDateString(undefined, { weekday: "long" });
  function daysText(days) {
    const k = [...days].sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));
    if (k.join() === "1,2,3,4,5") return "Weekdays";
    if (k.join() === "6,0") return "Weekends";
    const names = k.map(dayShort);
    return names.length === 1 ? `${dayLong(k[0])}s` : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }
  // 2.80.2: compact Daily extras. One summary line per extra; the editor opens on tap (one or more may be open).
  const openExtras = new Set();
  // "2 tbsp", "1 cup", "1" (a generic unit like "Unit" or "each" says nothing), "1 × 120 g".
  function extraAmountText(x) {
    const n = x.perDay, num = String(Math.round(n * 100) / 100), u = (x.unit || "").trim();
    if (!u || /^(units?|each|pz|pcs?|pieces?|items?)$/i.test(u)) return num;
    return /^\d/.test(u) ? `${num} \u00d7 ${u}` : `${num} ${unitPlural(u, n)}`;
  }
  // "Lunch, dinner · not Sat", "Any meal · every day", "Breakfast · weekdays".
  function extraWhenShort(x) {
    const ms = x.meals || [], days = x.days || [];
    const meals = ms.length ? ms.map((m, i) => { const l = MEAL_TYPES[m].label; return i ? l.toLowerCase() : l; }).join(", ") : "Any meal";
    let d = "every day";
    if (days.length === 6) d = `not ${dayShort(WEEK_ORDER.find(n => !days.includes(n)))}`;
    else if (days.length) { const t = daysText(days); d = /^(Weekdays|Weekends)$/.test(t) ? t.toLowerCase() : t; }
    const nwn = ms.length ? notWithNames(x) : [];   // 2.118.0: visible without opening the extra
    return `${meals}, ${d}${nwn.length ? `, not with ${nwn[0]}${nwn.length > 1 ? ` +${nwn.length - 1}` : ""}` : ""}`;
  }
  function setExtraOpen(row, open) {
    const id = row.dataset.xid, edit = row.querySelector(".cal-extra__edit"), btn = row.querySelector("[data-xtoggle]");
    if (open) openExtras.add(id); else openExtras.delete(id);
    row.classList.toggle("is-open", open);
    if (edit) edit.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", String(open));
  }
  function weekdayPlural(dayKey) { return `${dayLong(weekdayOf(dayKey))}s`; }
  function renderCalorieExtras() {
    const box = el("cal-extras");
    if (!box) return;
    const r = calRule();
    // Same items in the same order (a redraw after a sync or a save): update the values in place, never under the finger.
    const rows = [...box.querySelectorAll("[data-xid]")];
    if (rows.length === r.extras.length && rows.every((row, i) => row.dataset.xid === r.extras[i].id)) {
      rows.forEach((row, i) => row.querySelectorAll("[data-xfield]").forEach(f => {
        if (f !== document.activeElement) f.value = String(r.extras[i][f.dataset.xfield]);
      }));
      renderCalorieStatus();
      return;
    }
    box.innerHTML = r.extras.map(x => {
      const open = openExtras.has(x.id), eid = `cal-extra-edit-${escapeAttr(x.id)}`;
      return `<div class="cal-extra${open ? " is-open" : ""}" data-xid="${escapeAttr(x.id)}">
      <button type="button" class="cal-extra__sum" data-xtoggle aria-expanded="${open}" aria-controls="${eid}">
        <span class="cal-extra__sum-what"><span class="cal-extra__sum-name"></span><span class="cal-extra__sum-amt"></span></span>
        <span class="cal-extra__sum-when"></span>
        <span class="cal-extra__kcal"></span>
        <span class="cal-extra__chev" aria-hidden="true"></span>
      </button>
      <div class="cal-extra__edit" id="${eid}"${open ? "" : " hidden"}>
      <label class="cal-extra__cell cal-extra__cell--name"><span>Name</span><input type="text" class="cal-extra__name" data-xfield="name" value="${escapeAttr(x.name)}" maxlength="${CALORIE_LIMITS.nameMax}" autocomplete="off"></label>
      <div class="cal-extra__nums">
        <label class="cal-extra__cell"><span>A day</span><input type="text" name="cal-extra-per-day" data-xfield="perDay" value="${x.perDay}" inputmode="decimal" autocomplete="off"></label>
        <label class="cal-extra__cell"><span>Unit</span><input type="text" name="cal-extra-unit" data-xfield="unit" value="${escapeAttr(x.unit)}" maxlength="${CALORIE_LIMITS.unitMax}" placeholder="e.g. cup" autocomplete="off"></label>
        <label class="cal-extra__cell"><span>kcal each</span><input type="text" name="cal-extra-kcal" data-xfield="kcalPerUnit" value="${x.kcalPerUnit}" inputmode="decimal" autocomplete="off"></label>
      </div>
      <div class="cal-extra__when"><span>Counted with</span><div class="cal-extra__meals" role="group" aria-label="${escapeAttr(x.name)}: which meals it goes with">${MEAL_KINDS.map(m => `<button type="button" class="cal-meal-chip" data-xmeal="${m}" aria-pressed="false">${MEAL_TYPES[m].label}</button>`).join("")}</div></div>
      <div class="cal-extra__when"><span>Days</span><div class="cal-extra__days" role="group" aria-label="${escapeAttr(x.name)}: which days of the week">${WEEK_ORDER.map(n => `<button type="button" class="cal-meal-chip cal-day-chip" data-xday="${n}" aria-pressed="false" aria-label="${escapeAttr(dayLong(n))}">${escapeHtml(dayShort(n).slice(0, 2))}</button>`).join("")}</div></div>
      <div class="cal-extra__when cal-extra__not" data-xnot-box><span>Not on days the meal has</span><div class="cal-extra__not-body">
        <div class="cal-extra__not-list" role="group" aria-label="${escapeAttr(x.name)}: foods that take its place"></div>
        <button type="button" class="nw-pick" data-xnot-pick><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span class="nw-pick__text">Choose foods</span></button>
      </div></div>
      <div class="cal-extra__foot"><p class="cal-extra__when-text"></p><button type="button" class="cal-extra__remove" data-xremove aria-label="Remove ${escapeAttr(x.name)}">Remove</button></div>
      </div>
        </div>`;
    }).join("");
    renderCalorieStatus();
  }
  function renderCalorieSettings() {
    const r = calRule();
    const life = el("cal-life");
    if (!life) return;
    const known = LIFE_FACTORS.some(f => f.value === r.lifeFactor);
    life.innerHTML = LIFE_FACTORS.map(f => `<option value="${f.value}">${escapeHtml(f.label)} (×${f.value})</option>`).join("") +
      (known ? "" : `<option value="${r.lifeFactor}">Your own (×${r.lifeFactor})</option>`);
    life.value = String(r.lifeFactor);
    el("cal-sex").value = r.sex || "";
    el("cal-birth-year").value = r.birthYear == null ? "" : String(r.birthYear);
    el("cal-height").value = r.heightCm == null ? "" : String(r.heightCm);
    el("cal-weight").value = r.weightKg == null ? "" : String(r.weightKg);
    el("cal-eating-out").value = r.eatingOutKcal == null ? "" : String(r.eatingOutKcal);
    el("cal-eating-out-mult").value = r.eatingOutMultiplier == null ? "" : String(r.eatingOutMultiplier);
    renderCalorieExtras();
  }
  // Empty clears a detail; anything else that isn't valid keeps what is saved.
  const saveCalDetail = (id, key, read) => bind(id, "change", e => {
    const raw = e.target.value.trim();
    const cur = calRule();
    if (raw === "") saveCalories({ [key]: null });
    else {
      const next = calorieRule({ ...cur, [key]: read(raw) });
      if (next[key] != null) saveCalories({ [key]: next[key] });
    }
    const r = calRule();
    e.target.value = r[key] == null ? "" : String(r[key]);
    renderCalorieStatus();
  });
  saveCalDetail("cal-birth-year", "birthYear", raw => Number(raw));
  saveCalDetail("cal-height", "heightCm", raw => parseDecimalInput(raw));
  saveCalDetail("cal-weight", "weightKg", raw => parseDecimalInput(raw));
  saveCalDetail("cal-eating-out", "eatingOutKcal", raw => parseDecimalInput(raw));   // 2.63.0: empty = don't count eating out with no insulin
  saveCalDetail("cal-eating-out-mult", "eatingOutMultiplier", raw => parseDecimalInput(raw));   // 2.65.0: empty = always the fixed figure
  bind("cal-sex", "change", e => { saveCalories({ sex: e.target.value || null }); renderCalorieStatus(); });
  bind("cal-life", "change", e => { saveCalories({ lifeFactor: Number(e.target.value) }); renderCalorieStatus(); });
  bind("cal-extras", "change", e => {
    const f = e.target.closest("[data-xfield]"), row = e.target.closest("[data-xid]");
    if (!f || !row) return;
    const r = calRule();
    const i = r.extras.findIndex(x => x.id === row.dataset.xid);
    if (i < 0) return;
    const key = f.dataset.xfield, raw = f.value.trim();
    const cur = r.extras[i];
    let v = raw;
    if (key === "perDay" || key === "kcalPerUnit") {
      const n = raw === "" ? NaN : parseDecimalInput(raw);
      const lim = CALORIE_LIMITS[key];
      v = Number.isFinite(n) && n >= lim[0] && n <= lim[1] ? n : cur[key];
    } else if (key === "name" && !raw) v = cur.name;   // a name is needed: keep the old one
    const extras = r.extras.map((x, j) => (j === i ? { ...x, [key]: v } : x));
    const saved = saveCalories({ extras }).extras.find(x => x.id === cur.id) || cur;
    f.value = String(saved[key]);   // show what is saved (e.g. 0,5 -> 0.5)
    renderCalorieStatus();
  });
  // While typing, the row's kcal follows the boxes (saved on change, as before).
  bind("cal-extras", "input", e => {
    const row = e.target.closest("[data-xid]");
    if (!row || !e.target.matches('[data-xfield="perDay"], [data-xfield="kcalPerUnit"]')) return;
    const num = k => { const n = parseDecimalInput(row.querySelector(`[data-xfield="${k}"]`).value); return Number.isFinite(n) && n >= 0 ? n : 0; };
    const out = row.querySelector(".cal-extra__kcal");
    if (out) out.textContent = `${kcalText(num("perDay") * num("kcalPerUnit"))} kcal`;
  });
  bind("cal-extras", "click", e => {
    const t = e.target.closest("[data-xtoggle]"), row = t && t.closest("[data-xid]");
    if (row) setExtraOpen(row, !openExtras.has(row.dataset.xid));
  });
  bind("cal-extras", "click", e => {
    const dayChip = e.target.closest("[data-xday]");
    if (dayChip) {   // 2.78.0: weekdays
      const row = e.target.closest("[data-xid]"), r = calRule(), x = row && r.extras.find(y => y.id === row.dataset.xid);
      if (!x) return;
      const n = Number(dayChip.dataset.xday), cur = x.days && x.days.length ? x.days : WEEK_ORDER;   // 2.80.2: none saved = all seven
      if (cur.includes(n) && cur.length === 1) return;   // at least one day stays on
      const days = cur.includes(n) ? cur.filter(d => d !== n) : [...cur, n];   // all seven is saved as [] (every day)
      saveCalories({ extras: r.extras.map(y => (y.id === x.id ? { ...y, days } : y)) });
      renderCalorieStatus();
      return;
    }
    const chip = e.target.closest("[data-xmeal]"), row = e.target.closest("[data-xid]");
    if (!chip || !row) return;
    const r = calRule(), x = r.extras.find(y => y.id === row.dataset.xid);
    if (!x) return;
    const m = chip.dataset.xmeal;
    const meals = x.meals.includes(m) ? x.meals.filter(y => y !== m) : [...x.meals, m];
    saveCalories({ extras: r.extras.map(y => (y.id === x.id ? { ...y, meals } : y)) });
    renderCalorieStatus();   // chips and sentence are updated in place
  });
  // "Not with" foods (2.111.0; 2.118.0 picked from a list)
  bind("cal-extras", "click", e => {
    const row = e.target.closest("[data-xid]");
    if (!row) return;
    const x = calRule().extras.find(y => y.id === row.dataset.xid);
    if (!x) return;
    const dk = e.target.closest("[data-xnot-del-key]"), dw = e.target.closest("[data-xnot-del-word]"), pick = e.target.closest("[data-xnot-pick]");
    if (dk) saveNotWith(x.id, { notWithFoods: (x.notWithFoods || []).filter(f => f.key !== dk.dataset.xnotDelKey) });
    else if (dw) saveNotWith(x.id, { notWith: (x.notWith || []).filter((w, i) => i !== Number(dw.dataset.xnotDelWord)) });
    else if (pick) openNotWithSheet(x, pick);
  });
  bind("cal-extras", "click", async e => {
    const btn = e.target.closest("[data-xremove]"), row = e.target.closest("[data-xid]");
    if (!btn || !row) return;
    const r = calRule();
    const x = r.extras.find(y => y.id === row.dataset.xid);
    if (!x) return;
    const ok = await dialogs.confirm(`Remove ${x.name} from your daily extras?`, { title: "Remove extra", confirmText: "Remove", danger: true });
    if (!ok) return;
    saveCalories({ extras: r.extras.filter(y => y.id !== x.id) });
    openExtras.delete(x.id);
    renderCalorieExtras();
  });
  bind("cal-add-extra", "click", () => {
    const r = calRule();
    if (r.extras.length >= CALORIE_LIMITS.extrasMax) { dialogs.alert(`Up to ${CALORIE_LIMITS.extrasMax} extras.`, { title: "Daily extras" }); return; }
    const id = makeId("extra");
    saveCalories({ extras: [...r.extras, { id, name: "New item", unit: "", kcalPerUnit: 0, perDay: 1 }] });
    openExtras.add(id);
    renderCalorieExtras();
    const name = document.querySelector(`#cal-extras [data-xid="${CSS.escape(id)}"] .cal-extra__name`);
    if (name) { name.focus(); name.setSelectionRange(name.value.length, name.value.length); }
  });

  // ---- Daily extras from the library (2.71.0) ----
  // Pick a food or recipe, say how much one serving is (a food logged by quantity is one of its units), and it becomes a
  // daily extra with its calories filled in. A snapshot: later Library edits don't change it, and every field stays editable.
  function lastGramsFor(item) {
    for (const e of state.history) {   // newest first
      const it = (e.items || []).find(i => i && i.refId === item.refId && i.quantity == null && i.grams > 0);
      if (it) return Math.round(it.grams * 10) / 10;
    }
    if (item.dishWeight > 0 && item.slices > 0) return Math.round(item.dishWeight / item.slices);
    return null;
  }
  // opts (2.72.0): { title, perText, trigger, onAdd(spec) } -- the Today's extras sheet uses it to add a one-off item for a
  // single day; with no onAdd the item joins the usual list (Settings).
  function openExtraFromLibrarySheet(opts = {}) {
    const forDay = typeof opts.onAdd === "function";
    const r0 = calRule();
    if (!forDay && r0.extras.length >= CALORIE_LIMITS.extrasMax) { dialogs.alert(`Up to ${CALORIE_LIMITS.extrasMax} extras.`, { title: "Daily extras" }); return; }
    const trigger = opts.trigger || el("cal-add-from-library");
    const items = pickableItems().sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0) || a.name.localeCompare(b.name));
    let picked = null;
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    backdrop.innerHTML = `
      <div class="sheet xlib-sheet" role="dialog" aria-modal="true" aria-labelledby="xlib-title">
        <div class="sheet-head">
          <h2 id="xlib-title">${escapeHtml(opts.title || "Add from your library")}</h2>
          <button class="sheet-close" id="xlib-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div id="xlib-pick">
          <div class="field"><input type="text" id="xlib-search" placeholder="Search foods and recipes" autocomplete="off" aria-label="Search your library"></div>
          <div class="xlib-list" id="xlib-list" role="list"></div>
        </div>
        <div id="xlib-serving" hidden>
          <p class="xlib-food" id="xlib-food"></p>
          <div class="field" id="xlib-grams-field">
            <label for="xlib-grams">One serving</label>
            <div class="field__row"><input type="text" id="xlib-grams" inputmode="decimal" autocomplete="off"><span class="field__unit">g</span></div>
          </div>
          <p class="panel-card__hint cal-status" id="xlib-kcal" role="status"></p>
          <div class="dx-actions">
            <button class="btn btn--secondary" id="xlib-back" type="button">Back</button>
            <button class="btn btn--primary" id="xlib-add" type="button">Add</button>
          </div>
        </div>
      </div>`;
    const $ = sel => backdrop.querySelector(sel);
    const per = it => {
      const f = perUnitFigures(it);
      return f.kcal > 0 ? `${kcalText(f.kcal)} kcal / ${it.unitBased && it.gramsPerUnit > 0 ? escapeHtml(it.unitLabel || "unit") : "100 g"}` : "no kcal";
    };
    function drawList() {
      const q = $("#xlib-search").value.trim().toLowerCase();
      const shown = items.filter(it => !q || foodNameMatches(it.name, q)).slice(0, 40);
      $("#xlib-list").innerHTML = shown.length
        ? shown.map(it => `<button type="button" class="xlib-row" role="listitem" data-xlib="${escapeAttr(it.id)}">${foodTileHtml(it.name, it.category, it.refType === "recipe", "xlib-row__tile", it.icon)}<span class="xlib-row__name">${escapeHtml(it.name)}</span><span class="xlib-row__kcal">${per(it)}</span></button>`).join("")
        : `<p class="panel-card__hint">Nothing in your library matches \u201c${escapeHtml($("#xlib-search").value.trim())}\u201d. Search in English or Italian, or add it in Settings > Library first.</p>`;
    }
    function preview() {
      const grams = parseDecimalInput($("#xlib-grams").value);
      const x = extraFromFood(picked, grams);
      $("#xlib-kcal").textContent = x.noKcal
        ? "This food has no calorie figure, so it will count 0 kcal until you type one in."
        : `${x.byUnit ? `One ${x.unit}` : x.unit} = ${kcalText(x.kcalPerUnit)} kcal. ${opts.perText || "Added as 1 a day; change it in the list."}`;
      return x;
    }
    function pick(it) {
      picked = it;
      $("#xlib-pick").hidden = true; $("#xlib-serving").hidden = false;
      $("#xlib-food").textContent = it.name;
      const byUnit = it.unitBased && it.gramsPerUnit > 0;
      $("#xlib-grams-field").hidden = byUnit;
      if (!byUnit) $("#xlib-grams").value = String(lastGramsFor(it) || 100);
      preview();
    }
    const close = () => { closeSheet(backdrop); if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true }); };
    $("#xlib-search").addEventListener("input", drawList);
    $("#xlib-list").addEventListener("click", e => {
      const b = e.target.closest("[data-xlib]");
      const it = b && items.find(i => i.id === b.dataset.xlib);
      if (it) pick(it);
    });
    $("#xlib-grams").addEventListener("input", preview);
    $("#xlib-back").addEventListener("click", () => { picked = null; $("#xlib-serving").hidden = true; $("#xlib-pick").hidden = false; });
    $("#xlib-add").addEventListener("click", () => {
      if (!picked) return;
      const g = parseDecimalInput($("#xlib-grams").value);
      if (!(picked.unitBased && picked.gramsPerUnit > 0) && !(g > 0)) { $("#xlib-kcal").textContent = "Type how many grams one serving is."; return; }
      const { name, unit, kcalPerUnit, perDay, proteinPerUnit, carbsPerUnit, fatPerUnit, saltPerUnit } = extraFromFood(picked, g);
      const figs = Object.fromEntries(Object.entries({ proteinPerUnit, carbsPerUnit, fatPerUnit, saltPerUnit }).filter(([, v]) => v != null));   // 2.81.0
      if (forDay) { close(); opts.onAdd({ name, unit, kcalPerUnit, count: 1, ...figs }); return; }
      const r = calRule();
      const id = makeId("extra");
      saveCalories({ extras: [...r.extras, { id, name, unit, kcalPerUnit, perDay, ...figs }] });
      close();
      openExtras.add(id);
      renderCalorieExtras();
      const row = document.querySelector(`#cal-extras [data-xid="${CSS.escape(id)}"]`);
      if (row) { row.scrollIntoView({ block: "center", behavior: "smooth" }); row.classList.add("is-new"); setTimeout(() => row.classList.remove("is-new"), 1600); }
    });
    $("#xlib-close").addEventListener("click", close);
    backdrop.addEventListener("click", e => { if (e.target === backdrop) close(); });
    backdrop.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    drawList();
    openSheet(backdrop);
  }
  bind("cal-add-from-library", "click", () => openExtraFromLibrarySheet());

  function saveBasalActivity(patch) {
    const before = basalActivityRule(state.settings.basalActivity);
    const next = basalActivityRule({ ...before, ...patch });
    if (JSON.stringify(next) !== JSON.stringify(before)) { state.settings.basalActivity = next; saveState(); }
    renderBasalActivitySettings();
  }
  bind("basal-activity-toggle", "change", e => saveBasalActivity({ enabled: e.target.checked }));
  // A cleared or non-numeric box keeps what is saved (the same rule as every other number box here).
  const basalActivityBox = (id, key) => {
    const n = parseDecimalInput(el(id).value);
    if (n == null || !Number.isFinite(n)) return renderBasalActivitySettings();
    saveBasalActivity({ [key]: n });
  };
  bind("basal-activity-pct", "change", () => basalActivityBox("basal-activity-pct", "reducePct"));
  bind("basal-activity-min", "change", () => basalActivityBox("basal-activity-min", "minMinutes"));
  bind("basal-activity-lookback", "change", () => basalActivityBox("basal-activity-lookback", "lookbackMin"));

  // Ratio suggestions in Trends (2.130.0)
  bind("ideal-rule-lowcheck", "click", e => { const b = e.target.closest("[data-lowcheck]"); if (b) saveIdealRule({ lowCheck: b.dataset.lowcheck }); });
  bind("ideal-rule-noreading", "click", e => { const b = e.target.closest("[data-noreading]"); if (b) saveIdealRule({ noReading: b.dataset.noreading }); });
  const idealRuleBox = (id, key, conv = v => v) => {
    const n = parseDecimalInput(el(id).value);
    if (n == null || !Number.isFinite(n)) return renderIdealRuleSettings();
    const v = conv(n);
    if (v == null) return renderIdealRuleSettings();
    saveIdealRule({ [key]: v });
    el(id).value = "";   // shown again cleaned (and limited) by the render
    renderIdealRuleSettings();
  };
  bind("ideal-rule-below", "change", () => idealRuleBox("ideal-rule-below", "lowBelowMgdl", v => lowThresholdFrom(v, state.settings.units)));
  bind("ideal-rule-look", "change", () => idealRuleBox("ideal-rule-look", "lookBeforeMin"));
  bind("ideal-rule-min", "change", () => idealRuleBox("ideal-rule-min", "minMeals"));
  bind("ideal-rule-close", "change", () => idealRuleBox("ideal-rule-close", "closePct"));
  bind("ideal-rule-step", "change", () => idealRuleBox("ideal-rule-step", "stepPct"));
  bind("ideal-rule-corr", "change", e => saveIdealRule({ countCorrections: e.target.checked }));
  bind("ideal-rule-nextcorr", "change", e => saveIdealRule({ countNextMealCorrection: e.target.checked }));
  bind("ideal-rule-extras", "change", e => saveIdealRule({ countExtras: e.target.checked }));
  bind("ideal-rule-reset", "click", async () => {
    const before = state.settings.idealRule;
    if (!(await dialogs.confirm("Put every ratio-suggestion assumption back to its default?", { title: "Back to the defaults?", confirmText: "Use the defaults" }))) return;
    state.settings.idealRule = { ...IDEAL_RULE_DEFAULTS };
    saveState();
    renderIdealRuleSettings();
    if (lastIdealEntries && lastIdealEntries.length) renderIdealRatioTrend(lastIdealEntries);
    showUndoToast("Assumptions back to the defaults", () => { state.settings.idealRule = before; saveState(); renderIdealRuleSettings(); if (lastIdealEntries && lastIdealEntries.length) renderIdealRatioTrend(lastIdealEntries); });
  });

  bind("insulin-preset-buttons", "click", e => {
    const btn = e.target.closest(".insulin-preset-btn");
    if (!btn) return;
    const preset = btn.dataset.preset;
    state.settings.insulinModel.preset = preset;
    if (INSULIN_PRESETS[preset]) Object.assign(state.settings.insulinModel, INSULIN_PRESETS[preset]);
    saveState();
    renderInsulinCarbSettings();
    renderActivePanel();
  });

  // A cleared or non-numeric box keeps the value already saved (it used to fall back to the factory default, so clearing
  // the DIA box quietly turned a 300-minute setting into 360 and switched the preset to Custom).
  const boxInt = (id, current) => { const n = parseInt(el(id).value, 10); return Number.isFinite(n) ? n : current; };
  function handleInsulinFieldEdit() {
    const im0 = state.settings.insulinModel;
    const dia = clampNum(boxInt("insulin-dia-input", im0.diaMinutes), 180, 600);
    const peakRaw = clampNum(boxInt("insulin-peak-input", im0.peakMinutes), 20, 120);
    // tau's denominator is (1 - 2*peak/dia); peak must stay well below half of
    // DIA or the exponential curve becomes numerically unstable. Clamping here
    // rather than just validating keeps the field always usable.
    const peak = Math.min(peakRaw, Math.floor(dia / 2) - 10);
    if (peak === im0.peakMinutes && dia === im0.diaMinutes) { renderInsulinCarbSettings(); return; }   // nothing changed: keep the preset
    state.settings.insulinModel = { preset: "custom", peakMinutes: peak, diaMinutes: dia };
    saveState();
    renderInsulinCarbSettings();
    renderActivePanel();
  }
  bind("insulin-peak-input", "change", handleInsulinFieldEdit);
  bind("insulin-dia-input", "change", handleInsulinFieldEdit);

  function handleCarbAbsEdit() {
    const ca0 = state.settings.carbAbsorptionMinutes;
    const next = {
      high: clampNum(boxInt("carb-abs-high", ca0.high), 30, 360),
      medium: clampNum(boxInt("carb-abs-medium", ca0.medium), 30, 360),
      low: clampNum(boxInt("carb-abs-low", ca0.low), 30, 480),
      unknown: clampNum(boxInt("carb-abs-unknown", ca0.unknown), 30, 480)
    };
    if (["high", "medium", "low", "unknown"].every(k => next[k] === ca0[k])) { renderInsulinCarbSettings(); return; }
    state.settings.carbAbsorptionMinutes = next;
    saveState();
    renderInsulinCarbSettings();
    renderActivePanel();
  }
  ["carb-abs-high", "carb-abs-medium", "carb-abs-low", "carb-abs-unknown"].forEach(id => {
    el(id).addEventListener("change", handleCarbAbsEdit);
  });

  function renderBackgroundSection() {
    const grid = el("bg-swatch-grid");
    const resetBtn = el("btn-bg-reset");
    const darkNote = el("bg-dark-mode-note");
    const active = state.settings.customBackground;
    darkNote.hidden = !isDarkModeActive();
    grid.style.opacity = isDarkModeActive() ? "0.5" : "1";
    // The first circle is the theme's own background (no custom colour), so one circle is always ticked and there is no
    // separate "Reset" button to find.
    const TICK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    grid.innerHTML = `<button class="bg-swatch bg-swatch--default${!active ? " is-active" : ""}" type="button" data-color="" aria-pressed="${!active}" aria-label="Theme default background" title="Theme default">${!active ? TICK : ""}</button>` +
      BG_PRESETS.map(color => `
      <button class="bg-swatch${color === active ? " is-active" : ""}" type="button" data-color="${escapeAttr(color)}" style="background:${color};" aria-pressed="${color === active}" aria-label="Background color ${color}">
        ${color === active ? TICK : ""}
      </button>
    `).join("");
    resetBtn.hidden = true;
    const pattern = backgroundPatternOf(state.settings);
    // The 2.88.0 patterns draw their own little preview (in the theme's colours) with the same code as the full background.
    el("bg-pattern-grid").innerHTML = [["none", "Plain"], ["doodles", "Doodles"], ["abstract", "Abstract"], ...PATTERN_SETS.map(p => [p.id, p.label])].map(([id, label]) => `
      <button class="pattern-card${pattern === id ? " is-selected" : ""}" type="button" data-pattern="${escapeAttr(id)}" aria-pressed="${pattern === id}">
        <span class="pattern-card__preview${id === "none" ? "" : ` pattern-card__preview--${id}`}">${PATTERN_SET_IDS.includes(id) ? `<span class="pattern-set pattern-set--${id}">${patternSetSvg(id, 420, 202, "small")}</span>` : ""}</span>
        <span class="pattern-card__name">${label}</span>
      </button>
    `).join("");
    // The size choice only makes sense (and only shows) once there is a pattern to size.
    const size = ["small", "medium", "large"].includes(state.settings.backgroundPatternSize) ? state.settings.backgroundPatternSize : "small";
    const sizeBox = el("bg-pattern-size");
    sizeBox.hidden = pattern === "none";
    // Color or Mono: only the 2.111 patterns have the theme's colours to take away (Doodles are already one ink; Abstract is artwork).
    const tone = patternToneOf(state.settings), toneBox = el("bg-pattern-tone");
    toneBox.hidden = !PATTERN_SET_IDS.includes(pattern);
    toneBox.querySelectorAll("[data-tone]").forEach(b => {
      const on = b.dataset.tone === tone;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    sizeBox.querySelectorAll("[data-size]").forEach(b => {
      const on = b.dataset.size === size;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }
  // ---- Layout: touch or mouse (2.82.2). Kept on this device only (localStorage), never in the synced settings. ----
  function inputMode(pref) {
    if (typeof window.ibInputMode === "function") return window.ibInputMode(pref);
    return { pref: "auto", mode: document.documentElement.getAttribute("data-input") || "touch", auto: "touch" };
  }
  function renderLayoutSection() {
    const box = el("input-mode");
    if (!box) return;
    const m = inputMode();
    box.querySelectorAll("[data-input-mode]").forEach(b => {
      const on = b.dataset.inputMode === m.pref;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    const name = x => (x === "mouse" ? "Mouse" : "Touch");
    el("input-mode-note").textContent = m.pref === "auto" ? `Using ${name(m.auto)} on this device.` : `Always ${name(m.mode)} on this device. Automatic would pick ${name(m.auto)}.`;
    renderDayHint();
  }
  bind("input-mode", "click", e => {
    const btn = e.target.closest("[data-input-mode]");
    if (!btn) return;
    const pref = btn.dataset.inputMode;
    try { if (pref === "auto") localStorage.removeItem("insulinBuddy.input"); else localStorage.setItem("insulinBuddy.input", pref); }
    catch (err) { dialogs.alert("This browser wouldn't save the layout (private browsing?), so it applies only until the app is closed.", { title: "Layout" }); }
    inputMode(pref);
    renderLayoutSection();
    window.dispatchEvent(new Event("resize"));   // sizes changed: anything measured from its box (charts, dose card) fits again
  });
  const isMouse = () => document.documentElement.getAttribute("data-input") === "mouse";
  function renderDayHint() {
    document.querySelectorAll(".day-swipe-hint").forEach(p => { p.textContent = isMouse() ? "Use \u2039 \u203a or the \u2190 \u2192 keys to move between days." : "Swipe sideways to move between days."; });
  }
  bind("bg-pattern-size", "click", e => {
    const btn = e.target.closest("[data-size]");
    if (!btn) return;
    state.settings.backgroundPatternSize = btn.dataset.size;
    applyBackgroundPattern();
    saveState();
    renderBackgroundSection();
  });
  bind("bg-pattern-tone", "click", e => {
    const btn = e.target.closest("[data-tone]");
    if (!btn) return;
    state.settings.backgroundPatternTone = btn.dataset.tone === "mono" ? "mono" : "color";
    applyBackgroundPattern();
    saveState();
    renderBackgroundSection();
  });
  bind("bg-pattern-grid", "click", e => {
    const btn = e.target.closest(".pattern-card");
    if (!btn) return;
    state.settings.backgroundPattern = backgroundPatternOf({ backgroundPattern: btn.dataset.pattern });
    applyBackgroundPattern();
    saveState();
    renderBackgroundSection();
  });
  bind("bg-swatch-grid", "click", e => {
    const btn = e.target.closest(".bg-swatch");
    if (!btn) return;
    state.settings.customBackground = btn.dataset.color || null;   // the first circle ("") is the theme default
    applyCustomBackground();
    saveState();
    renderBackgroundSection();
  });
  bind("btn-bg-reset", "click", () => {
    state.settings.customBackground = null;
    applyCustomBackground();
    saveState();
    renderBackgroundSection();
  });

  function renderNightscoutSection() {
    const urlInput = el("ns-url");
    if (document.activeElement !== urlInput) urlInput.value = state.settings.nightscoutUrl || "";
    el("ns-format").value = nsFormat();
    el("ns-sync-edits").checked = state.settings.nsSyncEdits !== false;
    renderHealthShortcutStatus();
    const queueLen = nsOutbox.count();
    if (!state.settings.nightscoutUrl) {
      renderNsStatus("Paste your Nightscout URL above (including its ?token=...) to enable automatic sync.");
    } else if (!nightscoutConfigured()) {
      renderNsStatus("That URL doesn't have a ?token=... on it — copy the full link from Nightscout, token included.", true);
    } else if (queueLen > 0) {
      renderNsStatus(`${queueLen} entr${queueLen === 1 ? "y" : "ies"} waiting to sync.`, true);
    } else {
      renderNsStatus("Connected — meals will sync automatically when logged.");
    }
    el("btn-ns-backfill").hidden = !(currentUser && nightscoutConfigured());
    renderNsDetails();
  }

  // 2.125.0: the saved site address and token, to view and copy. The token shows as dots plus its last 4
  // characters until Show is tapped, and hides itself again after 30 seconds.
  function setNsTokenShown(on) {
    nsTokenShown = !!on;
    clearTimeout(nsTokenHideTimer);
    if (nsTokenShown) nsTokenHideTimer = setTimeout(() => setNsTokenShown(false), 30000);
    renderNsDetails();
  }
  function renderNsDetails() {
    const box = el("ns-details");
    const d = nsDetails(state.settings.nightscoutUrl);
    box.hidden = !d;
    if (!d) return;
    el("ns-detail-site").textContent = d.baseUrl;
    el("ns-detail-token").textContent = nsTokenShown ? d.token : nsMaskToken(d.token);
    el("ns-detail-token").classList.toggle("is-hidden", !nsTokenShown);
    const showBtn = el("ns-token-show");
    showBtn.textContent = nsTokenShown ? "Hide" : "Show";
    showBtn.setAttribute("aria-pressed", String(nsTokenShown));
    showBtn.setAttribute("aria-label", nsTokenShown ? "Hide token" : "Show token");
  }
  bind("ns-token-show", "click", () => setNsTokenShown(!nsTokenShown));
  bind("ns-details", "click", async e => {
    const btn = e.target.closest("[data-ns-copy]");
    if (!btn) return;
    const d = nsDetails(state.settings.nightscoutUrl);
    if (!d) return;
    const what = btn.dataset.nsCopy;
    const text = what === "site" ? d.baseUrl : what === "token" ? d.token : d.fullUrl;
    let ok = false;
    try { ok = (await copyText(text)) !== false; } catch { ok = false; }
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = ok ? "Copied" : "Couldn't copy";
    btn.classList.toggle("is-done", ok);
    clearTimeout(btn._resetTimer);
    btn._resetTimer = setTimeout(() => { btn.textContent = btn.dataset.label; btn.classList.remove("is-done"); }, 1800);
    if (!ok) diag.log("warn", "nightscout", "Copying the Nightscout " + what + " failed");
  });

  bind("btn-ns-backfill", "click", async () => {
    const statusEl = el("ns-backfill-status");
    statusEl.hidden = false;
    statusEl.textContent = "Importing… this can take a little while for a lot of history.";
    el("btn-ns-backfill").disabled = true;
    const r = await backfillGlucoseHistory();
    el("btn-ns-backfill").disabled = false;
    if (r.ok && !r.reason) statusEl.textContent = `Saved ${r.imported} reading${r.imported === 1 ? "" : "s"} to the database.`;
    else if (r.ok) statusEl.textContent = `Saved ${r.imported} of ${r.fetched} fetched from Nightscout (stopped early: ${r.reason}).`;
    else statusEl.textContent = `Fetched ${r.fetched || 0} from Nightscout, but couldn't save them: ${r.reason}`;
  });

  function renderAccountSection() {
    const box = el("account-section");
    const secCard = document.getElementById("security-card");
    if (secCard) secCard.hidden = !(supabaseClient && currentUser);
    if (!supabaseClient && cloudConfigured) {
      // Sync IS configured, but the sync library didn't load (offline, blocked, or a damaged cache). Say so, and offer a retry.
      box.innerHTML = `<p class="panel-card__hint" style="margin-top:-4px;">Cloud sync is set up, but its component didn't load, so you're working offline for now. Your data is safe in this browser and will sync once it loads. <button type="button" class="dashed-btn" id="btn-reload-sync" style="margin-top:8px;">Reload and try again</button></p>`;
      const b = box.querySelector("#btn-reload-sync"); if (b) b.addEventListener("click", () => location.reload());
      return;
    }
    if (!supabaseClient) {
      box.innerHTML = `<p class="panel-card__hint" style="margin-top:-4px;">Cloud sync isn't set up yet. See the README for a step-by-step Supabase guide — until then, everything stays in this browser.</p>`;
      return;
    }
    if (currentUser) {
      box.innerHTML = `
        <p class="panel-card__hint" style="margin-top:-4px;">Signed in as <strong>${escapeHtml(currentUser.email)}</strong>.</p>
        <p class="panel-card__hint" id="sync-status" style="margin-top:-8px;"></p>
        <button class="dashed-btn" id="btn-sign-out" type="button" style="color:var(--brick); border-color:var(--brick-soft);">Sign out</button>
      `;
      bind("btn-sign-out", "click", async () => { await signOut(); });
      renderSyncStatus();
      renderSecuritySection();
    } else {
      box.innerHTML = `
        <p class="panel-card__hint" style="margin-top:-4px;">Sign in to sync your library, ratios, and history to your account instead of just this device.</p>
        <form id="acct-signin-form">
          <div class="field"><label>Email</label><input type="email" id="acct-email" autocomplete="email" required></div>
          <div class="field"><label>Password</label><input type="password" id="acct-password" autocomplete="current-password" required></div>
          <p class="lock-screen__error" id="acct-error" hidden></p>
          <button type="button" id="btn-forgot-password" class="link-btn">Forgot password?</button>
          <div class="sheet-actions">
            <button class="btn btn--secondary" id="btn-sign-up" type="button">Create account</button>
            <button class="btn btn--primary" id="btn-sign-in" type="submit">Sign in</button>
          </div>
        </form>
      `;
      const emailEl = el("acct-email"), passEl = el("acct-password"), errEl = el("acct-error");
      const showErr = msg => { errEl.textContent = msg; errEl.hidden = false; };
      bind("acct-signin-form", "submit", async e => {
        e.preventDefault();
        errEl.hidden = true;
        try { await signIn(emailEl.value.trim(), passEl.value); }
        catch (err) { showErr(err.message || "Couldn't sign in."); }
      });
      bind("btn-forgot-password", "click", async () => {
        errEl.hidden = true;
        let email = emailEl.value.trim();
        if (!email) { email = (await dialogs.prompt("Enter the email for your account:", { title: "Reset password", type: "email" }) || "").trim(); }
        if (!email) return;
        try {
          const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: window.location.href.split("#")[0].split("?")[0] });
          if (error) throw error;
          await dialogs.alert(`If an account exists for ${email}, a reset link has been sent. Open it on this device to choose a new password.`, { title: "Check your email" });
        } catch (e) { showErr(e.message || "Couldn't send the reset email."); }
      });
      bind("btn-sign-up", "click", async () => {
        errEl.hidden = true;
        try {
          await signUp(emailEl.value.trim(), passEl.value);
          await dialogs.alert("Account created. Check your email to confirm it, then sign in.");
        } catch (e) { showErr(e.message || "Couldn't create an account."); }
      });
    }
  }

  // ---- Sign-in security (2.54.0): two-step sign-in and signing out other devices ----
  const SHIELD_SVG = `<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  let securityRenderSeq = 0;
  let securityNote = "";       // the result of the last action (turned on/off, others signed out), shown in the card
  function securityNotice(msg) { securityNote = msg; renderSecuritySection(); }
  async function renderSecuritySection() {
    const box = document.getElementById("security-section");
    if (!box || !supabaseClient || !currentUser) return;
    const seq = ++securityRenderSeq;
    if (!box.dataset.ready) box.innerHTML = `<p class="panel-card__hint security-status" style="margin-top:-4px;">Checking two-step sign-in…</p>`;
    let factor = null, failed = false;
    try { factor = await primaryTotp(supabaseClient.auth); }
    catch (e) { failed = true; diag.log("warn", "auth", "Couldn't read sign-in factors: " + ((e && e.message) || e)); }
    if (seq !== securityRenderSeq) return;   // a newer render started meanwhile
    box.dataset.ready = "1";
    const since = factor && factor.created_at ? new Date(factor.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
    const twoStep = failed
      ? `<p class="panel-card__hint security-status" style="margin-top:-4px;">Couldn't check two-step sign-in right now (offline?). <button type="button" class="link-btn security-retry" id="btn-security-retry">Try again</button></p>`
      : factor
        ? `<p class="panel-card__hint security-status" style="margin-top:-4px;"><strong>Two-step sign-in is on</strong>${since ? ` (since ${escapeHtml(since)})` : ""}. Signing in on a new device asks for the 6-digit code from your authenticator app as well as your password.</p>
           <button class="dashed-btn" id="btn-mfa-off" type="button" style="color:var(--brick); border-color:var(--brick-soft);">Turn off two-step sign-in</button>`
        : `<p class="panel-card__hint security-status" style="margin-top:-4px;"><strong>Two-step sign-in is off.</strong> Turn it on and signing in also needs a 6-digit code from an authenticator app (the iPhone's Passwords app, Google Authenticator…), so your password alone isn't enough. Devices already signed in ask for the code once.</p>
           <button class="dashed-btn" id="btn-mfa-on" type="button">${SHIELD_SVG} Turn on two-step sign-in</button>`;
    const note = securityNote; securityNote = "";
    box.innerHTML = `
      ${note ? `<p class="panel-card__hint security-note" role="status" style="margin-top:-4px;"><strong>${escapeHtml(note)}</strong></p>` : ""}
      ${twoStep}
      <p class="panel-card__hint security-others-hint">Signs out every other phone, tablet and browser using your account; this one stays signed in. They stop syncing within the hour and need your password${factor ? " and a code" : ""} to sign back in.</p>
      <button class="dashed-btn" id="btn-sign-out-others" type="button">Sign out other devices</button>
    `;
    const on = document.getElementById("btn-mfa-on"), off = document.getElementById("btn-mfa-off"), retry = document.getElementById("btn-security-retry");
    if (on) on.addEventListener("click", () => openTotpSetupSheet());
    if (retry) retry.addEventListener("click", () => renderSecuritySection());
    if (off) off.addEventListener("click", async () => {
      const ok = await dialogs.confirm("Your password alone will be enough to sign in again. You can turn it back on any time; you'd need to set up the authenticator app again.", { title: "Turn off two-step sign-in?", confirmText: "Turn off", danger: true });
      if (!ok) return;
      off.disabled = true;
      try {
        await removeTotp(supabaseClient.auth, factor.id);
        diag.log("info", "auth", "Two-step sign-in turned off");
        securityNotice("Two-step sign-in is off.");
      } catch (e) {
        await dialogs.alert("Couldn't turn it off: " + ((e && e.message) || e), { title: "Two-step sign-in" });
      }
      renderSecuritySection();
    });
    document.getElementById("btn-sign-out-others").addEventListener("click", async e => {
      const btn = e.currentTarget;
      const ok = await dialogs.confirm("Every other phone, tablet and browser signed in to your account will be signed out. This device stays signed in.", { title: "Sign out other devices?", confirmText: "Sign out others" });
      if (!ok) return;
      btn.disabled = true;
      try {
        await signOutOtherDevices(supabaseClient.auth);
        diag.log("info", "auth", "Signed out other devices");
        securityNotice("Other devices signed out. This one stays signed in.");
      } catch (err) {
        await dialogs.alert("Couldn't sign out other devices: " + ((err && err.message) || err) + ". Check your connection and try again.", { title: "Sign out other devices" });
      }
      btn.disabled = false;
    });
  }

  // Set-up sheet: QR code (for an authenticator on another device), a one-tap link (for one on this phone) and the key
  // to type by hand; then a code to prove it works. Nothing changes for the account until that code is accepted.
  async function openTotpSetupSheet() {
    let setup;
    try { setup = await startTotpSetup(supabaseClient.auth); }
    catch (e) {
      const msg = (e && e.message) || String(e);
      await dialogs.alert(/disabled|not enabled/i.test(msg) ? "Two-step sign-in isn't enabled on the server yet." : "Couldn't start setting it up: " + msg + ".", { title: "Two-step sign-in" });
      renderSecuritySection();
      return;
    }
    let done = false, busy = false;
    const backdrop = document.createElement("div");
    backdrop.className = "sheet-backdrop";
    const qrOk = /^data:image\/svg\+xml/.test(setup.qr);
    const uriOk = /^otpauth:\/\//.test(setup.uri);
    backdrop.innerHTML = `
      <div class="sheet totp-sheet" role="dialog" aria-modal="true" aria-labelledby="totp-title">
        <div class="sheet-head">
          <h2 id="totp-title">Turn on two-step sign-in</h2>
          <button class="sheet-close" id="totp-close" type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <p class="totp-step"><strong>1. Add Insulin Buddy to an authenticator app.</strong></p>
        ${uriOk ? `<a class="btn btn--secondary totp-open" id="totp-open" href="${escapeAttr(setup.uri)}">Add to an app on this device</a>` : ""}
        ${qrOk ? `<p class="panel-card__hint totp-or">Or scan this with the app on another device:</p><div class="totp-qr"><img id="totp-qr" alt="QR code for your authenticator app" src="${escapeAttr(setup.qr)}"></div>` : ""}
        <p class="panel-card__hint totp-or">Or type this key into the app:</p>
        <div class="totp-secret-row"><code class="totp-secret" id="totp-secret">${escapeHtml(groupSecret(setup.secret))}</code><button class="btn btn--secondary totp-copy" id="totp-copy" type="button">Copy</button></div>
        <div class="field totp-code-field">
          <label for="totp-code"><strong>2. Enter the 6-digit code the app now shows</strong></label>
          <input type="text" id="totp-code" class="mfa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="9" placeholder="123 456" data-noclear>
        </div>
        <p class="basal-error" id="totp-error" role="alert" hidden></p>
        <p class="basal-note">Keep the authenticator app: without it you can't sign in on a new device. The key above is shown only now.</p>
        <div class="sheet-actions">
          <button class="btn btn--secondary" id="totp-cancel" type="button">Cancel</button>
          <button class="btn btn--primary" id="totp-verify" type="button">Turn on</button>
        </div>
      </div>
    `;
    const $ = sel => backdrop.querySelector(sel);
    const codeInput = $("#totp-code"), errEl = $("#totp-error"), verifyBtn = $("#totp-verify");
    const close = async () => {
      document.removeEventListener("keydown", onKey);
      closeSheet(backdrop);
      if (!done) await cancelTotpSetup(supabaseClient.auth, setup.factorId);   // never leave a half-finished factor behind
      renderSecuritySection();
    };
    const onKey = e => { if (e.key === "Escape" && !document.querySelector(".dialog-backdrop")) close(); };
    const verify = async () => {
      if (busy) return;
      errEl.hidden = true;
      busy = true; verifyBtn.disabled = true;
      const r = await verifyCode(supabaseClient.auth, setup.factorId, codeInput.value);
      busy = false; verifyBtn.disabled = false;
      if (!r.ok) { errEl.textContent = r.message; errEl.hidden = false; codeInput.focus(); return; }
      done = true;
      diag.log("info", "auth", "Two-step sign-in turned on");
      await close();
      securityNotice("Two-step sign-in is on.");
      const others = await dialogs.confirm("Devices already signed in will ask for a code the next time they open. To make every other device sign in again now, sign them out.", { title: "Sign out other devices too?", confirmText: "Sign out others", cancelText: "Not now" });
      if (others) {
        try { await signOutOtherDevices(supabaseClient.auth); securityNotice("Other devices signed out."); }
        catch (e) { await dialogs.alert("Couldn't sign out other devices: " + ((e && e.message) || e) + ".", { title: "Sign out other devices" }); }
      }
    };
    $("#totp-close").addEventListener("click", close);
    $("#totp-cancel").addEventListener("click", close);
    verifyBtn.addEventListener("click", verify);
    codeInput.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); verify(); } });
    codeInput.addEventListener("input", () => { if (cleanTotpCode(codeInput.value).length === 6) verify(); });
    $("#totp-copy").addEventListener("click", async () => {
      const ok = await copyText(setup.secret);
      $("#totp-copy").textContent = ok === false ? "Couldn't copy" : "Copied";
    });
    document.addEventListener("keydown", onKey);
    openSheet(backdrop);
  }

  function renderPrivacySection() {
    const box = el("privacy-lock-section");
    const cloudNote = currentUser ? " and what's synced to the cloud" : "";
    if (isLockEnabled()) {
      const faceIdRow = faceIdSupported() ? `
        <div class="toggle-row">
          <span>Unlock with Face ID / Touch ID</span>
          <label class="switch">
            <input type="checkbox" id="faceid-toggle" ${isFaceIdEnabled() ? "checked" : ""}>
            <span class="switch__track"></span>
          </label>
        </div>
        <p class="panel-card__hint" style="margin-top:0;">A convenience shortcut, not a cryptographic replacement — it stores your unlocked key on this device, gated behind a fresh Face ID check each time. Your passphrase still works as a fallback, always.</p>
      ` : "";
      box.innerHTML = `
        <p class="panel-card__hint" style="margin-top:-4px;">This device is locked with a passphrase. Your data${cloudNote} is encrypted at rest — forgetting it means it can't be recovered. Once unlocked, this device stays unlocked until you lock it again or fully close the app.</p>
        ${faceIdRow}
        <button class="dashed-btn" id="btn-lock-now" type="button" style="margin-bottom:8px;">Lock now</button>
        <button class="dashed-btn" id="btn-change-pass" type="button" style="margin-bottom:8px;">Change passphrase</button>
        <button class="dashed-btn" id="btn-remove-pass" type="button" style="color:var(--brick); border-color:var(--brick-soft);">Remove passphrase</button>
      `;
      bind("btn-lock-now", "click", () => { clearSessionKey(); encryptionKey = null; location.reload(); });
      if (faceIdSupported()) {
        bind("faceid-toggle", "change", async e => {
          if (e.target.checked) {
            try { await enrollFaceId(); }
            catch (err) { e.target.checked = false; await dialogs.alert("Couldn't set up Face ID: " + ((err && err.message) || err)); }
          } else {
            disableFaceId();
          }
        });
      }
      bind("btn-change-pass", "click", onChangePassphrase);
      bind("btn-remove-pass", "click", onRemovePassphrase);
    } else {
      box.innerHTML = `
        <p class="panel-card__hint" style="margin-top:-4px;">Encrypt your library, ratios, and history${cloudNote} with a passphrase. It never leaves your browser — there's no account for it and no way to recover a forgotten passphrase.</p>
        <button class="dashed-btn" id="btn-set-pass" type="button">Set a passphrase</button>
      `;
      bind("btn-set-pass", "click", onSetPassphrase);
    }
  }

  async function onSetPassphrase() {
    const p1 = await dialogs.prompt("Choose a passphrase:", { title: "Set a passphrase", type: "password" });
    if (!p1) return;
    const p2 = await dialogs.prompt("Enter it again to confirm:", { title: "Confirm passphrase", type: "password" });
    if (p1 !== p2) { await dialogs.alert("Those didn't match — nothing was changed."); return; }
    await setPassphrase(p1);
    renderPrivacySection();
    await dialogs.alert(currentUser ? "Your data is now encrypted, on this device and in the cloud." : "Your data is now encrypted on this device.");
  }
  async function onChangePassphrase() {
    const current = await dialogs.prompt("Enter your current passphrase:", { title: "Change passphrase", type: "password" });
    if (!current) return;
    const ok = await tryUnlock(current);
    if (!ok) { await dialogs.alert("That passphrase doesn't match."); return; }
    const p1 = await dialogs.prompt("Choose a new passphrase:", { title: "Change passphrase", type: "password" });
    if (!p1) return;
    const p2 = await dialogs.prompt("Enter it again to confirm:", { title: "Confirm passphrase", type: "password" });
    if (p1 !== p2) { await dialogs.alert("Those didn't match — nothing was changed."); return; }
    await setPassphrase(p1);
    await dialogs.alert("Passphrase updated.");
  }
  async function onRemovePassphrase() {
    const current = await dialogs.prompt("Enter your current passphrase to remove it:", { title: "Remove passphrase", type: "password" });
    if (!current) return;
    const ok = await tryUnlock(current);
    if (!ok) { await dialogs.alert("That passphrase doesn't match."); return; }
    await removePassphrase();
    renderPrivacySection();
    await dialogs.alert(currentUser ? "Passphrase removed. Your data is stored unencrypted again, on this device and in the cloud." : "Passphrase removed. Your data is stored unencrypted on this device again.");
  }

  // Black or white, whichever has more contrast on a #rrggbb colour (WCAG relative luminance). Anything else gets white.
  function readableTextOn(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return "#fff";
    const n = parseInt(m[1], 16), lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
    return (1.05) / (L + 0.05) >= (L + 0.05) / 0.05 ? "#fff" : "#000";
  }
  function renderTimeline() {
    // 2.100.0: a 24-hour dial instead of the old bar. Each range in force on the chosen day is an arc around the clock (midnight
    // at the top), the hand shows now, and the middle shows the ratio in use. Day chips under it preview another day, so a
    // Sunday-only range can be seen in place. Drawn from what is actually in force (ranges can overlap), in 15-minute steps.
    const box = el("timeline-bar");
    if (!box) return;
    const now = new Date(), today = now.getDay(), day = ratioDialDay == null ? today : ratioDialDay;
    const segs = [];
    for (let m = 0; m < 1440; m += 15) {
      const r = ratioMatch(state.settings.timeRatios, m, day);
      if (!r) continue;
      const last = segs[segs.length - 1];
      if (last && last.r === r && last.end === m) last.end = m + 15; else segs.push({ start: m, end: m + 15, r });
    }
    if (segs.length > 1 && segs[0].r === segs[segs.length - 1].r && segs[0].start === 0 && segs[segs.length - 1].end === 1440) { segs[0].start = segs[segs.length - 1].start - 1440; segs.pop(); }   // a range over midnight is one arc
    const C = 110, R = 78, W = 24;
    const pt = (min, rad) => { const a = (min / 1440) * 2 * Math.PI - Math.PI / 2; return [C + rad * Math.cos(a), C + rad * Math.sin(a)]; };
    const arc = (s, e) => {
      const gap = segs.length > 1 ? 4 : 0;   // a hair between ranges
      const a = s + gap, b = Math.max(a + 1, e - gap);
      if (b - a >= 1439) return `<circle cx="${C}" cy="${C}" r="${R}"/>`;
      const [x1, y1] = pt(a, R), [x2, y2] = pt(b, R);
      return `<path d="M${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 ${b - a > 720 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}"/>`;
    };
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const onToday = day === today;
    const cur = ratioMatch(state.settings.timeRatios, onToday ? nowMin : 12 * 60, day);
    const at = onToday ? nowMin : 720;
    const inSeg = sg => sg.start < 0 ? (at >= sg.start + 1440 || at < sg.end) : (at >= sg.start && at < sg.end);
    const curSeg = cur && segs.find(sg => sg.r === cur && inSeg(sg));
    const hhmm = m => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, "0")}:${String(((m % 60) + 60) % 60).padStart(2, "0")}`;
    let ticks = "";
    for (let h = 0; h < 24; h++) {
      const [x1, y1] = pt(h * 60, R + W / 2 + 3), [x2, y2] = pt(h * 60, R + W / 2 + (h % 6 ? 6 : 10));
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="rdial__tick${h % 6 ? "" : " rdial__tick--major"}"/>`;
    }
    const labels = [0, 6, 12, 18].map(h => { const [x, y] = pt(h * 60, R - W / 2 - 11); return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" class="rdial__hour">${String(h).padStart(2, "0")}</text>`; }).join("");
    const arcs = segs.map(sg => `<g class="rdial__seg${cur && sg.r === cur ? " is-now" : ""}" stroke="${escapeAttr(sg.r.color)}"><title>${escapeHtml(`${sg.r.name}, ${ratioText(sg.r.ratio)}, ${hhmm(sg.start)}–${hhmm(sg.end)}`)}</title>${arc(sg.start, sg.end)}</g>`).join("");
    let hand = "";
    if (onToday) {
      const [hx, hy] = pt(nowMin, R + W / 2 + 2), [ix, iy] = pt(nowMin, R - W / 2 - 2);
      hand = `<line x1="${ix.toFixed(1)}" y1="${iy.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" class="rdial__hand"/><circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="4" class="rdial__hand-dot"/>`;
    }
    const centre = cur
      ? `<text x="${C}" y="${C - 14}" class="rdial__small">${onToday ? "Now" : DAY_LONG[day]}</text><text x="${C}" y="${C + 12}" class="rdial__big">${escapeHtml(ratioText(cur.ratio))}</text><text x="${C}" y="${C + 32}" class="rdial__name">${escapeHtml(cur.name.length > 16 ? cur.name.slice(0, 15) + "…" : cur.name)}</text>`
      : `<text x="${C}" y="${C + 4}" class="rdial__small">No range</text>`;
    // Beside the dial: what's in force now, until when, and what comes next
    let side = "";
    if (cur && curSeg) {
      const next = segs[(segs.indexOf(curSeg) + 1) % segs.length];
      side = `<div class="rdial-now__label">${onToday ? "In use now" : `${DAY_LONG[day]} at noon`}</div>
        <div class="rdial-now__ratio" style="--rc:${escapeAttr(cur.color)}"><span class="rdial-now__dot"></span>${escapeHtml(cur.name)} <b>${escapeHtml(ratioText(cur.ratio))}</b></div>
        <div class="rdial-now__until">until ${hhmm(curSeg.end)}</div>
        ${next && next !== curSeg ? `<div class="rdial-now__next" style="--rc:${escapeAttr(next.r.color)}"><span class="rdial-now__dot"></span>Then ${escapeHtml(next.r.name)} <b>${escapeHtml(ratioText(next.r.ratio))}</b></div>` : ""}`;
    }
    const special = new Set(state.settings.timeRatios.flatMap(r => bracketDays(r)));
    const chips = [1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="rdial-day${d === day ? " is-on" : ""}${d === today ? " is-today" : ""}" data-dial-day="${d}" aria-pressed="${d === day}" aria-label="${escapeAttr(`${DAY_LONG[d]}${d === today ? " (today)" : ""}${special.has(d) ? ", has its own ranges" : ""}`)}">${DAY_NAMES[d].slice(0, 2)}${special.has(d) ? `<span class="rdial-day__dot"></span>` : ""}</button>`).join("");
    box.innerHTML = `<div class="rdial"><svg class="rdial__svg" viewBox="0 0 220 220" role="img" aria-label="${escapeAttr(`Ratios through ${onToday ? "today" : DAY_LONG[day]}: ${segs.map(sg => `${sg.r.name} ${ratioText(sg.r.ratio)} from ${hhmm(sg.start)}`).join(", ")}`)}">
        <circle cx="${C}" cy="${C}" r="${R}" class="rdial__track"/>${arcs}${ticks}${labels}${hand}${centre}</svg>
        <div class="rdial-now">${side}</div></div>
      <div class="rdial-days" role="group" aria-label="Show the ratios for a day">${chips}</div>`;
  }

  bind("timeline-bar", "click", e => {
    const b = e.target.closest("[data-dial-day]");
    if (!b) return;
    const d = Number(b.dataset.dialDay);
    ratioDialDay = d === new Date().getDay() ? null : d;
    renderTimeline();
  });
  // Renaming a range or activity: meals are tied to a range by its name, so past meals follow the new name and the
  // insights keep them together. Names stay unique (the reports group by name); a blank or taken name is refused.
  function renameRatio(list, r, raw) {
    const name = String(raw || "").trim().slice(0, 40), old = r.name;
    if (!name || name === old) return false;
    const taken = [...state.settings.timeRatios, ...state.settings.activityRatios].some(x => x !== r && x.name === name);
    if (taken) { dialogs.alert(`There is already a range called "${name}". Pick a different name.`); return false; }
    r.name = name;
    const stillUsed = [...state.settings.timeRatios, ...state.settings.activityRatios].some(x => x !== r && x.name === old) || namesInOtherProfiles(state.settings).has(old);   // 2.115.0: another profile's range of that name keeps its meals
    if (!stillUsed) state.history.forEach(e => { if (e && e.ratioLabel === old) e.ratioLabel = name; });
    return true;
  }

  // Panels that were open stay open when the list is redrawn (plus any ids passed in, e.g. a range just added).
  // 2.100.0: each range a row with a time-of-day icon in its colour, its hours (a day-limited one names its days), Now on the
  // one in use and its ratio; tap to edit. Delete lives in the edit panel (with a check and Undo), so a stray tap can't remove one.
  function ratioTimeIcon(start) {
    const h = Number(String(start || "0").split(":")[0]);
    const p = h >= 4 && h < 11 ? '<path d="M3 18h18M7 18a5 5 0 0110 0M12 7V4M5.6 10.6L4 9M18.4 10.6L20 9"/>'   // sunrise
      : h >= 11 && h < 15 ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'   // sun
      : h >= 15 && h < 20 ? '<path d="M3 18h18M7 18a5 5 0 0110 0M12 9V6M9 4l3 2 3-2"/>'   // sunset
      : '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>';   // night
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  }
  function renderTimeRatioList(alsoOpen = []) {
    const box = el("time-ratio-list");
    const open = new Set([...box.querySelectorAll(".ratio-row__edit:not([hidden])")].map(x => x.id.slice(5)).concat(alsoOpen));
    const now = new Date(), inUse = ratioMatch(state.settings.timeRatios, now.getHours() * 60 + now.getMinutes(), now.getDay());
    box.innerHTML = "";
    state.settings.timeRatios.forEach(r => {
      const row = document.createElement("div");
      row.className = `ratio-row ratio-row--time${r === inUse ? " is-now" : ""}`;
      row.style.setProperty("--rc", r.color);
      row.innerHTML = `
        <div class="ratio-row__top" data-toggle="${escapeAttr(r.id)}" role="button" tabindex="0" aria-expanded="${open.has(r.id)}">
          <span class="ratio-row__icon" aria-hidden="true">${ratioTimeIcon(r.start)}${r === inUse ? `<span class="ratio-row__now">Now</span>` : ""}</span>
          <span class="ratio-row__text">
            <span class="ratio-row__name">${escapeHtml(r.name)}</span>
            <span class="ratio-row__time">${r.start} – ${r.end}${daysLabel(r) ? `, ${daysLabel(r)}` : ""}</span>
          </span>
          <span class="ratio-row__value">${ratioText(r.ratio)}</span>
          <svg class="ratio-row__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
        </div>
        <div class="ratio-row__edit" id="edit-${escapeAttr(r.id)}"${open.has(r.id) ? "" : " hidden"}>
          <label class="ratio-name"><span>Name</span><input type="text" value="${escapeAttr(r.name)}" maxlength="40" data-field="name" data-id="${escapeAttr(r.id)}" autocomplete="off"></label>
          <div class="ratio-hours"><label><span>From</span><input type="time" value="${r.start}" data-field="start" data-id="${escapeAttr(r.id)}"></label>
            <label><span>To</span><input type="time" value="${r.end}" data-field="end" data-id="${escapeAttr(r.id)}"></label></div>
          <span class="ratio-x">1 unit per <input type="number" min="1" value="${r.ratio}" data-field="ratio" data-id="${escapeAttr(r.id)}"> g carbs</span>
          <div class="day-chips" role="group" aria-label="Days this range applies">
            <span class="day-chips__label">Days</span>
            ${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="day-chip${bracketDays(r).length === 0 || bracketDays(r).includes(d) ? " is-on" : ""}" data-day="${d}" data-id="${escapeAttr(r.id)}" aria-pressed="${bracketDays(r).length === 0 || bracketDays(r).includes(d)}">${DAY_NAMES[d]}</button>`).join("")}
          </div>
          <p class="day-chips__hint">${bracketDays(r).length ? "Only on the days lit. Where it overlaps an every-day range, this one is used on those days." : "All days lit means every day. Untick days to make this a special range, for example Sunday only."}</p>
          <button type="button" class="ratio-row__delete" data-del="${escapeAttr(r.id)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>Delete this range</button>
        </div>
      `;
      box.appendChild(row);
    });
  }

  bind("time-ratio-list", "click", e => {
    const chip = e.target.closest("[data-day]");
    if (chip) {
      const r = state.settings.timeRatios.find(x => x.id === chip.dataset.id);
      if (!r) return;
      const d = +chip.dataset.day;
      const cur = bracketDays(r).length ? bracketDays(r) : [0, 1, 2, 3, 4, 5, 6];
      const next = cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d];
      if (!next.length) return;                       // at least one day must stay
      if (next.length === 7) delete r.days; else r.days = next.sort((a, b) => a - b);
      saveState(); renderTimeline(); renderTimeRatioList();
      return;
    }
    const del = e.target.closest("[data-del]");
    if (del) {
      if (state.settings.timeRatios.length <= 1) { dialogs.alert("You need at least one time range."); return; }
      const r = state.settings.timeRatios.find(x => x.id === del.dataset.del);
      if (!r) return;
      dialogs.confirm(`Delete ${r.name} (${r.start} – ${r.end}, ${ratioText(r.ratio)})? Meals already logged keep their ratio.`, { title: "Delete range", confirmText: "Delete", danger: true }).then(ok => {
        if (!ok) return;
        const before = structuredClone(state.settings.timeRatios);
        state.settings.timeRatios = state.settings.timeRatios.filter(x => x.id !== r.id);
        saveState(); renderTimeline(); renderTimeRatioList(); queueDosingSummaries();
        showUndoToast(`${r.name} deleted`, () => { state.settings.timeRatios = before; saveState(); renderTimeline(); renderTimeRatioList(); queueDosingSummaries(); });
      });
      return;
    }
    const toggle = e.target.closest("[data-toggle]");
    if (toggle) {
      const box = el("edit-" + toggle.dataset.toggle);
      box.hidden = !box.hidden;
      toggle.setAttribute("aria-expanded", String(!box.hidden));
    }
  });
  bind("time-ratio-list", "keydown", e => {   // the row is a button for the keyboard too
    const t = e.target.closest && e.target.closest("[data-toggle]");
    if (t && e.target === t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.click(); }
  });
  // The dial's hand and the Now mark move on: redrawn every minute while Dosing is on screen, and on coming back
  heartbeat.add(() => { if (state && el("timeline-bar") && el("timeline-bar").offsetParent) { renderTimeline(); refreshNowMark(); } }, { perMinute: true, name: "dosing dial" });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && el("timeline-bar") && el("timeline-bar").offsetParent) { renderTimeline(); refreshNowMark(); } });
  function refreshNowMark() {
    const now = new Date(), inUse = ratioMatch(state.settings.timeRatios, now.getHours() * 60 + now.getMinutes(), now.getDay());
    for (const top of el("time-ratio-list").querySelectorAll("[data-toggle]")) {
      const on = !!inUse && top.dataset.toggle === inUse.id, row = top.closest(".ratio-row"), badge = top.querySelector(".ratio-row__now");
      row.classList.toggle("is-now", on);
      if (on && !badge) top.querySelector(".ratio-row__icon").insertAdjacentHTML("beforeend", `<span class="ratio-row__now">Now</span>`);
      if (!on && badge) badge.remove();
    }
  }
  // Edits change the range in place and only refresh the row's summary line and the timeline. The list is never rebuilt
  // under the field being edited: iPhone's time wheel fires change events while it is still open, and rebuilding the
  // list destroyed the field (closing or breaking the picker, and sending later spins to a field no longer on the page).
  // A cleared, half-typed or invalid time or ratio is never saved; leaving the field puts the saved value back.
  function refreshTimeRatioRow(r) {
    const top = [...el("time-ratio-list").querySelectorAll("[data-toggle]")].find(x => x.dataset.toggle === r.id);
    if (!top) return;
    top.querySelector(".ratio-row__name").textContent = r.name;
    top.querySelector(".ratio-row__time").textContent = `${r.start} – ${r.end}${daysLabel(r) ? `, ${daysLabel(r)}` : ""}`;
    top.querySelector(".ratio-row__value").textContent = ratioText(r.ratio);
    const ic = top.querySelector(".ratio-row__icon"), svg = ic.querySelector("svg");   // 2.100.0: the icon follows the start time
    if (svg) svg.outerHTML = ratioTimeIcon(r.start);
    refreshNowMark();
  }
  function timeRatioFieldValue(r, field, raw) {
    if (field === "start" || field === "end") return normalizeTime(raw);
    if (field === "ratio") { const n = parseFloat(String(raw).replace(",", ".")); return Number.isFinite(n) && n >= 0.1 ? n : null; }
    return null;
  }
  bind("time-ratio-list", "change", e => {
    const field = e.target.dataset.field;
    if (!field) return;
    const r = state.settings.timeRatios.find(x => x.id === e.target.dataset.id);
    if (!r) return;
    if (field === "name") {
      if (!renameRatio(state.settings.timeRatios, r, e.target.value)) { e.target.value = r.name; return; }
    } else {
      const v = timeRatioFieldValue(r, field, e.target.value);
      if (v === null || v === r[field]) return;
      r[field] = v;
    }
    saveState();
    renderTimeline();
    refreshTimeRatioRow(r);
  });
  bind("time-ratio-list", "focusout", e => {
    const field = e.target.dataset && e.target.dataset.field;
    if (field !== "start" && field !== "end" && field !== "ratio") return;
    const r = state.settings.timeRatios.find(x => x.id === e.target.dataset.id);
    if (r && timeRatioFieldValue(r, field, e.target.value) !== r[field]) e.target.value = r[field];
  });

  const RANGE_COLORS = RATIO_COLOURS;
  bind("add-time-range-btn", "click", () => {
    const id = "tr-" + Date.now();
    let nm = "New range", k = 2;
    while (state.settings.timeRatios.some(x => x.name === nm) || state.settings.activityRatios.some(x => x.name === nm)) nm = "New range " + k++;
    state.settings.timeRatios.push({ id, name: nm, start: "12:00", end: "14:00", ratio: 10, color: RANGE_COLORS[state.settings.timeRatios.length % RANGE_COLORS.length] });
    saveState(); renderTimeline(); renderTimeRatioList([id]);
  });

  // 2.100.1: activity ratios look and work like the time ranges: a row with an activity icon in its colour, the name and the
  // ratio; tap to edit (name, ratio) with Delete inside, which asks first and has an Undo.
  function renderActivityRatioList(alsoOpen = []) {
    const box = el("activity-ratio-list");
    const open = new Set([...box.querySelectorAll(".ratio-row__edit:not([hidden])")].map(x => x.id.slice(6)).concat(alsoOpen));
    box.innerHTML = "";
    state.settings.activityRatios.forEach(r => {
      const row = document.createElement("div");
      row.className = "ratio-row ratio-row--time ratio-row--activity";
      row.style.setProperty("--rc", r.color);
      row.innerHTML = `
        <div class="ratio-row__top" data-atoggle="${escapeAttr(r.id)}" role="button" tabindex="0" aria-expanded="${open.has(r.id)}">
          <span class="ratio-row__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="4.5" r="1.8"/><path d="M6 21l3.5-5.5 3 2.5V22M9.5 15.5L11 9l-3.5 1.5L6 13M11 9l3 2.5h3.5M12.5 18L17 15"/></svg></span>
          <span class="ratio-row__text">
            <span class="ratio-row__name">${escapeHtml(r.name)}</span>
            <span class="ratio-row__time">Pick it on the Calculator</span>
          </span>
          <span class="ratio-row__value">${ratioText(r.ratio)}</span>
          <svg class="ratio-row__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
        </div>
        <div class="ratio-row__edit" id="aedit-${escapeAttr(r.id)}"${open.has(r.id) ? "" : " hidden"}>
          <label class="ratio-name"><span>Name</span><input type="text" class="ratio-row__name-input" value="${escapeAttr(r.name)}" maxlength="40" data-field="name" data-id="${escapeAttr(r.id)}" aria-label="Activity name" autocomplete="off"></label>
          <span class="ratio-x">1 unit per <input type="number" min="1" value="${r.ratio}" data-field="ratio" data-id="${escapeAttr(r.id)}"> g carbs</span>
          <button type="button" class="ratio-row__delete" data-del="${escapeAttr(r.id)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>Delete this activity</button>
        </div>
      `;
      box.appendChild(row);
    });
  }
  bind("activity-ratio-list", "click", e => {
    const del = e.target.closest("[data-del]");
    if (del) {
      const r = state.settings.activityRatios.find(x => x.id === del.dataset.del);
      if (!r) return;
      dialogs.confirm(`Delete ${r.name} (${ratioText(r.ratio)})? Meals already logged keep their ratio.`, { title: "Delete activity", confirmText: "Delete", danger: true }).then(ok => {
        if (!ok) return;
        const before = structuredClone(state.settings.activityRatios);
        state.settings.activityRatios = state.settings.activityRatios.filter(x => x.id !== r.id);
        saveState(); renderActivityRatioList();
        showUndoToast(`${r.name} deleted`, () => { state.settings.activityRatios = before; saveState(); renderActivityRatioList(); });
      });
      return;
    }
    const t = e.target.closest("[data-atoggle]");
    if (t) { const panel = el("aedit-" + t.dataset.atoggle); panel.hidden = !panel.hidden; t.setAttribute("aria-expanded", String(!panel.hidden)); }
  });
  bind("activity-ratio-list", "keydown", e => {
    const t = e.target.closest && e.target.closest("[data-atoggle]");
    if (t && e.target === t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.click(); }
  });
  // Edited in place, like the time ranges: the list is never rebuilt under the field being typed in, and a cleared,
  // zero or negative ratio is never saved (leaving the field puts the saved value back).
  bind("activity-ratio-list", "change", e => {
    const f = e.target.dataset.field;
    if (f !== "ratio" && f !== "name") return;
    const r = state.settings.activityRatios.find(x => x.id === e.target.dataset.id);
    if (!r) return;
    if (f === "name") {
      if (!renameRatio(state.settings.activityRatios, r, e.target.value)) { e.target.value = r.name; return; }
    } else {
      const v = timeRatioFieldValue(r, "ratio", e.target.value);
      if (v === null || v === r.ratio) return;
      r.ratio = v;
    }
    saveState();
    const top = el("activity-ratio-list").querySelector(`[data-atoggle="${CSS.escape(r.id)}"]`);   // the row's summary, never the field being edited
    if (top) { top.querySelector(".ratio-row__name").textContent = r.name; top.querySelector(".ratio-row__value").textContent = ratioText(r.ratio); }
  });
  bind("activity-ratio-list", "focusout", e => {
    if (!e.target.dataset || e.target.dataset.field !== "ratio") return;
    const r = state.settings.activityRatios.find(x => x.id === e.target.dataset.id);
    if (r && timeRatioFieldValue(r, "ratio", e.target.value) !== r.ratio) e.target.value = r.ratio;
  });
  bind("add-activity-btn", "click", async () => {
    const name = (await dialogs.prompt("For example Sport or Stress.", { title: "Activity name", placeholder: "Activity name", confirmText: "Add" }) || "").trim();
    if (!name) return;
    const id = "ar-" + Date.now();
    state.settings.activityRatios.push({ id, name, ratio: 15, color: RANGE_COLORS[state.settings.activityRatios.length % RANGE_COLORS.length] });
    saveState(); renderActivityRatioList([id]);   // opens ready to set its ratio
  });

  // Switching glucose units converts the target and correction factor in the boxes (and says so), so a unit switch can never leave
  // "100" meaning 100 mmol/L. Switching back before saving restores the exact numbers that were there.
  let unitSwitchOrigin = null;
  bind("set-units", "change", () => {
    const to = el("set-units").value, note = el("units-convert-note");
    if (!unitSwitchOrigin) unitSwitchOrigin = { units: state.settings.units, isf: state.settings.isf, target: state.settings.target };
    const o = unitSwitchOrigin, from = o.units === to ? null : o.units;
    const typed = id => { const v = parseDecimalInput(el(id).value); return Number.isFinite(v) ? v : null; };
    if (!from) { el("set-isf").value = o.isf; el("set-target").value = o.target; if (note) note.hidden = true; }
    else {
      const isf = typed("set-isf") ?? o.isf, target = typed("set-target") ?? o.target;
      // The boxes may already show the converted numbers if switched twice; convert from the unit the boxes were last in.
      const shownIn = el("set-units").dataset.shownIn || o.units;
      el("set-isf").value = convertDosingSetting(isf, shownIn, to);
      el("set-target").value = convertDosingSetting(target, shownIn, to);
      if (note) { note.hidden = false; note.textContent = `Switched to ${to === "mmol" ? "mmol/L" : "mg/dL"}: your target and correction factor were converted and saved (${el("set-target").value} and ${el("set-isf").value}). Check they look right.`; }
    }
    el("set-units").dataset.shownIn = to;
    const u = to === "mmol" ? "mmol/L" : "mg/dL";
    el("isf-unit-label").textContent = u; el("target-unit-label").textContent = u;
  });

  function fillCorrectionForm() {
    unitSwitchOrigin = null; el("set-units").dataset.shownIn = state.settings.units;
    const note0 = el("units-convert-note"); if (note0) note0.hidden = true;
    el("set-isf").value = state.settings.isf;
    el("set-target").value = state.settings.target;
    el("set-units").value = state.settings.units;
    el("set-rounding").value = state.settings.rounding;
    el("set-max").value = state.settings.maxDose;
    const u = unitLabel();
    el("isf-unit-label").textContent = u;
    el("target-unit-label").textContent = u;
  }
  // Correction settings save as soon as a box is left or a choice is picked (like iPhone Settings; 2.139.0, the Save button is gone).
  // "change" fires only when a box is left, so a half-typed number is never saved. A blank or unreadable box puts back the saved value.
  // The form is not refilled here, so a units switch can still be undone exactly (unitSwitchOrigin) while the page stays open.
  let correctionSavedTimer = null;
  function saveCorrectionSettings() {
    { const v = parseDecimalInput(el("set-isf").value); if (Number.isFinite(v) && v > 0) state.settings.isf = v; else el("set-isf").value = state.settings.isf; }
    // A blank or unreadable target keeps the old one: saving 0 would make every reading look like a correction from zero.
    const typedTarget = parseDecimalInput(el("set-target").value);
    if (Number.isFinite(typedTarget) && typedTarget > 0) state.settings.target = typedTarget;
    else el("set-target").value = state.settings.target;
    state.settings.units = el("set-units").value;
    state.settings.rounding = el("set-rounding").value;
    state.settings.maxDose = parseDecimalInput(el("set-max").value) || 0;
    saveState();
    const conf = el("save-confirm");
    conf.hidden = false;
    clearTimeout(correctionSavedTimer);
    correctionSavedTimer = setTimeout(() => { conf.hidden = true; }, 1500);
    recompute();
  }
  for (const id of ["set-isf", "set-target", "set-units", "set-rounding", "set-max"]) bind(id, "change", saveCorrectionSettings);

  // ---- Data tab: export/import ----
  function downloadText(filename, text, mime) { return platform.files.save(filename, text, mime); }

  function exportRecipesCsv() {
    if (!state.recipes.length) { dialogs.alert("You have no recipes to export yet."); return; }
    const recipeHeaders = ["raw_weight", "total_carbs", "usage_count", "final_weight", "notes", "total_calories", "calories_per_100g", "name", "ingredients", "carbs_per_100g", "category", "icon", "id"];
      const recipeRows = state.recipes.map(r => {
        const t = recipeTotals(r);
        const ingredients = r.items.map(it => {
          const cp100 = it.carbsPer100g ?? 0, kp100 = it.kcalPer100g ?? null;
          return {
            food_name: it.name || "", weight_grams: it.grams,
            carbs: Math.round(cp100 * it.grams) / 100,
            calories_per_100g: kp100, carbs_per_100g: cp100,
            calories: kp100 ? Math.round(kp100 * it.grams) / 100 : null,
            food_id: it.foodId
          };
        });
        return {
          raw_weight: r.rawWeight ?? "", total_carbs: t.totalCarbs, usage_count: r.usageCount || 0,
          final_weight: r.finalWeight ?? "", notes: r.notes, total_calories: t.totalKcal,
          calories_per_100g: t.kcalPer100g ?? "",
          name: r.name, ingredients: JSON.stringify(ingredients),
          carbs_per_100g: t.carbsPer100g ?? "",
          category: r.category || "other",
          icon: r.icon || "",
          id: r.id
        };
      });
    downloadText("Recipe_export.csv", toCsv(recipeRows, recipeHeaders), "text/csv");
  }

  bind("btn-export-library", "click", () => {
    const foodHeaders = ["fat_per_100g", "usage_count", "is_favorite", "notes", "calories_per_100g", "salt_per_100g", "name", "carbs_per_100g", "category", "protein_per_100g", "unit_based", "unit_label", "grams_per_unit", "glycemic_index", "source", "icon", "id"];
    const foodRows = state.library.map(f => ({
      fat_per_100g: f.fat, usage_count: f.usageCount || 0, is_favorite: !!f.favorite,
      notes: f.notes, calories_per_100g: f.kcal, salt_per_100g: f.salt, name: f.name,
      carbs_per_100g: f.carbs, category: f.category, protein_per_100g: f.protein,
      unit_based: !!f.unitBased, unit_label: f.unitLabel || "", grams_per_unit: f.gramsPerUnit || "",
      glycemic_index: f.gi || "", source: f.source || "", icon: f.icon || "", id: f.id
    }));
    downloadText("Food_export.csv", toCsv(foodRows, foodHeaders), "text/csv");

    if (state.recipes.length) setTimeout(() => exportRecipesCsv(), 300);
  });
  bind("btn-export-recipes", "click", () => exportRecipesCsv());

  bind("btn-import-library", "click", () => el("import-file-input").click());

  // Fill blank GI / fat / protein / salt with typical values (js/food-reference.js). Only ever fills EMPTY fields; undo is offered straight after.
  bind("btn-fill-foods", "click", async () => {
    const trial = fillMissingFoodDetails(structuredClone(state.library));
    if (!trial.changes.length) { await dialogs.alert("Nothing to fill: every food I have typical values for already has them.", { title: "Fill missing details" }); return; }
    const gi = trial.changes.filter(c => c.field === "gi").length, other = trial.changes.length - gi;
    const ok = await dialogs.confirm(`This fills ${trial.changes.length} blanks across ${trial.foodsTouched} foods: ${gi} glycaemic index values and ${other} fat / protein / salt / calorie values.\n\nThey are typical values for the food, not measurements of your exact product. Filled GIs show as "GI ~55" so you can spot them, and the GI changes how fast the app counts carbs as absorbing.\n\nNothing you already entered is changed, and you can undo right after.`, { title: "Fill missing details", confirmText: "Fill them in" });
    if (!ok) return;
    const before = structuredClone(state.library);
    const done = fillMissingFoodDetails(state.library);
    saveState(); renderLibrary(); renderSettings(); renderActivePanel();
    const left = stillBlank(state.library).filter(x => x.missing.includes("gi") && (state.library.find(f => f.id === x.id).carbs || 0) >= 5).length;
    showUndoToast(`Filled ${done.changes.length} blanks${left ? `, ${left} foods still need a GI` : ""}`, () => {
      state.library = before; saveState(); renderLibrary(); renderSettings(); renderActivePanel();
    }, { ms: 12000 });
  });

  // Imports foods and/or recipes from one file's text. A recipe CSV is recognised by its "ingredients" column
  // (it is what Export Library writes as Recipe_export.csv). Items are matched by name (case-insensitive).
  function importLibraryFile(name, text) { return mergeLibrary(state.library, state.recipes, parseLibraryFile(name, text)); }

  bind("import-file-input", "change", e => {
    const files = [...e.target.files];
    if (!files.length) return;
    // Foods first, so recipes can find their ingredients when both files are chosen together.
    files.sort((x, y) => (/recipe/i.test(x.name) ? 1 : 0) - (/recipe/i.test(y.name) ? 1 : 0));
    const read = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsText(f); });
    (async () => {
      const total = { foodsAdded: 0, foodsUpdated: 0, recipesAdded: 0, recipesUpdated: 0 };
      const bad = [];
      for (const f of files) {
        try { const r = importLibraryFile(f.name, await read(f)); Object.keys(total).forEach(k => { total[k] += r[k]; }); }
        catch (err) { console.error(err); bad.push(f.name); }
      }
      repairQuantityFoods(); saveState(); renderLibrary(); renderSettings();
      const parts = [];
      if (total.foodsAdded || total.foodsUpdated) parts.push(`Foods: ${total.foodsAdded} added, ${total.foodsUpdated} updated`);
      if (total.recipesAdded || total.recipesUpdated) parts.push(`Recipes: ${total.recipesAdded} added, ${total.recipesUpdated} updated`);
      if (!parts.length && !bad.length) parts.push("Nothing to import in that file");
      if (bad.length) parts.push(`Could not read: ${bad.join(", ")}. Make sure it's a CSV or JSON export`);
      dialogs.alert(`Import complete. ${parts.join(". ")}.`);
      e.target.value = "";
    })();
  });

  bind("btn-export-all", "click", () => {
    downloadText(`insulin-buddy-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), "application/json");
  });

  bind("btn-import-all", "click", () => el("import-all-file-input").click());
  bind("import-all-file-input", "change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        let foodsAdded = 0, foodsUpdated = 0, recipesAdded = 0, recipesUpdated = 0, historyAdded = 0, skipped = 0;
        // Records that would break the app (no id or time, a dose that isn't a number...) are left out and counted.
        const sound = (list, check, label) => (list || []).filter(x => { const bad = hasErrors(check(x, label)); if (bad) skipped++; return !bad; });
        data.library = sound(data.library, validateFood, "food");
        data.recipes = sound(data.recipes, validateRecipe, "recipe");
        data.history = sound(data.history, validateEntry, "entry");

        (data.library || []).forEach(item => {
          if (!item.name) return;
          const existing = state.library.find(f => f.name.toLowerCase() === item.name.toLowerCase());
          if (existing) { Object.assign(existing, item, { id: existing.id }); foodsUpdated++; }
          else { state.library.push({ ...item, id: item.id || ("food-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6)) }); foodsAdded++; }
        });
        (data.recipes || []).forEach(item => {
          if (!item.name) return;
          const existing = state.recipes.find(r => r.name.toLowerCase() === item.name.toLowerCase());
          if (existing) { Object.assign(existing, item, { id: existing.id }); recipesUpdated++; }
          else { state.recipes.push({ ...item, id: item.id || ("recipe-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6)) }); recipesAdded++; }
        });
        (data.history || []).forEach(entry => {
          if (!state.history.find(h => h.id === entry.id)) { state.history.push(entry); historyAdded++; }
        });
        state.history.sort((a, b) => b.ts - a.ts);

        saveState();
        renderLibrary(); renderHistory(); renderSettings(); renderRecentMeals();
        dialogs.alert(`Import complete.\nFoods: ${foodsAdded} added, ${foodsUpdated} updated.\nRecipes: ${recipesAdded} added, ${recipesUpdated} updated.\nHistory: ${historyAdded} added.${skipped ? `\n\n${skipped} record${skipped === 1 ? "" : "s"} could not be read and ${skipped === 1 ? "was" : "were"} skipped.` : ""}\n\nSettings were left untouched.`);
      } catch (err) {
        console.error(err);
        dialogs.alert("Could not read that file. Make sure it's a JSON backup exported from this app.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  // ---- General tab ----
  function renderPaletteGrid() {
    const grid = el("palette-grid");
    grid.innerHTML = PALETTES.map((p, i) => `
      ${p.group === "vibrant" && PALETTES[i - 1] && PALETTES[i - 1].group !== "vibrant" ? `<p class="palette-grid__group">Vibrant</p>` : ""}
      <button class="palette-card${state.settings.palette === p.id ? " is-selected" : ""}" data-id="${escapeAttr(p.id)}" type="button">
        ${state.settings.palette === p.id ? `<span class="palette-card__check"><svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>` : ""}
        <span class="palette-card__dots" data-swatch="${escapeAttr(p.id)}"><span style="background:var(--acc-1)"></span><span style="background:var(--acc-2)"></span></span>
        <span class="palette-card__name">${p.name}</span>
      </button>
    `).join("");
  }
  bind("palette-grid", "click", e => {
    const card = e.target.closest(".palette-card");
    if (!card) return;
    state.settings.palette = card.dataset.id;
    document.documentElement.setAttribute("data-palette", card.dataset.id);
    saveState();
    renderPaletteGrid();
  });

  bind("dark-mode-toggle", "change", e => {
    state.settings.darkMode = e.target.checked;
    applyTheme();
    renderBackgroundSection();
    saveState();
  });
  bind("show-recent-meals-toggle", "change", e => {
    state.settings.showRecentMeals = e.target.checked;
    saveState();
    renderRecentMeals();
  });
  bind("dark-mode-auto-toggle", "change", e => {
    state.settings.darkModeAuto = e.target.checked;
    el("dark-mode-toggle").disabled = state.settings.darkModeAuto;
    applyTheme();
    renderBackgroundSection();
    saveState();
  });
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (state.settings.darkModeAuto) { applyTheme(); renderBackgroundSection(); }
    });
  }

  bind("ns-url", "input", e => {
    state.settings.nightscoutUrl = e.target.value.trim();
    saveState();
    if (nsTokenShown) setNsTokenShown(false);   // a new link starts hidden again
    renderNightscoutSection();
    // The cached reading belongs to whatever server was configured before -- once the
    // URL changes it may be stale or from a different site entirely, so drop it rather
    // than show a number that looks live but isn't.
    liveGlucose = null;
    store.removeItem(LIVE_GLUCOSE_CACHE_KEY);
    resetGlucoseStore();
    renderLiveGlucosePill();
  });
  bind("set-check-after", "change", e => { state.settings.checkAfterHours = Number(e.target.value) || 0; saveState(); if (!state.settings.checkAfterHours) { try { store.removeItem(REMINDER_KEY); } catch { /* */ } } renderReminder(); });
  bind("ns-format", "change", e => { state.settings.nsFormat = e.target.value === "split" ? "split" : "combined"; saveState(); });
  bind("ns-sync-edits", "change", e => { state.settings.nsSyncEdits = e.target.checked; saveState(); });
  bind("health-shortcut-mode", "change", e => {
    const v = e.target.value;
    try {
      if (v === "off") store.removeItem(HEALTH_MODE_KEY); else store.setItem(HEALTH_MODE_KEY, v);
      // Switching on with no record yet: start from the beginning of today (pendingForHealth's default) -- never older history.
    } catch (err) { dialogs.alert("This device couldn't save the setting.", { title: "Apple Health" }); }
    renderHealthShortcutStatus();
  });
  bind("btn-health-send", "click", () => sendPendingToHealth({ manual: true }));
  bind("btn-ns-test", "click", () => { testNightscoutConnection(); });
  bind("btn-ns-refresh", "click", async () => {
    renderNsStatus("Checking…");
    await flushNightscoutQueue(true);
    await refreshLiveGlucose(true);
    renderNightscoutSection();
  });

  bind("btn-refresh-app", "click", () => location.reload());

  bind("btn-delete-all", "click", async () => {
    if (!(await dialogs.confirm("This deletes ALL data — settings, library, recipes and history — permanently. This can't be undone.", { title: "Delete everything?", confirmText: "Delete everything", danger: true }))) return;
    store.removeItem(STORAGE_KEY);
    store.removeItem(LOCK_KEY);
    encryptionKey = null;
    if (supabaseClient && currentUser) {
      await supabaseClient.from("app_state").delete().eq("user_id", currentUser.id);
      await signOut();
    }
    try { await backups.clear(); } catch (e) { /* none */ }
    nsOutbox.jobs = []; nsOutbox._save();
    [PENDING_SYNC_KEY, LAST_SNAPSHOT_KEY, "insulinBuddy.diag", "insulinBuddy.nsQueue", LIVE_GLUCOSE_CACHE_KEY, GLUCOSE_STORE_KEY].forEach(k => store.removeItem(k));
    try { await glucoseHistory.clear(); } catch (e) { /* nothing kept */ }
    liveGlucose = null;
    diag.clear();
    cloudSyncPending = false; cloud.reset();
    state = normalizeState({});
    stateFp = makeFingerprint(state);
    renderEverything();
    dialogs.alert("All data has been deleted.");
  });

  // ================= Init =================
  // One-time patch: adds Glycemic Index values to existing library foods that match by name (the published values live in
  // js/food-reference.js, the one place for food reference data). Only ever sets the gi field, never overwrites one that is set.
  // A food with a unit name and a weight per unit is logged by quantity. Older imports only understood the exact
  // text "true", so foods whose file said "True"/"TRUE"/"1" lost the flag but kept the unit and its weight.
  function repairQuantityFoods() {
    let n = 0;
    state.library.forEach(f => {
      if (!f.unitBased && f.unitLabel && Number(f.gramsPerUnit) > 0) { f.unitBased = true; n++; }
    });
    if (n) { saveState(); diag.log("info", "library", `Restored "log by quantity" on ${n} food(s) that had a unit and weight but the flag off`); }
    return n;
  }


  function seedMealRecipes() {
    const done = Array.isArray(state.settings.seededRecipes) ? state.settings.seededRecipes : [];
    const added = [];
    // Older versions put raw copies of these recipes into a new library (unreadable: blank totals). Fix them in place.
    const repaired = state.recipes.filter(r => repairRecipe(r, state.library)).length;
    if (repaired) diag.log("info", "library", `Repaired ${repaired} ready-made recipe(s) saved in an unreadable format`);
    SEED_RECIPES.forEach(sr => {
      if (done.includes(sr.key)) return;
      if (!state.recipes.some(r => r.name.toLowerCase() === sr.name.toLowerCase())) {
        const items = sr.items.map(([name, grams, carbs, kcal]) => {
          const f = state.library.find(x => x.name.toLowerCase() === name.toLowerCase());
          return { foodId: f ? f.id : null, name, grams, carbsPer100g: carbs, kcalPer100g: kcal };
        });
        const total = items.reduce((s, i) => s + i.grams, 0);
        state.recipes.unshift({ id: "recipe-seed-" + sr.key, name: sr.name, category: sr.category, notes: sr.notes, favorite: false, usageCount: 0, rawWeight: null, finalWeight: total, items });
        added.push(sr.name);
      }
      done.push(sr.key);
    });
    if (repaired || added.length || done.length !== (state.settings.seededRecipes || []).length) {
      state.settings.seededRecipes = done;
      saveState();
      if (added.length) diag.log("info", "library", `Added ${added.length} ready-made recipe(s): ${added.join(", ")}`);
    }
    return added.length;
  }

  // 2.69.0: recipe ingredients saved without a working food link (older imports, the ready-made recipes) get the library
  // food of exactly the same name, so a later change to that food can be offered to the recipe. Only the link changes,
  // never a figure: the recipe's carbs stay exactly as saved until Francesco chooses to update them.
  function linkRecipeFoods() {
    const n = state.recipes.reduce((s, r) => s + linkIngredients(r, state.library), 0);
    if (n) { diag.log("info", "library", `Linked ${n} recipe ingredient(s) to library foods by name`); saveState(); }
    return n;
  }

  function applyGiSeedPatch() {
    if (applyPublishedGi(state.library)) saveState();
  }

  function isDarkModeActive() {
    if (state.settings.darkModeAuto) {
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return state.settings.darkMode;
  }
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", isDarkModeActive() ? "dark" : "light");
    // A small hint the next start reads before anything is painted (see the first script in index.html), so the opening screen is dark at night.
    try { localStorage.setItem("insulinBuddy.theme", state.settings.darkModeAuto ? "auto" : state.settings.darkMode ? "dark" : "light"); } catch (e) { /* private mode: the phone's own setting decides */ }
    const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute("content", isDarkModeActive() ? "#000000" : "#F2F2F7");
    applyCustomBackground();
    applyBackgroundPattern();
  }
  // The patterns on offer. Anything else (a typo, a value from a newer version) means no pattern rather than a broken page.
  const BACKGROUND_PATTERNS = ["none", "doodles", "abstract", ...PATTERN_SET_IDS];
  function backgroundPatternOf(settings) { return BACKGROUND_PATTERNS.includes(settings.backgroundPattern) ? settings.backgroundPattern : "none"; }
  // The pattern is pure CSS keyed off this attribute (see DOODLE-PATTERN and ABSTRACT-PATTERN in style.css), so applying it is one attribute.
  function patternToneOf(settings) { return settings.backgroundPatternTone === "mono" ? "mono" : "color"; }
  function applyBackgroundPattern() {
    document.documentElement.setAttribute("data-bg-pattern-tone", patternToneOf(state.settings));   // pure CSS: recolours without a redraw
    document.documentElement.setAttribute("data-bg-pattern", backgroundPatternOf(state.settings));
    const size = state.settings.backgroundPatternSize;
    document.documentElement.setAttribute("data-bg-pattern-size", size === "medium" || size === "large" ? size : "small");
    renderPatternField();
  }
  // Doodles and Abstract are drawn for this screen's actual size (js/doodle-field.js, js/abstract-field.js), so they never tile or
  // repeat. The layout is redone when the window's width changes or it grows taller; a phone's address bar sliding in and out
  // changes nothing.
  let fieldKey = "";
  function renderPatternField() {
    const pattern = backgroundPatternOf(state.settings);
    const isSet = PATTERN_SET_IDS.includes(pattern);
    const hostId = pattern === "doodles" ? "bg-doodles" : pattern === "abstract" ? "bg-abstract" : isSet ? "bg-set" : null;
    for (const id of ["bg-doodles", "bg-abstract", "bg-set"]) { const h = document.getElementById(id); if (h && id !== hostId) h.remove(); }
    if (!hostId) { fieldKey = ""; document.documentElement.removeAttribute("data-pattern-field"); return; }
    let host = document.getElementById(hostId);
    const size = ["medium", "large"].includes(state.settings.backgroundPatternSize) ? state.settings.backgroundPatternSize : "small";
    const w = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
    const h = Math.max(window.innerHeight || 0, (window.screen && window.screen.height) || 0, 600);
    const key = `${pattern}|${size}|${w}|${h}`;
    if (host && key === fieldKey) return;
    if (!host) {
      host = document.createElement("div");
      host.id = hostId;
      host.className = "bg-field";
      host.setAttribute("aria-hidden", "true");
      document.body.prepend(host);
    }
    if (isSet) host.className = `bg-field pattern-set pattern-set--${pattern}`;
    host.innerHTML = pattern === "doodles" ? fieldSvg(w, h, size) : pattern === "abstract" ? abstractSvg(w, h, size) : patternSetSvg(pattern, w, h, size);
    fieldKey = key;
    document.documentElement.setAttribute("data-pattern-field", pattern);
  }
  let fieldResizeTimer = null;
  window.addEventListener("resize", () => { clearTimeout(fieldResizeTimer); fieldResizeTimer = setTimeout(renderPatternField, 250); });
  function applyCustomBackground() {
    if (state.settings.customBackground && !isDarkModeActive()) {
      document.documentElement.style.setProperty("--app-bg", state.settings.customBackground);
    } else {
      document.documentElement.style.removeProperty("--app-bg");
    }
  }

  async function finishInit() {
    el("loading-screen").hidden = true; // the cover shown since first paint (index.html); real content is about to render
    state.settings.palette = paletteId(state.settings.palette); refreshRatioColours(state.settings); document.documentElement.setAttribute("data-palette", state.settings.palette);
    applyTheme();
    if (!stateFp) stateFp = makeFingerprint(state);
    applyGiSeedPatch();
    repairQuantityFoods();
    seedMealRecipes();
    linkRecipeFoods();
    renderQuickUsual(); renderReminder(); renderPenNotice();
    try { renderBasalDue(); } catch (err) { console.error("Basal card:", err); }   // 2.108.0: start-up draws the Calculator without renderHistory
    renderFoodPickList();
    renderMealItems();
    recompute();
    restoreDraftIfAny();
    autoLowOn();
    renderActivePanel();
    renderRecentMeals();
    if (!restorePlace()) showView("calculator");
    syncTabbarHeightVar();
    window.addEventListener("resize", syncTabbarHeightVar);
    // The tab bar can change height without the window resizing: on the iPhone home-screen app the bottom safe area
    // (the home-indicator strip) is often applied after start-up, and fonts can load late. Measuring only at start-up
    // left the Log bar sitting over the tab bar. A ResizeObserver only fires when a size really changes, so it costs nothing at rest.
    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => syncTabbarHeightVar());
      [document.querySelector(".tabbar"), el("cc-sticky-log-bar")].forEach(n => { if (n) ro.observe(n, { box: "border-box" }); });   // border-box: the safe area changes padding, not content
    }
    window.addEventListener("pageshow", syncTabbarHeightVar);

    // Keep the auto-selected ratio (and the settings timeline's "now" marker) accurate
    // as real time passes, not just at page load.
    nsOutbox.migrateLegacy();
    flushNightscoutQueue();   // these three wait by themselves while start-up is still signing in (2.84.2, cloudSettled)
    renderSyncChip();
    renderLiveGlucosePill();   // show the cached reading immediately, don't wait on the network
    refreshLiveGlucose();
    importHealthWorkouts({ force: true });
    diag.log("info", "boot", `App started (v${CHANGELOG[0].version}); ${state.history.length} meals; cloud ${currentUser ? "signed in" : "off"}`);
    // 2.129.1: what is redrawn (times, insulin on board, the sync chip) runs once per clock minute: nothing on screen shows
    // seconds. Fetching and sending keep the 30-second rhythm (each has its own rule about when a request is worth it).
    heartbeat.add(() => {
      expireOldGlucose();
      if (!draft.manualRatioId) recompute();
      refreshFoodOrderForSlot();   // a new time range has begun: its usual foods move to the top
      if (!el("view-settings").hidden && !panelRatios.hidden) renderTimeline();
      if (!el("view-calculator").hidden) renderActivePanel();
      renderSyncChip();   // keeps "oldest waiting 5 min" and "checked 2 min ago" honest
    }, { perMinute: true, name: "redraw" });
    heartbeat.add(tick => {
      if (currentUser && !cloudSyncPending && tick % 4 === 0) pullAndMerge("periodic").catch(() => {});
      if (nsOutbox.jobs.length) flushNightscoutQueue();   // 2.129.1: an empty queue has nothing to send or redraw
      refreshLiveGlucose(false, { background: true });   // only once a newer reading could exist (js/glucose-poll.js)
      if (tick % 20 === 0) importHealthWorkouts();   // about every 10 minutes while open
    }, { name: "sync" });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      expireOldGlucose();   // 2.83.2: the app left open in the background for hours kept the old glucose too
      if (!draft.manualRatioId) recompute();   // the time of day may have moved into another ratio while the app was away
      if (!el("view-calculator").hidden) renderActivePanel();
      renderSyncChip();
      importHealthWorkouts();
    });
    maybeShowWelcome();
  }

  function renderEverything() {
    state.settings.palette = paletteId(state.settings.palette); refreshRatioColours(state.settings); document.documentElement.setAttribute("data-palette", state.settings.palette);
    applyTheme();
    applyGiSeedPatch();
    seedMealRecipes();
    linkRecipeFoods();
    draft = { items: [], correctionOn: false, correctionManual: false, noInsulinOn: false, eatingOutOn: false, glucose: "", glucoseUnit: null, manualRatioId: null };
    setExtraMode(false);   // the saved draft below puts it back if it was on
    renderFoodPickList(); renderMealItems(); recompute();
    restoreDraftIfAny();
    autoLowOn();
    renderActivePanel();
    renderRecentMeals();
    renderLibrary(); renderHistory(); renderSettings();
  }

  // Two-step sign-in (2.54.0). Shown after the password, before the cloud copy is touched, when the account has an
  // authenticator app set up and this session hasn't given a code yet. The database enforces the same rule
  // (supabase/mfa.sql): until a code is accepted this session sees no rows, so loading first would look like "no data".
  // Resolves true once a code is accepted, false if they chose to sign out instead (the SIGNED_OUT event then loads
  // this device's copy).
  function showMfaScreen() {
    return new Promise(resolve => {
      const overlay = el("mfa-screen"), form = el("mfa-form"), input = el("mfa-code"), errorEl = el("mfa-error");
      const submit = el("mfa-submit"), out = el("mfa-sign-out");
      let factorId = null, busy = false, settled = false;
      overlay.hidden = false;
      errorEl.hidden = true;
      input.value = "";
      const showErr = msg => { errorEl.textContent = msg; errorEl.hidden = false; };
      const finish = ok => {
        if (settled) return;
        settled = true;
        overlay.hidden = true;
        input.value = "";
        form.removeEventListener("submit", onSubmit);
        input.removeEventListener("input", onInput);
        out.removeEventListener("click", onSignOut);
        resolve(ok);
      };
      const onSubmit = async e => {
        e.preventDefault();
        if (busy) return;
        errorEl.hidden = true;
        busy = true; submit.disabled = true;
        try {
          if (!factorId) {
            const f = await primaryTotp(supabaseClient.auth);
            if (!f) { finish(true); return; }   // the factor was removed meanwhile: nothing to ask
            factorId = f.id;
          }
          const r = await verifyCode(supabaseClient.auth, factorId, input.value);
          if (r.ok) { diag.log("info", "auth", "Two-step sign-in code accepted"); finish(true); return; }
          showErr(r.message);
          input.value = "";
          input.focus();
        } catch (err) {
          showErr("Couldn't reach the server. Check your connection and try again.");
          diag.log("warn", "auth", "Two-step sign-in: " + ((err && err.message) || err));
        } finally { busy = false; submit.disabled = false; }
      };
      // Submit by itself once six digits are in (typed, pasted or filled in from the iPhone's code suggestion).
      const onInput = () => { if (validTotpCode(input.value) && cleanTotpCode(input.value).length === 6 && !busy) form.requestSubmit ? form.requestSubmit() : onSubmit(new Event("submit")); };
      const onSignOut = async () => {
        finish(false);
        try { await signOut(); } catch (e) { diag.log("warn", "auth", "Sign out from the code screen failed: " + ((e && e.message) || e)); }
      };
      form.addEventListener("submit", onSubmit);
      input.addEventListener("input", onInput);
      out.addEventListener("click", onSignOut);
      input.focus();
    });
  }

  // Shown whenever a passphrase is required before proceeding -- local-only mode, or
  // cloud sign-in on a device that either already knows about the account's passphrase
  // or has just learned about it (see the cloud row fetch in the sign-in flow below).
  // Resolves once successfully unlocked; never resolves if the user just sits there.
  async function showLockScreen() {
    await faceIdHardwareCheck; // make sure faceIdSupported() below reflects a resolved answer, not the false default
    return new Promise(resolve => {
      const overlay = el("lock-screen");
      const input = el("lock-passphrase");
      const errorEl = el("lock-error");
      const form = el("lock-form");
      const faceIdBtn = el("btn-faceid-unlock");
      overlay.hidden = false;
      const lockCfg = getLockConfig();
      const canFaceId = faceIdSupported() && isFaceIdEnabled();
      faceIdBtn.hidden = !canFaceId;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        overlay.hidden = true;
        input.value = "";
        form.removeEventListener("submit", onSubmit);
        faceIdBtn.removeEventListener("click", onFaceIdClick);
        resolve();
      };
      const onSubmit = async e => {
        e.preventDefault();
        errorEl.hidden = true;
        const ok = await tryUnlock(input.value);
        if (!ok) { errorEl.textContent = "That passphrase doesn't match. Try again."; errorEl.hidden = false; input.value = ""; input.focus(); return; }
        finish();
      };
      const onFaceIdClick = async () => {
        errorEl.hidden = true;
        faceIdBtn.disabled = true;
        const ok = await unlockWithFaceId(lockCfg);
        faceIdBtn.disabled = false;
        if (ok) { finish(); return; }
        errorEl.textContent = "Face ID didn't work — enter your passphrase instead.";
        errorEl.hidden = false;
        input.focus();
      };
      form.addEventListener("submit", onSubmit);
      faceIdBtn.addEventListener("click", onFaceIdClick);
      if (canFaceId) onFaceIdClick(); // try right away; a decline or failure falls back to the button/passphrase field
      else input.focus();
    });
  }

  // ================= First-run welcome and setup (2.84.0) =================
  // Only on a device that has never been set up (rules in js/welcome.js). `?welcome` in the address opens it anyway; on a
  // device already in use that is a PREVIEW: nothing typed is saved, nobody is signed in or out, and the look goes back.
  const WELCOME_PENDING_KEY = "insulinBuddy.welcomePending";   // an account was created here but dosing isn't set yet
  const welcome = { step: "welcome", signin: false, localOnly: false, preview: false, units: "mgdl", busy: false, look: null, watch: null, hasSession: false };
  const WELCOME_NEXT_TEXT = { welcome: "Get started", account: "Create account", security: "Continue", dosing: "Continue", connect: "Continue", look: "Finish", done: "Open the Calculator" };

  function maybeShowWelcome() {
    const forced = /[?&]welcome(=|&|$)/.test(location.search);
    const pending = !!store.getItem(WELCOME_PENDING_KEY) && !store.getItem(WELCOME_KEY);
    const show = pending || shouldShowWelcome({
      done: !!store.getItem(WELCOME_KEY), signedIn: !!currentUser, historyCount: state.history.length,
      settingsOwner: store.getItem(SETTINGS_OWNER_KEY), locked: isLockEnabled()
    });
    if (!show && !forced) return false;
    welcome.preview = !show;
    welcome.signin = false;
    welcome.localOnly = false;
    welcome.units = state.settings.units === "mmol" ? "mmol" : "mgdl";
    welcome.look = { palette: state.settings.palette, darkMode: state.settings.darkMode, darkModeAuto: state.settings.darkModeAuto };
    el("welcome-preview").hidden = !welcome.preview;
    el("welcome-screen").hidden = false;
    showWelcomeStep(pending && !welcome.preview ? "dosing" : "welcome");
    diag.log("info", "welcome", welcome.preview ? "Welcome opened as a preview" : pending ? "Welcome resumed at dosing" : "Welcome opened on a new device");
    return true;
  }

  function welcomeFlags() { return { signin: welcome.signin, localOnly: welcome.localOnly, signedIn: !!currentUser || welcome.hasSession || (welcome.preview && !welcome.localOnly && !welcome.signin) }; }

  function showWelcomeStep(step) {
    welcome.step = step;
    document.querySelectorAll("#welcome-screen [data-wstep]").forEach(s => { s.hidden = s.dataset.wstep !== step; });
    const blank = step === "welcome" || step === "done";
    el("welcome-top").classList.toggle("is-blank", blank);
    const n = welcomeProgress(step);
    el("welcome-progress").querySelectorAll("span").forEach((s, i) => s.classList.toggle("is-on", i < n));
    el("welcome-stepno").textContent = n ? `Step ${n} of ${WELCOME_PROGRESS_STEPS}` : "";
    const order = WELCOME_STEPS.indexOf(step);
    const flags = welcomeFlags();
    el("welcome-rail").querySelectorAll("li").forEach(li => {
      const i = WELCOME_STEPS.indexOf(li.dataset.rail);
      li.classList.toggle("is-current", i === order);
      li.classList.toggle("is-done", i < order);
      li.hidden = (li.dataset.rail === "security" && !flags.signedIn) || (li.dataset.rail === "account" && welcome.localOnly)
        || (welcome.signin && ["security", "dosing", "connect", "look"].includes(li.dataset.rail));
    });
    const next = el("welcome-next"), skip = el("welcome-skip");
    next.textContent = step === "account" && welcome.signin ? "Sign in" : WELCOME_NEXT_TEXT[step];
    next.disabled = false;
    skip.hidden = !(step === "welcome" || step === "connect");
    skip.textContent = step === "welcome" ? "I already have an account" : "Skip for now";
    el("welcome-local").hidden = step !== "welcome";
    if (step === "account") renderWelcomeAccount();
    if (step === "security") renderWelcomeSecurity();
    if (step === "dosing") renderWelcomeDosing();
    if (step === "connect") { el("welcome-ns").value = welcome.preview ? "" : (state.settings.nightscoutUrl || ""); el("welcome-ns-status").textContent = ""; }
    if (step === "look") renderWelcomeLook();
    if (step === "done") {
      el("welcome-done-title").textContent = welcome.signin ? "Welcome back" : "You're all set";
      el("welcome-done-text").textContent = welcome.signin
        ? "Your dosing settings, Nightscout link, meals and library come from your account. Nothing on this device replaced them."
        : "Your ratios are saved. Log your first meal and Insulin Buddy starts learning your patterns.";
    }
    el("welcome-body").scrollTop = 0;
  }

  function renderWelcomeAccount() {
    el("welcome-account-title").textContent = welcome.signin ? "Welcome back" : "Create your account";
    el("welcome-mode-new").setAttribute("aria-pressed", String(!welcome.signin));
    el("welcome-mode-in").setAttribute("aria-pressed", String(welcome.signin));
    el("welcome-password").setAttribute("autocomplete", welcome.signin ? "current-password" : "new-password");
    el("welcome-account-note").textContent = welcome.signin
      ? "Your dosing settings, Nightscout link, meals and library come from your account. Nothing on this device replaces them."
      : "Your meals, ratios and Nightscout link are saved to your account, so every device you sign in on has them.";
    el("welcome-account-error").hidden = true;
    el("welcome-next").textContent = welcome.signin ? "Sign in" : "Create account";
  }

  async function welcomeAccount() {
    const errEl = el("welcome-account-error");
    const showErr = msg => { errEl.textContent = msg; errEl.hidden = false; };
    errEl.hidden = true;
    const email = el("welcome-email").value.trim(), pass = el("welcome-password").value;
    if (!email || !pass) { showErr("Type your email and password."); return false; }
    if (welcome.preview) return true;
    if (!supabaseClient) { showErr("Accounts aren't available right now. Use it on this device only and sign in later in Settings › Sync."); return false; }
    if (welcome.signin) {
      try { await signIn(email, pass); }
      catch (e) { showErr((e && e.message) || "Couldn't sign in."); return false; }
      store.setItem(WELCOME_KEY, new Date().toISOString());   // the account's settings come in by the normal sign-in path (and its code screen, if any)
      diag.log("info", "welcome", "Signed in from the welcome");
      return true;
    }
    let res;
    try { res = await supabaseClient.auth.signUp({ email, password: pass }); }
    catch (e) { res = { error: e }; }
    if (res.error) { showErr(res.error.message || "Couldn't create the account."); return false; }
    store.setItem(WELCOME_PENDING_KEY, "1");
    welcome.hasSession = !!(res.data && res.data.session);
    diag.log("info", "welcome", res.data && res.data.session ? "Account created and signed in" : "Account created; email confirmation needed");
    if (!(res.data && res.data.session)) {
      await dialogs.alert("Account created. Open the link in the email we sent to confirm it, then sign in from Settings › Sync. Carry on setting up: what you set here goes to your account when you sign in.", { title: "Check your email" });
    }
    return true;
  }

  async function renderWelcomeSecurity() {
    const status = el("welcome-security-status"), btn = el("welcome-totp");
    if (welcome.preview || !supabaseClient || !(currentUser || welcome.hasSession)) return;
    let factor = null;
    try { factor = await primaryTotp(supabaseClient.auth); } catch (e) { return; }
    if (welcome.step !== "security") return;
    btn.hidden = !!factor;
    if (factor) status.innerHTML = "<strong>Two-step sign-in is on.</strong> New devices will ask for the code from your authenticator app.";
  }

  function renderWelcomeDosing() {
    el("welcome-units-mgdl").setAttribute("aria-pressed", String(welcome.units === "mgdl"));
    el("welcome-units-mmol").setAttribute("aria-pressed", String(welcome.units === "mmol"));
    document.querySelectorAll("#welcome-screen .welcome-unit").forEach(s => { s.textContent = welcome.units === "mmol" ? "mmol/L" : "mg/dL"; });
    const box = el("welcome-ratios");
    if (box.dataset.ready) return;   // drawn once: never rebuild fields being typed in
    box.dataset.ready = "1";
    box.innerHTML = (state.settings.timeRatios || []).map(r => `
      <div class="welcome__ratio">
        <span class="welcome__ratio-dot" style="background:${escapeAttr(r.color || "var(--acc-1)")}"></span>
        <label for="welcome-ratio-${escapeAttr(r.id)}"><strong>${escapeHtml(r.name)}</strong><span>${escapeHtml(r.start)}–${escapeHtml(r.end)}</span></label>
        <div class="field__row"><input id="welcome-ratio-${escapeAttr(r.id)}" data-ratio-id="${escapeAttr(r.id)}" inputmode="decimal" autocomplete="off" aria-describedby="welcome-ratio-hint"><span class="field__unit">g / 1u</span></div>
      </div>`).join("") + `<span id="welcome-ratio-hint" hidden>grams of carbs 1 unit covers</span>`;
  }

  function welcomeDosingInput() {
    const ratios = {}, names = {};
    el("welcome-ratios").querySelectorAll("input[data-ratio-id]").forEach(i => { ratios[i.dataset.ratioId] = i.value; });
    for (const r of state.settings.timeRatios || []) names[r.id] = r.name;
    return { raw: { units: welcome.units, ratios, target: el("welcome-target").value, isf: el("welcome-isf").value, maxDose: el("welcome-max").value, basalAm: el("welcome-basal-am").value, basalPm: el("welcome-basal-pm").value }, names };
  }

  async function welcomeDosing() {
    const { raw, names } = welcomeDosingInput();
    const r = readWelcomeDosing(raw, names);
    const errBox = el("welcome-dosing-error");
    const fieldId = f => ({ target: "welcome-target", isf: "welcome-isf", maxDose: "welcome-max", basalAm: "welcome-basal-am", basalPm: "welcome-basal-pm" }[f] || "welcome-ratio-" + f);
    document.querySelectorAll("#welcome-screen .field__row.is-invalid").forEach(n => n.classList.remove("is-invalid"));
    if (!r.ok) {
      errBox.innerHTML = r.errors.map(e => `<p>${escapeHtml(e.message)}</p>`).join("");
      errBox.hidden = false;
      for (const e of r.errors) { const i = el(fieldId(e.field)); if (i && i.parentElement) i.parentElement.classList.add("is-invalid"); }
      const first = el(fieldId(r.errors[0].field)); if (first) first.focus();
      return false;
    }
    errBox.hidden = true;
    if (welcome.preview) return true;
    Object.assign(state.settings, applyWelcomeDosing(state.settings, r.values));
    await saveState();
    store.removeItem(WELCOME_PENDING_KEY);
    fillCorrectionForm();
    diag.log("info", "welcome", "Dosing set from the welcome");
    return true;
  }

  async function welcomeTestNs() {
    const status = el("welcome-ns-status");
    const url = el("welcome-ns").value.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) { status.textContent = "Paste the full link, starting with https://"; return; }
    if (!nsConfigured(url)) { status.textContent = "That link needs its token on the end (…?token=…)."; return; }
    status.textContent = "Testing…";
    try {
      const r = await nsClient.read({ baseUrl: nsBaseUrl(url), token: nsToken(url) }, 1);
      const latest = r.entries[0];
      status.textContent = latest && typeof latest.sgv === "number"
        ? `Connected. Latest reading ${glucoseDisp(latest.sgv)} ${mgUnitText()}.`
        : "Connected, but it didn't return a recent glucose reading.";
    } catch (e) { status.textContent = "Couldn't reach it: " + friendlyNsError(e); }
  }

  async function welcomeConnect() {
    const url = el("welcome-ns").value.trim();
    if (url && (!/^https?:\/\/\S+$/i.test(url) || !nsConfigured(url))) { el("welcome-ns-status").textContent = "That doesn't look like a Nightscout link with its token. Fix it, or tap Skip for now."; return false; }
    if (welcome.preview || !url || url === state.settings.nightscoutUrl) return true;
    state.settings.nightscoutUrl = url;
    liveGlucose = null;
    store.removeItem(LIVE_GLUCOSE_CACHE_KEY);
    await saveState();
    renderNightscoutSection();
    refreshLiveGlucose();
    return true;
  }

  function renderWelcomeLook() {
    const s = state.settings;
    el("welcome-look-light").setAttribute("aria-pressed", String(!s.darkModeAuto && !s.darkMode));
    el("welcome-look-dark").setAttribute("aria-pressed", String(!s.darkModeAuto && !!s.darkMode));
    el("welcome-look-auto").setAttribute("aria-pressed", String(!!s.darkModeAuto));
    el("welcome-palettes").innerHTML = PALETTES.map(p => `
      <button class="palette-card${s.palette === p.id ? " is-selected" : ""}" data-id="${escapeAttr(p.id)}" type="button" aria-pressed="${s.palette === p.id}">
        <span class="palette-card__dots" data-swatch="${escapeAttr(p.id)}"><span style="background:var(--acc-1)"></span><span style="background:var(--acc-2)"></span></span>
        <span class="palette-card__name">${escapeHtml(p.name)}</span>
      </button>`).join("");
  }

  function welcomeSetLook(patch) {
    Object.assign(state.settings, patch);
    document.documentElement.setAttribute("data-palette", state.settings.palette);
    applyTheme();
    renderWelcomeLook();
    if (!welcome.preview) saveState();
  }

  function finishWelcome() {
    if (welcome.preview) {
      Object.assign(state.settings, welcome.look);   // a preview leaves the look as it was
      document.documentElement.setAttribute("data-palette", state.settings.palette);
      applyTheme();
    } else {
      store.setItem(WELCOME_KEY, new Date().toISOString());
      store.removeItem(WELCOME_PENDING_KEY);
    }
    el("welcome-screen").hidden = true;
    renderEverything();
    showView("calculator");
    diag.log("info", "welcome", "Welcome finished");
  }

  async function welcomeNext() {
    if (welcome.busy) return;
    const step = welcome.step;
    if (step === "done") { finishWelcome(); return; }
    welcome.busy = true;
    const btn = el("welcome-next");
    const label = btn.textContent;
    btn.disabled = true;
    if (step === "account") btn.textContent = welcome.signin ? "Signing in…" : "Creating…";
    let ok = true;
    try {
      if (step === "account") ok = await welcomeAccount();
      else if (step === "dosing") ok = await welcomeDosing();
      else if (step === "connect") ok = await welcomeConnect();
    } catch (e) {
      ok = false;
      diag.log("warn", "welcome", `Step ${step} failed: ${(e && e.message) || e}`);
      await dialogs.alert("Something went wrong saving that: " + ((e && e.message) || e) + ". Try again.");
    } finally {
      welcome.busy = false;
      btn.disabled = false;
      btn.textContent = label;
    }
    if (ok) showWelcomeStep(nextWelcomeStep(step, welcomeFlags()));
  }

  bind("welcome-next", "click", () => { welcomeNext(); });
  bind("welcome-account-form", "submit", e => { e.preventDefault(); welcomeNext(); });
  bind("welcome-skip", "click", () => {
    if (welcome.step === "welcome") { welcome.signin = true; welcome.localOnly = false; showWelcomeStep("account"); }
    else if (welcome.step === "connect") showWelcomeStep("look");
  });
  bind("welcome-local", "click", () => { welcome.localOnly = true; welcome.signin = false; showWelcomeStep("dosing"); });
  bind("welcome-back", "click", () => {
    const prev = prevWelcomeStep(welcome.step, welcomeFlags());
    if (prev === "welcome") { welcome.localOnly = false; welcome.signin = false; }
    showWelcomeStep(prev);
  });
  bind("welcome-mode-new", "click", () => { welcome.signin = false; renderWelcomeAccount(); });
  bind("welcome-mode-in", "click", () => { welcome.signin = true; renderWelcomeAccount(); });
  bind("welcome-totp", "click", async () => {
    if (welcome.preview || !(currentUser || welcome.hasSession)) { el("welcome-security-status").textContent = welcome.preview ? "Preview: nothing was turned on." : "Sign in first."; return; }
    await openTotpSetupSheet();
    // The set-up sheet stays open after this returns: check again once it has gone.
    if (welcome.watch) welcome.watch.disconnect();
    welcome.watch = new MutationObserver(() => {
      if (document.querySelector(".sheet-backdrop")) return;
      welcome.watch.disconnect(); welcome.watch = null;
      renderWelcomeSecurity();
    });
    welcome.watch.observe(document.body, { childList: true, subtree: true });
  });
  // A field marked as missing or wrong clears its mark as soon as it is typed in.
  bind("welcome-body", "input", e => { const row = e.target.closest(".field__row.is-invalid"); if (row) row.classList.remove("is-invalid"); });
  bind("welcome-units-mgdl", "click", () => { welcome.units = "mgdl"; renderWelcomeDosing(); });
  bind("welcome-units-mmol", "click", () => { welcome.units = "mmol"; renderWelcomeDosing(); });
  bind("welcome-ns-test", "click", () => { welcomeTestNs(); });
  bind("welcome-look-light", "click", () => welcomeSetLook({ darkMode: false, darkModeAuto: false }));
  bind("welcome-look-dark", "click", () => welcomeSetLook({ darkMode: true, darkModeAuto: false }));
  bind("welcome-look-auto", "click", () => welcomeSetLook({ darkModeAuto: true }));
  bind("welcome-palettes", "click", e => { const c = e.target.closest(".palette-card"); if (c) welcomeSetLook({ palette: c.dataset.id }); });

  // 2.84.2: opening on the local copy before the cloud has answered (see boot). Until it has, Nightscout sends, the
  // glucose refresh and the Apple Health import wait: signed out, they would skip the Supabase proxy.
  function canOpenFromLocal() {
    if (getLockConfig()) return false;
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      // An old-format copy (before the versioned schema) must not open first: on that first run the cloud copy wins outright.
      return !!parsed && !isEncryptedPayload(parsed) && parsed.schemaVersion === SCHEMA_VERSION && Array.isArray(parsed.history) && parsed.history.length > 0;
    } catch (e) { return false; }
  }
  function cloudSettled() {
    if (!awaitingCloud) return;
    awaitingCloud = false;
    flushNightscoutQueue();
    refreshLiveGlucose();
    importHealthWorkouts({ force: true });
    renderSyncChip();
  }

  async function boot() {
    runMigrations(store, STORAGE_MIGRATIONS, (lvl, msg, e) => diag.log(lvl, "storage", `${msg}: ${e && e.message}`));
    if (supabaseClient) {
      const loading = el("loading-screen");
      loading.hidden = false;
      let resolved = false;
      let lockAttempted = false; // guards against onAuthStateChange firing more than once before the first attempt finishes (see below)
      let mfaAsking = false;     // the two-step sign-in code screen is up (2.54.0)
      // 2.84.2: open on this device's own copy at once, then merge the cloud copy in when it arrives (the same late path
      // the 4 s offline net below has always used). Opening used to wait for the sign-in check, the cloud download and
      // sometimes an upload, one after another: 2-4 s on mobile data before anything showed. Only when there is a plain
      // local copy with meals in it; a passphrase-locked device or a brand-new one starts the old way.
      if (canOpenFromLocal()) {
        resolved = true;
        awaitingCloud = true;
        loading.hidden = true;
        state = loadStatePlain();
        stateFp = makeFingerprint(state);
        diag.log("info", "boot", "Opened on this device's copy; cloud merge follows");
        setTimeout(cloudSettled, 8000);   // never hold Nightscout sends back for good if the cloud never answers
        finishInit();
      }
      supabaseClient.auth.onAuthStateChange(async (_event, session) => {
        if (_event === "PASSWORD_RECOVERY") {
          // They've just clicked the emailed reset link -- this session is real but its only
          // purpose right now is letting them choose a new password before anything else happens.
          const p1 = await dialogs.prompt("Choose a new password for your account:", { title: "Set a new password", type: "password" });
          if (p1) {
            const p2 = await dialogs.prompt("Enter it again to confirm:", { title: "Confirm new password", type: "password" });
            if (p1 !== p2) await dialogs.alert("Those didn't match — nothing was changed. Use the emailed link again to retry.");
            else {
              const { error } = await supabaseClient.auth.updateUser({ password: p1 });
              if (error) await dialogs.alert("Couldn't update your password: " + (error.message || error));
              else await dialogs.alert("Password updated. You're signed in.");
            }
          }
          // Either way, fall through to the normal sign-in flow below with this same session.
        }
        if (session && session.user) {
          // Two-step sign-in: a code accepted on the code screen fires MFA_CHALLENGE_VERIFIED; the call that showed the
          // screen carries on by itself, so this extra event must not start a second load. Same while the screen is up.
          if (_event === "MFA_CHALLENGE_VERIFIED" || mfaAsking) return;
          if (await sessionLevel(supabaseClient.auth, session.access_token) === "code") {
            mfaAsking = true;
            loading.hidden = true;
            const passed = await showMfaScreen();
            mfaAsking = false;
            if (!passed) return;            // signed out instead: the SIGNED_OUT event loads this device's copy
            if (!resolved) loading.hidden = false;
            const fresh = await supabaseClient.auth.getSession();
            if (fresh.data && fresh.data.session) session = fresh.data.session;
          }
          // Signed in only from the merge on (below): until then a meal logged on the already-open local copy is just
          // saved here. Marked signed in earlier, such a save pushed this device's copy to the cloud before the cloud
          // copy had been merged in, and a meal logged on another device was lost (2.84.2, tests/e2e/local-first.e2e.js).
          const user = session.user;

          // Does this ACCOUNT require a passphrase? Prefer the cloud's record of it (the
          // cross-device source of truth) over whatever this device happens to know locally.
          // This also fetches `data`/`updated_at` in the same round-trip, reused by
          // loadStateCloud() below instead of querying the same row a second time --
          // one less network trip blocking every single boot.
          let cloudRowFetch;
          try { cloudRowFetch = await supabaseClient.from("app_state").select("data, updated_at, lock").eq("user_id", user.id).maybeSingle(); }
          catch (e) { cloudRowFetch = { data: null, error: e }; }
          const requiredLock = (!cloudRowFetch.error && cloudRowFetch.data && cloudRowFetch.data.lock) || getLockConfig();
          // Supabase can legitimately fire onAuthStateChange more than once during a normal
          // sign-in (an initial session restore followed by a SIGNED_IN event, for instance).
          // Without this guard, a second firing while the first lock/Face ID attempt is still
          // pending (encryptionKey not set yet) would trigger a second, overlapping prompt --
          // exactly the "asks twice" symptom this closes off. Once truly unlocked, encryptionKey
          // being set is what keeps later firings from re-prompting; this only needs to cover
          // the brief race before that.
          if (requiredLock && !encryptionKey && !lockAttempted) {
            lockAttempted = true;
            const localCfg = getLockConfig();
            if (!localCfg || localCfg.salt !== requiredLock.salt) {
              // Either this device has never seen a passphrase before, or another device set
              // a different one since -- either way, adopt the account's config so this
              // device can be unlocked with the same passphrase (never the passphrase itself,
              // just the salt and a verifier that proves a guess right or wrong).
              store.mustSet(LOCK_KEY, JSON.stringify(requiredLock));
            }
            if (!(await tryRestoreSessionKey(requiredLock))) await showLockScreen();
          }

          // Cloud first, then this device's copy, then the merge with no wait in between: the app may already be open on
          // the local copy (above), and a meal logged while the cloud answer was on its way is in local storage by now.
          // Reading local first would have merged a copy without it and then overwritten it.
          const result = await loadStateCloud(cloudRowFetch);
          const local = await loadLocalState();
          const localLegacy = localWasLegacy;
          currentUser = user;
          if (!result.ok) {
            // Couldn't reach the cloud right now (network hiccup, etc.) -- NOT the
            // same as "no data exists yet". Use what's saved on this device and
            // leave the cloud row completely untouched.
            cloudLoadStatus = { ok: false, message: "Couldn't load your data from the cloud — showing what's saved on this device instead.", at: Date.now() };
            state = local;
          } else if (result.state) {
            cloudLoadStatus = { ok: true, message: "", at: Date.now() };
            cloud.baseline({ updatedAt: result.updatedAt, history: result.state.history });
            if (localLegacy && !cloudSyncPending) {
              // First run after upgrading (or a brand-new device): the old local copy
              // has no change markers, so the cloud copy is authoritative -- exactly
              // what happened before merging existed.
              state = result.state;
            } else {
              // Merge this device's edits (including any made offline) with the cloud's.
              snapshotNow("before-sign-in-merge", local);
              const firstSync = neverSyncedHere(local, result.state, { ownerId: store.getItem(SETTINGS_OWNER_KEY), userId: currentUser.id });
              if (firstSync) diag.log("info", "sync", "First sign-in on this device: using the account's settings");
              state = mergeStates(local, result.state, defaultState, { preferRemoteSettings: firstSync });
              if (!firstSync) noticeDosingChanges(local.settings, state.settings);   // a new device taking the account's settings is expected
              if (!statesEquivalent(state, result.state)) { stateFp = makeFingerprint(state); await saveStateCloud(); }
            }
          } else {
            // Genuinely no cloud row yet for this account: keep whatever is on this
            // device (don't discard it) and create the row from it.
            cloudLoadStatus = { ok: true, message: "", at: Date.now() };
            state = local;
            cloud.baseline({ updatedAt: cloud.lastUpdatedAt, history: [] });
            stateFp = makeFingerprint(state);
            await saveStateCloud();
          }
          stateFp = makeFingerprint(state);
          if (result.ok) markSettingsOwner(currentUser.id);
          // Keep a local copy of what we just loaded/merged, so the app still shows
          // your data if it's next opened offline (and the copy is marked as current-schema).
          // Not awaited: this is just a local offline-cache backup of what was already
          // loaded above, so it shouldn't make the first render wait on it -- the state
          // snapshot it saves is captured immediately either way, before the async work
          // inside it (encryption, if this account has a passphrase) even begins.
          if (result.ok) saveStateRaw(state, encryptionKey).catch(e => diag.log("warn", "storage", "Local save after sign-in failed: " + ((e && e.message) || e)));
        } else {
          currentUser = null;
          state = loadStatePlain();
        }
        if (!resolved) { resolved = true; loading.hidden = true; await finishInit(); }
        else { renderEverything(); cloudSettled(); }
      });
      // Safety net: if Supabase never responds (e.g. offline, or misconfigured),
      // fall back to local-only rather than leaving the app stuck loading.
      setTimeout(async () => {
        if (resolved || mfaAsking) return;   // waiting for a sign-in code is the person, not a dead connection
        resolved = true;
        loading.hidden = true;
        state = loadStatePlain();
        stateFp = makeFingerprint(state);
        awaitingCloud = true;
        setTimeout(cloudSettled, 4000);   // as before 2.84.2: after 8 s in all, Nightscout sending goes ahead without the cloud
        await finishInit();
      }, 4000);
      return;
    }

    if (!isLockEnabled()) {
      state = loadStatePlain();
      await finishInit();
      return;
    }
    if (!(await tryRestoreSessionKey(getLockConfig()))) await showLockScreen();
    state = await loadStateEncrypted(encryptionKey);
    await finishInit();
  }

  boot();
