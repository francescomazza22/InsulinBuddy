// 2.102.0: writes the card-title badges in index.html from js/card-icons.js (one source for icons and colours).
// Run again after changing an icon or colour: badges it wrote before (data-ci) are replaced, so it can be run any number of times.
//   node tools/make-card-icons.mjs          (writes)   node tools/make-card-icons.mjs --check   (fails if index.html is out of date)
import fs from "node:fs";
import { cardBadge, emptyIcon, CARD_ICONS } from "../js/card-icons.js";

const FILE = new URL("../index.html", import.meta.url);
// Card title text (as written in index.html) → icon key
export const HTML_TITLES = {
  "System status": "status", "Account &amp; sync": "account", "Sign-in security": "security", "Nightscout sync": "nightscout",
  "Apple Health": "health", "Import / export library": "library", "Backup everything": "backup", "Automatic local backups": "localBackups",
  "Diagnostics": "diagnostics", "Your details": "details", "Daily extras": "extras", "Color theme": "theme", "Background": "background",
  "Layout": "layout", "Privacy": "privacy", "Daily carbs": "carbs", "Calories": "calories", "Protein, carbs, fat and salt": "nutrients",
  "Daily insulin dose": "dose", "Daily basal insulin": "basal", "By meal": "byMeal", "Ratio by time of day": "ratioTime", "Ratio over time": "ratioTrend", "Bolus over time": "bolusTrend"
};
// Toggle rows in General (their old single-colour icon is swapped for a badge)
const TOGGLES = { "Match system appearance": "system", "Dark mode": "dark", "Show \"Recently logged\" row": "recent" };
// Action rows: the round icon takes a colour
const ROW_TINTS = { "btn-export-library": "blue", "btn-export-recipes": "blue", "btn-fill-foods": "purple", "btn-import-library": "orange", "btn-export-all": "blue", "btn-import-all": "orange", "btn-refresh-app": "green" };

// Empty screens: a soft icon above the message
const EMPTY = { "history-empty": "meals", "history-nomatch": "search", "trends-empty": "ratioTrend", "lib-empty": "library" };

export function build(html) {
  let out = html, missing = [];
  for (const [title, key] of Object.entries(HTML_TITLES)) {
    if (!CARD_ICONS[key]) throw new Error(`no icon ${key}`);
    // <h2 class="panel-card__title"> [any earlier badge] Title</h2>
    const re = new RegExp(`(<h2 class="panel-card__title"[^>]*>)\\s*(?:<span class="panel-card__icon-badge[^"]*"[^>]*>(?:(?!</span>).)*</span>\\s*)?${title.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}</h2>`, "g");
    let n = 0; out = out.replace(re, (_, open) => { n++; return `${open}${cardBadge(key)}${title}</h2>`; });
    if (!n) missing.push(title);
  }
  // Sub-headings inside a card
  for (const [title, key] of Object.entries({ "Eating out": "eatingOut" })) {
    const re = new RegExp(`(<h3 class="cal-subtitle">)\\s*(?:<span class="panel-card__icon-badge[^"]*"[^>]*>(?:(?!</span>).)*</span>\\s*)?${title}</h3>`);
    if (!re.test(out)) { missing.push(title); continue; }
    out = out.replace(re, (_, open) => `${open}${cardBadge(key)}${title}</h3>`);
  }
  for (const [label, key] of Object.entries(TOGGLES)) {
    const esc = label.replace(/[.*+?^${}()|[\]\\/"]/g, "\\$&");
    const re = new RegExp(`<span>(?:<svg[^>]*class="icon-inline"[^>]*>(?:(?!</svg>).)*</svg>|<span class="panel-card__icon-badge[^"]*"[^>]*>(?:(?!</span>).)*</span>)\\s*${esc}</span>`, "g");
    let n = 0; out = out.replace(re, () => { n++; return `<span class="toggle-row__title">${cardBadge(key)} <span>${label}</span></span>`; });
    if (!n && !out.includes(`<span>${label}</span></span>`)) missing.push(label);
    else if (!n) out = out.replace(new RegExp(`<span class="toggle-row__title"><span class="panel-card__icon-badge[^"]*"[^>]*>(?:(?!</span>).)*</span> <span>${esc}</span></span>`), `<span class="toggle-row__title">${cardBadge(key)} <span>${label}</span></span>`);
  }
  for (const [id, tint] of Object.entries(ROW_TINTS)) {
    const re = new RegExp(`(<button class="data-row" id="${id}" type="button">\\s*<span class="data-row__icon[^"]*?)(?: tint--[a-z]+)?"`);
    if (!re.test(out)) { missing.push(id); continue; }
    out = out.replace(re, `$1 tint--${tint}"`);
  }
  for (const [id, key] of Object.entries(EMPTY)) {
    const re = new RegExp(`(<div class="empty-state" id="${id}"[^>]*>)\\s*(?:<span class="empty-state__icon[^"]*"[^>]*>(?:(?!</span>).)*</span>)?`);
    if (!re.test(out)) { missing.push(id); continue; }
    out = out.replace(re, (_, open) => `${open}\n          ${emptyIcon(key)}`);
  }
  if (missing.length) throw new Error("not found in index.html: " + missing.join(", "));
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const html = fs.readFileSync(FILE, "utf8"), next = build(html);
  if (process.argv.includes("--check")) { if (next !== html) { console.error("index.html badges are out of date: run node tools/make-card-icons.mjs"); process.exit(1); } console.log("card icons up to date"); }
  else { fs.writeFileSync(FILE, next); console.log(next === html ? "index.html unchanged" : "index.html badges written"); }
}
