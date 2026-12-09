// When is it worth asking Nightscout for a newer glucose reading? (2.129.1, battery)
//
// The app used to ask every minute while open. Francesco's sensor sends a reading every 2 to 3 minutes (median 179 s over 3 days
// of his data), so most of those requests came back empty, each one waking the phone's radio.
//
// A newer reading cannot exist before (latest reading's time + the sensor's shortest gap), so asking earlier can only come back
// empty: those requests are skipped. The gap is learned from the readings themselves, so a one-minute sensor (Libre 3) is asked
// every minute exactly as before. Once a reading could exist the app asks once a minute as before, so a new reading never shows
// later than it used to. If the sensor goes quiet (warm-up, out of range) it backs off to every 2 minutes after 15 minutes late
// and every 5 minutes after an hour. Opening the app, opening a glucose screen or tapping Fetch always asks straight away.

export const POLL_EVERY_MS = 55000;          // the old rule: at most about once a minute
const GAP_MIN_MS = 55000, GAP_MAX_MS = 300000; // learned gap is kept between a 1-minute and a 5-minute sensor
const RHYTHM_SPAN_MS = 3 * 3600_000;

/** The sensor's shortest regular gap, from live readings (with a trend arrow) of the last 3 hours; null until there are enough. */
export function sensorGap(entries, now) {
  const live = (entries || []).filter(e => e && e.direction && Number.isFinite(e.date) && e.date >= now - RHYTHM_SPAN_MS && e.date <= now + 60000)
    .map(e => e.date).sort((a, b) => b - a);
  const gaps = [];
  for (let i = 1; i < live.length && gaps.length < 12; i++) {
    const g = live[i - 1] - live[i];
    if (g >= 30000 && g <= 15 * 60000) gaps.push(g);   // skip duplicates and real holes
  }
  if (gaps.length < 4) return null;
  gaps.sort((a, b) => a - b);
  return Math.min(GAP_MAX_MS, Math.max(GAP_MIN_MS, gaps[1]));   // second smallest: one odd early reading doesn't count
}

/** The earliest time the next background request is worth making. */
export function nextPollAt({ latestAt, lastPollAt = 0, gapMs, now }) {
  const base = lastPollAt + POLL_EVERY_MS;
  if (!Number.isFinite(latestAt) || !gapMs) return base;
  const expected = latestAt + gapMs;
  if (now < expected) return Math.max(base, expected);
  const late = now - expected;
  const every = late > 3600_000 ? 5 * 60000 : late > 15 * 60000 ? 2 * 60000 : POLL_EVERY_MS;
  return lastPollAt + every;
}

// ---- the full re-read of the last day ----
// Every 20 minutes the app re-read all 26 hours of readings (hundreds of them) to catch holes that Nightscout fills in later
// (a phone that lost signal uploads its backlog afterwards). When the day it holds has no holes there is nothing to catch, so
// then it re-reads every 2 hours instead; with a hole it keeps the 20-minute rhythm.
export const FULL_REFRESH_HOLE_MS = 20 * 60000;
export const FULL_REFRESH_CALM_MS = 2 * 3600_000;
/** True when readings (any order) between `from` and `now` have a gap longer than `maxGapMs` between two of them. The time since
 *  the newest one is not a hole: the ordinary request ("everything after the newest") fetches it. */
export function hasHoles(entries, { from, now, maxGapMs = 10 * 60000 }) {
  const t = (entries || []).map(e => e && e.date).filter(d => Number.isFinite(d) && d >= from && d <= now + 60000).sort((a, b) => a - b);
  if (!t.length) return true;
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > maxGapMs) return true;
  return false;
}
/** Whether this refresh should re-read the whole day. */
export function needsFullRefresh({ entries, fullAt, now, spanMs }) {
  const latest = (entries || []).reduce((m, e) => Math.max(m, (e && e.date) || 0), 0);
  if (!latest || now - latest > 6 * 3600_000) return true;
  const since = now - (fullAt || 0);
  if (since > FULL_REFRESH_CALM_MS) return true;
  return since > FULL_REFRESH_HOLE_MS && hasHoles(entries, { from: now - spanMs, now });
}
