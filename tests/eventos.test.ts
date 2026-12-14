import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Informe } from "../src/models/informe.js";
import { calcularEventos, fechaMadrid, parsearGenerado } from "../src/services/eventosPendientes.js";
import { acortar, formatearEvento } from "../src/services/formato.js";
import { parsearInforme } from "../src/services/parserInforme.js";

const planReal = parsearInforme(readFileSync(new URL("./fixtures/plan-2026-W51.md", import.meta.url), "utf8"));

/** Plan mínimo con la tabla de calendario indicada (null = sin tabla). */
function planConFilas(filas: string[][] | null): Informe {
  return {
    calendario: filas === null ? null : { cabeceras: ["Fecha / hora", "Evento"], filas },
  } as Informe;
}

const generadoPlan = planReal.generado;

test("plan real: antes del evento aparece como próximo (BCE 17/12 14:15 CET = 13:15 UTC)", () => {
  const r = calcularEventos(planReal, [generadoPlan], "2026-W51", fechaMadrid(2026, 12, 14, 12, 0));
  assert.equal(r.tipo, "ok");
  if (r.tipo !== "ok") return;
  assert.equal(r.eventos.length, 1);
  assert.equal(r.eventos[0]?.estado, "proximo");
  assert.equal(r.eventos[0]?.cuando.toISOString(), "2026-12-17T13:15:00.000Z");
  assert.match(r.eventos[0]?.evento ?? "", /Decisión BCE/);
});

test("pasada la hora y sin actualización posterior, queda pendiente de actualizar", () => {
  const r = calcularEventos(planReal, [generadoPlan], "2026-W51", fechaMadrid(2026, 12, 17, 14, 20));
  assert.equal(r.tipo === "ok" && r.eventos[0]?.estado, "pendiente");
});

test("una actualización generada después del evento lo cubre", () => {
  const r = calcularEventos(planReal, [generadoPlan, "2026-12-17 14:30"], "2026-W51", fechaMadrid(2026, 12, 17, 15, 0));
  assert.equal(r.tipo === "ok" && r.eventos[0]?.estado, "cubierto");
});

test("una actualización generada antes del evento no lo cubre", () => {
  const r = calcularEventos(planReal, [generadoPlan, "2026-12-17 13:00"], "2026-W51", fechaMadrid(2026, 12, 17, 15, 0));
  assert.equal(r.tipo === "ok" && r.eventos[0]?.estado, "pendiente");
});

test("las fechas de generación mal escritas se ignoran sin romper", () => {
  const r = calcularEventos(planReal, ["", "ayer", generadoPlan], "2026-W51", fechaMadrid(2026, 12, 17, 15, 0));
  assert.equal(r.tipo === "ok" && r.eventos[0]?.estado, "pendiente");
});

test("varios eventos salen ordenados por hora aunque la tabla no lo esté", () => {
  const plan = planConFilas([
    ["18/12 14:30 CET", "PIB"],
    ["16/12 14:30 CET", "IPC"],
  ]);
  const r = calcularEventos(plan, [], "2026-W51", fechaMadrid(2026, 12, 17, 9, 0));
  assert.equal(r.tipo, "ok");
  if (r.tipo !== "ok") return;
  assert.deepEqual(r.eventos.map((e) => [e.evento, e.estado]), [["IPC", "pendiente"], ["PIB", "proximo"]]);
});

test("cambio de año: en 2027-W01 el 31/12 es de 2026 y el 02/01 es de 2027", () => {
  const plan = planConFilas([
    ["31/12 10:00 CET", "Evento A"],
    ["02/01 10:00 CET", "Evento B"],
  ]);
  const r = calcularEventos(plan, [], "2027-W01", fechaMadrid(2026, 12, 29, 9, 0));
  assert.equal(r.tipo, "ok");
  if (r.tipo !== "ok") return;
  assert.deepEqual(r.eventos.map((e) => e.cuando.toISOString()), ["2026-12-31T09:00:00.000Z", "2027-01-02T09:00:00.000Z"]);
});

test("verano: CEST es UTC+2 y sin etiqueta se usa la hora de Madrid", () => {
  const plan = planConFilas([
    ["01/07 14:30 CEST", "IPC"],
    ["02/07 14:30", "NFP"],
  ]);
  const r = calcularEventos(plan, [], "2026-W27", fechaMadrid(2026, 6, 29, 9, 0));
  assert.equal(r.tipo, "ok");
  if (r.tipo !== "ok") return;
  assert.deepEqual(r.eventos.map((e) => e.cuando.toISOString()), ["2026-07-01T12:30:00.000Z", "2026-07-02T12:30:00.000Z"]);
});

test("una zona horaria distinta de CET/CEST no se interpreta", () => {
  const r = calcularEventos(planConFilas([["17/12 08:30 ET", "IPC"]]), [], "2026-W51", new Date());
  assert.equal(r.tipo, "no-disponible");
});

test("sin tabla o con filas ilegibles: calendario no disponible", () => {
  const ahora = new Date();
  assert.equal(calcularEventos(planConFilas(null), [], "2026-W51", ahora).tipo, "no-disponible");
  assert.equal(calcularEventos(null, [], "2026-W51", ahora).tipo, "no-disponible");
  assert.equal(calcularEventos(planConFilas([["jueves por la tarde", "BCE"]]), [], "2026-W51", ahora).tipo, "no-disponible");
  assert.equal(calcularEventos(planConFilas([["17/12 14:15 CET", "BCE"]]), [], "semana-rara", ahora).tipo, "no-disponible");
  assert.equal(calcularEventos(planConFilas([["31/02 14:15 CET", "BCE"]]), [], "2026-W51", ahora).tipo, "no-disponible");
});

test("tabla vacía o con una fila 'sin eventos': sin eventos esta semana", () => {
  const ahora = new Date();
  assert.equal(calcularEventos(planConFilas([]), [], "2026-W51", ahora).tipo, "sin-eventos");
  assert.equal(calcularEventos(planConFilas([["Sin eventos críticos esta semana", ""]]), [], "2026-W51", ahora).tipo, "sin-eventos");
});

test("parsearGenerado interpreta la hora como hora de Madrid", () => {
  assert.equal(parsearGenerado("2026-12-13 20:25")?.toISOString(), "2026-12-13T19:25:00.000Z");
  assert.equal(parsearGenerado("2026-07-13 20:25")?.toISOString(), "2026-07-13T18:25:00.000Z");
  assert.equal(parsearGenerado("no es una fecha"), null);
});

test("formatearEvento y acortar", () => {
  assert.equal(formatearEvento(new Date("2026-12-17T13:15:00Z")), "jue 17/12 14:15");
  assert.equal(acortar("corto", 10), "corto");
  const corto = acortar("Decisión BCE (depo / refi) + rueda 14:45 de la tarde", 20);
  assert.ok(corto.length <= 20 && corto.endsWith("…"));
});
