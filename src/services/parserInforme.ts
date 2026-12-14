// Lee el Markdown del informe semanal del agente y lo convierte en datos.
// Es tolerante: lo que no reconoce se omite, y si faltan las secciones esenciales
// el resultado queda con `completo = false` para que la vista muestre el texto tal cual.

import type {
  Contexto,
  DatoRegistro,
  Escenario,
  Estado,
  Factor,
  Fila,
  Informe,
  Parrafo,
  Tabla,
} from "../models/informe.js";

interface Seccion {
  titulo: string;
  lineas: string[];
}

const SEPARADOR_TITULO = /\s[—–-]\s/;

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function dividirSecciones(lineas: string[]): { cabecera: string[]; secciones: Seccion[] } {
  const cabecera: string[] = [];
  const secciones: Seccion[] = [];
  let actual: Seccion | null = null;

  for (const linea of lineas) {
    const titulo = /^##\s+(.+?)\s*$/.exec(linea);
    if (titulo?.[1]) {
      actual = { titulo: titulo[1], lineas: [] };
      secciones.push(actual);
    } else if (actual) {
      actual.lineas.push(linea);
    } else {
      cabecera.push(linea);
    }
  }
  return { cabecera, secciones };
}

function parsearTabla(lineas: string[]): Tabla | null {
  const filas = lineas
    .map((l) => l.trim())
    .filter((l) => l.startsWith("|"))
    .map((l) =>
      l
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((celda) => celda.trim()),
    )
    .filter((celdas) => !celdas.every((c) => /^:?-{3,}:?$/.test(c)));

  const [cabeceras, ...resto] = filas;
  if (!cabeceras) return null;
  return { cabeceras, filas: resto };
}

function lineasFueraDeTabla(lineas: string[]): string[] {
  return lineas.map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("|"));
}

/** Texto libre: cada línea no vacía y fuera de tablas, marcando las viñetas. */
function parsearBloque(lineas: string[]): Parrafo[] {
  return lineas
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("|"))
    .map((l) =>
      /^[-*]\s/.test(l) ? { texto: l.slice(2).trim(), lista: true } : { texto: l, lista: false },
    );
}

function parsearLista(lineas: string[]): string[] {
  return lineas
    .map((l) => l.trim())
    .filter((l) => l.startsWith("- "))
    .map((l) => l.slice(2).trim());
}

/**
 * Divide "Clave: valor" en el primer ": " (dos puntos y espacio), no en el primer ":".
 * Así "R:R: 1.9" da la clave "R:R" y el valor "1.9".
 */
function dividirClaveValor(texto: string): [string, string] {
  const indice = texto.indexOf(": ");
  if (indice === -1) return [texto.replace(/:\s*$/, "").trim(), ""];
  return [texto.slice(0, indice).trim(), texto.slice(indice + 2).trim()];
}

function parsearEstado(texto: string): Estado {
  const partes = texto.split("|").map((p) => p.trim());
  const principal = /^(\S+)\s+(\d+)\s*%/.exec(partes[0] ?? "");
  const buscar = (prefijo: string): string | null => {
    const parte = partes.find((p) => p.toUpperCase().startsWith(prefijo));
    return parte ? parte.slice(prefijo.length).trim() : null;
  };
  const alt = buscar("ALT:");
  return {
    texto,
    direccion: principal?.[1] ?? null,
    probabilidad: principal?.[2] ? Number(principal[2]) : null,
    tp1: buscar("TP1"),
    sl: buscar("SL"),
    alternativos: alt
      ? alt
          .split(",")
          .map((a) => a.trim())
          .filter((a) => a !== "")
      : [],
  };
}

function parsearRegistro(texto: string): DatoRegistro[] {
  return texto
    .split("|")
    .map((p) => p.trim())
    .filter((p) => p.includes("="))
    .map((p) => {
      const indice = p.indexOf("=");
      const etiqueta = p.slice(0, indice).trim();
      const resto = p.slice(indice + 1).trim();
      // "n/d (sin CIERRE previo...)": el valor corto y la explicación aparte.
      const detalle = /^(.*?)\s*\((.*)\)\s*$/.exec(resto);
      return detalle
        ? { etiqueta, valor: detalle[1] ?? "", detalle: detalle[2] ?? "" }
        : { etiqueta, valor: resto, detalle: "" };
    });
}

function parsearContexto(lineas: string[]): Contexto[] {
  return parsearLista(lineas).map((elemento) => {
    const [nombre, texto] = dividirClaveValor(elemento);
    // El agente empieza cada línea por el sesgo, una sola palabra: "bajista. Nov cerró...", "bajista, 7 cierres..." o "bajista; vela..."
    const sesgo = /^(\p{L}+)\s*[.,;:]\s*(.*)$/u.exec(texto);
    return sesgo
      ? { nombre, sesgo: sesgo[1] ?? "", texto: sesgo[2] ?? "" }
      : { nombre, sesgo: "", texto };
  });
}

function parsearEscenario(titulo: string, lineas: string[]): Escenario {
  const partes = titulo.split(SEPARADOR_TITULO).map((p) => p.trim());
  const probabilidad = /(\d+)\s*%/.exec(partes[2] ?? titulo);
  const campos: Fila[] = [];
  const parrafos: string[] = [];
  let invalidacion = "";

  for (const bruta of lineas) {
    const linea = bruta.trim();
    if (linea === "") continue;

    if (!linea.startsWith("- ")) {
      parrafos.push(linea);
      continue;
    }
    const contenido = linea.slice(2).trim();
    if (normalizar(contenido).startsWith("invalidacion")) {
      invalidacion = dividirClaveValor(contenido)[1];
      continue;
    }
    for (const trozo of contenido.split(" | ")) {
      const [campo, valor] = dividirClaveValor(trozo);
      if (campo !== "" && valor !== "") campos.push({ campo, valor });
    }
  }

  const sinPrefijo = parrafos
    .join(" ")
    .replace(/^Tendencia de la semana:\s*/i, "")
    .trim();
  const tendencia = sinPrefijo.charAt(0).toUpperCase() + sinPrefijo.slice(1);

  return {
    esPrincipal: normalizar(titulo).startsWith("escenario principal"),
    titulo: partes[0] ?? titulo,
    direccion: partes[1] ?? "",
    probabilidad: probabilidad?.[1] ? Number(probabilidad[1]) : null,
    tendencia,
    campos,
    invalidacion,
  };
}

// Cada escenario de una actualización empieza en una línea tipo
// "### Escenario principal — Short — 45%" (o en negrita, o sin marcas).
const TITULO_ESCENARIO = /^(?:#{3,4}\s+|\*\*)?(Escenario\b[^*\n]*?\d+\s*%)\*{0,2}\s*$/i;

function parsearEscenariosActualizados(lineas: string[]): { escenarios: Escenario[]; texto: Parrafo[] } {
  const grupos: { titulo: string; lineas: string[] }[] = [];
  const sueltas: string[] = [];

  for (const linea of lineas) {
    const titulo = TITULO_ESCENARIO.exec(linea.trim());
    if (titulo?.[1]) {
      grupos.push({ titulo: titulo[1].trim(), lineas: [] });
    } else {
      const ultimo = grupos[grupos.length - 1];
      (ultimo ? ultimo.lineas : sueltas).push(linea);
    }
  }
  return {
    escenarios: grupos.map((g) => parsearEscenario(g.titulo, g.lineas)),
    texto: parsearBloque(sueltas),
  };
}

function parsearFactores(lineas: string[]): Factor[] {
  const tabla = parsearTabla(lineas);
  if (!tabla) return [];
  return tabla.filas
    .filter((f) => f.length >= 3)
    .map((f) => ({ factor: f[0] ?? "", lectura: f[1] ?? "", impacto: f[2] ?? "" }));
}

/** Busca una línea de cabecera por su prefijo ("ESTADO:") y devuelve el resto. */
function lineaDe(cabecera: string[], prefijo: string): string {
  const linea = cabecera.find((l) => l.trim().toUpperCase().startsWith(prefijo));
  return linea ? linea.trim().slice(prefijo.length).trim() : "";
}

export function parsearInforme(textoCrudo: string): Informe {
  const texto = textoCrudo.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const { cabecera, secciones } = dividirSecciones(texto.split("\n"));

  const titulo = /^#\s+(.+)$/m.exec(cabecera.join("\n"))?.[1]?.trim() ?? "";
  const idYGenerado = /^ID:\s*(.+?)\s*\|\s*Generado:\s*(.+?)\s*$/im.exec(cabecera.join("\n"));
  const id = idYGenerado?.[1] ?? "";
  const textoEstado = lineaDe(cabecera, "ESTADO:");

  const informe: Informe = {
    tipo: normalizar(titulo).startsWith("actualizacion") || /-ACT\d+/i.test(id) ? "actualizacion" : "plan",
    titulo,
    id,
    semanaId: /^(\d{4}-W\d{2})/.exec(id)?.[1] ?? "",
    generado: idYGenerado?.[2] ?? "",
    estado: textoEstado ? parsearEstado(textoEstado) : null,
    registro: parsearRegistro(lineaDe(cabecera, "REGISTRO:")),
    resumen: [],
    contexto: [],
    escenarios: [],
    factores: [],
    etiquetaImpacto: "Impacto",
    contextoAdicional: [],
    calendario: null,
    notasCalendario: [],
    avisos: [],
    queHaPasado: [],
    vigencia: null,
    comparativa: null,
    textoEscenarios: [],
    contextoCambios: [],
    proximoEvento: [],
    textoOriginal: texto,
    completo: false,
  };

  for (const { titulo: tituloSeccion, lineas } of secciones) {
    const clave = normalizar(tituloSeccion);
    if (clave.startsWith("que ha pasado")) {
      informe.queHaPasado = parsearBloque(lineas);
    } else if (clave.startsWith("estado")) {
      // "## Estado: Sigue vigente" -> el valor va en el propio título.
      informe.vigencia = { valor: dividirClaveValor(tituloSeccion)[1], motivo: parsearBloque(lineas) };
    } else if (clave.startsWith("comparativa")) {
      informe.comparativa = parsearTabla(lineas);
    } else if (clave.startsWith("escenarios actualizados")) {
      const { escenarios, texto: suelto } = parsearEscenariosActualizados(lineas);
      informe.escenarios.push(...escenarios);
      informe.textoEscenarios = suelto;
    } else if (clave.startsWith("proximo evento")) {
      informe.proximoEvento = parsearBloque(lineas);
    } else if (clave.startsWith("resumen")) {
      informe.resumen = (parsearTabla(lineas)?.filas ?? [])
        .filter((f) => f.length >= 2)
        .map((f) => ({ campo: f[0] ?? "", valor: f[1] ?? "" }));
    } else if (clave.startsWith("contexto adicional")) {
      informe.contextoAdicional = parsearLista(lineas);
    } else if (clave.startsWith("contexto m")) {
      informe.contexto = parsearContexto(lineas);
    } else if (clave.startsWith("contexto")) {
      // "Contexto (solo cambios relevantes)", propio de las actualizaciones.
      informe.contextoCambios = parsearBloque(lineas);
    } else if (clave.startsWith("escenario")) {
      informe.escenarios.push(parsearEscenario(tituloSeccion, lineas));
    } else if (clave.startsWith("factores")) {
      informe.factores = parsearFactores(lineas);
      informe.etiquetaImpacto = parsearTabla(lineas)?.cabeceras[2] ?? "Impacto";
    } else if (clave.startsWith("calendario")) {
      informe.calendario = parsearTabla(lineas);
      informe.notasCalendario = lineasFueraDeTabla(lineas);
    } else if (clave.startsWith("avisos")) {
      informe.avisos = parsearLista(lineas);
    }
  }

  informe.completo =
    informe.tipo === "actualizacion"
      ? id !== "" && (informe.queHaPasado.length > 0 || informe.vigencia !== null)
      : id !== "" && informe.resumen.length > 0 && informe.escenarios.length > 0;
  return informe;
}
