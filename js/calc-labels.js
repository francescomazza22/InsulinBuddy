// Words on the Calculator (2.64.5): the dose-mode chip and the Log button. Pure, so they can be tested without the page.
// Nothing here works out a dose: the Log button only repeats the dose planDose already gave.

/** The chip that opens Correction / Treating a low / Eating out. */
export function modeChipLabel({ correctionOn = false, noInsulinOn = false, notLow = false, eatingOutOn = false, extraOn = false, hasFood = false } = {}) {
  const base = noInsulinOn ? (notLow ? "No insulin" : "Treating a low") : eatingOutOn ? "Eating out" : null;
  // A dose changed by hand (2.67.0 extra, 2.68.0 − / +) doesn't change the words (the chip is lit and the line under the dose
  // says it), so the chip keeps its width and the − / + beside the number don't get pushed onto another line.
  void extraOn;
  if (correctionOn) return base ? `${base} + correction` : hasFood ? "Meal + correction" : "Correction";
  return base || "Meal";
}

const u2 = v => Math.round((Number(v) || 0) * 100) / 100;

/**
 * The line under the dose that shows the parts it is made of, or null when there is only one part.
 * mealDose / correctionDose are the saved parts; the extra (2.67.0) is inside the meal dose (extraInMeal) or, with no meal
 * part, inside the correction dose, and is taken out of it here so each part is shown once: "Meal 3 u + extra 1 u".
 */
export function doseBreakdownText({ mealDose = 0, correctionDose = 0, extraDose = 0, extraInMeal = true, noInsulin = false } = {}) {
  if (noInsulin) return null;
  const x = u2(extraDose);
  // A positive extra is inside the meal dose (extraInMeal) or the correction dose; an amount taken off is always in the correction.
  const meal = u2(mealDose - (x > 0 && extraInMeal ? x : 0));
  const corr = u2(correctionDose - (x < 0 || (x > 0 && !extraInMeal) ? x : 0));
  const parts = [];
  if (meal > 0) parts.push(`Meal ${meal} u`);
  if (corr > 0) parts.push(parts.length ? `correction ${corr} u` : `Correction ${corr} u`);
  let text = parts.join(" + ");
  if (corr < 0) text += `${text ? " " : "Meal 0 u "}\u2212 ${Math.abs(corr)} u taken off`;
  if (x > 0) text += text ? ` + ${x} u extra` : `${x} u extra`;
  if (x < 0) text += `${text ? " " : ""}\u2212 ${Math.abs(x)} u less`;
  const pieces = (meal > 0) + (corr !== 0) + (x !== 0);
  return pieces >= 2 || corr < 0 ? text : null;
}

/** A dose as the big number would show it, but never hiding a second decimal (0.05 u rounding): 2.0, 2.5, 2.45. */
export function doseText(units) {
  const n = Math.round((Number(units) || 0) * 100) / 100;
  return n.toFixed(Math.round(n * 100) % 10 ? 2 : 1);
}

const carbsText = c => `${Math.round((Number(c) || 0) * 10) / 10}g carbs`;

/**
 * The Log button says what it will log, so the figure can be checked without looking back up.
 * hasDose: planDose's hasDose (something to log). empty: nothing in the meal and no mode on.
 */
export function logButtonLabel({ hasDose, empty, noInsulinOn, notLow = false, eatingOutOn, finalDose, carbs }) {
  if (!hasDose) return empty ? "Add food to log a meal" : noInsulinOn ? "Add the carbs you had" : "Log Meal to History";
  if (noInsulinOn && notLow) return `Log ${carbsText(carbs).replace(" carbs", "")}, no insulin`;
  if (noInsulinOn) return `Log ${carbsText(carbs)} for a low`;
  const u = `${doseText(finalDose)} u`;
  if (eatingOutOn) return `Log ${u} for eating out`;
  if (Number(carbs) > 0) return `Log ${u} for ${carbsText(carbs)}`;
  return `Log ${u} correction`;
}

/**
 * 2.77.0: what the mode chip offers from the live glucose. "low" below `low`, "high" above `high` (the same 70 / 180 mg/dL
 * as the glucose pill's colours), else null. Only for a fresh reading (no older than staleMs) and only while no mode is on,
 * so it never changes what you have already chosen. It only offers: nothing is switched on until the chip is tapped.
 */
export function glucoseSuggestion({ mgdl, at, now = Date.now(), staleMs = 15 * 60 * 1000, low = 70, high = 180, anyModeOn = false } = {}) {
  if (anyModeOn || typeof mgdl !== "number" || !Number.isFinite(mgdl) || !Number.isFinite(at) || now - at > staleMs || at - now > 5 * 60 * 1000) return null;
  if (mgdl < low) return "low";
  if (mgdl > high) return "high";
  return null;
}

// 2.83.2: Treating a low switched off by hand stays off for THAT low only. The switch-off (stored as the time it happened) is
// forgotten once any reading of 70 mg/dL or more comes after it, including readings the app only hears about later (it was
// closed while glucose came back up), or after LOW_OFF_MAX_MS. Before, only a live reading of 70+ seen with the app open
// cleared it, so the next morning's new low was taken for the same one and Treating a low stayed off.
export const LOW_OFF_MAX_MS = 3 * 3600000;
export function lowSwitchOffApplies(offAt, entries, now = Date.now()) {
  const at = Number(offAt);
  if (!Number.isFinite(at) || at <= 0 || now - at > LOW_OFF_MAX_MS || at > now + 60000) return false;
  return !(entries || []).some(e => e && Number.isFinite(e.date) && e.date > at && typeof e.sgv === "number" && e.sgv >= 70);
}
