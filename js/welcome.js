// First-run welcome and setup (2.106.0). Pure rules only; app.js draws the screens and saves.
//
// Who sees it: a device that has never been set up. Any sign that this device is already in use (a signed-in account,
// a meal in the log, an account that has synced here, a passphrase lock, or the welcome already finished) keeps it away,
// so an existing device never sees it. `?welcome` in the address forces it as a PREVIEW: nothing it collects is saved.
//
// Dosing: the fields start EMPTY. Nothing is suggested, and setup can't finish the dosing step until every required
// number has been typed (2.87.0's lesson: factory values must never pass for someone's real settings).

import { parseDecimalInput } from "./util.js";

export const WELCOME_KEY = "insulinBuddy.welcomeDone";

// The screens in order. "security" (two-step sign-in) only appears when an account is signed in on this device.
export const WELCOME_STEPS = ["welcome", "account", "security", "dosing", "connect", "look", "done"];
// Steps 1 to 5 of the progress bar: account, security, dosing, connect, look.
export const WELCOME_PROGRESS_STEPS = 5;

export function shouldShowWelcome({ done, signedIn, historyCount, settingsOwner, locked }) {
  return !done && !signedIn && !(historyCount > 0) && !settingsOwner && !locked;
}

/** The step after `step`. `signin`: they signed in to an existing account (their settings come from it, so setup ends);
 *  `localOnly`: they chose to use this device without an account; `signedIn`: an account is signed in right now. */
export function nextWelcomeStep(step, { signin = false, localOnly = false, signedIn = false } = {}) {
  switch (step) {
    case "welcome": return localOnly ? "dosing" : "account";
    case "account": return signin ? "done" : (signedIn ? "security" : "dosing");
    case "security": return "dosing";
    case "dosing": return "connect";
    case "connect": return "look";
    case "look": return "done";
    default: return "done";
  }
}

export function prevWelcomeStep(step, { signin = false, localOnly = false, signedIn = false } = {}) {
  switch (step) {
    case "account": return "welcome";
    case "security": return "account";
    case "dosing": return localOnly ? "welcome" : (signedIn ? "security" : "account");
    case "connect": return "dosing";
    case "look": return "connect";
    case "done": return signin ? "account" : "look";
    default: return "welcome";
  }
}

/** Where `step` sits on the 5-part progress bar (0 for the welcome and done screens). */
export function welcomeProgress(step) {
  return { account: 1, security: 2, dosing: 3, connect: 4, look: 5 }[step] || 0;
}

// Plausible ranges, only to catch typos (a missing digit, the wrong unit). They are not advice.
const LIMITS = {
  ratio: [1, 200],
  target: { mgdl: [70, 250], mmol: [3.9, 13.9] },
  isf: { mgdl: [5, 400], mmol: [0.3, 22] },
  maxDose: [0.5, 100],
  basal: [0, 200]
};

const inRange = (v, [lo, hi]) => Number.isFinite(v) && v >= lo && v <= hi;
const fmt = n => String(n);

/** Reads the dosing step. `raw`: { units, ratios: { [id]: text }, target, isf, maxDose, basalAm, basalPm } (text as typed;
 *  "12,5" is 12.5). `ratioNames`: { [id]: name } for messages. Returns { ok, errors: [{ field, message }], values }. */
export function readWelcomeDosing(raw, ratioNames = {}) {
  const units = raw.units === "mmol" ? "mmol" : "mgdl";
  const u = units === "mmol" ? "mmol/L" : "mg/dL";
  const errors = [];
  const values = { units, ratios: {}, target: null, isf: null, maxDose: null, basalAm: null, basalPm: null };

  for (const [id, text] of Object.entries(raw.ratios || {})) {
    const name = ratioNames[id] || "This range";
    const v = parseDecimalInput(text);
    if (String(text ?? "").trim() === "") errors.push({ field: id, message: `${name}: type how many grams of carbs 1 unit covers.` });
    else if (!inRange(v, LIMITS.ratio)) errors.push({ field: id, message: `${name}: ${fmt(text)} g doesn't look right (between ${LIMITS.ratio[0]} g and ${LIMITS.ratio[1]} g per unit).` });
    else values.ratios[id] = v;
  }

  const need = (key, label, limits, unit) => {
    const text = raw[key];
    const v = parseDecimalInput(text);
    if (String(text ?? "").trim() === "") { errors.push({ field: key, message: `Type your ${label}.` }); return null; }
    if (!inRange(v, limits)) { errors.push({ field: key, message: `${label[0].toUpperCase() + label.slice(1)}: ${fmt(text)} ${unit} doesn't look right (between ${limits[0]} and ${limits[1]} ${unit}).` }); return null; }
    return v;
  };
  values.target = need("target", "target glucose", LIMITS.target[units], u);
  values.isf = need("isf", "correction factor (how much 1 unit lowers glucose)", LIMITS.isf[units], u);
  values.maxDose = need("maxDose", "largest single dose", LIMITS.maxDose, "u");

  const optional = (key, label) => {
    const text = raw[key];
    if (String(text ?? "").trim() === "") return null;
    const v = parseDecimalInput(text);
    if (!inRange(v, LIMITS.basal)) { errors.push({ field: key, message: `${label}: ${fmt(text)} u doesn't look right.` }); return null; }
    return v;
  };
  values.basalAm = optional("basalAm", "Usual morning basal");
  values.basalPm = optional("basalPm", "Usual evening basal");

  return { ok: errors.length === 0, errors, values };
}

/** Puts what readWelcomeDosing returned into a copy of `settings`. Ranges not on the form keep their ratio. */
export function applyWelcomeDosing(settings, values) {
  const out = { ...settings };
  out.units = values.units;
  out.target = values.target;
  out.isf = values.isf;
  out.maxDose = values.maxDose;
  out.timeRatios = (settings.timeRatios || []).map(r => (values.ratios[r.id] != null ? { ...r, ratio: values.ratios[r.id] } : { ...r }));
  out.basalBaseline = { ...(settings.basalBaseline || {}), am: values.basalAm, pm: values.basalPm };
  return out;
}
