import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { claseDireccion } from "../src/services/formato.js";
import { parsearInforme } from "../src/services/parserInforme.js";

const plan = readFileSync(new URL("./fixtures/plan-btc-2026-W51.md", import.meta.url), "utf8");

test("el plan de BTC se lee con la misma plantilla", () => {
  const i = parsearInforme(plan);
  assert.equal(i.tipo, "plan");
  assert.equal(i.id, "2026-W51-PS");
  assert.equal(i.estado?.direccion, "Long");
  assert.equal(i.estado?.probabilidad, 40);
  assert.equal(i.estado?.tp1, "50.000");
  assert.equal(i.escenarios.length, 3);
  assert.equal(i.factores.length, 2);
  assert.equal(i.etiquetaImpacto, "Impacto BTC");
  assert.equal(i.completo, true);
});

test("el sesgo de contexto admite punto y coma", () => {
  const i = parsearInforme(plan);
  assert.equal(i.contexto[0]?.sesgo.toLowerCase(), "bajista");
});

test("la actualización de BTC sin tablas ni escenarios sigue siendo válida", () => {
  const i = parsearInforme(`# Actualización BTC — 14/12/2026 13:57
ID: 2026-W51-ACT1 | Generado: 2026-12-14 13:57
ESTADO: Long 40% | TP1 50.000 | SL 44.650 | Alt: Short 35%, Short 25%

## Qué ha pasado
Sin eventos críticos desde las 13:49.

## Estado: Sigue vigente
El precio sigue en la mitad baja del rango.

## Próximo evento de impacto
Core PCE el 23/12 a las 14:30.
`);
  assert.equal(i.tipo, "actualizacion");
  assert.equal(i.vigencia?.valor, "Sigue vigente");
  assert.equal(i.completo, true);
});

test("la dirección decide el color: Long verde, Short rojo", () => {
  assert.equal(claseDireccion("Long"), "long");
  assert.equal(claseDireccion("short"), "short");
  assert.equal(claseDireccion("Neutral"), "neutra");
  assert.equal(claseDireccion(null), "neutra");
});
