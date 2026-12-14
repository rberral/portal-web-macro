// Página de un análisis semanal (EURUSD, BTC...). Solo presenta: los datos llegan ya analizados.

import type { SemanaCargada } from "../controllers/informesController.js";
import type { Escenario, Informe, ItemInforme, Parrafo } from "../models/informe.js";
import { claseDireccion, claseImpacto, formatearGenerado } from "../services/formato.js";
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
    chips.append(el("span", `chip chip-${claseDireccion(estado.direccion)} chip-grande`, `${estado.direccion} ${estado.probabilidad}%`));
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

const COLUMNAS_EVENTO = ["Evento", "Actual", "Previsión", "Anterior", "Lectura EURUSD"];

/** Una línea "Evento | Actual | Previsión | Anterior | Lectura" se muestra como fila de tabla. */
function separarEvento(parrafo: Parrafo): string[] | null {
  if (parrafo.lista) return null;
  const celdas = parrafo.texto.split(" | ").map((c) => c.trim());
  return celdas.length === COLUMNAS_EVENTO.length ? celdas : null;
}

/** Texto libre: párrafos, viñetas agrupadas en lista y eventos agrupados en una tabla. */
function bloqueTexto(parrafos: Parrafo[]): HTMLElement {
  const bloque = el("div", "bloque-texto");
  let lista: HTMLElement | null = null;
  const eventos = parrafos.map(separarEvento);
  let filasEvento: string[][] = [];

  const cerrarTabla = (): void => {
    if (filasEvento.length === 0) return;
    bloque.append(tabla(COLUMNAS_EVENTO, filasEvento));
    filasEvento = [];
  };

  for (const [indice, p] of parrafos.entries()) {
    const evento = eventos[indice];
    if (evento) {
      lista = null;
      filasEvento.push(evento);
      continue;
    }
    cerrarTabla();
    if (p.lista) {
      lista ??= bloque.appendChild(el("ul", "lista"));
      lista.append(el("li", null, textoRico(p.texto)));
    } else {
      lista = null;
      bloque.append(el("p", null, textoRico(p.texto)));
    }
  }
  cerrarTabla();
  return bloque;
}

/** Etiqueta de una actualización: "Sigue vigente" en verde, "Cambia" en ámbar. */
function chipVigencia(valor: string): HTMLElement {
  const cambia = /cambia/i.test(valor) && !/sigue/i.test(valor);
  return el("span", cambia ? "chip chip-cambia" : "chip chip-vigente", valor);
}

function renderEscenario(e: Escenario): HTMLElement {
  const probabilidad = e.probabilidad ?? 0;
  const barra = el("div", "barra");
  const dir = claseDireccion(e.direccion);
  const relleno = el("div", `barra-relleno barra-${dir}`);
  relleno.style.width = `${Math.min(100, Math.max(0, probabilidad))}%`;
  barra.append(relleno);

  const sinPrefijo = e.titulo.replace(/^Escenario\s+/i, "");
  const rotulo = e.esPrincipal ? "Principal" : sinPrefijo.charAt(0).toUpperCase() + sinPrefijo.slice(1);
  const tarjeta = el(
    "div",
    e.esPrincipal ? `escenario escenario-principal escenario-${dir}` : "escenario",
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
          ["Factor", "Lectura actual", informe.etiquetaImpacto],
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

/** Secciones de una actualización (plantilla "Actualización"), en el orden de la plantilla. */
function renderCuerpoActualizacion(informe: Informe): HTMLElement {
  const cuerpo = el("div", "cuerpo");

  if (informe.queHaPasado.length > 0) {
    cuerpo.append(seccion("Qué ha pasado", bloqueTexto(informe.queHaPasado)));
  }
  if (informe.vigencia) {
    cuerpo.append(
      seccion(
        "Estado del plan",
        el("div", "chips", chipVigencia(informe.vigencia.valor)),
        bloqueTexto(informe.vigencia.motivo),
      ),
    );
  }
  if (informe.comparativa) {
    cuerpo.append(seccion("Comparativa", tabla(informe.comparativa.cabeceras, informe.comparativa.filas)));
  }
  if (informe.escenarios.length > 0 || informe.textoEscenarios.length > 0) {
    cuerpo.append(
      seccion(
        "Escenarios actualizados",
        informe.textoEscenarios.length > 0 ? bloqueTexto(informe.textoEscenarios) : null,
        informe.escenarios.length > 0 ? el("div", "rejilla-3", ...informe.escenarios.map(renderEscenario)) : null,
      ),
    );
  }
  if (informe.contextoCambios.length > 0) {
    cuerpo.append(seccion("Contexto (cambios relevantes)", bloqueTexto(informe.contextoCambios)));
  }
  if (informe.proximoEvento.length > 0) {
    cuerpo.append(seccion("Próximo evento de impacto", bloqueTexto(informe.proximoEvento)));
  }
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
  if (!informe.completo) return renderTextoCompleto(informe);
  return informe.tipo === "actualizacion" ? renderCuerpoActualizacion(informe) : renderCuerpo(informe);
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
      ? el("span", `chip chip-${claseDireccion(estado.direccion)}`, `${estado.direccion} ${estado.probabilidad}%`)
      : null,
    informe.vigencia ? chipVigencia(informe.vigencia.valor) : null,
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

export function renderInformeSemanal(
  raiz: HTMLElement,
  tituloPagina: string,
  semana: SemanaCargada | null | "error",
): void {
  const volver = el("a", "volver", "← Volver al portal");
  volver.href = "#/";
  const titulo = el("h1", "titulo", tituloPagina);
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
        ` esta semana · última: ${formatearGenerado(ultima?.generado || ultimaItem?.fichero || "")}${ultima?.vigencia?.valor ? ` · ${ultima.vigencia.valor}` : ""}${ultima?.estado?.direccion ? ` · Estado: ${ultima.estado.direccion} ${ultima.estado.probabilidad ?? ""}%` : ""}`,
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
