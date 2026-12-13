// Página del análisis semanal EURUSD. Solo presenta: los datos llegan ya analizados.

import type { SemanaCargada } from "../controllers/eurusdController.js";
import type { Escenario, Informe, ItemInforme } from "../models/informe.js";
import { claseImpacto, formatearGenerado } from "../services/formato.js";
import { numeroActualizacion } from "../services/seleccionSemana.js";
import { el, tabla, textoRico } from "./dom.js";

function seccion(titulo: string, ...contenido: (Node | null)[]): HTMLElement {
  return el("section", "seccion", el("h2", null, titulo), ...contenido);
}

function lista(elementos: string[]): HTMLElement {
  return el("ul", "lista", ...elementos.map((e) => el("li", null, textoRico(e))));
}

/** Barra de estado: dirección, TP1, SL, alternativos y registro. */
function renderEstado(informe: Informe): HTMLElement {
  const estado = informe.estado;
  const chips = el("div", "chips");
  if (estado?.direccion && estado.probabilidad !== null) {
    chips.append(el("span", "chip chip-direccion chip-grande", `${estado.direccion} ${estado.probabilidad}%`));
  } else if (estado) {
    chips.append(el("span", "chip chip-grande", estado.texto));
  }
  if (estado?.tp1) chips.append(el("span", "chip", `TP1 ${estado.tp1}`));
  if (estado?.sl) chips.append(el("span", "chip", `SL ${estado.sl}`));
  if (estado && estado.alternativos.length > 0) {
    chips.append(el("span", "texto-suave", `Alternativos: ${estado.alternativos.join(" · ")}`));
  }

  const registro = el(
    "div",
    "registro",
    ...informe.registro.map((d) => {
      const dato = el("span", null, `${d.etiqueta} `, el("b", null, d.valor));
      if (d.detalle !== "") dato.title = d.detalle;
      return dato;
    }),
  );

  return el("div", "panel", chips, informe.registro.length > 0 ? registro : null);
}

function renderEscenario(e: Escenario): HTMLElement {
  const probabilidad = e.probabilidad ?? 0;
  const barra = el("div", "barra");
  const relleno = el("div", e.esPrincipal ? "barra-relleno barra-principal" : "barra-relleno");
  relleno.style.width = `${Math.min(100, Math.max(0, probabilidad))}%`;
  barra.append(relleno);

  const sinPrefijo = e.titulo.replace(/^Escenario\s+/i, "");
  const rotulo = e.esPrincipal ? "Principal" : sinPrefijo.charAt(0).toUpperCase() + sinPrefijo.slice(1);
  const tarjeta = el(
    "div",
    e.esPrincipal ? "escenario escenario-principal" : "escenario",
    el(
      "div",
      "escenario-cabecera",
      el("b", null, `${rotulo} · ${e.direccion}`),
      el("b", null, e.probabilidad === null ? "" : `${e.probabilidad}%`),
    ),
    barra,
    e.tendencia !== "" ? el("p", null, textoRico(e.tendencia)) : null,
  );

  if (e.campos.length > 0) {
    tarjeta.append(
      el(
        "dl",
        "campos",
        ...e.campos.flatMap((c) => [el("dt", null, c.campo), el("dd", null, textoRico(c.valor))]),
      ),
    );
  }
  if (e.invalidacion !== "") {
    tarjeta.append(el("p", "texto-suave", `Invalidación: ${e.invalidacion}`));
  }
  return tarjeta;
}

/** Todas las secciones del informe, en el orden del informe. */
function renderCuerpo(informe: Informe): HTMLElement {
  const cuerpo = el("div", "cuerpo");

  if (informe.resumen.length > 0) {
    cuerpo.append(
      seccion("Resumen", tabla(["Campo", "Valor"], informe.resumen.map((f) => [f.campo, f.valor]))),
    );
  }
  if (informe.contexto.length > 0) {
    cuerpo.append(
      seccion(
        "Contexto mensual / semanal / diario",
        el(
          "div",
          "rejilla-3",
          ...informe.contexto.map((c) =>
            el(
              "div",
              "tarjeta-simple",
              el("b", null, c.sesgo !== "" ? `${c.nombre} · ${c.sesgo}` : c.nombre),
              el("span", null, textoRico(c.texto)),
            ),
          ),
        ),
      ),
    );
  }
  if (informe.escenarios.length > 0) {
    cuerpo.append(seccion("Escenarios", el("div", "rejilla-3", ...informe.escenarios.map(renderEscenario))));
  }
  if (informe.factores.length > 0) {
    cuerpo.append(
      seccion(
        "Factores",
        tabla(
          ["Factor", "Lectura actual", "Impacto EURUSD"],
          informe.factores.map((f) => [
            f.factor,
            f.lectura,
            el("span", `impacto impacto-${claseImpacto(f.impacto)}`, f.impacto),
          ]),
        ),
      ),
    );
  }
  if (informe.calendario) {
    cuerpo.append(
      seccion(
        "Calendario crítico de la semana",
        tabla(informe.calendario.cabeceras, informe.calendario.filas),
        ...informe.notasCalendario.map((n) => el("p", "texto-suave", textoRico(n))),
      ),
    );
  }

  const extras = el("div", "rejilla-2");
  if (informe.contextoAdicional.length > 0) {
    extras.append(el("div", "panel", el("h2", null, "Contexto adicional"), lista(informe.contextoAdicional)));
  }
  if (informe.avisos.length > 0) {
    extras.append(el("div", "panel panel-aviso", el("h2", null, "Avisos de riesgo"), lista(informe.avisos)));
  }
  if (extras.childElementCount > 0) cuerpo.append(extras);

  return cuerpo;
}

/** Plan B: el informe no se reconoce, se enseña tal cual. */
function renderTextoCompleto(informe: Informe): HTMLElement {
  return el(
    "div",
    "panel",
    el("p", "texto-suave", "No se reconoció el formato del informe; se muestra el texto original."),
    el("pre", "texto-plano", informe.textoOriginal),
  );
}

function renderInforme(informe: Informe): HTMLElement {
  return informe.completo ? renderCuerpo(informe) : renderTextoCompleto(informe);
}

function renderActualizacion(item: ItemInforme, posicion: number): HTMLElement {
  // El número sale del nombre (ACT2); si no lo lleva, se usa la posición.
  const numero = numeroActualizacion(item.fichero) ?? posicion;
  const { informe } = item;
  const estado = informe.estado;
  const resumen = el(
    "summary",
    "actualizacion-resumen",
    el("b", null, `Actualización ${numero} · ${formatearGenerado(informe.generado || item.fichero)}`),
    estado?.direccion && estado.probabilidad !== null
      ? el("span", "chip chip-direccion", `${estado.direccion} ${estado.probabilidad}%`)
      : null,
    estado?.tp1 || estado?.sl
      ? el("span", "texto-suave", [estado.tp1 ? `TP1 ${estado.tp1}` : "", estado.sl ? `SL ${estado.sl}` : ""].filter(Boolean).join(" · "))
      : null,
  );
  return el("details", "actualizacion", resumen, renderEstado(informe), renderInforme(informe));
}

function renderActualizaciones(raiz: HTMLElement, actualizaciones: ItemInforme[]): void {
  if (actualizaciones.length === 0) return;
  const bloque = seccion(
    "Actualizaciones",
    el("p", "texto-suave", "La más reciente primero. Cada una se abre para leer el informe completo."),
    ...actualizaciones.map((item, indice) => renderActualizacion(item, actualizaciones.length - indice)),
  );
  bloque.id = "actualizaciones";
  raiz.append(bloque);
}

export function renderEurusd(raiz: HTMLElement, semana: SemanaCargada | null | "error"): void {
  const volver = el("a", "volver", "← Volver al portal");
  volver.href = "#/";
  const titulo = el("h1", "titulo", "Análisis semanal EURUSD");
  titulo.tabIndex = -1;

  raiz.replaceChildren(volver, titulo);

  if (semana === "error") {
    raiz.append(el("p", "panel", "No se pudieron cargar los informes. Inténtalo de nuevo más tarde."));
    return;
  }
  if (!semana || (!semana.plan && semana.actualizaciones.length === 0)) {
    raiz.append(el("p", "panel", "Todavía no hay ningún informe publicado esta semana."));
    return;
  }

  const { plan, actualizaciones, errores } = semana;
  if (!plan) {
    raiz.append(el("p", "panel panel-aviso", "Todavía no se ha publicado el plan de esta semana; solo hay actualizaciones."));
    renderActualizaciones(raiz, actualizaciones);
    return;
  }
  const informe = plan.informe;

  raiz.append(
    el(
      "p",
      "subtitulo",
      [informe.titulo, informe.id ? `ID ${informe.id}` : "", informe.generado ? `Generado ${informe.generado}` : ""]
        .filter((x) => x !== "")
        .join(" · "),
    ),
  );
  if (informe.completo) raiz.append(renderEstado(informe));

  if (errores.length > 0) {
    raiz.append(el("p", "panel panel-aviso", `No se pudieron leer: ${errores.join(", ")}`));
  }

  if (actualizaciones.length > 0) {
    const ultimaItem = actualizaciones[0];
    const ultima = ultimaItem?.informe;
    const n = actualizaciones.length;
    const aviso = el(
      "div",
      "aviso-actualizaciones",
      el(
        "span",
        null,
        el("b", null, `${n} ${n === 1 ? "actualización" : "actualizaciones"}`),
        ` esta semana · última: ${formatearGenerado(ultima?.generado || ultimaItem?.fichero || "")}${ultima?.estado?.direccion ? ` · Estado: ${ultima.estado.direccion} ${ultima.estado.probabilidad ?? ""}%` : ""}`,
      ),
    );
    const enlace = el("a", null, "Ver actualizaciones ↓");
    enlace.href = "#actualizaciones";
    enlace.addEventListener("click", (evento) => {
      // El enrutador usa el hash: el salto a la sección se hace a mano para no cambiar de pantalla.
      evento.preventDefault();
      document.getElementById("actualizaciones")?.scrollIntoView({ behavior: "smooth" });
    });
    aviso.append(enlace);
    raiz.append(aviso);
  }

  raiz.append(renderInforme(informe));

  renderActualizaciones(raiz, actualizaciones);

  titulo.focus();
}
