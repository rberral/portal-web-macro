// Lee los informes publicados junto al portal (GitHub Pages).
// Es el único sitio que conoce de dónde salen los datos: si cambia la fuente, solo cambia este fichero.

import { config } from "../../config/config.js";
import type { FuenteInformes, SemanaIndice } from "../models/fuente.js";

async function pedirTexto(ruta: string): Promise<string> {
  const respuesta = await fetch(ruta, { cache: "no-cache" });
  if (!respuesta.ok) {
    throw new Error(`No se pudo leer ${ruta} (${respuesta.status})`);
  }
  return respuesta.text();
}

function esSemanaIndice(valor: unknown): valor is SemanaIndice {
  if (typeof valor !== "object" || valor === null) return false;
  const candidato = valor as { id?: unknown; ficheros?: unknown };
  return (
    typeof candidato.id === "string" &&
    Array.isArray(candidato.ficheros) &&
    candidato.ficheros.every((f) => typeof f === "string")
  );
}

export const repositorioInformes: FuenteInformes = {
  async listarSemanas() {
    const indice: unknown = JSON.parse(await pedirTexto(config.informes.indice));
    const serie = (indice as Record<string, unknown>)[config.informes.claveIndice];
    return Array.isArray(serie) ? serie.filter(esSemanaIndice) : [];
  },

  async leerFichero(semana, fichero) {
    // encodeURIComponent evita que un nombre raro altere la ruta.
    const ruta = `${config.informes.carpetaBase}/${encodeURIComponent(semana)}/${encodeURIComponent(fichero)}`;
    return pedirTexto(ruta);
  },
};
