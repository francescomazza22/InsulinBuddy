// Layout audit (2.136.0): run inside the page on whatever is on screen (the open sheet, else the current view and the tab
// bar) and list what looks wrong, so a sweep of every screen at every size can be checked by machine, not only by eye.
//
//  centre    a one-line control (button, chip, pill, tab, badge) whose text isn't centred top to bottom in its box
//  field     a text box whose padding is lopsided (text sits high or low) or too short for its own text
//  cut       text cut off sideways or at the bottom without an ellipsis meant for it
//  ellipsis  text shortened with "…" (reported, as it can hide a name)
//  outside   something sticking out past the edge of the screen
//  overlap   two pieces of text drawn on top of each other
//  spill     a box (a row, a card, a field) sticking out past the side of the card or panel it sits in
//  zoom      (touch) a text box under 16 px, which makes iPhone zoom the page in
//  small     (touch) a tap target under 28 px in either direction
//
// It's a string so it can be passed to dev.eval; it returns [{ kind, where, detail }].
export const LAYOUT_AUDIT = String.raw`(() => {
  const touch = document.documentElement.dataset.input !== "mouse";
  const W = innerWidth;
  const sheet = [...document.querySelectorAll(".sheet-backdrop")].filter(b => !b.hidden && b.getBoundingClientRect().height > 0).pop();
  const scopes = sheet ? [sheet.querySelector(".sheet") || sheet] : [...document.querySelectorAll(".view:not([hidden]), .tabbar, .tab-bar, nav.tabs")].filter(Boolean);
  const out = [];
  const name = e => {
    if (!e) return "";
    const id = e.id ? "#" + e.id : "";
    const cls = typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    const txt = (e.innerText || e.value || e.placeholder || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 30);
    return e.tagName.toLowerCase() + id + cls + (txt ? ' "' + txt + '"' : "");
  };
  const add = (kind, e, detail) => out.push({ kind, where: name(e), detail });
  const shown = e => {
    if (e.closest("[hidden], [aria-hidden=true], .sr-only, .visually-hidden")) return false;
    const r = e.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return false;   // includes the 1 px boxes that keep text for VoiceOver only
    for (let a = e; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) return false;
    }
    return true;
  };
  const px = v => parseFloat(v) || 0;
  const all = scopes.flatMap(s => [...s.querySelectorAll("*")]).filter(shown);
  const textRect = e => {
    const nodes = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (!nodes.length) return null;
    let top = Infinity, bottom = -Infinity, left = Infinity, right = -Infinity, lines = new Set();
    for (const n of nodes) {
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) { if (r.width < 1) continue; top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); left = Math.min(left, r.left); right = Math.max(right, r.right); lines.add(Math.round(r.top)); }
    }
    if (top === Infinity) return null;
    // Text shortened with "…" or hidden past the box's edge is only drawn inside the box.
    // So is text inside a list that scrolls or clips (it's hidden past the list's edge): clip to every such box around it.
    for (let a = e; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a);
      if (/hidden|clip|auto|scroll/.test(c.overflowX + c.overflowY)) { const b = a.getBoundingClientRect(); left = Math.max(left, b.left); right = Math.min(right, b.right); top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom); }
    }
    if (right <= left || bottom <= top) return null;
    return { top, bottom, left, right, lines: lines.size };
  };
  const scrollsSideways = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === "auto" || o === "scroll") return true; } return false; };

  for (const e of all) {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect(), tag = e.tagName;
    const cls = typeof e.className === "string" ? e.className : "";
    // centre: one-line controls
    const control = tag === "BUTTON" || /^(button|tab|radio|checkbox|switch)$/.test(e.getAttribute("role") || "") || /chip|pill|badge|btn|segmented__btn|tag\b|tab\b/.test(cls);
    // Skip cards that hold several lines or an icon stacked above the text (tabs, palette cards): those aren't one-line.
    const stacked = /column/.test(cs.flexDirection) || (e.innerText || "").trim().includes("\n");
    if (control && !stacked && r.height <= 90 && cs.display !== "inline") {
      // the element itself or a single child span holding its text
      let t = textRect(e), holder = e;
      if (!t) { const kids = [...e.children].filter(shown); const only = kids.filter(k => textRect(k)); if (only.length === 1 && kids.length <= 3) { holder = only[0]; t = textRect(holder); } }
      if (t && t.lines === 1) {
        const ct = r.top + px(cs.borderTopWidth) + px(cs.paddingTop), cb = r.bottom - px(cs.borderBottomWidth) - px(cs.paddingBottom);
        const mid = (t.top + t.bottom) / 2, box = (ct + cb) / 2, d = mid - box;
        // Only when the text has room to be centred: a box no taller than its text can't be judged.
        if (cb - ct > (t.bottom - t.top) + 4 && Math.abs(d) > 2.5 && /center|normal|stretch/.test(cs.alignItems + " " + cs.display) ) add("centre", e, (d > 0 ? "text " + d.toFixed(1) + " px low" : "text " + (-d).toFixed(1) + " px high") + " (box " + Math.round(r.height) + " px)");
      }
    }
    // field: text boxes
    if ((tag === "INPUT" && /^(text|search|number|email|url|tel|password|)$/.test((e.getAttribute("type") || "text").toLowerCase())) || tag === "SELECT") {
      const pt = px(cs.paddingTop), pb = px(cs.paddingBottom), inner = e.clientHeight - pt - pb, fs = px(cs.fontSize);
      if (Math.abs(pt - pb) > 2) add("field", e, "padding top " + pt + " / bottom " + pb + " px");
      if (inner < fs * 1.1) add("field", e, "inner height " + inner.toFixed(0) + " px for " + fs.toFixed(0) + " px text");
      if (touch && fs < 16 && !e.readOnly && !e.disabled && cs.pointerEvents !== "none") add("zoom", e, fs.toFixed(1) + " px text");
    }
    if (tag === "TEXTAREA" && touch && px(cs.fontSize) < 16) add("zoom", e, px(cs.fontSize).toFixed(1) + " px text");
    // cut / ellipsis: leaf text
    const hasText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (hasText && !/^(INPUT|SELECT|TEXTAREA|OPTION|SCRIPT|STYLE|svg)$/i.test(tag)) {
      const ox = cs.overflowX, oy = cs.overflowY, clamp = cs.webkitLineClamp && cs.webkitLineClamp !== "none";
      if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(ox) && e.clientWidth > 0) add(cs.textOverflow === "ellipsis" ? "ellipsis" : "cut", e, "needs " + e.scrollWidth + " px, has " + e.clientWidth);
      else if (e.scrollHeight > e.clientHeight + 2 && /hidden|clip/.test(oy) && !clamp && e.clientHeight > 0 && e.clientHeight < 200) add("cut", e, "needs " + e.scrollHeight + " px tall, has " + e.clientHeight);
    }
    // outside: past the screen edges (not inside something that scrolls sideways, not fixed off-screen drawers)
    if ((r.right > W + 1 || r.left < -1) && cs.position !== "fixed" && !scrollsSideways(e) && r.width < W * 2 && (hasText || control || tag === "INPUT" || tag === "IMG" || tag === "svg")) add("outside", e, "spans " + Math.round(r.left) + "–" + Math.round(r.right) + " px, screen " + W);
    // spill: wider than the card it's in. Measured against the nearest ancestor that draws a box (border or background),
    // skipping anything that scrolls sideways or is positioned on purpose (badges, the clear X, popovers).
    if (cs.position !== "absolute" && cs.position !== "fixed" && !scrollsSideways(e) && r.width > 8) {
      let p = e.parentElement;
      while (p && p !== document.body) { const pc = getComputedStyle(p); if (px(pc.borderLeftWidth) > 0 || (pc.backgroundColor !== "rgba(0, 0, 0, 0)" && pc.backgroundColor !== "transparent") || /hidden|clip|auto|scroll/.test(pc.overflowX)) break; p = p.parentElement; }
      if (p && p !== document.body && !/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) {
        const pr = p.getBoundingClientRect();
        if (r.right > pr.right + 2 || r.left < pr.left - 2) add("spill", e, "out of " + name(p).slice(0, 50) + " by " + Math.round(Math.max(r.right - pr.right, pr.left - r.left)) + " px");
      }
    }
    // small tap targets
    // (The Use again / Edit / Delete links on an opened meal show only with a mouse: a touch screen swipes instead.)
    if (touch && (tag === "BUTTON" || (tag === "A" && e.href) || e.getAttribute("role") === "button") && !e.disabled && !e.closest(".history-entry__row-actions")) {
      if (r.height < 28 || r.width < 28) {
        // An invisible ::after that widens the touch area counts.
        const big = ps => { const a = getComputedStyle(e, ps); return a.content !== "none" && a.position === "absolute" && px(a.height) >= 28 && px(a.width) >= 28; };
        const widened = big("::after") || big("::before");
        if (!widened) add("small", e, Math.round(r.width) + " × " + Math.round(r.height) + " px");
      }
    }
  }
  // overlap: pieces of text drawn over each other. Bars that float over the page on purpose (the tab bar, the sticky Log
  // bar, a sheet's sticky Save/Cancel bar) are compared only with what's inside the same bar.
  const layer = e => { for (let a = e; a && a !== document.body; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === "fixed" || p === "sticky") return a; } return null; };
  const texts = all.map(e => ({ e, t: textRect(e), l: layer(e) })).filter(x => x.t && x.t.right - x.t.left > 2 && (x.e.innerText || "").trim());
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (a.e.contains(b.e) || b.e.contains(a.e) || a.l !== b.l) continue;
    const w = Math.min(a.t.right, b.t.right) - Math.max(a.t.left, b.t.left), h = Math.min(a.t.bottom, b.t.bottom) - Math.max(a.t.top, b.t.top);
    if (w <= 2 || h <= 3) continue;
    const small = Math.min((a.t.right - a.t.left) * (a.t.bottom - a.t.top), (b.t.right - b.t.left) * (b.t.bottom - b.t.top));
    if (w * h > small * 0.15) out.push({ kind: "overlap", where: name(a.e) + "  ×  " + name(b.e), detail: Math.round(w) + " × " + Math.round(h) + " px" });
  }
  return out;
})()`;
