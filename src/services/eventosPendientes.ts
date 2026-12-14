// Calcula, a partir de la tabla "Calendario crítico de la semana" del plan, qué eventos
// están por llegar y cuáles ya han pasado sin que haya una actualización posterior.
// Funciones puras: la hora actual se recibe como parámetro para poder probarlas.

import type { Informe, Tabla } from "../models/informe.js";

/** proximo: aún no ha llegado. pendiente: ya pasó y ninguna actualización lo cubre. cubierto: ya hay una actualización posterior. */
export type EstadoEvento = "proximo" | "pendiente" | "cubierto";

export interface EventoCalendario {
  evento: string;
  cuando: Date;
  estado: EstadoEvento;
}

export type ResultadoEventos =
  | { tipo: "ok"; eventos: EventoCalendario[] }
  | { tipo: "sin-eventos" }
  | { tipo: "no-disponible" };

const ZONA = "Europe/Madrid";
const DIA_MS = 24 * 60 * 60 * 1000;

/** Minutos que Madrid va por delante de UTC en un instante dado (60 en invierno, 120 en verano). */
function desfaseMadridMinutos(instante: number): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONA,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instante));
  const valor = (tipo: string): number => Number(partes.find((p) => p.type === tipo)?.value ?? "0");
  const comoUtc = Date.UTC(valor("year"), valor("month") - 1, valor("day"), valor("hour"), valor("minute"), valor("second"));
  return Math.round((comoUtc - Math.floor(instante / 1000) * 1000) / 60000);
}

/** Instante real de una fecha y hora escritas en hora de Madrid. */
export function fechaMadrid(anio: number, mes: number, dia: number, hora: number, minuto: number): Date {
  const comoUtc = Date.UTC(anio, mes - 1, dia, hora, minuto);
  const primero = comoUtc - desfaseMadridMinutos(comoUtc) * 60000;
  const segundo = comoUtc - desfaseMadridMinutos(primero) * 60000;
  return new Date(segundo);
}

/** "2026-12-13 20:25" (hora de Madrid) -> instante. Null si no tiene ese formato. */
export function parsearGenerado(generado: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(generado.trim());
  if (!m) return null;
  return fechaMadrid(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]));
}

/** Lunes (a las 12:00 UTC) de una semana ISO como "2026-W51". Null si el identificador no es válido. */
function lunesDeSemana(semanaId: string): number | null {
  const m = /^(\d{4})-W(\d{2})$/.exec(semanaId.trim());
  if (!m) return null;
  const anio = Number(m[1]);
  const semana = Number(m[2]);
  if (semana < 1 || semana > 53) return null;
  // El 4 de enero siempre cae en la semana 1.
  const cuatroEnero = Date.UTC(anio, 0, 4, 12);
  const diaSemana = (new Date(cuatroEnero).getUTCDay() + 6) % 7; // lunes = 0
  return cuatroEnero - diaSemana * DIA_MS + (semana - 1) * 7 * DIA_MS;
}

/**
 * La tabla escribe "17/12 14:15 CET" sin año. El año se elige para que la fecha caiga
 * lo más cerca posible de la semana del plan; así funciona también en el cambio de año
 * (la semana 2027-W01 empieza el 28/12/2026).
 */
function anioDeFecha(dia: number, mes: number, semanaId: string): number | null {
  const lunes = lunesDeSemana(semanaId);
  if (lunes === null) return null;
  const mitadSemana = lunes + 3 * DIA_MS;
  const anioIso = new Date(lunes).getUTCFullYear();
  let mejor: { anio: number; distancia: number } | null = null;
  for (const anio of [anioIso - 1, anioIso, anioIso + 1]) {
    const distancia = Math.abs(Date.UTC(anio, mes - 1, dia, 12) - mitadSemana);
    if (mejor === null || distancia < mejor.distancia) mejor = { anio, distancia };
  }
  return mejor?.anio ?? null;
}

function limpiar(celda: string): string {
  return celda.replace(/\*\*/g, "").trim();
}

/** Una fila de la tabla -> evento con su instante, o null si no se reconoce el formato dd/mm hh:mm [CET|CEST]. */
function parsearFila(fila: string[], semanaId: string): { evento: string; cuando: Date } | null {
  const m = /^(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})(?:\s*(CEST|CET))?$/i.exec(limpiar(fila[0] ?? ""));
  if (!m) return null;
  const [dia, mes, hora, minuto] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if (dia < 1 || dia > 31 || mes < 1 || mes > 12 || hora > 23 || minuto > 59) return null;
  const anio = anioDeFecha(dia, mes, semanaId);
  if (anio === null) return null;
  // Rechaza fechas que no existen (31/02) en lugar de dejar que se desplacen al mes siguiente.
  if (new Date(Date.UTC(anio, mes - 1, dia)).getUTCDate() !== dia) return null;
  const evento = limpiar(fila[1] ?? "");
  if (evento === "") return null;
  return { evento, cuando: fechaMadrid(anio, mes, dia, hora, minuto) };
}

function filasConEventos(tabla: Tabla, semanaId: string): { evento: string; cuando: Date }[] {
  return tabla.filas
    .map((fila) => parsearFila(fila, semanaId))
    .filter((e): e is { evento: string; cuando: Date } => e !== null)
    .sort((a, b) => a.cuando.getTime() - b.cuando.getTime());
}

/**
 * @param plan informe del plan semanal (de él sale el calendario)
 * @param generados líneas "Generado" del plan y de todas las actualizaciones de la semana
 * @param semanaId semana del plan, p. ej. "2026-W51"
 * @param ahora instante actual
 */
export function calcularEventos(
  plan: Informe | null,
  generados: string[],
  semanaId: string,
  ahora: Date,
): ResultadoEventos {
  const tabla = plan?.calendario ?? null;
  if (!tabla) return { tipo: "no-disponible" };
  if (tabla.filas.length === 0) return { tipo: "sin-eventos" };

  const eventos = filasConEventos(tabla, semanaId);
  if (eventos.length === 0) {
    const dicenSinEventos = tabla.filas.every((f) => /^\W*(sin\b|no hay\b|ning)/i.test(limpiar(f[0] ?? "")) || limpiar(f.join("")) === "");
    return dicenSinEventos ? { tipo: "sin-eventos" } : { tipo: "no-disponible" };
  }

  const instantesGenerados = generados
    .map(parsearGenerado)
    .filter((d): d is Date => d !== null)
    .map((d) => d.getTime());

  return {
    tipo: "ok",
    eventos: eventos.map(({ evento, cuando }) => {
      let estado: EstadoEvento;
      if (cuando.getTime() > ahora.getTime()) estado = "proximo";
      else if (instantesGenerados.some((g) => g >= cuando.getTime())) estado = "cubierto";
      else estado = "pendiente";
      return { evento, cuando, estado };
    }),
  };
}
