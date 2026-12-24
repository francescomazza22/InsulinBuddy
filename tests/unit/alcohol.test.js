import test from "node:test";
import assert from "node:assert/strict";
import { isAlcohol, alcoholReminder, reminderEnds } from "../../js/alcohol.js";
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
test("his drinks are spotted; soft drinks, 0.0 and food aren't", () => {
  for (const n of ["Beer Lager", "Gin & tonic (normal)", "Guinness Draught (pint)", "Negroni", "Spritz (Aperol)", "Vino Bianco e Rosso"]) assert.ok(isAlcohol({ name: n, unitBased: true }, "beverages"), n);
  for (const n of ["Guinness 0.0 (pint)", "Apple Juice (succhino 150 ml)", "Flat white", "Latte d'Avena", "Birra analcolica", "Ginger beer"]) assert.ok(!isAlcohol({ name: n }, "beverages"), n);
  for (const [n, c] of [["Pane Integrale", "grains"], ["Gelato artigianale", "snacks"], ["Penne alla vodka", "grains"], ["Beer battered cod", null], ["Wine gums", "snacks"], ["", null]]) assert.ok(!isAlcohol({ name: n }, c), n);
});
test("shown until 10:00 the next morning, also for a drink after midnight", () => {
  assert.equal(reminderEnds(at(24, 18)), at(25, 10));
  assert.equal(reminderEnds(at(25, 1)), at(25, 10));
  const h = [{ ts: at(24, 17, 56), items: [{ name: "Gin & tonic (normal)" }] }, { ts: at(25, 0, 30), items: [{ name: "Negroni" }, { name: "Pizza" }] }];
  const r = alcoholReminder(h, { now: at(25, 1) });
  assert.deepEqual([r.names, r.until], [["Gin & tonic (normal)", "Negroni"], at(25, 10)]);
  assert.equal(alcoholReminder(h, { now: at(25, 10) }), null);
  assert.equal(alcoholReminder(h, { now: at(24, 17) }), null);
  assert.equal(alcoholReminder([{ ts: at(24, 18), entryType: "basal" }, null], { now: at(24, 19) }), null);
});
