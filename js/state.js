// State schema + multi-device merge. Pure functions only.
//
// The problem this solves: the cloud copy used to be replaced wholesale on
// every save, so a stale second device (or tab) could silently overwrite meals
// logged elsewhere. Now every item carries an `updatedAt`, deletions leave a
// marker ("tombstone") so they propagate, and saves MERGE with the cloud copy.
//
// Merge rules
//   * item on one side only          -> kept (unless a newer deletion marker exists)
//   * item on both sides             -> the newer `updatedAt` wins
//   * equal / missing `updatedAt`    -> the cloud copy wins (it is canonical for
//                                       data nobody has touched since upgrading)
//   * deletion marker vs edit        -> whichever happened later wins
//   * settings                       -> the side with the newer `settingsUpdatedAt`
//   * dismissed notices (2.140.0)    -> per notice, the later dismissal wins (both sides' are kept)

import { mergeRatioHistory } from "./ratio-history.js";

export const SCHEMA_VERSION = 2;
export const TOMBSTONE_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
export const COLLECTIONS = ["history", "library", "recipes"];
// 2.140.0: notices dismissed on any device ({ [notice]: { v, at } }), so a Dismiss on the phone also hides it on the iPad and PC.
// Kept apart from settings: a Dismiss is not a settings edit and must not make one device's settings win the merge.
export const DISMISSED_MAX_AGE_MS = 60 * 24 * 60 * 60 * 1000;

function cleanDismissed(d) {
  const out = {};
  if (!d || typeof d !== "object") return out;
  for (const [k, e] of Object.entries(d)) if (e && typeof e === "object" && Number.isFinite(e.at) && "v" in e) out[k] = { v: e.v, at: e.at };
  return out;
}
export function mergeDismissed(a, b) {
  const out = { ...cleanDismissed(a) };
  for (const [k, e] of Object.entries(cleanDismissed(b))) if (!out[k] || e.at >= out[k].at) out[k] = e;
  return out;
}

export function emptyDeleted() {
  return { history: {}, library: {}, recipes: {} };
}

/**
 * Bring any saved/remote/imported blob up to the current schema. `defaults` is a
 * function returning a fresh default state (it supplies settings defaults and
 * the seed food library). Unknown top-level keys are dropped on purpose.
 */
export function normalizeState(parsed, defaults) {
  const d = defaults();
  const p = parsed && typeof parsed === "object" ? parsed : {};
  const ps = p.settings && typeof p.settings === "object" ? p.settings : {};
  const settings = { ...d.settings, ...ps };
  // nested settings objects: merge key-by-key so a partial object can't lose keys
  for (const k of ["insulinModel", "carbAbsorptionMinutes", "basalActivity", "basalBaseline", "calories", "basalPlan"]) {
    if (k === "basalPlan" && !(k in d.settings) && !(k in ps)) continue;   // 2.89.1: added late; stays absent when neither side has it (keeps older recorded results)
    settings[k] = { ...d.settings[k], ...(ps[k] && typeof ps[k] === "object" ? ps[k] : {}) };
  }
  // 2.87.0: the two insulin pens, one level deeper (a saved copy with only the bolus pen keeps the default basal one)
  if (d.settings.pens) {
    const pp = ps.pens && typeof ps.pens === "object" ? ps.pens : {};
    settings.pens = {};
    for (const k of Object.keys(d.settings.pens)) settings.pens[k] = { ...d.settings.pens[k], ...(pp[k] && typeof pp[k] === "object" ? pp[k] : {}) };
  }
  const deleted = emptyDeleted();
  if (p.deleted && typeof p.deleted === "object") {
    for (const k of COLLECTIONS) {
      if (p.deleted[k] && typeof p.deleted[k] === "object") deleted[k] = { ...p.deleted[k] };
    }
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    settings,
    settingsUpdatedAt: Number(p.settingsUpdatedAt) || 0,
    library: Array.isArray(p.library) ? p.library : d.library,
    recipes: Array.isArray(p.recipes) ? p.recipes : [],
    history: Array.isArray(p.history) ? p.history : [],
    deleted,
    dismissed: cleanDismissed(p.dismissed)
  };
}

const stripMeta = item => { const { updatedAt, ...rest } = item; return rest; };

/** A snapshot of "what was saved last", used to notice what changed since. */
// The settings part of a fingerprint. The record of ratio changes (ratioHistory) is left out: both devices' records are
// always kept when merging, so adding one is not a settings edit. Before 2.69.1 a brand-new device recorded its factory
// ratios on its first save, which stamped its default settings as "just edited" and let them replace the account's real
// settings at sign-in (6 Nov 2026).
export function settingsFingerprint(settings) {
  if (!settings || typeof settings !== "object") return JSON.stringify(settings);
  const { ratioHistory, ...rest } = settings;
  return JSON.stringify(rest);
}

export function makeFingerprint(state) {
  const fp = { settings: settingsFingerprint(state.settings) };
  for (const k of COLLECTIONS) {
    const m = new Map();
    for (const it of state[k]) if (it && it.id != null) m.set(it.id, JSON.stringify(stripMeta(it)));
    fp[k] = m;
  }
  return fp;
}

/**
 * Compare `state` with the fingerprint of the previous save and stamp what
 * changed: new/edited items get `updatedAt = now`, removed items leave a
 * deletion marker, settings changes bump `settingsUpdatedAt`. Returns the new
 * fingerprint. With no previous fingerprint it only records a baseline.
 */
export function stampChanges(state, prevFp, now = Date.now()) {
  if (!prevFp) return makeFingerprint(state);
  const next = {};
  for (const k of COLLECTIONS) {
    const prev = prevFp[k];
    const cur = new Map();
    for (const it of state[k]) {
      if (!it || it.id == null) continue;
      const s = JSON.stringify(stripMeta(it));
      cur.set(it.id, s);
      if (!prev.has(it.id)) {
        it.updatedAt = now;                      // brand new (or restored by Undo)
        delete state.deleted[k][it.id];          // an Undo cancels the earlier deletion
      } else if (prev.get(it.id) !== s) {
        it.updatedAt = now;                      // edited
      }
    }
    for (const id of prev.keys()) if (!cur.has(id)) state.deleted[k][id] = now;
    next[k] = cur;
  }
  next.settings = settingsFingerprint(state.settings);
  if (next.settings !== prevFp.settings) state.settingsUpdatedAt = now;
  pruneTombstones(state, now);
  if (state.dismissed) for (const [k, e] of Object.entries(state.dismissed)) if (!e || now - e.at > DISMISSED_MAX_AGE_MS) delete state.dismissed[k];
  return next;
}

export function pruneTombstones(state, now = Date.now(), maxAge = TOMBSTONE_MAX_AGE_MS) {
  for (const k of COLLECTIONS) {
    for (const [id, t] of Object.entries(state.deleted[k])) if (now - t > maxAge) delete state.deleted[k][id];
  }
}

function mergeCollection(local, remote, tombs) {
  const byId = new Map();
  // local first, remote last: remote wins ties
  for (const it of [...local, ...remote]) {
    if (!it || it.id == null) continue;
    const cur = byId.get(it.id);
    if (!cur || (it.updatedAt || 0) >= (cur.updatedAt || 0)) byId.set(it.id, it);
  }
  const out = [];
  for (const [id, it] of byId) {
    const t = tombs[id];
    if (t != null && t >= (it.updatedAt || 0)) continue; // deleted after its last edit
    out.push(it);
  }
  return out;
}

/** Merge two states into a new one. Inputs are not mutated. Items that win from
 *  `local` keep their object identity (open editors stay valid). */
export function mergeStates(local, remote, defaults, { preferRemoteSettings = false } = {}) {
  const L = normalizeState(local, defaults);
  if (!remote) return L;
  const R = normalizeState(remote, defaults);
  const deleted = emptyDeleted();
  for (const k of COLLECTIONS) {
    for (const src of [L.deleted[k], R.deleted[k]]) {
      for (const [id, t] of Object.entries(src)) deleted[k][id] = Math.max(deleted[k][id] || 0, t);
    }
  }
  // preferRemoteSettings: this device has never synced with the account, so its settings are not the person's (factory
  // values, or whatever was set signed out): the account's settings win whatever the stamps say (2.69.1).
  const useLocalSettings = !preferRemoteSettings && L.settingsUpdatedAt > R.settingsUpdatedAt;
  const out = {
    schemaVersion: SCHEMA_VERSION,
    settings: useLocalSettings ? L.settings : R.settings,
    settingsUpdatedAt: preferRemoteSettings ? R.settingsUpdatedAt : Math.max(L.settingsUpdatedAt, R.settingsUpdatedAt),
    library: mergeCollection(L.library, R.library, deleted.library),
    recipes: mergeCollection(L.recipes, R.recipes, deleted.recipes),
    history: mergeCollection(L.history, R.history, deleted.history),
    deleted,
    dismissed: mergeDismissed(L.dismissed, R.dismissed)
  };
  out.history.sort((a, b) => b.ts - a.ts);
  // The record of ratio changes (2.60.0) lives in settings, which sync keeps whole from the newer side: keep both sides' records.
  const lh = !preferRemoteSettings && L.settings && L.settings.ratioHistory, rh = R.settings && R.settings.ratioHistory;
  if (Array.isArray(lh) || Array.isArray(rh)) out.settings = { ...out.settings, ratioHistory: mergeRatioHistory(lh, rh) };
  return out;
}

/** True when two states hold the same items (ids + updatedAt), settings stamp
 *  and deletion markers -- used to skip re-rendering/re-uploading a no-op merge. */
export function statesEquivalent(a, b) {
  if (a.settingsUpdatedAt !== b.settingsUpdatedAt) return false;
  const da = a.dismissed || {}, db = b.dismissed || {};
  if (Object.keys(da).length !== Object.keys(db).length) return false;
  for (const [k, e] of Object.entries(da)) if (!db[k] || db[k].at !== e.at) return false;
  for (const k of COLLECTIONS) {
    if (a[k].length !== b[k].length) return false;
    const m = new Map(a[k].map(it => [it.id, it.updatedAt || 0]));
    for (const it of b[k]) if (!m.has(it.id) || m.get(it.id) !== (it.updatedAt || 0)) return false;
    if (Object.keys(a.deleted[k]).length !== Object.keys(b.deleted[k]).length) return false;
  }
  return true;
}

/**
 * Turn an old snapshot into the state to adopt when the user restores a backup.
 * A plain "replace" would be undone by the next sync merge (the cloud still has
 * the newer meals, and the older versions of edited ones), so the restore has to
 * win explicitly: everything in the snapshot is stamped as newest, and anything
 * that exists now but isn't in the snapshot gets a deletion marker.
 */
export function prepareRestoredState(snapshotState, currentState, defaults, now = Date.now()) {
  const restored = normalizeState(snapshotState, defaults);
  const cur = normalizeState(currentState, defaults);
  const deleted = emptyDeleted();
  for (const k of COLLECTIONS) {
    const keep = new Set(restored[k].filter(it => it && it.id != null).map(it => it.id));
    for (const [id, t] of Object.entries(cur.deleted[k])) if (!keep.has(id)) deleted[k][id] = t;
    for (const it of cur[k]) if (it && it.id != null && !keep.has(it.id)) deleted[k][it.id] = now;
    for (const it of restored[k]) if (it) it.updatedAt = now;
  }
  restored.deleted = deleted;
  restored.settingsUpdatedAt = now;
  return restored;
}

/**
 * Data-loss guard: if the history is now empty, which meals the cloud is known
 * to have were NOT deliberately deleted? A non-empty result means "don't upload".
 */
export function unexplainedEmptying(state, knownCloudIds) {
  if (!knownCloudIds || knownCloudIds.size === 0 || state.history.length > 0) return [];
  return [...knownCloudIds].filter(id => !state.deleted || state.deleted.history[id] == null);
}

/**
 * True when this device has never synced with the signed-in account (2.69.1): it hasn't recorded this account as the
 * owner of its settings and holds none of the account's meals. Its settings are then factory values (or set signed out)
 * and must not replace the account's real ratios, targets, Nightscout link... at sign-in.
 * `ownerId` is the account this device last synced with (null if never); devices from before 2.69.1 have none, but
 * already hold the account's meals, so they keep the ordinary newest-wins rule.
 */
export function neverSyncedHere(local, remote, { ownerId = null, userId = null } = {}) {
  if (ownerId && userId && ownerId === userId) return false;
  const cloudIds = new Set(((remote && remote.history) || []).map(h => h && h.id));
  return !((local && local.history) || []).some(h => h && cloudIds.has(h.id));
}
