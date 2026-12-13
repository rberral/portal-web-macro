// Ayudantes para construir el DOM. Todo texto se inserta como texto (textContent),
// nunca como HTML, porque el contenido de los informes viene de fuera.

import { dividirNegritas } from "../services/formato.js";

type Hijo = Node | string | null | undefined;

export function el<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase: string | null,
  ...hijos: Hijo[]
): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  for (const hijo of hijos) {
    if (hijo === null || hijo === undefined) continue;
    nodo.append(typeof hijo === "string" ? document.createTextNode(hijo) : hijo);
  }
  return nodo;
}

/** Texto con **negritas** convertido en nodos, sin HTML. */
export function textoRico(texto: string): DocumentFragment {
  const fragmento = document.createDocumentFragment();
  for (const trozo of dividirNegritas(texto)) {
    fragmento.append(trozo.negrita ? el("strong", null, trozo.texto) : trozo.texto);
  }
  return fragmento;
}

/** Tabla con scroll horizontal en pantallas estrechas. */
export function tabla(cabeceras: string[], filas: (string | Node)[][]): HTMLElement {
  const cuerpo = filas.map((fila) =>
    el(
      "tr",
      null,
      ...fila.map((celda) => el("td", null, typeof celda === "string" ? textoRico(celda) : celda)),
    ),
  );
  const encabezado = el("tr", null, ...cabeceras.map((c) => el("th", null, c)));
  return el("div", "tabla", el("table", null, el("thead", null, encabezado), el("tbody", null, ...cuerpo)));
}
