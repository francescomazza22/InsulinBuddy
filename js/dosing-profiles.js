// Dosing profiles (2.115.0). Francesco moves far less in Bologna or when travelling than in London (where he cycles), so he
// wanted the London settings kept while the ratios change elsewhere. A profile is a named copy of the settings that depend
// on where he is: the meal ratios (time of day and activity) and the usual basal doses. Correction factor, target, maximum
// dose, rounding and everything else are shared by every profile.
//
// The settings in use stay where they always were (settings.timeRatios, settings.activityRatios, settings.basalBaseline),
// so every dose still goes through computeDose exactly as before. settings.dosingProfiles only says which profile is in use
// and keeps a copy of each one: the active profile's copy is refreshed from the live settings on every save
// (syncActiveProfile), and switching copies the chosen profile into the live settings. Switching is always by hand.
// Pure: no DOM.
import { basalBaseline } from "./history.js";

export const PROFILE_FIELDS = ["timeRatios", "activityRatios", "basalBaseline"];
export const MAX_PROFILES = 6;
export const PROFILE_NAME_MAX = 24;
export const STARTING_PROFILES = ["London", "Bologna"];

const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
const slug = name => String(name || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) || "profile";

/** The profile-dependent settings as they are now (deep copies). */
export function profileValues(settings) {
  const s = settings || {};
  const out = {};
  for (const k of PROFILE_FIELDS) out[k] = clone(s[k] ?? (k === "basalBaseline" ? { am: null, pm: null } : []));
  return out;
}

/** True when the profiles are switched on and usable. */
export function profilesOn(settings) {
  const p = settings && settings.dosingProfiles;
  return !!(p && Array.isArray(p.list) && p.list.length && p.list.some(x => x && x.id === p.active));
}

/** { id, name } of the profile in use, or null when profiles are off. */
export function activeProfile(settings) {
  if (!profilesOn(settings)) return null;
  const p = settings.dosingProfiles, a = p.list.find(x => x.id === p.active);
  return { id: a.id, name: a.name };
}

/** Plain list for showing: [{ id, name, active, first }]. */
export function profileList(settings) {
  if (!profilesOn(settings)) return [];
  const p = settings.dosingProfiles;
  return p.list.map((x, i) => ({ id: x.id, name: x.name, active: x.id === p.active, first: i === 0 }));
}

function uniqueId(list, name) {
  const base = slug(name);
  let id = base, n = 2;
  while (list.some(x => x.id === id)) id = `${base}-${n++}`;
  return id;
}

/** Checks a new name: returns an error sentence, or null when it can be used. */
export function profileNameProblem(settings, raw, exceptId = null) {
  const name = String(raw || "").trim();
  if (!name) return "Give the profile a name.";
  if (name.length > PROFILE_NAME_MAX) return `Keep the name to ${PROFILE_NAME_MAX} letters or fewer.`;
  const list = (settings && settings.dosingProfiles && settings.dosingProfiles.list) || [];
  if (list.some(x => x.id !== exceptId && String(x.name).trim().toLowerCase() === name.toLowerCase())) return `There is already a profile called "${name}".`;
  return null;
}

/** Switches profiles on: every starting profile is a copy of the settings in use now; the first one is in use. */
export function startProfiles(settings, names = STARTING_PROFILES) {
  if (profilesOn(settings)) return false;
  const list = [];
  for (const raw of names) {
    const name = String(raw).trim().slice(0, PROFILE_NAME_MAX);
    if (!name || list.some(x => x.name.toLowerCase() === name.toLowerCase())) continue;
    list.push({ id: uniqueId(list, name), name, ...profileValues(settings) });
  }
  if (!list.length) return false;
  settings.dosingProfiles = { active: list[0].id, list };
  return true;
}

/** Refreshes the active profile's copy from the settings in use. Returns true when it changed. */
export function syncActiveProfile(settings) {
  if (!profilesOn(settings)) return false;
  const p = settings.dosingProfiles, a = p.list.find(x => x.id === p.active);
  const now = profileValues(settings);
  let changed = false;
  for (const k of PROFILE_FIELDS) if (JSON.stringify(a[k]) !== JSON.stringify(now[k])) { a[k] = now[k]; changed = true; }
  return changed;
}

/** The settings a profile would put in use (for showing what a switch changes). Null if there is no such profile. */
export function profilePreview(settings, id) {
  if (!profilesOn(settings)) return null;
  const p = settings.dosingProfiles, t = p.list.find(x => x.id === id);
  if (!t) return null;
  if (t.id === p.active) return { ...settings, ...profileValues(settings) };
  const out = { ...settings };
  for (const k of PROFILE_FIELDS) if (t[k] != null) out[k] = clone(t[k]);
  return out;
}

/** Puts another profile in use: the one in use keeps its current values, the chosen one's become the live settings.
 * Returns { from, to } (names), or null when nothing changed. */
export function switchProfile(settings, id) {
  if (!profilesOn(settings)) return null;
  const p = settings.dosingProfiles;
  if (id === p.active) return null;
  const t = p.list.find(x => x.id === id);
  if (!t) return null;
  syncActiveProfile(settings);
  const from = p.list.find(x => x.id === p.active).name;
  for (const k of PROFILE_FIELDS) if (t[k] != null) settings[k] = clone(t[k]);
  p.active = t.id;
  return { from, to: t.name };
}

/** Adds a profile copied from the settings in use. Returns its id, or null (bad name or too many). Does not switch. */
export function addProfile(settings, raw) {
  if (!profilesOn(settings)) return null;
  if (profileNameProblem(settings, raw)) return null;
  const p = settings.dosingProfiles;
  if (p.list.length >= MAX_PROFILES) return null;
  const name = String(raw).trim();
  syncActiveProfile(settings);
  const id = uniqueId(p.list, name);
  p.list.push({ id, name, ...profileValues(settings) });
  return id;
}

/** The values a profile holds now (the live settings for the one in use), as deep copies; null if there is no such profile. */
export function valuesOf(settings, id) {
  if (!profilesOn(settings)) return null;
  const p = settings.dosingProfiles;
  if (id === p.active) return profileValues(settings);
  const t = p.list.find(x => x.id === id);
  if (!t) return null;
  const out = {};
  for (const k of PROFILE_FIELDS) out[k] = clone(t[k] ?? (k === "basalBaseline" ? { am: null, pm: null } : []));
  return out;
}

/** 2.116.0: makes one profile's ratios and usual basal the same as another's. Copying into the profile in use changes the
 * live settings too. Returns true when anything changed. Names stay as they are. */
export function copyProfile(settings, targetId, sourceId) {
  if (!profilesOn(settings) || targetId === sourceId) return false;
  const p = settings.dosingProfiles;
  const t = p.list.find(x => x.id === targetId), src = valuesOf(settings, sourceId);
  if (!t || !src) return false;
  syncActiveProfile(settings);
  const before = JSON.stringify(PROFILE_FIELDS.map(k => t[k]));
  for (const k of PROFILE_FIELDS) t[k] = clone(src[k]);
  if (targetId === p.active) for (const k of PROFILE_FIELDS) settings[k] = clone(src[k]);
  return JSON.stringify(PROFILE_FIELDS.map(k => t[k])) !== before;
}

/** 2.152.0: sets a profile's usual basal doses ({ am, pm }, null = not set); a slot left out keeps what it has. For the profile
 * in use the live settings change too. Returns true when anything changed. */
export function setProfileBasal(settings, id, doses = {}) {
  if (!profilesOn(settings)) return false;
  syncActiveProfile(settings);
  const p = settings.dosingProfiles, t = p.list.find(x => x.id === id);
  if (!t) return false;
  const now = basalBaseline(t.basalBaseline), next = basalBaseline({ ...now, ...doses });
  if (next.am === now.am && next.pm === now.pm) return false;
  t.basalBaseline = next;
  if (id === p.active) settings.basalBaseline = { ...next };
  return true;
}
/** 2.152.0: the basal a switch to `id` starts from: the profile's own doses, and for a slot it has none for, the dose of the
 * profile in use, so basal is never lost by switching. { doses: { am, pm }, carried: [slots], from: { am, pm } }. */
export function basalForSwitch(settings, id) {
  const t = valuesOf(settings, id);
  if (!t) return null;
  const from = basalBaseline(settings.basalBaseline), own = basalBaseline(t.basalBaseline);
  const carried = ["am", "pm"].filter(s => own[s] == null && from[s] != null);
  return { doses: { am: own.am ?? from.am, pm: own.pm ?? from.pm }, carried, from };
}

export function renameProfile(settings, id, raw) {
  if (!profilesOn(settings) || profileNameProblem(settings, raw, id)) return false;
  const t = settings.dosingProfiles.list.find(x => x.id === id);
  if (!t) return false;
  t.name = String(raw).trim();
  return true;
}

/** Removes a profile that is not in use. Removing the last other profile switches profiles off (the settings in use stay). */
export function removeProfile(settings, id) {
  if (!profilesOn(settings)) return false;
  const p = settings.dosingProfiles;
  if (id === p.active) return false;
  const i = p.list.findIndex(x => x.id === id);
  if (i < 0) return false;
  p.list.splice(i, 1);
  if (p.list.length < 2) settings.dosingProfiles = null;
  return true;
}

/** Switches profiles off; the settings in use stay as they are. */
export function stopProfiles(settings) {
  if (!settings || !settings.dosingProfiles) return false;
  settings.dosingProfiles = null;
  return true;
}

/** Range and activity names used by profiles other than the one in use (a renamed range must not rename past meals that
 * another profile's range of the same name dosed). */
export function namesInOtherProfiles(settings) {
  const out = new Set();
  if (!profilesOn(settings)) return out;
  const p = settings.dosingProfiles;
  for (const x of p.list) {
    if (x.id === p.active) continue;
    for (const r of [...(Array.isArray(x.timeRatios) ? x.timeRatios : []), ...(Array.isArray(x.activityRatios) ? x.activityRatios : [])]) if (r && r.name) out.add(String(r.name));
  }
  return out;
}

/** Schema check for a saved copy: returns a list of { path, message } problems (empty = fine). */
export function profileProblems(dp) {
  const out = [];
  if (dp == null) return out;
  if (typeof dp !== "object" || !Array.isArray(dp.list)) return [{ path: "settings.dosingProfiles", message: "should be null or { active, list }" }];
  if (!dp.list.some(x => x && x.id === dp.active)) out.push({ path: "settings.dosingProfiles.active", message: "is not one of the profiles" });
  dp.list.forEach((x, i) => {
    const path = `settings.dosingProfiles.list[${i}]`;
    if (!x || typeof x !== "object") { out.push({ path, message: "should be an object" }); return; }
    if (typeof x.id !== "string" || !x.id) out.push({ path: `${path}.id`, message: "should be text" });
    if (typeof x.name !== "string" || !x.name.trim()) out.push({ path: `${path}.name`, message: "should be text" });
    for (const k of ["timeRatios", "activityRatios"]) if (x[k] != null && !Array.isArray(x[k])) out.push({ path: `${path}.${k}`, message: "should be a list" });
    if (x.basalBaseline != null && typeof x.basalBaseline !== "object") out.push({ path: `${path}.basalBaseline`, message: "should be { am, pm }" });
  });
  return out;
}

/**
 * Which profile a logged entry was dosed under (2.153.0): its id, or null when it can't be told. Entries keep the profile's
 * NAME (2.115.0). A name that no longer matches (the profile was renamed) is matched by the id it was made from. Entries
 * from before profiles were switched on (no name) belong to the first profile, which started as a copy of those settings.
 */
export function entryProfileId(entry, settings) {
  if (!profilesOn(settings)) return null;
  const list = settings.dosingProfiles.list;
  const name = entry && entry.profile != null ? String(entry.profile).trim() : "";
  if (!name) return list[0].id;
  const byName = list.find(x => String(x.name).trim().toLowerCase() === name.toLowerCase());
  if (byName) return byName.id;
  const s = slug(name), bySlug = list.find(x => x.id === s);
  return bySlug ? bySlug.id : null;
}

/**
 * Francesco (Dec 2026): ratio suggestions only make sense from one place's meals, so Trends works out the ideal ratio from
 * the meals logged with the profile in use. Returns a test for entries, plus the profile's name; with profiles off, every
 * entry passes and name is null.
 */
export function activeProfileFilter(settings) {
  const a = activeProfile(settings);
  if (!a) return { name: null, test: () => true };
  return { name: a.name, test: e => entryProfileId(e, settings) === a.id };
}
