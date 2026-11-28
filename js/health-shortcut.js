// Apple Health through a Shortcut, run on the phone straight after logging (2.108.0).
//
// A web app can't write to Apple Health, and Gluroo only writes the doses typed into Gluroo itself (everything that arrives
// through its Nightscout link is stored as "System" and never reaches Health). So, when this device has it switched on,
// Insulin Buddy opens the Shortcut named HEALTH_SHORTCUT_NAME and hands it the new entry as text. The Shortcut logs the
// samples. No server, no token.
//
// The text is a small dictionary, every key always present so the Shortcut never meets a missing value:
//   { "bolus": 2.5, "basal": 0, "carbs": 27.3, "date": "2026-11-28 08:07:18" }
// bolus = meal + correction units actually injected (a negative correction already came off the meal dose); 0 when
// "Treating a low" or no insulin. basal = long-acting units (basal entries only). carbs in grams, one decimal.
// date = the entry's own time in the phone's local time, a format Shortcuts reads as a date.

export const HEALTH_SHORTCUT_NAME = "Insulin Buddy to Health";
export const HEALTH_SHORTCUT_KEY = "insulinBuddy.healthShortcut";   // per device: "1" = on. Off on every device by default.

const r2 = n => Math.round(n * 100) / 100;
const r1 = n => Math.round(n * 10) / 10;
const num = v => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const pad = n => String(n).padStart(2, "0");

export function localStamp(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** What goes to Health for one logged entry, or null when there is nothing to send. */
export function healthShortcutPayload(entry) {
  if (!entry || typeof entry.ts !== "number" || !Number.isFinite(entry.ts)) return null;
  if (entry.entryType === "activity") return null;   // Health already has the workout from the watch/phone
  let bolus = 0, basal = 0, carbs = 0;
  if (entry.entryType === "basal") basal = r2(num(entry.basalDose));
  else {
    if (!entry.noInsulin) bolus = r2(num(entry.mealDose) + num(entry.correctionDose));
    carbs = r1(num(entry.totalCarbs));
  }
  if (!(bolus > 0)) bolus = 0;
  if (!(basal > 0)) basal = 0;
  if (!(carbs > 0)) carbs = 0;
  if (!bolus && !basal && !carbs) return null;
  return { bolus, basal, carbs, date: localStamp(entry.ts) };
}

/** shortcuts:// link that runs the Shortcut with the payload as its input, or null when there is nothing to send. */
export function healthShortcutUrl(entry, name = HEALTH_SHORTCUT_NAME) {
  const p = healthShortcutPayload(entry);
  if (!p) return null;
  return `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${encodeURIComponent(JSON.stringify(p))}`;
}
