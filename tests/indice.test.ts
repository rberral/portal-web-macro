import { strict as assert } from "node:assert";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { generarIndice, semanaDeInforme } from "../scripts/indice.mjs";

function informe(id: string): string {
  return `# Plan\nID: ${id} | Generado: 2026-12-13 20:25\n`;
}

test("agrupa por semana según el nombre del fichero", () => {
  const base = mkdtempSync(join(tmpdir(), "informes-"));
  const eurusd = join(base, "eurusd");
  mkdirSync(eurusd, { recursive: true });
  writeFileSync(join(eurusd, "2026-W51-PS.md"), informe("2026-W51-PS"));
  writeFileSync(join(eurusd, "2026-W51-U1.md"), informe("2026-W51-U1"));
  writeFileSync(join(eurusd, "2026-W52-PS.MD"), informe("2026-W52-PS"));
  writeFileSync(join(eurusd, "2026-W51-notas.txt"), informe("2026-W51-PS"));
  writeFileSync(join(eurusd, "sin-semana.md"), "texto sin cabecera");
  // Sin semana en el nombre, se usa la línea ID del propio informe.
  writeFileSync(join(eurusd, "plan-viejo.md"), informe("2026-W50-PS"));

  assert.deepEqual(generarIndice(base), {
    eurusd: [
      { id: "2026-W50", ficheros: ["plan-viejo.md"] },
      { id: "2026-W51", ficheros: ["2026-W51-PS.md", "2026-W51-U1.md"] },
      { id: "2026-W52", ficheros: ["2026-W52-PS.MD"] },
    ],
  });
});

test("el nombre del fichero manda sobre la línea ID, que solo es respaldo", () => {
  assert.equal(semanaDeInforme("2026-W51-PS.md", "texto"), "2026-W51");
  assert.equal(semanaDeInforme("plan.md", "texto"), null);
  assert.equal(semanaDeInforme("2026-W51-PS.md", informe("2026-W52-PS")), "2026-W51");
  assert.equal(semanaDeInforme("plan.md", informe("2026-W52-PS")), "2026-W52");
});

test("las subcarpetas se ignoran", () => {
  const base = mkdtempSync(join(tmpdir(), "informes-"));
  mkdirSync(join(base, "eurusd", "2026-W51.md"), { recursive: true });
  assert.deepEqual(generarIndice(base), { eurusd: [] });
});

test("sin carpeta de informes devuelve una lista vacía", () => {
  assert.deepEqual(generarIndice(join(tmpdir(), "no-existe-xyz")), {});
});

test("cada subcarpeta de informes es una serie del índice (eurusd, btc...)", () => {
  const base = mkdtempSync(join(tmpdir(), "informes-"));
  mkdirSync(join(base, "eurusd"));
  mkdirSync(join(base, "btc"));
  writeFileSync(join(base, "btc", "2026-W51-PS.md"), informe("2026-W51-PS"));
  writeFileSync(join(base, "btc", "2026-W51-ACT1.md"), informe("2026-W51-ACT1"));
  writeFileSync(join(base, "suelto.md"), "no es una serie");

  assert.deepEqual(generarIndice(base), {
    btc: [{ id: "2026-W51", ficheros: ["2026-W51-ACT1.md", "2026-W51-PS.md"] }],
    eurusd: [],
  });
});
