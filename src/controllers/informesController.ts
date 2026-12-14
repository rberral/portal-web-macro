// Coordina (para cualquier serie de informes): lee el índice, elige la semana, lee y analiza los ficheros. No contiene reglas de negocio.

import type { FuenteInformes } from "../models/fuente.js";
import type { ItemInforme } from "../models/informe.js";
import { parsearInforme } from "../services/parserInforme.js";
import { elegirSemanaActual, separarPlanYActualizaciones } from "../services/seleccionSemana.js";

export interface SemanaCargada {
  semana: string;
  plan: ItemInforme | null;
  actualizaciones: ItemInforme[];
  /** Ficheros que no se pudieron leer, para avisar sin romper la página. */
  errores: string[];
}

/** Devuelve null si todavía no hay ninguna semana con informes. */
export async function cargarSemanaActual(fuente: FuenteInformes): Promise<SemanaCargada | null> {
  const semana = elegirSemanaActual(await fuente.listarSemanas());
  if (!semana) return null;

  const resultados = await Promise.allSettled(
    semana.ficheros.map(async (fichero) => ({
      fichero,
      informe: parsearInforme(await fuente.leerFichero(fichero)),
    })),
  );

  const items: ItemInforme[] = [];
  const errores: string[] = [];
  resultados.forEach((resultado, posicion) => {
    if (resultado.status === "fulfilled") {
      items.push(resultado.value);
    } else {
      errores.push(semana.ficheros[posicion] ?? "");
    }
  });

  return { semana: semana.id, ...separarPlanYActualizaciones(items), errores };
}
