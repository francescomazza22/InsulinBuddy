// CGM sensor (2.120.0): the sensor being worn now and how long it has left. A sensor is { type, wearDays, graceHours,
// startedAt }: it ends wearDays after it was started (plus a grace period for sensors that have one, e.g. Dexcom G7). Spare
// sensors are kept with the other supplies (js/supplies.js, item "sensors"); starting a new one takes one from there.
// Pure: nothing here talks to the sensor, Nightscout or Apple Health, and nothing here changes a dose.

export const SENSOR_TYPES = [
  { id: "libre3", name: "FreeStyle Libre 3", days: 14, grace: 0 },
  { id: "libre2", name: "FreeStyle Libre 2", days: 14, grace: 0 },
  { id: "g7", name: "Dexcom G7", days: 10, grace: 12 },
  { id: "g6", name: "Dexcom G6", days: 10, grace: 0 },
  { id: "simplera", name: "Simplera", days: 7, grace: 0 },
  { id: "other", name: "Other", days: 14, grace: 0 }
];
const BY_ID = Object.fromEntries(SENSOR_TYPES.map(t => [t.id, t]));
export const SENSOR_DEFAULTS = { enabled: false, type: "libre3", wearDays: 14, graceHours: 0, startedAt: null };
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
