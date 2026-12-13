// Monta la carpeta "site/" que se publica en GitHub Pages:
// página y estilos + código compilado + informes + índice de informes.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generarIndice } from "./indice.mjs";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const sitio = join(raiz, "site");

rmSync(sitio, { recursive: true, force: true });
mkdirSync(sitio, { recursive: true });

cpSync(join(raiz, "public"), sitio, { recursive: true });
cpSync(join(raiz, "dist"), join(sitio, "dist"), { recursive: true });
cpSync(join(raiz, "informes"), join(sitio, "informes"), { recursive: true });

const indice = generarIndice(join(raiz, "informes"));
writeFileSync(join(sitio, "informes", "index.json"), JSON.stringify(indice, null, 2));

console.log(`Sitio montado en ${sitio}`);
