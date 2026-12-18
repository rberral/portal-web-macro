// Configuración centralizada del portal. No contiene secretos.
// Para activar una tarjeta nueva: cambia su "destino" y pon estado "activo".

import type { SerieInformes, TarjetaApp } from "../src/models/fuente.js";

export const config = {
  titulo: "Portal de mercado",
  subtitulo: "Todos tus análisis y herramientas en un solo sitio.",

  tarjetas: [
    {
      id: "eurusd",
      serie: "eurusd",
      nombre: "Análisis semanal EURUSD",
      descripcion: "Plan semanal del agente y sus actualizaciones durante la semana.",
      tipo: "interna",
      destino: "#/eurusd",
      estado: "activo",
      textoEnlace: "Ver el plan de la semana →",
      nota:
        "Funcionamiento: el plan semanal es automático: cada domingo a las 18:00 (hora de Madrid) el agente genera el plan de la semana siguiente y lo publica aquí. " +
        "Las actualizaciones del plan son MANUALES: no se publican solas, hay que lanzarlas a mano tras los eventos que aparecen como «Pendiente de actualizar».",
    },
    {
      id: "semaforos",
      nombre: "Semáforos del mercado macro",
      descripcion:
        "12 semáforos para saber si el ciclo es normal, hay un bache o puede haber cambio de ciclo.",
      tipo: "externa",
      destino: "https://rberral.github.io/semaforos-macro/",
      estado: "activo",
      textoEnlace: "Abrir la web de semáforos →",
      nota:
        "Funcionamiento: los datos se actualizan solos de lunes a viernes, hacia las 22:30 UTC (23:30 en España en invierno, 00:30 en verano), tras el cierre de EE. UU. " +
        "Las cifras mensuales (ISM, empleo, OCDE) cambian una vez al mes. El valor de FactSet (semáforo 10) se introduce a mano.",
    },
    {
      id: "trading",
      nombre: "Análisis Trading",
      descripcion:
        "Importa tus operaciones, revisa estadísticas y errores, y exporta las entradas a TradingView.",
      tipo: "externa",
      destino: "https://rberral.github.io/analisis-trading/",
      estado: "activo",
      textoEnlace: "Abrir Análisis Trading →",
    },
    {
      id: "btc",
      serie: "btc",
      nombre: "Análisis semanal BTC",
      descripcion: "Plan semanal de BTC y sus actualizaciones durante la semana.",
      tipo: "interna",
      destino: "#/btc",
      estado: "activo",
      textoEnlace: "Ver el plan de la semana →",
    },
  ] satisfies TarjetaApp[],

  /** Series de informes semanales. La clave es la ruta del portal: "#/eurusd", "#/btc". */
  series: {
    eurusd: {
      titulo: "Análisis semanal EURUSD",
      carpetaBase: "informes/eurusd",
      claveIndice: "eurusd",
    },
    btc: {
      titulo: "Análisis semanal BTC",
      carpetaBase: "informes/btc",
      claveIndice: "btc",
    },
  } satisfies Record<string, SerieInformes>,

  // Índice generado al montar el sitio (lista las semanas y ficheros de cada serie).
  indiceInformes: "informes/index.json",
};
