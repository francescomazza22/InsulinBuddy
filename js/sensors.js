// CGM sensor (2.120.0): the sensor being worn now and how long it has left. A sensor is { type, wearDays, graceHours,
// startedAt }: it ends wearDays after it was started (plus a grace period for sensors that have one, e.g. Dexcom G7). Spare
// sensors are kept with the other supplies (js/supplies.js, item "sensors"); starting a new one takes one from there.
// Pure: nothing here talks to the sensor, Nightscout or Apple Health, and nothing here changes a dose.

export const SENSOR_TYPES = [
  // 2.123.0: Francesco's Libre 2s and 3s both last 15 days; 2.124.0: named 2s / 3s as he calls them
  { id: "libre3", name: "FreeStyle Libre 3s", days: 15, grace: 0 },
  { id: "libre2", name: "FreeStyle Libre 2s", days: 15, grace: 0 },
  { id: "g7", name: "Dexcom G7", days: 10, grace: 12 },
  { id: "g6", name: "Dexcom G6", days: 10, grace: 0 },
  { id: "simplera", name: "Simplera", days: 7, grace: 0 },
  { id: "other", name: "Other", days: 14, grace: 0 }
];
const BY_ID = Object.fromEntries(SENSOR_TYPES.map(t => [t.id, t]));
export const SENSOR_DEFAULTS = { enabled: false, type: "libre3", wearDays: 15, graceHours: 0, startedAt: null };
export const SENSOR_SOON_HOURS = 24;   // under a day left: time to have the next one ready
const H = 3600000, DAY = 24 * H;
const num = v => { const n = typeof v === "string" ? Number(v.trim().replace(",", ".")) : v; return typeof n === "number" && isFinite(n) ? n : NaN; };

/** The setting cleaned up. A known type sets its own wear length and grace; Other keeps the days typed (1–30). */
export function sensorRule(s) {
  const o = s && typeof s === "object" ? s : {};
  const type = BY_ID[o.type] ? o.type : SENSOR_DEFAULTS.type;
  const t = BY_ID[type];
  const days = num(o.wearDays), grace = num(o.graceHours), started = num(o.startedAt);
  return {
    enabled: o.enabled === true,
    type,
    wearDays: type === "other" ? (days >= 1 && days <= 30 ? Math.round(days * 2) / 2 : t.days) : t.days,
    graceHours: type === "other" ? (grace >= 0 && grace <= 48 ? Math.round(grace) : 0) : t.grace,
    startedAt: started > 0 ? started : null
  };
}
export const sensorTypeName = id => (BY_ID[id] || BY_ID.other).name;
/** "Libre 3", "Dexcom G7": the name without the brand family, for short labels. "" for an id that isn't a sensor type. */
export const sensorShortName = id => BY_ID[id] && id !== "other" ? BY_ID[id].name.replace(/^FreeStyle /, "") : "";

/**
 * The sensor now: { tracking, endsAt, graceEndsAt, msLeft, daysLeft (decimal), fraction (time left / wear time), soon,
 * ended, inGrace, dayNumber }. `ended` once past the wear time (and grace, if any); `inGrace` during a grace period.
 */
export function sensorStatus(rule, now = Date.now()) {
  const r = sensorRule(rule);
  if (!r.enabled || r.startedAt == null) return { tracking: false, rule: r };
  const wear = r.wearDays * DAY;
  const endsAt = r.startedAt + wear;
  const graceEndsAt = endsAt + r.graceHours * H;
  const msLeft = endsAt - now;
  const ended = now >= graceEndsAt;
  const inGrace = !ended && now >= endsAt;
  return {
    tracking: true, rule: r, startedAt: r.startedAt, endsAt, graceEndsAt, msLeft,
    daysLeft: Math.max(0, msLeft / DAY), fraction: Math.max(0, Math.min(1, msLeft / wear)),
    soon: !ended && msLeft < SENSOR_SOON_HOURS * H, ended, inGrace,
    dayNumber: Math.max(1, Math.floor((now - r.startedAt) / DAY) + 1)
  };
}

/** "6 days 4 h left", "5 h left", "40 min left", "in grace: 9 h left", "ended". */
export function sensorLeftText(s, now = Date.now()) {
  if (!s || !s.tracking) return "";
  if (s.ended) return "ended";
  const ms = s.inGrace ? s.graceEndsAt - now : s.msLeft;
  const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / H), m = Math.max(1, Math.floor((ms % H) / 60000));
  const t = d >= 1 ? `${d} ${d === 1 ? "day" : "days"}${h ? ` ${h} h` : ""}` : h >= 1 ? `${h} h` : `${m} min`;
  return s.inGrace ? `in grace period: ${t} left` : `${t} left`;
}

/** Starting a sensor now (or at `at`). */
export function newSensor(rule, at = Date.now()) {
  return { ...sensorRule(rule), enabled: true, startedAt: at };
}

// ---- Finding the sensor start by itself (2.121.0) ----

/** The newest sensor change in Nightscout treatments ("Sensor Change" / "Sensor Start", as Nightscout's sensor age uses), as
 *  ms, or null. Entries of any other type are ignored (a site that ignores the filter returns other treatments). */
export function latestSensorChange(treatments, now = Date.now()) {
  let best = null;
  for (const t of Array.isArray(treatments) ? treatments : []) {
    if (!t || (t.eventType !== "Sensor Change" && t.eventType !== "Sensor Start")) continue;
    const ms = typeof t.mills === "number" ? t.mills : typeof t.date === "number" ? t.date : Date.parse(t.created_at || t.timestamp || "");
    if (!Number.isFinite(ms) || ms > now + 5 * 60000 || ms < now - 60 * DAY) continue;
    if (best == null || ms > best) best = ms;
  }
  return best;
}

/**
 * Warm-up gaps in the glucose readings ([{ at (ms) }], any order): a break of 40 minutes to 4 hours with steady readings
 * on both sides (at least 6 in the 90 minutes before and after) is what a new sensor looks like (Libre warms up for about an
 * hour). Returns [{ startedAt (the last reading before the gap), resumedAt, gapMin }], newest first. A phone left off can look
 * the same, so these are only ever suggested, never applied by themselves.
 */
export function sensorGaps(readings, { minGapMin = 40, maxGapMin = 240 } = {}) {
  const ts = (Array.isArray(readings) ? readings : []).map(r => (r && typeof r.at === "number" ? r.at : typeof r === "number" ? r : NaN)).filter(Number.isFinite).sort((a, b) => a - b);
  const out = [];
  const countIn = (a, b) => { let n = 0; for (const t of ts) if (t >= a && t <= b) n++; return n; };
  for (let i = 1; i < ts.length; i++) {
    const gapMin = (ts[i] - ts[i - 1]) / 60000;
    if (gapMin < minGapMin || gapMin > maxGapMin) continue;
    if (countIn(ts[i - 1] - 90 * 60000, ts[i - 1]) < 6 || countIn(ts[i], ts[i] + 90 * 60000) < 6) continue;
    out.push({ startedAt: ts[i - 1], resumedAt: ts[i], gapMin: Math.round(gapMin) });
  }
  return out.reverse();
}

/**
 * What to do about the sensor start: { apply: ms, source: "nightscout" } when Nightscout has a change newer than the start
 * we have (by more than an hour); { suggest: gap } for the newest warm-up gap that looks like a sensor change (more than 12 h
 * after the current start, in the last 7 days, not already turned down, and either the current one is in its last two
 * days / ended or nothing is tracked yet); else null.
 */
export function sensorStartAdvice(rule, { nsChange = null, gaps = [], declined = [], now = Date.now() } = {}) {
  const r = sensorRule(rule);
  if (!r.enabled) return null;
  const cur = r.startedAt;
  if (nsChange != null && !declined.includes(nsChange) && (cur == null || nsChange > cur + H)) return { apply: nsChange, source: "nightscout" };
  const s = sensorStatus(r, now);
  const nearEnd = !s.tracking || s.ended || s.msLeft < 2 * DAY;
  for (const g of gaps) {
    if (g.startedAt < now - 7 * DAY || declined.includes(g.startedAt)) continue;
    if (cur != null && g.startedAt < cur + 12 * H) continue;
    if (!nearEnd && cur != null && g.startedAt < cur + (r.wearDays - 2) * DAY) continue;
    return { suggest: g };
  }
  return null;
}
