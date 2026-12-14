// Pantalla de inicio: las tarjetas de los proyectos. Solo presenta datos ya preparados.

import type { TarjetaApp } from "../models/fuente.js";
import type { SemanaCargada } from "../controllers/informesController.js";
import { claseDireccion, esUrlSegura, formatearGenerado } from "../services/formato.js";
import { el } from "./dom.js";

function resumenSemana(semana: SemanaCargada | null | "error"): HTMLElement {
  if (semana === "error") {
    return el("p", "card-nota", "No se pudo cargar el informe de esta semana.");
  }
  const informe = semana?.plan?.informe;
  if (!semana || !informe) {
    return el("p", "card-nota", "Aún no hay informe esta semana.");
  }
  const estado = informe.estado;
  const n = semana.actualizaciones.length;
  const actualizaciones = n === 0 ? "Sin actualizaciones esta semana" : `${n} ${n === 1 ? "actualización" : "actualizaciones"}`;

  return el(
    "div",
    "card-resumen",
    el(
      "div",
      "chips",
      estado?.direccion && estado.probabilidad !== null
        ? el("span", `chip chip-${claseDireccion(estado.direccion)}`, `${estado.direccion} ${estado.probabilidad}%`)
        : null,
      estado?.tp1 ? el("span", "chip", `TP1 ${estado.tp1}`) : null,
      estado?.sl ? el("span", "chip", `SL ${estado.sl}`) : null,
    ),
    el("p", "card-nota", `Generado ${formatearGenerado(informe.generado)} · ${actualizaciones}`),
  );
}

function tarjeta(t: TarjetaApp, cuerpoExtra: HTMLElement | null): HTMLElement {
  const activa = t.estado === "activo" && t.destino !== "";
  const cabecera = el(
    "div",
    "card-cabecera",
    el("h2", null, t.nombre),
    t.estado === "proximamente" ? el("span", "etiqueta", "Próximamente") : null,
  );
  const contenido = [
    cabecera,
    el("p", "card-descripcion", t.descripcion),
    cuerpoExtra,
    activa && !cuerpoExtra ? el("p", "card-enlace", t.textoEnlace) : null,
  ];

  if (!activa) return el("div", "card card-inactiva", ...contenido);

  const enlace = el("a", "card", ...contenido);
  if (t.tipo === "externa") {
    // Un destino externo que no sea http(s) se descarta: la tarjeta queda sin enlace.
    if (!esUrlSegura(t.destino)) return el("div", "card card-inactiva", ...contenido);
    enlace.rel = "noopener";
  }
  enlace.href = t.destino;
  return enlace;
}

/**
 * Pinta el inicio. El resumen de cada serie de informes llega más tarde (hay que leer el informe),
 * así que se muestra "Cargando…" y se rellena cuando la promesa termina.
 */
export function renderInicio(
  raiz: HTMLElement,
  titulo: string,
  subtitulo: string,
  tarjetas: TarjetaApp[],
  resumenes: Record<string, Promise<SemanaCargada | null>>,
): void {
  const rejilla = el("div", "rejilla");
  for (const t of tarjetas) {
    const promesa = t.serie ? resumenes[t.serie] : undefined;
    const marcador = promesa ? el("div", null, el("p", "card-nota", "Cargando el informe…")) : null;
    rejilla.append(tarjeta(t, marcador));
    promesa
      ?.then((semana) => marcador?.replaceChildren(resumenSemana(semana)))
      .catch(() => marcador?.replaceChildren(resumenSemana("error")));
  }

  raiz.replaceChildren(
    el("h1", "titulo", titulo),
    el("p", "subtitulo", subtitulo),
    rejilla,
  );
}
