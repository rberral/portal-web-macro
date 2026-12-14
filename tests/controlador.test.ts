import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cargarSemanaActual } from "../src/controllers/informesController.js";
import type { FuenteInformes } from "../src/models/fuente.js";

const plan = readFileSync(new URL("./fixtures/plan-2026-W51.md", import.meta.url), "utf8");
const actualizacion = plan
  .replace("Generado: 2026-12-13 20:25", "Generado: 2026-12-17 16:40")
  .replace("ESTADO: Short 50%", "ESTADO: Short 40%");

function fuente(contenidos: Record<string, string>, semanas = [{ id: "2026-W51", ficheros: Object.keys(contenidos) }]): FuenteInformes {
  return {
    listarSemanas: async () => semanas,
    leerFichero: async (fichero) => {
      const texto = contenidos[fichero];
      if (texto === undefined) throw new Error("no existe");
      return texto;
    },
  };
}

test("carga el plan y las actualizaciones de la semana más reciente", async () => {
  const semana = await cargarSemanaActual(fuente({ "2026-W51-ACT1.md": actualizacion, "2026-W51-PS.md": plan }));
  assert.equal(semana?.semana, "2026-W51");
  assert.equal(semana?.plan?.fichero, "2026-W51-PS.md");
  assert.equal(semana?.actualizaciones.length, 1);
  assert.equal(semana?.actualizaciones[0]?.informe.estado?.probabilidad, 40);
  assert.deepEqual(semana?.errores, []);
});

test("sin ninguna semana devuelve null", async () => {
  assert.equal(await cargarSemanaActual(fuente({}, [])), null);
});

test("un fichero que falla se anota y no rompe el resto", async () => {
  const semana = await cargarSemanaActual(
    fuente({ "a-plan.md": plan }, [{ id: "2026-W51", ficheros: ["a-plan.md", "roto.md"] }]),
  );
  assert.equal(semana?.plan?.fichero, "a-plan.md");
  assert.deepEqual(semana?.errores, ["roto.md"]);
});
