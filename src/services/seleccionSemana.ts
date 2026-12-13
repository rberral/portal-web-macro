// Decide qué semana se muestra y cuál es el plan y cuáles las actualizaciones.

import type { SemanaIndice } from "../models/fuente.js";
import type { ItemInforme } from "../models/informe.js";

/**
 * La semana en curso es la carpeta más reciente por nombre ("2026-W52" > "2026-W51").
 * No se usa la semana del calendario: el plan se genera el domingo y ya lleva la semana siguiente.
 */
export function elegirSemanaActual(semanas: SemanaIndice[]): SemanaIndice | null {
  const conFicheros = semanas.filter((s) => s.ficheros.length > 0);
  const ordenadas = [...conFicheros].sort((a, b) => b.id.localeCompare(a.id));
  return ordenadas[0] ?? null;
}

/** Clave de ordenación: la hora de generación y, si falta, el nombre del fichero. */
function claveOrden(item: ItemInforme): string {
  return item.informe.generado !== "" ? item.informe.generado : item.fichero;
}

/**
 * El informe más antiguo es el plan; el resto son actualizaciones, la más reciente primero.
 */
export function separarPlanYActualizaciones(items: ItemInforme[]): {
  plan: ItemInforme | null;
  actualizaciones: ItemInforme[];
} {
  const ascendente = [...items].sort((a, b) => claveOrden(a).localeCompare(claveOrden(b)));
  const [plan, ...resto] = ascendente;
  return { plan: plan ?? null, actualizaciones: resto.reverse() };
}
