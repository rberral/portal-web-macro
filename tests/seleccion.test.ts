import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Informe, ItemInforme } from "../src/models/informe.js";
import { elegirSemanaActual, numeroActualizacion, separarPlanYActualizaciones } from "../src/services/seleccionSemana.js";

function item(fichero: string, generado: string): ItemInforme {
  return { fichero, informe: { generado } as Informe };
}

test("elige la semana más reciente por identificador", () => {
  const semana = elegirSemanaActual([
    { id: "2026-W50", ficheros: ["a.md"] },
    { id: "2026-W52", ficheros: ["c.md"] },
    { id: "2026-W51", ficheros: ["b.md"] },
  ]);
  assert.equal(semana?.id, "2026-W52");
});

test("cambio de año: 2027-W01 es posterior a 2026-W52", () => {
  const semana = elegirSemanaActual([
    { id: "2026-W52", ficheros: ["a.md"] },
    { id: "2027-W01", ficheros: ["b.md"] },
  ]);
  assert.equal(semana?.id, "2027-W01");
});

test("ignora semanas vacías y devuelve null si no hay informes", () => {
  assert.equal(elegirSemanaActual([{ id: "2026-W52", ficheros: [] }, { id: "2026-W51", ficheros: ["a.md"] }])?.id, "2026-W51");
  assert.equal(elegirSemanaActual([]), null);
  assert.equal(elegirSemanaActual([{ id: "2026-W52", ficheros: [] }]), null);
});

test("el fichero sin ACT es el plan y los ACTn van del número mayor al menor", () => {
  const r = separarPlanYActualizaciones([
    item("2026-W51-ACT2.md", "2026-12-17 18:00"),
    item("2026-W51-PS.md", "2026-12-13 20:25"),
    item("2026-W51-ACT10.md", "2026-12-20 09:00"),
    item("2026-W51-ACT1.md", "2026-12-15 09:10"),
  ]);
  assert.equal(r.plan?.fichero, "2026-W51-PS.md");
  assert.deepEqual(
    r.actualizaciones.map((a) => a.fichero),
    ["2026-W51-ACT10.md", "2026-W51-ACT2.md", "2026-W51-ACT1.md"],
  );
});

test("el orden lo da el número del nombre aunque las horas no cuadren", () => {
  const r = separarPlanYActualizaciones([
    item("2026-W51-ACT1.md", "2026-12-18 10:00"),
    item("2026-W51-ACT2.md", ""),
    item("2026-W51-PS.md", ""),
  ]);
  assert.deepEqual(r.actualizaciones.map((a) => a.fichero), ["2026-W51-ACT2.md", "2026-W51-ACT1.md"]);
});

test("sin plan solo hay actualizaciones", () => {
  const r = separarPlanYActualizaciones([item("2026-W51-ACT1.md", "")]);
  assert.equal(r.plan, null);
  assert.equal(r.actualizaciones.length, 1);
});

test("si hubiera dos ficheros sin ACT, el más antiguo es el plan", () => {
  const r = separarPlanYActualizaciones([item("b.md", "2026-12-14 10:00"), item("a.md", "2026-12-13 10:00")]);
  assert.equal(r.plan?.fichero, "a.md");
  assert.deepEqual(r.actualizaciones.map((a) => a.fichero), ["b.md"]);
});

test("lee el número de actualización del nombre", () => {
  assert.equal(numeroActualizacion("2026-W50-ACT1.md"), 1);
  assert.equal(numeroActualizacion("2026-W50-act12.md"), 12);
  assert.equal(numeroActualizacion("2026-W50-PS.md"), null);
});

test("sin informes no hay plan", () => {
  assert.deepEqual(separarPlanYActualizaciones([]), { plan: null, actualizaciones: [] });
});
