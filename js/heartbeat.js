// One shared clock for everything the app redoes while it is open (2.129.1, battery).
//
// Before, five separate timers (three every 30 s, two every 60 s) each woke the phone on their own schedule: about 8 wake-ups
// a minute. Now one 30-second tick runs them all back to back, so the phone wakes twice a minute at most, and not at all while
// the app is hidden.
//
// Tasks that only redraw what is on screen can ask for `perMinute`: nothing the app shows depends on the seconds (times are
// HH:MM, "2 min ago", insulin to 0.1 u), so redrawing twice in the same clock minute only spends battery. They run on the first
// tick of each new minute, which is never later than the old 30-second timers would have run them.
export function createHeartbeat({ periodMs = 30000, isHidden = () => false, now = () => Date.now(), schedule = (fn, ms) => setInterval(fn, ms), onError = () => {} } = {}) {
  const tasks = [];
  let started = false;
  let ticks = 0;
  function tick() {
    if (isHidden()) return;   // nothing is on screen: nothing to redraw or fetch. Coming back has its own catch-up handlers.
    ticks++;
    const minute = Math.floor(now() / 60000);
    for (const t of tasks) {
      if (t.perMinute && t.lastMinute === minute) continue;
      t.lastMinute = minute;
      try { t.fn(ticks); } catch (e) { onError(e, t.name); }
    }
  }
  return {
    /** Adds a task. `perMinute`: at most once per clock minute. The first add starts the clock. */
    add(fn, { perMinute = false, name = "" } = {}) {
      tasks.push({ fn, perMinute, name, lastMinute: null });
      if (!started) { started = true; schedule(tick, periodMs); }
    },
    tick,
    get size() { return tasks.length; }
  };
}
