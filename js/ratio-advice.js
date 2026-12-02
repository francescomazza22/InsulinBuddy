// 2.103.0: what the "Ratio by time of day" card says about one time range, in plain words, and which ratio it offers.
// Pure: takes one row of idealRatioByBracket (js/calc.js) and returns the verdict and the suggested values.
// It never computes a dose. It only compares carb ratios. Changing a ratio is always the person's choice, asked first.

export const ADVICE_MIN_MEALS = 3;   // fewer meals than this: show the figures, but offer no change
export const ADVICE_CLOSE_PCT = 5;   // within this much insulin either way counts as "about right"
export const ADVICE_STEP_PCT = 15;   // from this much, a halfway step is offered too

// A ratio people can set and read: whole or half grams (1u:17.9g -> 1u:18g). Below 5 g, tenths (1u:3.3g).
export function niceRatio(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return null;
  const r = n < 5 ? Math.round(n * 10) / 10 : Math.round(n * 2) / 2;
  return Math.max(0.1, r);
}

// Insulin for the same carbs at ratio `to` compared with ratio `from`, in percent: 1u:12g -> 1u:18g is -33 (a third less).
export function insulinChangePct(from, to) {
  const a = Number(from), b = Number(to);
  if (!(a > 0) || !(b > 0)) return null;
  return Math.round((a / b - 1) * 100);
}

// state: "none" (no meals), "few" (too few to suggest), "close" (about right), "less" (less insulin suited the meals),
// "more" (more insulin suited them). base is the ratio compared against: the one set now, or the average used if the range
// is no longer in Settings. suggest/halfway are values to offer (null when nothing is offered); canChange says whether the
// range still exists in Settings so it can be changed.
export function ratioAdvice(row, { minMeals = ADVICE_MIN_MEALS, closePct = ADVICE_CLOSE_PCT, stepPct = ADVICE_STEP_PCT } = {}) {
  const out = { state: "none", base: null, baseIsSetting: false, ideal: null, pct: null, suggest: null, halfway: null, canChange: false };
  if (!row || !(row.count > 0) || !(row.ideal > 0)) return out;
  const setNow = Number(row.current) > 0 ? Number(row.current) : null;
  out.base = setNow != null ? setNow : (Number(row.used) > 0 ? Number(row.used) : null);
  out.baseIsSetting = setNow != null;
  out.ideal = row.ideal;
  out.canChange = setNow != null && (row.kind === "time" || row.kind === "activity");
  if (out.base == null) { out.state = row.count < minMeals ? "few" : "close"; return out; }
  out.pct = insulinChangePct(out.base, row.ideal);
  const target = niceRatio(row.ideal);
  if (row.count < minMeals) { out.state = "few"; return out; }
  if (Math.abs(out.pct) < closePct || target === out.base) { out.state = "close"; return out; }
  out.state = out.pct < 0 ? "less" : "more";
  if (out.canChange) {
    out.suggest = target;
    if (Math.abs(out.pct) >= stepPct) {
      const half = niceRatio((out.base + row.ideal) / 2);
      if (half !== out.base && half !== target) out.halfway = half;
    }
  }
  return out;
}

// One plain sentence on why, from the row's counts ("8 of 12 meals were followed by a low or a correction").
export function adviceReason(row) {
  if (!row || !(row.count > 0)) return "";
  const meals = n => `${n} ${n === 1 ? "meal" : "meals"}`;
  if (!(row.affected > 0)) return row.count === 1 ? "It wasn't followed by a low or a correction." : "None were followed by a low or a correction.";
  const what = row.withLows && row.withCorrections ? "a low or a correction" : row.withLows ? "a low" : "a correction";
  return `${row.affected} of ${meals(row.count)} ${row.count === 1 ? "was" : "were"} followed by ${what}.`;
}
