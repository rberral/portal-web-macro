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

export interface Informe {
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
  contextoAdicional: string[];
  calendario: Tabla | null;
  notasCalendario: string[];
  avisos: string[];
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
