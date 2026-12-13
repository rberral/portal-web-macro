import { strict as assert } from "node:assert";
import { test } from "node:test";
import { claseImpacto, dividirNegritas, esUrlSegura, formatearGenerado } from "../src/services/formato.js";

test("formatea la fecha de generación", () => {
  assert.equal(formatearGenerado("2026-12-13 20:25"), "13/12 20:25");
  assert.equal(formatearGenerado("raro"), "raro");
});

test("solo acepta URLs http y https", () => {
  assert.equal(esUrlSegura("https://rberral.github.io/semaforos-macro/"), true);
  assert.equal(esUrlSegura("javascript:alert(1)"), false);
  assert.equal(esUrlSegura("data:text/html,<b>x</b>"), false);
  assert.equal(esUrlSegura("no es una url"), false);
  assert.equal(esUrlSegura(""), false);
});

test("separa las negritas sin generar HTML", () => {
  assert.deepEqual(dividirNegritas("a **b** c"), [
    { texto: "a ", negrita: false },
    { texto: "b", negrita: true },
    { texto: " c", negrita: false },
  ]);
  assert.deepEqual(dividirNegritas("<b>x</b>"), [{ texto: "<b>x</b>", negrita: false }]);
});

test("clasifica el impacto por su flecha", () => {
  assert.equal(claseImpacto("↓ (Fed) / ↑ (BCE)"), "baja");
  assert.equal(claseImpacto("↑"), "sube");
  assert.equal(claseImpacto("="), "neutro");
});
