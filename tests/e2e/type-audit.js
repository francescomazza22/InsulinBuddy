// Type audit (2.155.1): run inside the page on whatever is on screen (the open sheet, else the current view, header and tab
// bar). It measures the text as it is really drawn, so charts count at their scaled size, and lists:
//
//  tiny      text drawn under 11 px on touch (Apple's minimum) or 10 px with a mouse
//  scale     text under 1.4 x --rem whose size isn't one of the --fs-* steps
//  leading   wrapped text whose lines are too tight (< 1.2) or too loose (> 1.6)
//  touching  two blocks of text one above the other in the same box with no air between their lines
//  edge      text closer than 4 px to the side of the box drawn round it
//
// Returns { texts, boxes, found }: texts and boxes hold the raw sizes, for comparing screens with each other.
export const TYPE_AUDIT = String.raw`(() => {
  const mouse = document.documentElement.dataset.input === "mouse", MIN = mouse ? 9.95 : 10.95;
  const root = getComputedStyle(document.documentElement), probe = document.createElement("i");
  probe.style.cssText = "position:absolute;visibility:hidden"; document.body.appendChild(probe);
  const size = v => { probe.style.fontSize = v; return parseFloat(getComputedStyle(probe).fontSize); };
  const rem = size("var(--rem)"), steps = ["2xs", "xs", "s", "m", "l", "body", "h3", "h2", "h1", "input"].map(k => size("var(--fs-" + k + ")"));
  probe.remove();
  const sheet = [...document.querySelectorAll(".sheet-backdrop, .report-overlay, .dialog-backdrop")].filter(b => !b.hidden && b.getBoundingClientRect().height > 0).pop();
  const scopes = [/*ROOT*/ sheet || document.body];
  const px = v => parseFloat(v) || 0, texts = [], boxes = [], found = [];
  const shown = e => { if (e.closest("[hidden], .sr-only, .visually-hidden, noscript, option, template")) return false; const r = e.getBoundingClientRect(); if (r.width <= 1 || r.height <= 1) return false; for (let a = e; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (c.visibility === "hidden" || c.display === "none" || Number(c.opacity) === 0) return false; } return true; };
  const cls = e => { const c = typeof e.className === "string" ? e.className : (e.className && e.className.baseVal) || ""; return e.tagName.toLowerCase() + (c.trim() ? "." + c.trim().split(/\s+/).slice(0, 2).join(".") : ""); };
  const name = e => { let n = cls(e); if (!/\./.test(n) && e.parentElement) n = cls(e.parentElement) + " > " + n; const t = (e.textContent || e.value || "").trim().replace(/\s+/g, " ").slice(0, 28); return n + (t ? ' "' + t + '"' : ""); };
  const add = (kind, e, detail) => found.push({ kind, where: name(e), detail });
  const blocks = [];
  for (const e of scopes.flatMap(s => [...s.querySelectorAll("*")])) {
    if (/^(SCRIPT|STYLE|OPTION|TITLE)$/i.test(e.tagName)) continue;
    const field = /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !/^(checkbox|radio|range|color|file|hidden)$/.test(e.type);
    const nodes = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if ((!nodes.length && !field) || !shown(e)) continue;
    const cs = getComputedStyle(e); let fs = px(cs.fontSize);
    const svg = e.ownerSVGElement; if (svg) { const m = e.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); }
    fs = Math.round(fs * 100) / 100;
    const lh = cs.lineHeight === "normal" ? 0 : Math.round(px(cs.lineHeight) / px(cs.fontSize) * 100) / 100;
    let lines = 1, rect = e.getBoundingClientRect();
    if (nodes.length) { const tops = new Set(); let t = 1e9, b = -1e9, l = 1e9, r = -1e9; for (const n of nodes) { const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) { if (q.width < 1) continue; tops.add(Math.round(q.top / 4)); t = Math.min(t, q.top); b = Math.max(b, q.bottom); l = Math.min(l, q.left); r = Math.max(r, q.right); } } lines = tops.size; rect = { top: t, bottom: b, left: l, right: r }; }
    const glyph = nodes.length && !/[\p{L}\p{N}]/u.test(e.textContent);
    texts.push({ c: name(e).replace(/ ".*/, ""), t: (e.textContent || "").trim().slice(0, 24), fs, w: cs.fontWeight, lh, ls: cs.letterSpacing, tt: cs.textTransform, lines, svg: !!svg, field });
    if (!glyph && fs < MIN) add("tiny", e, fs + " px");
    else if (!svg && !glyph && fs < rem * 1.4 - 0.1 && !steps.some(s => Math.abs(s - fs) < 0.06)) add("scale", e, fs + " px (" + (fs / rem).toFixed(3) + " rem)");
    if (!svg && lines > 1 && lh && (lh < 1.2 || lh > 1.6)) add("leading", e, "line height " + lh + " over " + lines + " lines");
    if (!svg && !field && nodes.length) {
      let p = e; for (; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (px(c.borderLeftWidth) > 0 && px(c.borderRightWidth) > 0 || !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(c.backgroundColor)) break; }
      if (p && p !== document.body && !glyph) { const q = p.getBoundingClientRect(), L = rect.left - q.left, R = q.right - rect.right; if (q.width > 24 && L > -1 && R > -1 && Math.min(L, R) < 4 && cs.overflowX === "visible") add("edge", e, Math.min(L, R).toFixed(1) + " px from the side of " + cls(p)); }
      if (cs.display !== "inline" && !glyph) blocks.push({ e, r: rect, fs, box: p, lh: lh || 1.2 });
    }
  }
  // Air between stacked text: from the bottom of one line box to the top of the next, counting real ink (0.72 em caps).
  for (const a of blocks) { let near = null; for (const b of blocks) { if (a === b || a.box !== b.box || a.e.contains(b.e) || b.e.contains(a.e)) continue; if (b.r.top < a.r.bottom - 6 || b.r.left > a.r.right || b.r.right < a.r.left) continue; if (!near || b.r.top < near.r.top) near = b; }
    if (near) { const gap = near.r.top - a.r.bottom; if (gap < -1) add("touching", near.e, gap.toFixed(1) + " px under " + name(a.e)); } }
  for (const e of scopes.flatMap(s => [...s.querySelectorAll(".panel-card, .sheet, .ins-card, .trend-card, .sheet-head, .dose-sec")])) { if (!shown(e)) continue; const c = getComputedStyle(e), r = e.getBoundingClientRect(); let n = e.nextElementSibling; while (n && !shown(n)) n = n.nextElementSibling; const q = n && n.getBoundingClientRect(); const kids = [...e.children].filter(k => shown(k) && !/absolute|fixed|sticky/.test(getComputedStyle(k).position)); const low = kids.length ? Math.max(...kids.map(k => k.getBoundingClientRect().bottom)) : null; boxes.push({ c: cls(e), id: e.id, foot: low == null ? null : Math.round((r.bottom - low) * 10) / 10, head: (e.innerText || "").trim().slice(0, 24), pad: [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].join(" "), gap: q && q.top >= r.bottom - 1 ? Math.round((q.top - r.bottom) * 10) / 10 : null, next: n ? cls(n) : "" }); }
  return { texts, boxes, found };
})()`;
