// Carbs logged with no insulin come in two kinds (2.154.0): eaten to treat a low, or simply had without insulin (a drink, a
// snack before a ride). Both save `noInsulin: true`; the second also saves `notLow: true`. Entries from before have no
// `notLow` and stay treated lows. No dose depends on this: it only decides which statistics an entry counts in.

/** Carbs eaten to treat a low. */
export const isLowTreatment = e => !!e && !!e.noInsulin && e.notLow !== true;
/** Carbs had with no insulin, but not for a low. */
export const isPlainNoInsulin = e => !!e && !!e.noInsulin && e.notLow === true;
