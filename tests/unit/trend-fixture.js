// Shared by tests/unit/trends-stress.test.js and tests/e2e/trends-stress.e2e.js (2.113.1): random histories with every
// kind of entry, and the Trends figures worked out from the rules alone (no app code), to check the app against.
process.env.TZ = "Europe/London";
export const MIN = 60000, HOUR = 3600000, DAY = 86400000;
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pick = (r, a) => a[Math.floor(r() * a.length)];
export const r1 = v => Math.round(v * 10) / 10;

// "Now" dates that put a clock change inside the 30-day window (29 Mar and 25 Oct 2026), plus ordinary ones, at awkward times.
export const NOWS = [new Date(2026, 2, 31, 0, 5), new Date(2026, 9, 27, 23, 58), new Date(2026, 11, 5, 22, 54), new Date(2026, 6, 1, 12, 0), new Date(2026, 9, 25, 1, 30)];

export function history(r, now) {
  const h = []; let id = 0;
  const startDay = new Date(now); startDay.setHours(0, 0, 0, 0); startDay.setDate(startDay.getDate() - 34);
  const dayCount = 36;   // 34 days back to tomorrow (tomorrow's entries must never count)
  for (let d = 0; d <= dayCount; d++) {
    const day = new Date(startDay); day.setDate(day.getDate() + d);
    if (r() < 0.12) continue;   // a day with nothing logged
    const at = (hh, mm) => { const x = new Date(day); x.setHours(hh, mm, 0, 0); return x.getTime(); };
    const n = Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const ts = r() < 0.05 ? at(0, 0) : r() < 0.05 ? at(23, 59) : at(Math.floor(r() * 24), Math.floor(r() * 60));
      const kind = pick(r, ["meal", "meal", "meal", "meal", "guess", "eatout", "low", "low", "corr", "reduce", "plusCorr", "zeroDose"]);
      const carbs = Math.round(5 + r() * 120), ratio = pick(r, [8, 10, 12, 15]);
      const mealType = pick(r, ["breakfast", "lunch", "dinner", "snack"]);
      const base = { id: `e${++id}`, ts, mealType, totalCarbs: carbs, mealDose: Math.round(carbs / ratio * 2) / 2, correctionDose: 0, ratioValue: ratio, ratioLabel: pick(r, ["Morning", "Lunch", "Evening", "Sport"]) };
      if (kind === "meal") h.push(base);
      else if (kind === "guess") h.push({ ...base, carbsEstimated: true });
      else if (kind === "eatout") h.push({ ...base, totalCarbs: 0, carbsUnknown: true, mealDose: Math.round(r() * 8 * 2) / 2 + 1, ratioValue: undefined, carbsEstimated: r() < 0.3 });
      else if (kind === "low") h.push({ id: `e${++id}`, ts, mealType: "snack", totalCarbs: Math.round(10 + r() * 20), mealDose: 0, correctionDose: 0, noInsulin: true, carbsEstimated: r() < 0.3 });
      else if (kind === "corr") h.push({ id: `e${++id}`, ts, mealType: "correction", totalCarbs: 0, mealDose: 0, correctionDose: Math.round(r() * 4 * 2) / 2 + 0.5 });
      else if (kind === "reduce") h.push({ ...base, correctionDose: -Math.min(base.mealDose, Math.round(r() * 2 * 2) / 2 + 0.5) });
      else if (kind === "plusCorr") h.push({ ...base, correctionDose: Math.round(r() * 3 * 2) / 2 + 0.5 });
      else h.push({ ...base, mealDose: 0, ratioValue: undefined });   // carbs eaten with no insulin, not a treated low
    }
    if (r() < 0.8) h.push({ id: `b${++id}`, ts: at(21, 0), entryType: "basal", mealType: "basal", basalDose: 12 });
    const acts = Math.floor(r() * 3);
    for (let i = 0; i < acts; i++) {
      h.push({ id: `a${++id}`, ts: at(Math.floor(r() * 22), Math.floor(r() * 60)), entryType: "activity", mealType: "activity", type: "cycle",
        intensity: pick(r, ["light", "moderate", "hard"]), durationMin: pick(r, [10, 20, 25, 30, 45, 60, 90]) });
    }
  }
  return h.sort(() => r() - 0.5);   // the screen must not depend on order
}

// ---------------------------------------------------------------- reference maths, from the rules alone
export const isMealRef = e => e.entryType !== "basal" && e.entryType !== "activity";
export const localDay = ts => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export function reference(h, days, now, skip) {
  const today = localDay(now), keys = [];
  for (let i = days - 1; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); keys.push(d.getTime()); }
  const inRange = h.filter(e => isMealRef(e) && keys.includes(localDay(e.ts)));
  const perDay = keys.map(k => {
    const es = inRange.filter(e => localDay(e.ts) === k);
    return { k, n: es.length, carbs: es.reduce((s, e) => s + (e.totalCarbs || 0), 0), dose: es.reduce((s, e) => s + (e.mealDose || 0) + (e.correctionDose || 0), 0),
      guess: es.filter(e => e.carbsEstimated === true && !e.carbsUnknown).reduce((s, e) => s + (e.totalCarbs || 0), 0) };
  });
  let avgDays = perDay.filter(d => d.n > 0 && d.k !== today);
  if (!avgDays.length) avgDays = perDay.filter(d => d.n > 0);
  const avg = f => avgDays.length ? avgDays.reduce((s, d) => s + d[f], 0) / avgDays.length : 0;
  const meals = inRange.filter(e => !e.noInsulin && e.mealType !== "correction");
  const dosed = inRange.filter(e => !e.noInsulin && e.mealDose > 0 && e.totalCarbs > 0 && !skip(e));
  const units = dosed.reduce((s, e) => s + e.mealDose, 0);
  return {
    inRange, perDay, meals, avgCarbs: avg("carbs"), avgDose: avg("dose"), avgDays: avgDays.length,
    corrections: inRange.filter(e => e.correctionDose > 0).length, lows: inRange.filter(e => e.noInsulin).length,
    gPerU: units > 0 ? r1(dosed.reduce((s, e) => s + e.totalCarbs, 0) / units) : null, units, carbs: dosed.reduce((s, e) => s + e.totalCarbs, 0)
  };
}
export const isGuessRef = e => isMealRef(e) && e.carbsEstimated === true && !e.carbsUnknown && e.totalCarbs > 0;

