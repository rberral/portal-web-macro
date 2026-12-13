// Genera el índice de informes: qué carpetas de semana hay y qué ficheros .md tiene cada una.
// GitHub Pages no puede listar carpetas, por eso el índice se crea al montar el sitio.

import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const CARPETA_SEMANA = /^\d{4}-W\d{2}$/;

/** Devuelve [{ id, ficheros }] ordenado por semana, con solo las carpetas válidas y los .md. */
export function listarSemanas(carpetaBase) {
  if (!existsSync(carpetaBase)) return [];

  return readdirSync(carpetaBase)
    .filter((nombre) => CARPETA_SEMANA.test(nombre))
    .filter((nombre) => statSync(join(carpetaBase, nombre)).isDirectory())
    .sort()
    .map((id) => ({
      id,
      ficheros: readdirSync(join(carpetaBase, id))
        .filter((f) => f.toLowerCase().endsWith(".md"))
        .sort(),
    }));
}

/** Índice completo: una clave por serie de informes. */
export function generarIndice(carpetaInformes) {
  return { eurusd: listarSemanas(join(carpetaInformes, "eurusd")) };
}
