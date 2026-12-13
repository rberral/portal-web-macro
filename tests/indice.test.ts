import { strict as assert } from "node:assert";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { generarIndice } from "../scripts/indice.mjs";

test("genera el índice con semanas válidas y solo ficheros .md", () => {
  const base = mkdtempSync(join(tmpdir(), "informes-"));
  const eurusd = join(base, "eurusd");
  mkdirSync(join(eurusd, "2026-W51"), { recursive: true });
  mkdirSync(join(eurusd, "2026-W52"), { recursive: true });
  mkdirSync(join(eurusd, "borrador"), { recursive: true });
  writeFileSync(join(eurusd, "2026-W51", "plan.md"), "x");
  writeFileSync(join(eurusd, "2026-W51", "notas.txt"), "x");
  writeFileSync(join(eurusd, "2026-W52", "b.MD"), "x");
  writeFileSync(join(eurusd, "2026-W52", "a.md"), "x");
  writeFileSync(join(eurusd, "borrador", "x.md"), "x");

  assert.deepEqual(generarIndice(base), {
    eurusd: [
      { id: "2026-W51", ficheros: ["plan.md"] },
      { id: "2026-W52", ficheros: ["a.md", "b.MD"] },
    ],
  });
});

test("sin carpeta de informes devuelve una lista vacía", () => {
  assert.deepEqual(generarIndice(join(tmpdir(), "no-existe-xyz")), { eurusd: [] });
});
