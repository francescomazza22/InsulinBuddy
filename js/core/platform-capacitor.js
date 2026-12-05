// The platform object (js/core/platform.js) for the iPhone app built with Capacitor (see docs/IOS-PORT.md, route A).
// Same shape as createWebPlatform, backed by Capacitor's own plugins and, for Apple Health, the small Swift plugin in
// native/ios-plugin/HealthPlugin.swift. On the web none of this runs: isCapacitorNative() is false and the app keeps the
// web platform, so nothing here can change the live PWA.
//
// Plugins are reached through window.Capacitor (the native bridge puts it there; the app has no bundler). A plugin that
// isn't installed answers "unsupported", like everything else a platform can't do; nothing here throws.

const UNSUPPORTED = Object.freeze({ ok: false, reason: "unsupported" });

/** True only inside the native iOS (or Android) app. */
export function isCapacitorNative(win = globalThis) {
  try { return !!(win && win.Capacitor && typeof win.Capacitor.isNativePlatform === "function" && win.Capacitor.isNativePlatform()); } catch { return false; }
}

/** Capacitor's local notifications need a 32-bit whole number id; the app's ids are text ("reminder-1790856000000").
 *  The same text always gives the same number, so cancelling finds what was scheduled. */
export function notificationNumber(id) {
  const s = String(id);
  let h = 0x811c9dc5;   // FNV-1a
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (h % 2147483646) + 1;   // 1 .. 2^31-1: positive, fits a Java int too
}

/** A safe file name for the share sheet: letters, digits, space . _ - only. */
const safeName = name => (String(name || "export.txt").replace(/[^A-Za-z0-9 ._-]+/g, "-").replace(/^[.-]+/, "").slice(0, 80) || "export.txt");

export function createCapacitorPlatform(win = globalThis) {
  const C = win.Capacitor;
  const plugin = name => {
    try {
      if (!C || typeof C.isPluginAvailable !== "function" || !C.isPluginAvailable(name)) return null;
      return (C.Plugins && C.Plugins[name]) || C.registerPlugin(name);
    } catch { return null; }
  };
  const P = {
    notes: plugin("LocalNotifications"), haptics: plugin("Haptics"), clipboard: plugin("Clipboard"),
    share: plugin("Share"), fs: plugin("Filesystem"), browser: plugin("Browser"), health: plugin("InsulinBuddyHealth")
  };
  const perm = s => (s === "granted" || s === "denied" ? s : s ? "prompt" : "unsupported");
  const healthCall = async (method, arg) => {
    if (!P.health) return UNSUPPORTED;
    try { const r = await P.health[method](arg); return { ok: true, ...(r || {}) }; }
    catch (e) { return { ok: false, reason: e && e.code === "denied" ? "denied" : (e && e.message) || "health" }; }
  };
  const p = {
    kind: "native",
    capabilities() {
      return {
        scheduledNotifications: !!P.notes, health: !!P.health,
        biometrics: false,   // Face ID unlock needs a native plugin (docs/IOS-PORT.md); WebAuthn doesn't work in the app's web view
        haptics: !!P.haptics, share: !!(P.share && P.fs), clipboard: !!P.clipboard
      };
    },
    files: {
      // Write the file to the app's cache, then open the share sheet (Save to Files, AirDrop, Mail...).
      async save(filename, text, mime) {
        if (!P.share || !P.fs) return false;
        try {
          const w = await P.fs.writeFile({ path: safeName(filename), data: String(text), directory: "CACHE", encoding: "utf8" });
          await P.share.share({ title: safeName(filename), files: [w.uri] });
          return true;
        } catch (e) {
          // Closing the share sheet without picking anything is not a failure
          return !!(e && /cancel/i.test(String(e.message || e)));
        }
      }
    },
    clipboard: {
      async copy(text) { if (!P.clipboard) return false; try { await P.clipboard.write({ string: String(text) }); return true; } catch { return false; } }
    },
    notifications: {
      async permission() { if (!P.notes) return "unsupported"; try { return perm((await P.notes.checkPermissions()).display); } catch { return "unsupported"; } },
      async request() { if (!P.notes) return "unsupported"; try { return perm((await P.notes.requestPermissions()).display); } catch { return "unsupported"; } },
      async schedule({ id, at, title, body }) {
        if (!P.notes) return { scheduled: false, reason: "unsupported" };
        if (!(Number(at) > Date.now())) return { scheduled: false, reason: "past" };
        try {
          let state = perm((await P.notes.checkPermissions()).display);
          if (state === "prompt") state = perm((await P.notes.requestPermissions()).display);
          if (state !== "granted") return { scheduled: false, reason: "denied" };
          await P.notes.schedule({ notifications: [{ id: notificationNumber(id), title: String(title || ""), body: String(body || ""), schedule: { at: new Date(Number(at)) } }] });
          return { scheduled: true };
        } catch (e) { return { scheduled: false, reason: (e && e.message) || "failed" }; }
      },
      async cancel(id) { if (!P.notes) return; try { await P.notes.cancel({ notifications: [{ id: notificationNumber(id) }] }); } catch { /* nothing to cancel */ } }
    },
    health: {
      available: () => !!P.health,
      requestAccess: types => healthCall("requestAccess", { types: Array.isArray(types) ? types : [] }),
      // The entry's piece id (e.g. "h-123:bolus") is the sample's sync identifier: writing it again replaces the old sample
      writeInsulin: ({ id, ts, units, kind }) => healthCall("writeInsulin", { id: String(id), ts: Number(ts), units: Number(units), kind: kind === "basal" ? "basal" : "bolus" }),
      writeCarbs: ({ id, ts, grams }) => healthCall("writeCarbs", { id: String(id), ts: Number(ts), grams: Number(grams) }),
      remove: id => healthCall("remove", { id: String(id) }),
      async readGlucose({ fromMs, toMs }) {
        const r = await healthCall("readGlucose", { fromMs: Number(fromMs), toMs: Number(toMs) });
        return r.ok ? { ok: true, readings: Array.isArray(r.readings) ? r.readings : [] } : { ok: false, readings: [], reason: r.reason };
      }
    },
    biometrics: { async available() { return false; } },
    haptics: {
      tap(kind) {
        if (!P.haptics) return;
        try {
          if (kind === "success" || kind === "warning") P.haptics.notification({ type: kind === "success" ? "SUCCESS" : "WARNING" }).catch(() => {});
          else P.haptics.impact({ style: "LIGHT" }).catch(() => {});
        } catch { /* no haptics */ }
      }
    },
    openLink(url) {
      try { if (P.browser) P.browser.open({ url: String(url) }).catch(() => {}); else win.open(url, "_blank", "noopener"); } catch { /* blocked */ }
    }
  };
  return p;
}
