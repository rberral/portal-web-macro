// Modelos de datos del informe semanal. Solo tipos: sin lógica.

/** Pareja campo/valor (tabla Resumen, campos de un escenario). */
export interface Fila {
  campo: string;
  valor: string;
}

/** Línea ESTADO de la cabecera. Si no se reconoce, solo se rellena `texto`. */
export interface Estado {
  texto: string;
  direccion: string | null;
  probabilidad: number | null;
  tp1: string | null;
  sl: string | null;
  alternativos: string[];
}

/** Un dato de la línea REGISTRO, p. ej. "Cumplido" = "0". */
export interface DatoRegistro {
  etiqueta: string;
  valor: string;
  detalle: string;
}

/** Contexto mensual / semanal / diario. */
export interface Contexto {
  nombre: string;
  sesgo: string;
  texto: string;
}

export interface Escenario {
  esPrincipal: boolean;
  titulo: string;
  direccion: string;
  probabilidad: number | null;
  tendencia: string;
  campos: Fila[];
  invalidacion: string;
}

export interface Factor {
  factor: string;
  lectura: string;
  impacto: string;
}

export interface Tabla {
  cabeceras: string[];
  filas: string[][];
}

/** Una línea de texto libre de un informe; `lista` indica si venía como viñeta ("- ..."). */
export interface Parrafo {
  texto: string;
  lista: boolean;
}

/** Sección "Estado: Sigue vigente / Cambia" de una actualización. */
export interface Vigencia {
  valor: string;
  motivo: Parrafo[];
}

export interface Informe {
  /** "plan" (Plan Semanal) o "actualizacion" (ACTn). */
  tipo: "plan" | "actualizacion";
  titulo: string;
  id: string;
  /** Semana a la que pertenece, p. ej. "2026-W51". Vacío si no se reconoce. */
  semanaId: string;
  /** Fecha y hora de generación tal y como las escribe el agente: "2026-12-13 20:25". */
  generado: string;
  estado: Estado | null;
  registro: DatoRegistro[];
  resumen: Fila[];
  contexto: Contexto[];
  escenarios: Escenario[];
  factores: Factor[];
  /** Título de la 3.ª columna de Factores: "Impacto EURUSD", "Impacto BTC"... */
  etiquetaImpacto: string;
  contextoAdicional: string[];
  calendario: Tabla | null;
  notasCalendario: string[];
  avisos: string[];
  // Campos propios de las actualizaciones (vacíos en un plan):
  queHaPasado: Parrafo[];
  vigencia: Vigencia | null;
  /** Tabla Anterior / Actualizado; solo aparece si el plan cambia. */
  comparativa: Tabla | null;
  /** Texto de "Escenarios actualizados" que no se pudo separar en escenarios. */
  textoEscenarios: Parrafo[];
  contextoCambios: Parrafo[];
  proximoEvento: Parrafo[];
  /** Texto original completo, para el plan B. */
  textoOriginal: string;
  /** true si se reconocieron las secciones esenciales. Si es false, la vista muestra el texto tal cual. */
  completo: boolean;
}

/** Un fichero de informe ya leído y analizado. */
export interface ItemInforme {
  fichero: string;
  informe: Informe;
}
