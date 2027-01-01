// Insulin Buddy service worker.
//
// What it does: caches the app shell so it opens offline, and makes sure a new
// deploy is never masked by a stale cache — the exact problem "cache-busting"
// usually refers to.
//
// HOW TO SHIP AN UPDATE: bump CACHE_VERSION below (any change is enough, e.g.
// "2.0.0" -> "2.0.1"). That's it. On the next visit the browser fetches this
// file (browsers always re-check the service worker script itself), sees the
// version differ, installs the new cache, deletes the old one, and reloads the
// open tab automatically. If you forget to bump it, most static files still
// update quickly (network-first, see below) — only the offline fallback copy
// stays old until the version changes.

const CACHE_VERSION = "2.162.0";
const CACHE_NAME = `insulin-buddy-${CACHE_VERSION}`;

// Everything needed to open the app with no network. A missing file here just
// fails to precache (see PRECACHE below) rather than blocking install.
const PRECACHE_URLS = [
  "./",
  "index.html",
  "tokens.css",
  "style.css",
  "app.js",
  "js/release.js",
  "js/changelog.js",
  "js/card-icons.js",
  "js/ratio-advice.js",
  "js/dosing-changes.js",
  "js/dosing-profiles.js",
  "js/seed-recipes.js",
  "js/core/time.js",
  "js/core/library.js",
  "js/core/meal-entry.js",
  "js/core/storage.js",
  "js/core/schema.js",
  "js/core/outbox.js",
  "js/core/problems.js",
  "js/core/cloud-sync.js",
  "js/core/platform.js",
  "js/core/platform-capacitor.js",
  "js/core/health-target.js",
  "foods_data.js",
  "vendor/supabase.js",
  "manifest.json",
  "assets/icons/favicon-16.png",
  "assets/icons/favicon-32.png",
  "assets/icons/icon-192.png",
  "assets/icons/apple-touch-icon.png",
  "js/util.js",
  "js/welcome.js",
  "js/clear-field.js",
  "js/swipe.js",
  "js/portion.js",
  "js/palettes.js",
  "js/pens.js",
  "js/supplies.js",
  "js/sensors.js",
  "js/glucose-history-cache.js",
  "js/side-glucose.js",
  "js/basal-due.js",
  "js/basal-insulin.js",
  "js/boot-head.js",
  "js/boot-greeting.js",
  "js/boot-tail.js",
  "js/calc.js",
  "js/carb-guess.js",
  "js/ideal-rules.js",
  "js/sport-after.js",
  "js/state.js",
  "js/nightscout.js",
  "js/diag.js",
  "js/activity.js",
  "js/health-import.js",
  "js/health-shortcut.js",
  "js/activity-stats.js",
  "js/day-timeline.js",
  "js/swap.js",
  "js/recipe-draft.js",
  "js/recipe-check.js",
  "js/core/food-fields.js",
  "js/daily-carbs.js",
  "js/calc-labels.js",
  "js/calories.js",
  "js/food-search.js",
  "js/food-icons.js",
  "js/nutrients.js",
  "js/ratio-history.js",
  "js/merge-meals.js",
  "js/mfa.js",
  "js/backup.js",
  "js/history.js",
  "js/dose-sanity.js", "js/drink-servings.js", "js/voice-meal.js", "js/food-label.js", "js/barcode.js", "js/barcode-camera.js", "vendor/barcode.js",
  "js/pdf-report.js",
  "js/dialogs.js",
  "js/crypto.js",
  "js/glucose-stats.js",
  "js/glucose-poll.js",
  "js/heartbeat.js",
  "js/bolus-trend.js",
  "js/insights.js",
  "js/low-kind.js",
  "js/alcohol.js",
  "js/before-lows.js",
  "js/basal-compare.js",
  "js/doodle-field.js",
  "js/abstract-field.js",
  "js/pattern-sets.js",
  "js/abstract-motifs.js",
  "js/glucose-model.js",
  "js/glucose-forecast.js",
  "js/sync-status.js",
  "js/food-reference.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // allSettled, not addAll: one missing/renamed file (e.g. a custom icon
      // name) must not stop the whole app from being cached for offline use.
      await Promise.allSettled(
        PRECACHE_URLS.map(async url => {
          try {
            const res = await fetch(url, { cache: "no-store" });
            if (res.ok) await cache.put(url, res);
          } catch (e) { /* offline during install, or the file doesn't exist -- skip it */ }
        })
      );
      // Take over immediately rather than waiting for every tab to close.
      // For a single-user app, "always run the latest code" beats the usual
      // caution about surprising a page mid-session.
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

// Is the saved copy of an app file still what the server has? Asks with the copy's own ETag: the server answers "304, not
// changed" with no body, or sends the new file, which replaces the copy. (Until 2.158.1 every open of the app downloaded every
// file again in full, ~0.8 MB, usually to store the same bytes.) The question always reaches the server, never the browser's
// HTTP cache: a request with its own If-None-Match can't be answered from there, and "no-store" says so explicitly.
// A copy without an ETag is downloaded in full, as before.
async function refreshCopy(cache, req, cached) {
  const etag = cached.headers.get("etag");
  try {
    const fresh = await fetch(req.url, { cache: "no-store", headers: etag ? { "If-None-Match": etag } : {} });
    if (fresh.ok && !fresh.redirected) await cache.put(req, fresh);   // a 304 is not "ok": the copy stays
  } catch (e) { /* offline: the copy stays */ }
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Cross-origin requests (the Supabase JS CDN, Nightscout, the Supabase API)
  // are left to the browser's own network/HTTP-cache handling. Intercepting
  // them here would risk serving a stale copy of code we don't control, or
  // trying to cache an opaque cross-origin response we can't inspect.
  if (url.origin !== self.location.origin) return;

  const isAppCode = /\.(?:js|css|html)$/.test(url.pathname) || url.pathname === "/" || url.pathname.endsWith("/");

  if (isAppCode) {
    // Stale-while-revalidate: the cached copy answers immediately (this is most of what
    // made boot feel slow -- every single load was waiting on a fresh network round-trip
    // for ~13 files before the app could even start). A real update still reaches you
    // promptly: bumping CACHE_VERSION changes sw.js itself, which the browser always
    // re-checks on navigation regardless of this strategy, which installs a new cache and
    // reloads the open tab automatically (see the controllerchange listener in index.html)
    // -- so you still get new code within one reload, same as before, you just aren't
    // paying for a network round-trip on every single load to get it.
    // `cache: "no-store"` on the revalidation fetch is deliberate: it bypasses the browser's
    // own HTTP cache, not just this service worker's -- otherwise a host's cache-control
    // headers could serve a stale response even though this code's intent is "always check".
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        // This version's own copy first: during an update an older version's cache can still be there for a moment.
        const cached = (await cache.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
        if (cached) { event.waitUntil(refreshCopy(cache, req, cached)); return cached; }
        const fresh = await fetch(req, { cache: "no-store" }).catch(() => null);
        if (fresh) { if (fresh.ok) event.waitUntil(cache.put(req, fresh.clone())); return fresh; }
        if (req.mode === "navigate") { const shell = await caches.match("index.html"); if (shell) return shell; }
        return Response.error();
      })()
    );
    return;
  }

  // Everything else (icons, manifest, fonts): cache-first, since these rarely
  // change and don't need to be re-fetched on every load.
  event.respondWith(
    (async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh.ok) { const cache = await caches.open(CACHE_NAME); cache.put(req, fresh.clone()); }
        return fresh;
      } catch (e) {
        return cached || Response.error();
      }
    })()
  );
});
