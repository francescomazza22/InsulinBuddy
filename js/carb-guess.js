// Best-guess carbs (2.104.0). Pure functions: no DOM, no clock.
//
// A meal can be logged with its carbs marked as a best guess: food whose carbs aren't really known, or a shared dish where
// the amount eaten is a guess. The dose is worked out exactly as usual (computeDose); the entry just carries
// `carbsEstimated: true`, so the statistics can tell counted carbs from guessed ones.
//  - Ratio and glucose statistics (ideal ratio, carbs per unit, glucose after meals...) learn from how much insulin a known
//    amount of carbs needed. A guess can be well off either way, so by default they leave guessed meals out.
//  - Totals (carbs a day, calories) keep them: a best guess is closer to what was eaten than nothing.

import { isNonMealEntry } from "./history.js";

export const GUESS_FILTERS = ["counted", "all"];   // "counted": statistics leave guessed meals out; "all": keep them
export const DEFAULT_GUESS_FILTER = "counted";

/** True for a meal or treated low whose carbs were logged as a best guess. Eating Out (carbs not logged at all),
 * corrections with no food, basal and activity never are, whatever the flag says. */
export function isCarbGuess(e) {
  return !!e && e.carbsEstimated === true && !isNonMealEntry(e) && !e.carbsUnknown && (Number(e.totalCarbs) || 0) > 0;
}

/** Whether an entry about to be saved should carry the flag: ticked, with counted food (not Eating Out). */
export function keepGuessFlag({ ticked, eatingOut = false, totalCarbs = 0 }) {
  return !!ticked && !eatingOut && (Number(totalCarbs) || 0) > 0;
}

/** The skip-predicate for the statistics: "counted" leaves guessed meals out, "all" keeps everything. */
export function guessSkip(filter) {
  return filter === "counted" ? isCarbGuess : () => false;
}

/** Joins skip-predicates: an entry is left out when any of them says so. */
export const anySkip = (...skips) => e => skips.some(s => s(e));

/** How much of a list of entries was guessed: meals with carbs (treated lows included), how many were guesses, and the
 * grams on each side. */
export function guessSummary(entries) {
  let meals = 0, guessed = 0, carbs = 0, guessedCarbs = 0;
  for (const e of entries || []) {
    if (!e || isNonMealEntry(e) || e.carbsUnknown) continue;
    const g = Number(e.totalCarbs) || 0;
    if (g <= 0) continue;
    meals++; carbs += g;
    if (isCarbGuess(e)) { guessed++; guessedCarbs += g; }
  }
  return { meals, guessed, counted: meals - guessed, carbs, guessedCarbs, pct: carbs > 0 ? Math.round((guessedCarbs / carbs) * 100) : 0 };
}
