import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Informe, ItemInforme } from "../src/models/informe.js";
import { elegirSemanaActual, separarPlanYActualizaciones } from "../src/services/seleccionSemana.js";

function item(fichero: string, generado: string): ItemInforme {
  return { fichero, informe: { generado } as Informe };
}

test("elige la carpeta más reciente por nombre", () => {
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

test("ignora carpetas vacías y devuelve null si no hay informes", () => {
  assert.equal(elegirSemanaActual([{ id: "2026-W52", ficheros: [] }, { id: "2026-W51", ficheros: ["a.md"] }])?.id, "2026-W51");
  assert.equal(elegirSemanaActual([]), null);
  assert.equal(elegirSemanaActual([{ id: "2026-W52", ficheros: [] }]), null);
});

test("el más antiguo es el plan y las actualizaciones van de más reciente a más antigua", () => {
  const r = separarPlanYActualizaciones([
    item("u2.md", "2026-12-17 18:00"),
    item("plan.md", "2026-12-13 20:25"),
    item("u1.md", "2026-12-15 09:10"),
  ]);
  assert.equal(r.plan?.fichero, "plan.md");
  assert.deepEqual(r.actualizaciones.map((a) => a.fichero), ["u2.md", "u1.md"]);
});

test("sin hora de generación se ordena por nombre de fichero", () => {
  const r = separarPlanYActualizaciones([item("2026-W51-U1.md", ""), item("2026-W51-A.md", "")]);
  assert.equal(r.plan?.fichero, "2026-W51-A.md");
});

test("sin informes no hay plan", () => {
  assert.deepEqual(separarPlanYActualizaciones([]), { plan: null, actualizaciones: [] });
});
