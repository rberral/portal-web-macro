// Genera el índice de informes: qué semanas hay y qué ficheros .md tiene cada una.
// GitHub Pages no puede listar carpetas, por eso el índice se crea al montar el sitio.
// Los informes están todos en una sola carpeta; la semana sale del nombre del fichero
// (AAAA-Wss-...) y, si el nombre no la lleva, de la línea "ID:" del propio informe.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SEMANA_EN_ID = /^ID:\s*(\d{4}-W\d{2})/m;
const SEMANA_EN_NOMBRE = /(\d{4}-W\d{2})/;

/** Semana de un informe: primero por el nombre del fichero y, si no la lleva, por su línea ID. */
export function semanaDeInforme(nombre, contenido) {
  return SEMANA_EN_NOMBRE.exec(nombre)?.[1] ?? SEMANA_EN_ID.exec(contenido)?.[1] ?? null;
}

/** Devuelve [{ id, ficheros }] ordenado por semana. Los .md sin semana reconocible se ignoran. */
export function listarSemanas(carpeta) {
  if (!existsSync(carpeta)) return [];

  const porSemana = new Map();
  for (const nombre of readdirSync(carpeta).sort()) {
    const ruta = join(carpeta, nombre);
    if (!nombre.toLowerCase().endsWith(".md") || !statSync(ruta).isFile()) continue;

    const semana = semanaDeInforme(nombre, readFileSync(ruta, "utf8"));
    if (semana === null) continue;
    porSemana.set(semana, [...(porSemana.get(semana) ?? []), nombre]);
  }

  return [...porSemana.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, ficheros]) => ({ id, ficheros }));
}

/** Índice completo: una clave por serie, es decir, por cada subcarpeta de informes (eurusd, btc...). */
export function generarIndice(carpetaInformes) {
  if (!existsSync(carpetaInformes)) return {};

  const indice = {};
  for (const serie of readdirSync(carpetaInformes).sort()) {
    const ruta = join(carpetaInformes, serie);
    if (statSync(ruta).isDirectory()) indice[serie] = listarSemanas(ruta);
  }
  return indice;
}
