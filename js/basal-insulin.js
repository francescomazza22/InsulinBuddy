// Basal insulin type and schedule (2.112.0). Which long-acting insulin is in use (Levemir, Lantus, ...), and whether it is
// taken twice a day (morning and evening) or once a day (at a chosen time). Set in Settings > Dosing. It is a label and a
// way to keep doses of different insulins apart (the basal sheet starts from, and compares with, the last dose of the SAME
// insulin and schedule), never maths: Insulin Buddy never works a basal dose out, and nothing here reaches a bolus.
//
// Each new basal entry carries the insulin (`basalInsulin`, plus `basalInsulinName` for "other") and the schedule
// (`basalPerDay` 1 or 2). Doses logged before a type was chosen have neither: they count as the first insulin chosen
// (`legacyInsulin`, kept once set) taken twice a day, which is how the app always modelled them.

export const BASAL_INSULINS = [
  { id: "levemir",   name: "Levemir",   generic: "insulin detemir",           pen: 300 },
  { id: "lantus",    name: "Lantus",    generic: "insulin glargine 100 units/mL", pen: 300 },
  { id: "abasaglar", name: "Abasaglar", generic: "insulin glargine 100 units/mL", pen: 300 },
  { id: "semglee",   name: "Semglee",   generic: "insulin glargine 100 units/mL", pen: 300 },
  { id: "toujeo",    name: "Toujeo",    generic: "insulin glargine 300 units/mL", pen: 450 },
  { id: "tresiba",   name: "Tresiba",   generic: "insulin degludec",          pen: 300 },
  { id: "humulin-i", name: "Humulin I", generic: "isophane (NPH) insulin",    pen: 300 },
  { id: "insulatard", name: "Insulatard", generic: "isophane (NPH) insulin",  pen: 300 },
  { id: "other",     name: "Other",     generic: "",                          pen: 300 }
];
const BY_ID = Object.fromEntries(BASAL_INSULINS.map(i => [i.id, i]));
export const BASAL_PLAN_DEFAULTS = { insulin: null, customName: "", perDay: 2, onceSlot: "pm", legacyInsulin: null };

const cleanName = v => String(v == null ? "" : v).replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 40);

/** The plan cleaned up: an unknown insulin is "not set", perDay is 1 or 2, onceSlot "am" or "pm". */
export function basalPlan(p) {
  const o = p && typeof p === "object" ? p : {};
  const insulin = BY_ID[o.insulin] ? o.insulin : null;
  return {
    insulin,
    customName: cleanName(o.customName),
    perDay: Number(o.perDay) === 1 ? 1 : 2,
    onceSlot: o.onceSlot === "am" ? "am" : "pm",
    legacyInsulin: BY_ID[o.legacyInsulin] ? o.legacyInsulin : null
  };
}

/** Changing the plan: the first insulin ever chosen becomes the one older, untyped doses are counted as. */
export function updatePlan(cur, patch) {
  const before = basalPlan(cur);
  const next = basalPlan({ ...before, ...patch });
  if (!next.legacyInsulin && next.insulin) next.legacyInsulin = next.insulin;
  return next;
}

/** "Levemir", "Lantus", or the typed name for Other ("Other" if none). "" with no insulin. */
export function insulinName(id, customName = "") {
  if (!BY_ID[id]) return "";
  if (id === "other") return cleanName(customName) || "Other";
  return BY_ID[id].name;
}
export const insulinInfo = id => BY_ID[id] || null;
export const planName = plan => { const p = basalPlan(plan); return insulinName(p.insulin, p.customName); };

/** The slots this plan uses: ["am", "pm"] twice a day, else just the chosen one. */
export const planSlots = plan => { const p = basalPlan(plan); return p.perDay === 1 ? [p.onceSlot] : ["am", "pm"]; };

/** Which insulin and schedule a logged basal dose was: { insulin, name, perDay }. Untyped doses: see the top of this file. */
export function entryBasalKind(e, plan) {
  const p = basalPlan(plan);
  const insulin = e && BY_ID[e.basalInsulin] ? e.basalInsulin : (e && e.basalInsulin == null ? p.legacyInsulin : null);
  const perDay = e && Number(e.basalPerDay) === 1 ? 1 : 2;
  const name = insulin === "other" ? (cleanName(e && e.basalInsulinName) || "Other") : insulinName(insulin);
  return { insulin, name, perDay };
}

/** A filter for "doses like the one being logged now": same insulin (and, for Other, the same name) and same schedule.
 *  With no insulin chosen everything matches, exactly as before types existed. */
export function sameBasalKind(plan) {
  const p = basalPlan(plan);
  if (!p.insulin) return () => true;
  const wantName = p.insulin === "other" ? insulinName("other", p.customName).toLowerCase() : null;
  return e => {
    const k = entryBasalKind(e, p);
    if (k.insulin !== p.insulin || k.perDay !== p.perDay) return false;
    return wantName == null || k.name.toLowerCase() === wantName;
  };
}

/** The fields a new basal entry gets from the plan (nothing when no insulin is chosen). */
export function planEntryFields(plan) {
  const p = basalPlan(plan);
  if (!p.insulin) return {};
  const out = { basalInsulin: p.insulin, basalPerDay: p.perDay };
  if (p.insulin === "other") out.basalInsulinName = insulinName("other", p.customName);
  return out;
}

/** In "Once a day" Apple Health mode, the batch goes with the last basal dose of the day: the evening one when taken twice
 *  a day, any basal dose when taken once a day. */
export const isLastBasalOfDay = (entry, plan) => !!entry && entry.entryType === "basal" && (basalPlan(plan).perDay === 1 || entry.basalSlot === "pm");
