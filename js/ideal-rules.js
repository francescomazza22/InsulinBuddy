// 2.130.0: the assumptions behind "Ratio by time of day" (Trends) and the ideal ratio in the full report, as settings
// Francesco can change (Settings > Dosing > "Ratio suggestions in Trends"). Pure: no DOM, no clock.
//
// Why: on 10 Dec 2026 every carb entry with no insulin was counted as a low treatment, including a few snacks eaten at
// 6–9 mmol/L. 10 of 13 breakfasts had 267 g of such carbs credited to them, which pushed the Morning suggestion to
// 1u:21g. Now, by default, carbs with no insulin count as a low treatment only when glucose was low just before.
//
// Nothing here ever computes or changes a dose. It only decides what the ratio statistics count.

const MGDL_PER_MMOL = 18.0182;   // same as calc.js (not imported: calc.js imports this file)

export const IDEAL_RULE_DEFAULTS = Object.freeze({
  lowCheck: "glucose",           // "glucose": only when a reading was low just before; "all": every one (as before 2.130.0)
  lowBelowMgdl: 81,              // 4.5 mmol/L: at or below this counts as low
  lookBeforeMin: 20,             // readings this long before the carbs (and up to 5 min after) are looked at
  noReading: "count",            // no reading in that window: "count" it as a low treatment, or "skip" it
  countCorrections: true,        // standalone corrections within the window add to the meal's insulin
  countNextMealCorrection: true, // the correction part of the next meal, if it comes within the window
  countExtras: true,             // insulin added or taken off by hand at the meal
  minMeals: 3,                   // fewer meals: figures shown, no change offered
  closePct: 5,                   // within this much insulin either way: "About right"
  stepPct: 15                    // from this much, a halfway step is offered too
});

export const IDEAL_RULE_LIMITS = Object.freeze({
  lowBelowMgdl: [54, 126],       // 3.0–7.0 mmol/L
  lookBeforeMin: [5, 60],
  minMeals: [1, 20],
  closePct: [1, 25],
  stepPct: [5, 50]
});

/** How the stats worked before 2.130.0 (every no-insulin carb is a low). Used when no rule is passed, so older callers
 * and the conformance fixtures keep their exact results. */
export const IDEAL_RULE_LEGACY = Object.freeze({ ...IDEAL_RULE_DEFAULTS, lowCheck: "all" });

const AFTER_MS = 5 * 60000;

/** The rule with every value present and inside its limits. Anything missing or odd falls back to the default. */
export function idealRule(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const d = IDEAL_RULE_DEFAULTS, L = IDEAL_RULE_LIMITS;
  const num = (k, round) => {
    const v = r[k], n = Number(v);
    if (v === null || v === "" || typeof v === "boolean" || !Number.isFinite(n)) return d[k];
    const x = Math.min(L[k][1], Math.max(L[k][0], n));
    return round ? Math.round(x) : Math.round(x * 10) / 10;
  };
  const bool = k => (typeof r[k] === "boolean" ? r[k] : d[k]);
  return {
    lowCheck: r.lowCheck === "all" || r.lowCheck === "glucose" ? r.lowCheck : d.lowCheck,
    lowBelowMgdl: num("lowBelowMgdl", true),
    lookBeforeMin: num("lookBeforeMin", true),
    noReading: r.noReading === "skip" || r.noReading === "count" ? r.noReading : d.noReading,
    countCorrections: bool("countCorrections"),
    countNextMealCorrection: bool("countNextMealCorrection"),
    countExtras: bool("countExtras"),
    minMeals: num("minMeals", true),
    closePct: num("closePct", false),
    stepPct: num("stepPct", false)
  };
}

/** Is the rule the default one? (Used to say "your own assumptions" on the card.) */
export function isDefaultIdealRule(raw) {
  const r = idealRule(raw);
  return Object.keys(IDEAL_RULE_DEFAULTS).every(k => r[k] === IDEAL_RULE_DEFAULTS[k]);
}

/**
 * A function telling, for carbs eaten with no insulin, what glucose was doing: "low" (a reading at or below the
 * threshold from `lookBeforeMin` before to 5 min after), "notLow" (readings there, none low) or "noReading".
 * `readings` is [{ at, mgdl }] in any order; null or empty means none are available, so every entry is "noReading".
 */
export function lowReadingCheck(rule, readings) {
  const r = idealRule(rule);
  const list = Array.isArray(readings) ? readings.filter(x => x && Number.isFinite(x.at) && Number.isFinite(x.mgdl)).sort((a, b) => a.at - b.at) : [];
  const ats = list.map(x => x.at);
  const firstAtOrAfter = t => { let lo = 0, hi = ats.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ats[m] < t) lo = m + 1; else hi = m; } return lo; };
  return e => {
    if (!e || !Number.isFinite(e.ts) || !list.length) return "noReading";
    const from = e.ts - r.lookBeforeMin * 60000, to = e.ts + AFTER_MS;
    let seen = false;
    for (let i = firstAtOrAfter(from); i < list.length && list[i].at <= to; i++) {
      seen = true;
      if (list[i].mgdl <= r.lowBelowMgdl) return "low";
    }
    return seen ? "notLow" : "noReading";
  };
}

/** Should these no-insulin carbs count as a low treatment? Returns { count, why } with why "low" | "notLow" |
 * "noReading" | "all". */
export function countsAsLow(rule, check, e) {
  const r = idealRule(rule);
  if (r.lowCheck === "all") return { count: true, why: "all" };
  const why = check ? check(e) : "noReading";
  if (why === "low") return { count: true, why };
  if (why === "notLow") return { count: false, why };
  return { count: r.noReading === "count", why };
}

/** The threshold in the person's units, for display and for the settings box. */
export function lowThresholdIn(rule, units) {
  const mg = idealRule(rule).lowBelowMgdl;
  return units === "mmol" ? Math.round((mg / MGDL_PER_MMOL) * 10) / 10 : mg;
}
/** A threshold typed in the person's units, as mg/dL (not yet limited: idealRule does that). */
export function lowThresholdFrom(value, units) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return units === "mmol" ? Math.round(n * MGDL_PER_MMOL) : Math.round(n);
}
