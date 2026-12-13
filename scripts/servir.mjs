// Servidor local mínimo para probar el sitio (npm run dev). Solo sirve la carpeta "site/".

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const sitio = join(dirname(fileURLToPath(import.meta.url)), "..", "site");
const puerto = Number(process.env.PORT ?? 5173);

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

createServer(async (peticion, respuesta) => {
  const ruta = decodeURIComponent(new URL(peticion.url ?? "/", "http://localhost").pathname);
  const relativa = normalize(ruta === "/" ? "/index.html" : ruta);
  const fichero = join(sitio, relativa);

  // Evita salir de la carpeta del sitio con rutas tipo ../
  if (!fichero.startsWith(sitio)) {
    respuesta.writeHead(403).end("Prohibido");
    return;
  }
  try {
    const contenido = await readFile(fichero);
    respuesta.writeHead(200, { "Content-Type": TIPOS[extname(fichero)] ?? "application/octet-stream" });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404).end("No encontrado");
  }
}).listen(puerto, "127.0.0.1", () => {
  console.log(`Portal en http://localhost:${puerto}`);
});
