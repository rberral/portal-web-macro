import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parsearInforme } from "../src/services/parserInforme.js";

const ejemplo = readFileSync(new URL("./fixtures/plan-2026-W51.md", import.meta.url), "utf8");

test("lee la cabecera del informe real", () => {
  const i = parsearInforme(ejemplo);
  assert.equal(i.id, "2026-W51-PS");
  assert.equal(i.semanaId, "2026-W51");
  assert.equal(i.generado, "2026-12-13 20:25");
  assert.equal(i.estado?.direccion, "Short");
  assert.equal(i.estado?.probabilidad, 50);
  assert.equal(i.estado?.tp1, "1.0700");
  assert.equal(i.estado?.sl, "1.0930");
  assert.deepEqual(i.estado?.alternativos, ["Long 35%", "Neutral 15%"]);
  assert.equal(i.completo, true);
});

test("lee el registro separando el detalle entre paréntesis", () => {
  const i = parsearInforme(ejemplo);
  assert.equal(i.registro.length, 5);
  assert.deepEqual(i.registro[0], { etiqueta: "Cumplido", valor: "0", detalle: "" });
  const acierto = i.registro[4];
  assert.equal(acierto?.etiqueta, "Acierto principal");
  assert.equal(acierto?.valor, "n/d");
  assert.match(acierto?.detalle ?? "", /sin CIERRE previo/);
});

test("lee resumen, contexto y escenarios", () => {
  const i = parsearInforme(ejemplo);
  assert.equal(i.resumen.length, 7);
  assert.deepEqual(i.resumen[3], { campo: "SL", valor: "1.0930" });
  assert.equal(i.contexto.length, 3);
  assert.equal(i.contexto[0]?.nombre, "Mensual");
  assert.equal(i.contexto[0]?.sesgo, "bajista");
  assert.equal(i.contexto[1]?.sesgo, "bajista");
  assert.match(i.contexto[1]?.texto ?? "", /^7 cierres semanales/);
  // El punto decimal de "1.0848" no debe cortar el sesgo.
  assert.equal(i.contexto[2]?.sesgo, "bajista");
  assert.match(i.contexto[2]?.texto ?? "", /^precio bajo EMA10 \(1.0848\)/);
  assert.equal(i.escenarios.length, 3);

  const [principal, alt1, alt2] = i.escenarios;
  assert.equal(principal?.esPrincipal, true);
  assert.equal(principal?.direccion, "Short");
  assert.equal(principal?.probabilidad, 50);
  assert.match(principal?.tendencia ?? "", /^La Fed endurece/);
  assert.equal(principal?.campos.find((c) => c.campo === "SL")?.valor.startsWith("1.0930"), true);
  assert.equal(principal?.campos.find((c) => c.campo === "R:R")?.valor, "1.9 (TP1) / 3.1 (TP2)");
  assert.equal(principal?.invalidacion, "cierre diario por encima de 1.0930.");
  assert.equal(alt1?.esPrincipal, false);
  assert.equal(alt1?.probabilidad, 35);
  assert.equal(alt2?.direccion, "Neutral");
  assert.equal(alt2?.campos.length, 0);
  assert.match(alt2?.tendencia ?? "", /^Rango 1.0750/);
});

test("lee factores, calendario, contexto adicional y avisos", () => {
  const i = parsearInforme(ejemplo);
  assert.equal(i.factores.length, 8);
  assert.equal(i.factores[0]?.factor, "Fed / BCE");
  assert.equal(i.factores[5]?.impacto, "=");
  assert.equal(i.calendario?.cabeceras.length, 6);
  assert.equal(i.calendario?.filas.length, 1);
  assert.equal(i.calendario?.filas[0]?.[1], "Decisión BCE (depo / refi) + rueda 14:45");
  assert.equal(i.notasCalendario.length, 2);
  assert.equal(i.contextoAdicional.length, 4);
  assert.equal(i.avisos.length, 4);
});

test("sin avisos de riesgo la sección queda vacía", () => {
  const sinAvisos = ejemplo.split("## Avisos de riesgo")[0] ?? "";
  assert.deepEqual(parsearInforme(sinAvisos).avisos, []);
});

test("acepta escenarios alternativos 2 y 3 y saltos de línea de Windows", () => {
  const conTres = ejemplo.replace(
    "## Factores",
    "## Escenario alternativo 3 — Long — 5%\nOtra idea.\n\n## Factores",
  ).replace(/\n/g, "\r\n");
  const i = parsearInforme(conTres);
  assert.equal(i.escenarios.length, 4);
  assert.equal(i.escenarios[3]?.probabilidad, 5);
  assert.equal(i.id, "2026-W51-PS");
});

test("un texto que no es un informe no falla y queda como no completo", () => {
  const i = parsearInforme("Esto no es un informe\nsolo texto");
  assert.equal(i.completo, false);
  assert.equal(i.textoOriginal, "Esto no es un informe\nsolo texto");
  assert.equal(i.escenarios.length, 0);
});

test("un fichero vacío no falla", () => {
  assert.equal(parsearInforme("").completo, false);
});

test("el ESTADO desconocido conserva el texto original", () => {
  const i = parsearInforme("# T\nID: 2026-W51-PS | Generado: 2026-12-13 20:25\nESTADO: sin datos");
  assert.equal(i.estado?.texto, "sin datos");
  assert.equal(i.estado?.direccion, null);
});

test("el HTML del informe se conserva como texto, no se interpreta", () => {
  const i = parsearInforme(ejemplo.replace("Short (venta en rebote)", "<img src=x onerror=alert(1)>"));
  assert.equal(i.resumen[0]?.valor, "<img src=x onerror=alert(1)>");
});

const sigueVigente = readFileSync(new URL("./fixtures/actualizacion-sigue-vigente.md", import.meta.url), "utf8");
const cambia = readFileSync(new URL("./fixtures/actualizacion-cambia.md", import.meta.url), "utf8");

test("reconoce una actualización que sigue vigente", () => {
  const i = parsearInforme(sigueVigente);
  assert.equal(i.tipo, "actualizacion");
  assert.equal(i.id, "2026-W51-ACT1");
  assert.equal(i.semanaId, "2026-W51");
  assert.equal(i.generado, "2026-12-13 22:15");
  assert.equal(i.estado?.direccion, "Short");
  assert.equal(i.registro.length, 5);
  assert.equal(i.completo, true);
  assert.equal(i.vigencia?.valor, "Sigue vigente");
  assert.equal(i.vigencia?.motivo.length, 1);
  // Párrafo + 3 viñetas
  assert.equal(i.queHaPasado.length, 4);
  assert.equal(i.queHaPasado[0]?.lista, false);
  assert.equal(i.queHaPasado[1]?.lista, true);
  assert.equal(i.contextoCambios.length, 2);
  assert.equal(i.proximoEvento[0]?.texto.startsWith("Jue 17/12"), true);
  assert.equal(i.comparativa, null);
  assert.equal(i.escenarios.length, 0);
});

test("reconoce una actualización que cambia: comparativa y escenarios", () => {
  const i = parsearInforme(cambia);
  assert.equal(i.tipo, "actualizacion");
  assert.equal(i.vigencia?.valor, "Cambia");
  assert.equal(i.comparativa?.cabeceras.join("|"), "Campo|Anterior|Actualizado");
  assert.equal(i.comparativa?.filas.length, 4);
  assert.equal(i.comparativa?.filas[2]?.[2], "40% / 45% / 15%");
  assert.equal(i.escenarios.length, 2);
  assert.equal(i.escenarios[0]?.esPrincipal, true);
  assert.equal(i.escenarios[0]?.probabilidad, 40);
  assert.equal(i.escenarios[0]?.campos.find((c) => c.campo === "R:R")?.valor, "1.6 / 2.5");
  assert.equal(i.escenarios[1]?.direccion, "Long");
  assert.equal(i.escenarios[1]?.probabilidad, 45);
  assert.equal(i.textoEscenarios.length, 0);
});

test("escenarios actualizados sin subtítulos se conservan como texto", () => {
  const i = parsearInforme(cambia.replace(/### Escenario.*\n/g, "").replace(/\n- Entrada.*\n- Invalidación.*\n/g, "\n"));
  assert.equal(i.escenarios.length, 0);
  assert.equal(i.textoEscenarios.length > 0, true);
});

test("el escenario también se reconoce en negrita o sin marcas", () => {
  const enNegrita = cambia.replace("### Escenario principal — Short — 40%", "**Escenario principal — Short — 40%**");
  assert.equal(parsearInforme(enNegrita).escenarios[0]?.probabilidad, 40);
  const sinMarcas = cambia.replace("### Escenario alternativo 1 — Long — 45%", "Escenario alternativo 1 — Long — 45%");
  assert.equal(parsearInforme(sinMarcas).escenarios[1]?.direccion, "Long");
});

test("un plan sigue siendo un plan y no tiene campos de actualización", () => {
  const i = parsearInforme(ejemplo);
  assert.equal(i.tipo, "plan");
  assert.equal(i.vigencia, null);
  assert.equal(i.queHaPasado.length, 0);
  assert.equal(i.contextoCambios.length, 0);
});

test("una actualización sin secciones reconocibles cae al plan B", () => {
  const i = parsearInforme("# Actualización — hoy\nID: 2026-W51-ACT3 | Generado: 2026-12-18 10:00\n\nTexto libre");
  assert.equal(i.tipo, "actualizacion");
  assert.equal(i.completo, false);
});
