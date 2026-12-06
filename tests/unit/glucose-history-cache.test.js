import test from "node:test";
import assert from "node:assert/strict";
import { createGlucoseHistoryCache, planFetch, mergeReadings, rowsToReadings, latestInsert, prune, idbGlucoseStorage, FULL_REFRESH_MS, KEEP_DAYS, DELTA_OVERLAP_MS, CACHE_FORMAT } from "../../js/glucose-history-cache.js";

const MIN = 60_000, DAY = 86400_000;
const T0 = Date.UTC(2026, 11, 6, 12, 0, 0);
const iso = ms => new Date(ms).toISOString();

// A fake server table: rows { at, mgdl, direction, inserted_at }. Counts every request and every row sent back.
function fakeServer() {
  const rows = new Map();
  const srv = {
    rows, fullCalls: 0, deltaCalls: 0, rowsSent: 0, fail: false,
    add(atMs, mgdl, insertedMs, direction = "Flat") { rows.set(atMs, { at: iso(atMs), mgdl, direction, inserted_at: iso(insertedMs) }); },
    async fetchFull(fromIso) {
      if (srv.fail) throw new Error("offline");
      srv.fullCalls++;
      const out = [...rows.values()].filter(r => r.at >= fromIso).sort((a, b) => a.at.localeCompare(b.at));
      srv.rowsSent += out.length; return out;
    },
    async fetchDelta(sinceIso, fromIso) {
      if (srv.fail) throw new Error("offline");
      srv.deltaCalls++;
      const out = [...rows.values()].filter(r => r.inserted_at >= sinceIso && r.at >= fromIso);
      srv.rowsSent += out.length; return out;
    }
  };
  return srv;
}
const memStorage = () => { let v = null; return { sets: 0, async get() { return v; }, async set(x) { this.sets++; v = JSON.parse(JSON.stringify(x)); }, async clear() { v = null; } }; };

function setup({ user = "u1" } = {}) {
  const srv = fakeServer();
  let now = T0;
  const storage = memStorage();
  let userId = user;
  const make = () => createGlucoseHistoryCache({ fetchFull: srv.fetchFull, fetchDelta: srv.fetchDelta, storage, getUserId: () => userId, now: () => now });
  return { srv, storage, make, setNow: t => { now = t; }, setUser: u => { userId = u; } };
}
// 30 days of 5-minute readings, each inserted 2 minutes after its time.
function seed30(srv, endMs = T0) { for (let t = endMs - 30 * DAY; t <= endMs; t += 5 * MIN) srv.add(t, 100 + (t / MIN) % 50, t + 2 * MIN); }

test("first look downloads the window in full; later looks only fetch what was added", async () => {
  const { srv, make, setNow } = setup();
  seed30(srv);
  const cache = make();
  const a = await cache.readingsSince(T0 - 30 * DAY);
  assert.equal(a.info.kind, "full");
  assert.equal(a.readings.length, srv.rows.size);
  const fullRows = srv.rowsSent;

  // 10 minutes later, two new readings arrive.
  srv.add(T0 + 5 * MIN, 140, T0 + 7 * MIN); srv.add(T0 + 10 * MIN, 145, T0 + 12 * MIN);
  setNow(T0 + 12 * MIN);
  const b = await cache.readingsSince(T0 + 12 * MIN - 30 * DAY);
  assert.equal(b.info.kind, "delta");
  assert.equal(srv.fullCalls, 1);
  assert.ok(srv.rowsSent - fullRows < 10, `a top-up sends a handful of rows, not ${srv.rowsSent - fullRows}`);
  assert.equal(b.readings.at(-1).mgdl, 145);
  // Same answer as a fresh full download of the same window.
  const fresh = rowsToReadings(await fakeServerCopy(srv, T0 + 12 * MIN - 30 * DAY));
  assert.deepEqual(b.readings, fresh);
});
async function fakeServerCopy(srv, fromMs) { return [...srv.rows.values()].filter(r => r.at >= iso(fromMs)); }

test("the device copy survives a restart (a new engine on the same storage tops up instead of downloading again)", async () => {
  const { srv, make, setNow } = setup();
  seed30(srv);
  await make().readingsSince(T0 - 30 * DAY);
  srv.add(T0 + 5 * MIN, 150, T0 + 6 * MIN);
  setNow(T0 + 60 * MIN);
  const r = await make().readingsSince(T0 + 60 * MIN - 30 * DAY);
  assert.equal(r.info.kind, "delta");
  assert.equal(srv.fullCalls, 1);
  assert.equal(r.readings.at(-1).mgdl, 150);
});

test("a reading backfilled into the past (late insert) is picked up by the top-up", async () => {
  const { srv, make, setNow } = setup();
  seed30(srv);
  const cache = make();
  await cache.readingsSince(T0 - 30 * DAY);
  const old = T0 - 3 * DAY + 2.5 * MIN;           // between two existing readings, three days ago
  srv.add(old, 222, T0 + 20 * MIN);
  setNow(T0 + 30 * MIN);
  const r = await cache.readingsSince(T0 + 30 * MIN - 30 * DAY);
  assert.equal(r.info.kind, "delta");
  assert.equal(r.readings.find(x => x.at === old).mgdl, 222);
});

test("a write that commits late (inserted_at just before the cursor) is still caught by the overlap", async () => {
  const { srv, make, setNow } = setup();
  seed30(srv);
  const cache = make();
  await cache.readingsSince(T0 - 30 * DAY);
  const cursor = new Date(cache.snapshot.cursor).getTime();
  srv.add(T0 + 1 * MIN, 199, cursor - DELTA_OVERLAP_MS + MIN);   // stamped before the cursor, visible only now
  setNow(T0 + 15 * MIN);
  const r = await cache.readingsSince(T0 + 15 * MIN - 30 * DAY);
  assert.equal(r.readings.find(x => x.at === T0 + MIN).mgdl, 199);
});

test("a corrected value at the same moment replaces the old one", async () => {
  const { srv, make, setNow } = setup();
  seed30(srv);
  const cache = make();
  await cache.readingsSince(T0 - 30 * DAY);
  srv.add(T0, 77, T0 + 9 * MIN);
  setNow(T0 + 10 * MIN);
  const r = await cache.readingsSince(T0 + 10 * MIN - 30 * DAY);
  assert.equal(r.readings.filter(x => x.at === T0).length, 1);
  assert.equal(r.readings.find(x => x.at === T0).mgdl, 77);
});

test("full download again: once a day, for a longer window, for another account, after clear", async () => {
  const { srv, make, setNow, setUser } = setup();
  seed30(srv);
  const cache = make();
  await cache.readingsSince(T0 - 7 * DAY);
  setNow(T0 + MIN);
  assert.equal((await cache.readingsSince(T0 - 7 * DAY)).info.kind, "delta");
  assert.equal((await cache.readingsSince(T0 - 30 * DAY)).info.kind, "full", "a longer window than the one kept");
  assert.equal((await cache.readingsSince(T0 - 7 * DAY)).info.kind, "delta", "a shorter one is served from the 30 days kept");
  setNow(T0 + FULL_REFRESH_MS + 2 * MIN);
  assert.equal((await cache.readingsSince(T0 - 7 * DAY)).info.kind, "full", "daily refresh");
  setUser("u2");
  assert.equal((await cache.readingsSince(T0 - 7 * DAY)).info.kind, "full", "another account never sees the first one's readings");
  await cache.clear();
  assert.equal((await cache.readingsSince(T0 - 7 * DAY)).info.kind, "full");
});

test("a shorter window returns only its own readings", async () => {
  const { srv, make } = setup();
  seed30(srv);
  const cache = make();
  await cache.readingsSince(T0 - 30 * DAY);
  const r = await cache.readingsSince(T0 - DAY);
  assert.ok(r.readings.length > 0 && r.readings.every(x => x.at >= T0 - DAY));
  assert.equal(r.readings.length, [...srv.rows.keys()].filter(t => t >= T0 - DAY).length);
});

test("a failed download throws and leaves the kept copy as it was", async () => {
  const { srv, make, setNow, storage } = setup();
  seed30(srv);
  const cache = make();
  await cache.readingsSince(T0 - 30 * DAY);
  const before = await storage.get();
  srv.fail = true; setNow(T0 + 5 * MIN);
  await assert.rejects(cache.readingsSince(T0 - 30 * DAY));
  assert.deepEqual(await storage.get(), before);
  srv.fail = false;
  const r = await cache.readingsSince(T0 + 5 * MIN - 30 * DAY);   // and the next look still works
  assert.equal(r.info.kind, "delta");
});

test("two screens asking at once share one download", async () => {
  const { srv, make } = setup();
  seed30(srv);
  const cache = make();
  const [a, b] = await Promise.all([cache.readingsSince(T0 - 30 * DAY), cache.readingsSince(T0 - 30 * DAY)]);
  assert.equal(srv.fullCalls, 1);
  assert.equal(srv.deltaCalls, 1);   // the second is a top-up with nothing new
  assert.deepEqual(a.readings, b.readings);
});

test("an empty window has no cursor, so the next look downloads again rather than trusting the client clock", async () => {
  const { srv, make } = setup();
  const cache = make();
  const r = await cache.readingsSince(T0 - DAY);
  assert.equal(r.readings.length, 0);
  assert.equal(planFetch(cache.snapshot, { userId: "u1", fromMs: T0 - DAY, now: T0 }).kind, "full");
});

test("helpers: merge, rows, cursor, prune, plan", () => {
  assert.deepEqual(mergeReadings([{ at: 1, mgdl: 1 }, { at: 3, mgdl: 3 }], [{ at: 2, mgdl: 2 }, { at: 3, mgdl: 4 }]).map(r => r.mgdl), [1, 2, 4]);
  assert.deepEqual(rowsToReadings([{ at: iso(5), mgdl: "90", direction: "" }, { at: "bad", mgdl: 1 }, { at: iso(6), mgdl: null }]), [{ at: 5, mgdl: 90, direction: null }]);
  assert.equal(latestInsert([{ inserted_at: iso(10) }, { inserted_at: iso(30) }, {}], iso(20)), iso(30));
  assert.equal(latestInsert([], null), null);
  const c = { format: CACHE_FORMAT, userId: "u", coveredFrom: T0 - 200 * DAY, fullAt: T0, cursor: iso(T0), readings: [{ at: T0 - 150 * DAY }, { at: T0 - DAY }] };
  const p = prune(c, T0);
  assert.equal(p.readings.length, 1);
  assert.equal(p.coveredFrom, T0 - KEEP_DAYS * DAY);
  assert.equal(planFetch({ ...c, format: 0 }, { userId: "u", fromMs: T0 - DAY, now: T0 }).kind, "full");
  assert.equal(planFetch({ ...c, fullAt: T0 + DAY }, { userId: "u", fromMs: T0 - DAY, now: T0 }).kind, "full", "a clock that went backwards");
  const d = planFetch(c, { userId: "u", fromMs: T0 - DAY, now: T0 + MIN });
  assert.equal(d.kind, "delta");
  assert.equal(d.sinceIso, iso(T0 - DELTA_OVERLAP_MS));
});

test("idb storage without IndexedDB keeps the copy in memory only", async () => {
  const s = idbGlucoseStorage({ idb: null });
  assert.equal(await s.get(), null);
  await s.set({ a: 1 });
  assert.deepEqual(await s.get(), { a: 1 });
  await s.clear();
  assert.equal(await s.get(), null);
});

test("idb storage: with a passphrase on, nothing is written to IndexedDB and any old copy is removed", async () => {
  // A tiny IndexedDB stand-in: one database, one store, put/get/delete.
  const data = new Map();
  const fire = (obj, ev, val) => setTimeout(() => { if (val !== undefined) obj.result = val; obj[ev] && obj[ev](); }, 0);
  const fakeIdb = {
    open() {
      const r = {};
      const db = { transaction() {
        const t = {};
        const store = {
          get(k) { const q = {}; fire(q, "onsuccess", data.get(k)); fire(t, "oncomplete"); return q; },
          put(v, k) { data.set(k, v); const q = {}; fire(q, "onsuccess", k); fire(t, "oncomplete"); return q; },
          delete(k) { data.delete(k); const q = {}; fire(q, "onsuccess", null); fire(t, "oncomplete"); return q; }
        };
        t.objectStore = () => store;
        return t;
      } };
      setTimeout(() => { r.result = db; r.onsuccess(); }, 0);
      return r;
    }
  };
  let locked = false;
  const s = idbGlucoseStorage({ idb: fakeIdb, persist: () => !locked });
  await s.set({ v: 1 });
  assert.deepEqual(data.get("history"), { v: 1 });
  assert.deepEqual(await s.get(), { v: 1 });
  locked = true;
  await s.set({ v: 2 });
  assert.equal(data.has("history"), false, "turned off: the plain copy is gone");
  assert.deepEqual(await s.get(), { v: 2 }, "still works for this session, from memory");
});
