// 2.102.0: one set of small line icons with a colour each, for card titles, summary tiles and status rows
// across Settings and Insights (the same look as the Dosing sections). Colours are meaningful and shared:
// carbs green, insulin blue, basal indigo, meals/ratios orange, glucose purple, activity teal. Red is kept for real
// problems (a status that failed), never for an ordinary figure.
// index.html's static badges are written from this file by tools/make-card-icons.mjs, so there is one source.

const P = {
  cloud: "M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 11.6 3.3 3.3 0 0 0 7 18z",
  person: "M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c0-3.6 3.1-6 7-6s7 2.4 7 6",
  shield: "M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3zM9 12l2 2 4-4",
  pulse: "M3 12h4l2-7 4 14 2-7h6",
  heart: "M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z",
  book: "M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5v-15zM5 19.5A1.5 1.5 0 0 0 6.5 21H19M9 7h6",
  archive: "M3.5 4h17v4h-17zM5 8v11.5h14V8M10 12h4",
  history: "M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 4.5V8H7M12 8v4l3 2",
  checklist: "M10 6h10M10 12h10M10 18h10M4 6l1.2 1.2L7.5 5M4 12l1.2 1.2L7.5 11M4 18l1.2 1.2L7.5 17",
  gauge: "M4 17a8 8 0 1 1 16 0M12 17l3.5-5M8 17h.01M16 17h.01",
  palette: "M12 3a9 9 0 1 0 0 18c1 0 1.6-.7 1.6-1.5 0-1-.9-1.3-.9-2.2 0-.8.7-1.3 1.5-1.3H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8zM7.5 11.5h.01M9.5 7.5h.01M14.5 7.5h.01",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9h.01",
  hand: "M9 12V5.5a1.5 1.5 0 0 1 3 0V11M12 10.5V4.5a1.5 1.5 0 0 1 3 0V11M15 10.5V6.5a1.5 1.5 0 0 1 3 0v7A7 7 0 0 1 11 20.5h-.5a6 6 0 0 1-5-2.7l-2.2-3.4a1.6 1.6 0 0 1 2.6-1.8L9 15.5",
  monitor: "M3 4.5h18v12H3zM8 20.5h8M12 16.5v4",
  moon: "M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2",
  lock: "M5.5 11h13v9.5h-13zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11",
  refresh: "M20 5v5h-5M4 19v-5h5M5.5 9.5A7 7 0 0 1 19 9.5M18.5 14.5A7 7 0 0 1 5 14.5",
  cup: "M5 8.5h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8.5zM16 9.5h1.5a2.3 2.3 0 0 1 0 4.6H16M8 3.5v2M11 3.5v2",
  grain: "M12 21V8M12 8c-2-1-3-2.6-3-4.6 2 0 3 1.4 3 3 0-1.6 1-3 3-3 0 2-1 3.6-3 4.6zM12 13.5c-2.2-.8-3.2-2.3-3.2-4.2 2 0 3.2 1.4 3.2 3M12 13.5c2.2-.8 3.2-2.3 3.2-4.2-2 0-3.2 1.4-3.2 3M12 18.5c-2.2-.8-3.2-2.3-3.2-4.2 2 0 3.2 1.4 3.2 3M12 18.5c2.2-.8 3.2-2.3 3.2-4.2-2 0-3.2 1.4-3.2 3",
  flame: "M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-1.5-2-1.5-3C7.5 10 6 12.5 6 15a6 6 0 0 0 6 6z",
  pie: "M11 4a8.5 8.5 0 1 0 9 9h-9V4zM14 3a7.5 7.5 0 0 1 7 7h-7V3z",
  drop: "M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z",
  meal: "M7 3v7M5 3v4.5a2 2 0 0 0 4 0V3M7 10v11M17 21v-8h-2.5V8.5C14.5 5 16 3.5 17 3v18",
  trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
  wave: "M3 13c2.2-5.5 4.5-5.5 6.5 0s4.3 5.5 6.5 0 3.3-4 5-2",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12h.01",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  calendar: "M4 5.5h16V20H4zM4 10h16M8.5 3v4M15.5 3v4",
  stopwatch: "M12 21a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM12 10v3.5l2 1.5M9.5 2.5h5M18.5 6.5l1.5-1.5",
  sun: "M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4",
  ratio: "M6 18L18 6M7.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM16.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  down: "M12 5v13M6 12l6 6 6-6",
  updown: "M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4",
  phone: "M7 2.5h10v19H7zM11 18.5h2",
  wifi: "M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01",
  download: "M12 3.5v12M7 10.5l5 5 5-5M4.5 20.5h15",
  upload: "M12 20.5v-12M7 13.5l5-5 5 5M4.5 3.5h15",
  sparkle: "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15z",
  scale: "M12 4v16M5 20h14M4 8h16M7 8l-3 6a3 3 0 0 0 6 0L7 8zM17 8l-3 6a3 3 0 0 0 6 0l-3-6z",
  dot: "M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"
};

// Every key: [icon, tint]. Tints are defined in style.css (.tint--x sets --sec / --sec-ink, light and dark).
export const CARD_ICONS = {
  // Settings > Data
  status: ["gauge", "grey"], account: ["person", "blue"], security: ["shield", "indigo"], nightscout: ["pulse", "green"],
  health: ["heart", "pink"], library: ["book", "orange"], backup: ["archive", "blue"], localBackups: ["history", "teal"],
  diagnostics: ["checklist", "grey"],
  // Settings > Calories
  details: ["person", "green"], eatingOut: ["meal", "orange"], extras: ["cup", "brown"],
  // Settings > General
  theme: ["palette", "purple"], background: ["image", "blue"], layout: ["hand", "teal"], system: ["monitor", "grey"],
  dark: ["moon", "indigo"], recent: ["clock", "orange"], privacy: ["lock", "purple"], refresh: ["refresh", "green"],
  // Insights > Trends
  carbs: ["grain", "green"], calories: ["flame", "orange"], nutrients: ["pie", "teal"], dose: ["drop", "blue"],
  basal: ["moon", "indigo"], byMeal: ["meal", "orange"], ratioTime: ["clock", "orange"], ratioTrend: ["trend", "purple"], bolusTrend: ["trend", "blue"],
  // Insights > Glucose and the insight cards
  pattern: ["wave", "purple"], tir: ["target", "green"], dayLog: ["list", "blue"], afterMeals: ["wave", "purple"],
  after3h: ["clock", "orange"], foodsWatch: ["eye", "orange"], corrections: ["target", "blue"], stacking: ["drop", "blue"],
  overnight: ["moon", "indigo"], beforeLows: ["down", "orange"], basalChange: ["updown", "indigo"], weekdays: ["calendar", "teal"], activity: ["stopwatch", "teal"], breakfast: ["sun", "orange"],
  // Summary tiles
  meals: ["meal", "orange"], perUnit: ["ratio", "indigo"], lows: ["down", "orange"], avgGlucose: ["wave", "purple"],
  a1c: ["drop", "purple"], search: ["eye", "grey"], lowHigh: ["updown", "orange"], eaten: ["flame", "orange"], needed: ["person", "green"], balance: ["scale", "purple"]
};

// Insight and Glucose card titles drawn in app.js → icon key.
export const TITLE_ICONS = {
  "Glucose after meals": "afterMeals", "Where glucose is 3 hours after a meal": "after3h", "Foods to watch": "foodsWatch",
  "How well corrections work": "corrections", "Meals taken with insulin still active": "stacking", "Overnight (00:00–06:00)": "overnight",
  "Weekdays vs weekends": "weekdays", "Activity ratios vs everyday": "activity", "Activity and glucose": "activity",
  "Before my lows": "beforeLows", "Background insulin": "basalChange", "Activity summary": "activity", "Breakfast: active vs quiet mornings": "breakfast",
  "Daily pattern": "pattern", "Time in range": "tir", "Logged this day": "dayLog"
};

export const TINTS = ["blue", "indigo", "purple", "pink", "red", "orange", "brown", "green", "teal", "grey", "yellow"];   // yellow: 2.113.0, food icons

export function iconSvg(name) {
  const d = P[name] || P.dot;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
}

// A tinted round badge for a card or toggle title. Unknown keys give "" so a title never breaks.
export function cardBadge(key) {
  const spec = CARD_ICONS[key];
  if (!spec) return "";
  return `<span class="panel-card__icon-badge tint--${spec[1]}" data-ci="${key}" aria-hidden="true">${iconSvg(spec[0])}</span>`;
}

export const titleBadge = title => cardBadge(TITLE_ICONS[title]);

// Status rows (Settings > Data, the sync sheet): an icon for the service, tinted by how it's doing.
const STATUS_ICONS = [[/apple health/i, "heart"], [/nightscout read/i, "download"], [/nightscout|gluroo/i, "upload"], [/cloud/i, "cloud"], [/offline/i, "wifi"], [/device/i, "phone"]];
const STATUS_TINT = { ok: "green", warn: "orange", error: "red", off: "grey" };
export function statusIcon(label, level) {
  const hit = STATUS_ICONS.find(([re]) => re.test(String(label || "")));
  const tint = STATUS_TINT[level] || "grey";
  return `<span class="status-icon tint--${tint} status-icon--${level in STATUS_TINT ? level : "off"}" aria-hidden="true">${iconSvg(hit ? hit[1] : "dot")}</span>`;
}

// A larger soft icon above an empty screen's message ("No meals logged yet", "No glucose history yet").
export function emptyIcon(key) {
  const spec = CARD_ICONS[key];
  if (!spec) return "";
  return `<span class="empty-state__icon tint--${spec[1]}" data-ci="${key}" aria-hidden="true">${iconSvg(spec[0])}</span>`;
}
