// Contratos para leer informes. Quien los consume no sabe de dónde vienen.

/** Una semana del índice, p. ej. { id: "2026-W51", ficheros: ["2026-W51-PS.md"] }. */
export interface SemanaIndice {
  id: string;
  ficheros: string[];
}

export interface FuenteInformes {
  listarSemanas(): Promise<SemanaIndice[]>;
  leerFichero(fichero: string): Promise<string>;
}

/** Tarjeta del inicio. Se define en config/config.ts. */
export interface TarjetaApp {
  id: string;
  nombre: string;
  descripcion: string;
  /** "interna": ruta dentro del portal. "externa": otra web. */
  tipo: "interna" | "externa";
  /** Ruta (#/eurusd) o URL completa según el tipo. Vacío si aún no existe. */
  destino: string;
  estado: "activo" | "proximamente";
  textoEnlace: string;
  /** Texto de ayuda opcional que se muestra al pie de la tarjeta (p. ej. cómo se genera el informe). */
  nota?: string;
}
