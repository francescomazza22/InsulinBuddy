// Sport after a meal (2.110.0). Pure functions: no DOM, no clock, everything passed in.
//
// At Francesco's request: when he logs a meal at his everyday ratio and then does sport, the app should notice it
// afterwards and treat that meal as a sport meal, as if it had been logged at the activity ratio. It looks at the
// activities in the history (typed in, or imported from Apple Health later) and finds a workout that started soon after
// the meal. Such a meal is shown as "Sport after" in the log and counts with the activity ratio (Sport) in the ratio
// statistics, so the Sport ideal ratio also learns from meals where the sport wasn't planned.
//
// What it never does: change the saved ratio, the dose, active insulin/carbs or anything sent to Nightscout / Apple
// Health. The ratio used stays a fact; only the bracket a meal is counted in for the statistics moves.
//
// He can override it on any meal (Edit Meal > "Sport after this meal"): `sportAfter: true` marks it by hand (a workout
// that wasn't logged), `sportAfter: false` says it wasn't (the workout found was unrelated). Absent = decided by itself.

import { workoutSpans } from "./activity-stats.js";

const MIN = 60000, HOUR = 3600000;
/** A workout counts when it starts no more than this long after the meal (the meal insulin is still working)... */
export const SPORT_AFTER_HOURS = 3;
/** ...or up to this long before it: a meal is often logged a few minutes after eating, once already on the way. */
export const SPORT_AFTER_EARLY_MIN = 15;

const isBasal = e => !e || e.entryType === "basal" || e.mealType === "basal";
const notMeal = e => isBasal(e) || e.entryType === "activity";
const insulinOf = e => (Number(e.mealDose) || 0) + (Number(e.correctionDose) || 0);

/** Entries this can apply to: a meal or a correction with food or insulin. Not a low treated with no insulin (that's
 * the response to a low, not a meal dosed for sport), basal, or an activity. */
export function canBeSportMeal(e) {
  return !!e && !notMeal(e) && Number.isFinite(e.ts) && !e.noInsulin && ((Number(e.totalCarbs) || 0) > 0 || insulinOf(e) > 0 || !!e.carbsUnknown);
}

/**
 * Build the lookup once for a history and the settings, then ask about any meal.
 * Returns {
 *   sportName: the activity ratio meals are counted with (the first one in Settings), or null when there is none;
 *   workoutAfter(e): the workout found after meal e ({ start, end, covered, acts }) or null (ignores the override);
 *   auto(e): what it decides by itself; is(e): with the override applied;
 *   retro(e): is(e) for a meal NOT already logged at an activity ratio (the ones moved to the activity bracket);
 *   bracketOf(e): the ratio name a meal is counted under in the statistics.
 * }
 * Workouts are the ones the Trends activity filter already uses (`workoutSpans`): moderate or hard, pieces joined, at
 * least 30 minutes in all. So a short easy commute ride never makes a meal a sport meal.
 */
export function sportAfterIndex(history, settings, { afterHours = SPORT_AFTER_HOURS, earlyMin = SPORT_AFTER_EARLY_MIN } = {}) {
  const spans = workoutSpans(history || []).sort((a, b) => a.start - b.start);
  const starts = spans.map(s => s.start);
  const activityNames = new Set(((settings && settings.activityRatios) || []).map(r => r && r.name).filter(Boolean));
  const first = ((settings && settings.activityRatios) || []).find(r => r && r.name);
  const sportName = first ? first.name : null;
  const firstAtOrAfter = t => { let lo = 0, hi = starts.length; while (lo < hi) { const m = (lo + hi) >> 1; if (starts[m] < t) lo = m + 1; else hi = m; } return lo; };
  const workoutAfter = e => {
    if (!canBeSportMeal(e) || !spans.length) return null;
    const i = firstAtOrAfter(e.ts - earlyMin * MIN);
    const s = spans[i];
    return s && s.start <= e.ts + afterHours * HOUR ? s : null;
  };
  const auto = e => !!workoutAfter(e);
  const is = e => {
    if (!canBeSportMeal(e)) return false;
    if (e.sportAfter === true) return true;
    if (e.sportAfter === false) return false;
    return auto(e);
  };
  const atActivityRatio = e => !!e && activityNames.has(e.ratioLabel);
  const retro = e => !atActivityRatio(e) && is(e);
  const bracketOf = e => (sportName && retro(e) ? sportName : (e && e.ratioLabel) || "");
  return { sportName, workoutAfter, auto, is, retro, bracketOf, atActivityRatio };
}

/** The value to save from Edit Meal's tick: nothing when it agrees with what the app finds by itself (so later
 * activities can still change it), else the person's choice. Returns undefined (remove the field), true or false. */
export function sportOverride(ticked, autoValue) {
  return !!ticked === !!autoValue ? undefined : !!ticked;
}

/** "1 h 10 min" / "25 min" / "at the same time", for how long after the meal the workout began. */
export function gapText(mealTs, startTs) {
  const m = Math.round((startTs - mealTs) / MIN);
  if (m <= 0) return "at about the same time";
  const h = Math.floor(m / 60), r = m % 60;
  return (h ? `${h} h` : "") + (h && r ? " " : "") + (r ? `${r} min` : "") + " after";
}
