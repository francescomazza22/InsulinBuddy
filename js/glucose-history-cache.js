// Stored glucose history, kept on this device and topped up with only what's new (2.114.0).
//
// Before, every look at 30 days of glucose (the Now tab's Next 2 hours, Insights > Glucose, Trends) downloaded the whole window
// again: about 20,000 readings, a count plus 21 pages of 1,000, every time the app opened and again every 10 minutes while the
// Now tab was open. Now the readings are kept on the device and each look asks the server only for rows added since the last one
// (usually a handful, one small request). Once a day, or when a longer window than the one kept is asked for, the window is
// downloaded in full again, so anything the top-ups could miss is put right.
//
// The engine knows nothing about Supabase or IndexedDB: it is given
//   fetchFull(fromIso)              -> rows   every reading with at >= fromIso
//   fetchDelta(sinceIso, fromIso)   -> rows   readings ADDED since sinceIso (inserted_at), with at >= fromIso
//   storage { get(), set(value), clear() }   async; may be a memory-only store
// Rows are { at: ISO string, mgdl, direction, inserted_at: ISO string }. Readings come back as { at: ms, mgdl, direction }.

export const CACHE_FORMAT = 1;
export const FULL_REFRESH_MS = 24 * 3600_000;   // download the kept window in full at least once a day
export const KEEP_DAYS = 100;                    // readings older than this are dropped from the device copy
export const DELTA_OVERLAP_MS = 10 * 60_000;     // ask again for the last 10 minutes of additions: a slow write can commit late

/** Rows from the server -> readings, sorted by time, one per moment (later rows win). */
export function rowsToReadings(rows) {
  const byAt = new Map();
  for (const r of rows || []) {
    const at = typeof r.at === "number" ? r.at : new Date(r.at).getTime();
    const mgdl = r.mgdl == null || r.mgdl === "" ? NaN : Number(r.mgdl);
    if (!Number.isFinite(at) || !(mgdl > 0)) continue;   // a missing value is not a reading of 0
    byAt.set(at, { at, mgdl, direction: r.direction || null });
  }
  return [...byAt.values()].sort((a, b) => a.at - b.at);
}

/** The two lists combined: one reading per moment, the newer list winning, sorted. */
export function mergeReadings(old, add) {
  if (!add || add.length === 0) return old || [];
  const byAt = new Map();
  for (const r of old || []) byAt.set(r.at, r);
  for (const r of add) byAt.set(r.at, r);
  return [...byAt.values()].sort((a, b) => a.at - b.at);
}

/** The latest inserted_at among the rows (ISO), or the cursor given if none is later. */
export function latestInsert(rows, cursor = null) {
  let best = cursor ? new Date(cursor).getTime() : -Infinity;
  for (const r of rows || []) {
    const t = r.inserted_at ? new Date(r.inserted_at).getTime() : NaN;
    if (Number.isFinite(t) && t > best) best = t;
  }
  return Number.isFinite(best) ? new Date(best).toISOString() : null;
}

/** What to ask the server for. "full" downloads the window again; "delta" asks only for what was added. */
export function planFetch(cache, { userId, fromMs, now }) {
  const usable = cache && cache.format === CACHE_FORMAT && cache.userId === userId && Array.isArray(cache.readings) && cache.cursor;
  if (!usable) return { kind: "full", fromMs, why: "nothing kept" };
  if (cache.coveredFrom > fromMs) return { kind: "full", fromMs, why: "longer window" };
  if (!(now - cache.fullAt < FULL_REFRESH_MS) || cache.fullAt > now) return { kind: "full", fromMs, why: "daily refresh" };
  return { kind: "delta", fromMs: cache.coveredFrom, sinceIso: new Date(new Date(cache.cursor).getTime() - DELTA_OVERLAP_MS).toISOString() };
}

/** Drop readings older than KEEP_DAYS (the kept window shrinks with them). */
export function prune(cache, now) {
  const oldest = now - KEEP_DAYS * 86400_000;
  if (cache.coveredFrom >= oldest) return cache;
  return { ...cache, coveredFrom: oldest, readings: cache.readings.filter(r => r.at >= oldest) };
}

export function createGlucoseHistoryCache({ fetchFull, fetchDelta, storage, getUserId, now = () => Date.now(), log = () => {} }) {
  let mem = null;          // the copy in memory (null until loaded from storage)
  let loaded = false;
  let chain = Promise.resolve();   // one fetch at a time: two screens asking together share the same top-up

  async function load() {
    if (loaded) return mem;
    loaded = true;
    try { mem = (await storage.get()) || null; } catch (e) { mem = null; log("warn", "Couldn't read the glucose kept on this device: " + ((e && e.message) || e)); }
    return mem;
  }
  async function keep(next) {
    mem = next;
    try { await storage.set(next); } catch (e) { log("warn", "Couldn't keep glucose on this device: " + ((e && e.message) || e)); }
  }

  async function refresh(fromMs) {
    const userId = getUserId();
    const t = now();
    const cache = await load();
    const plan = planFetch(cache, { userId, fromMs, now: t });
    if (plan.kind === "full") {
      const fromIso = new Date(plan.fromMs).toISOString();
      const rows = await fetchFull(fromIso);                 // throws if unreachable: the caller reports it
      await keep(prune({ format: CACHE_FORMAT, userId, coveredFrom: plan.fromMs, fullAt: t, cursor: latestInsert(rows), readings: rowsToReadings(rows) }, t));
      return { kind: "full", added: rows.length };   // (with no rows there is no cursor, so the next look downloads again: cheap when empty)
    }
    const rows = await fetchDelta(plan.sinceIso, new Date(plan.fromMs).toISOString());
    const next = prune({ ...cache, readings: mergeReadings(cache.readings, rowsToReadings(rows)), cursor: latestInsert(rows, cache.cursor) }, t);
    if (rows.length > 0 || next !== cache) await keep(next);
    return { kind: "delta", added: rows.length };
  }

  return {
    /** Every kept reading with at >= fromMs, after topping up from the server. Throws if the server can't be reached. */
    readingsSince(fromMs) {
      const run = chain.then(() => refresh(fromMs)).then(info => ({ info, readings: (mem ? mem.readings : []).filter(r => r.at >= fromMs) }));
      chain = run.catch(() => {});
      return run;
    },
    /** Forget the device copy (signing out, deleting everything, a different account). */
    async clear() {
      mem = null; loaded = true;
      try { await storage.clear(); } catch (e) { /* nothing kept */ }
    },
    get snapshot() { return mem; }
  };
}

/** A storage for the engine in IndexedDB (one record). Falls back to memory only where IndexedDB isn't available. */
export function idbGlucoseStorage({ idb = (typeof indexedDB !== "undefined" ? indexedDB : null), dbName = "insulinBuddyGlucose", persist = () => true } = {}) {
  let memory = null;
  let dbp = null;
  const STORE = "cache", KEY = "history";
  const open = () => dbp || (dbp = new Promise((resolve, reject) => {
    const r = idb.open(dbName, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(STORE); };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      let result;
      req.onsuccess = () => { result = req.result; };
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  };
  return {
    async get() {
      if (!idb || !persist()) return memory;
      return (await tx("readonly", s => s.get(KEY))) || null;
    },
    async set(value) {
      memory = value;
      if (!idb) return;
      if (!persist()) { await tx("readwrite", s => s.delete(KEY)); return; }   // a passphrase was turned on: nothing stays in plain form
      await tx("readwrite", s => s.put(value, KEY));
    },
    async clear() {
      memory = null;
      if (idb) await tx("readwrite", s => s.delete(KEY));
    }
  };
}
