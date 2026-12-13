// Decide qué semana se muestra y cuál es el plan y cuáles las actualizaciones.

import type { SemanaIndice } from "../models/fuente.js";
import type { ItemInforme } from "../models/informe.js";

/**
 * La semana en curso es la más reciente por identificador ("2026-W52" > "2026-W51").
 * No se usa la semana del calendario: el plan se genera el domingo y ya lleva la semana siguiente.
 */
export function elegirSemanaActual(semanas: SemanaIndice[]): SemanaIndice | null {
  const conFicheros = semanas.filter((s) => s.ficheros.length > 0);
  const ordenadas = [...conFicheros].sort((a, b) => b.id.localeCompare(a.id));
  return ordenadas[0] ?? null;
}

/** Número de una actualización según su nombre: "2026-W51-ACT2.md" -> 2. Null si no es una actualización. */
export function numeroActualizacion(fichero: string): number | null {
  const coincide = /-ACT(\d+)/i.exec(fichero);
  return coincide?.[1] ? Number(coincide[1]) : null;
}

/** Clave de ordenación para informes sin número: la hora de generación y, si falta, el nombre del fichero. */
function claveOrden(item: ItemInforme): string {
  return item.informe.generado !== "" ? item.informe.generado : item.fichero;
}

/**
 * Los ficheros con "-ACTn" en el nombre son actualizaciones y se ordenan por ese número,
 * de mayor a menor (la última primero). El resto son el plan: si hubiera varios,
 * el de hora de generación más antigua es el plan y los demás se tratan como actualizaciones.
 */
export function separarPlanYActualizaciones(items: ItemInforme[]): {
  plan: ItemInforme | null;
  actualizaciones: ItemInforme[];
} {
  const numeradas = items
    .filter((i) => numeroActualizacion(i.fichero) !== null)
    .sort((a, b) => (numeroActualizacion(b.fichero) ?? 0) - (numeroActualizacion(a.fichero) ?? 0));

  const [plan, ...otrosPlanes] = items
    .filter((i) => numeroActualizacion(i.fichero) === null)
    .sort((a, b) => claveOrden(a).localeCompare(claveOrden(b)));

  return { plan: plan ?? null, actualizaciones: [...otrosPlanes.reverse(), ...numeradas] };
}
