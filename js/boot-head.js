// Moved out of index.html so the page can run with a strict Content Security Policy (no inline scripts allowed).
// Loaded synchronously in <head>: sets the light/dark look before the first paint.
/* Runs before anything is painted, so the opening screen already matches the night or day and the chosen light or dark look
   (the app's own settings load later). The look comes from a small hint the app saves ("dark", "light" or "auto" = follow the
   phone); with no hint yet, the phone's own setting decides, and without even that, the hour does. */
(function () {
  try {
    var h = new Date().getHours(), root = document.documentElement;
    var tod = h < 5 ? "night" : h < 8 ? "dawn" : h < 12 ? "morning" : h < 17 ? "day" : h < 20 ? "dusk" : "night";
    var hint = null; try { hint = localStorage.getItem("insulinBuddy.theme"); } catch (e) {}
    var sys = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)").matches : (h >= 19 || h < 7);
    var dark = hint === "dark" ? true : hint === "light" ? false : sys;
    root.setAttribute("data-theme", dark ? "dark" : "light");
    root.setAttribute("data-tod", tod);
    root.setAttribute("data-greeting", h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", dark ? "#000000" : "#F2F2F7");
  } catch (e) {}
})();

/* 2.82.2: touch or mouse layout, per device. "Mouse" when the main pointer is precise and can hover (a PC or Mac with a
   mouse or trackpad). 2.103.1: a computer that also has a touchscreen (a Windows touchscreen laptop) is used with its
   mouse or touchpad, so it gets the mouse layout too; it used to get the large touch one. iPhone, iPad (even with a
   trackpad attached; iPadOS says "Macintosh" but has touch points) and Android always stay "touch", so the iPad layout
   never changes by itself. The choice in Settings > General > Layout (saved on this device only, never synced) wins. */
window.ibInputMode = function (pref) {
  var root = document.documentElement, mm = window.matchMedia, auto = "touch";
  try {
    if (pref === undefined) { try { pref = localStorage.getItem("insulinBuddy.input"); } catch (e) { pref = null; } }
    var fine = !!(mm && mm("(pointer: fine)").matches && mm("(hover: hover)").matches);
    /* 2.137.1: some Windows touchscreen laptops (and PC windows after a tablet-mode switch) report the touchscreen as the main
       pointer, so the check above failed and the PC got the big touch layout. A computer that has any mouse or touchpad at all
       counts as a mouse device; a Windows tablet with nothing but its screen still gets touch. */
    if (!fine && mm) fine = !!(mm("(any-pointer: fine)").matches && mm("(any-hover: hover)").matches);
    var ua = navigator.userAgent || "", points = navigator.maxTouchPoints || 0;
    var phoneOrTablet = /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/.test(ua) && points > 1);
    auto = fine && !phoneOrTablet ? "mouse" : "touch";
  } catch (e) {}
  var chosen = pref === "mouse" || pref === "touch" ? pref : "auto";
  var mode = chosen === "auto" ? auto : chosen;
  root.setAttribute("data-input", mode);
  return { pref: chosen, mode: mode, auto: auto };
};
try { window.ibInputMode(); } catch (e) {}
