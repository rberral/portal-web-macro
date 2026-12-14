// Configuración centralizada del portal. No contiene secretos.
// Para activar una tarjeta nueva: cambia su "destino" y pon estado "activo".

import type { TarjetaApp } from "../src/models/fuente.js";

export const config = {
  titulo: "Portal de mercado",
  subtitulo: "Todos tus análisis y herramientas en un solo sitio.",

  tarjetas: [
    {
      id: "eurusd",
      nombre: "Análisis semanal EURUSD",
      descripcion: "Plan semanal del agente y sus actualizaciones durante la semana.",
      tipo: "interna",
      destino: "#/eurusd",
      estado: "activo",
      textoEnlace: "Ver el plan de la semana →",
      nota:
        "Funcionamiento: cada domingo a las 18:00 (hora de Madrid) el agente genera el plan de la semana siguiente y lo publica aquí de forma automática. " +
        "Las actualizaciones no son automáticas: se lanzan a mano tras los eventos que aparecen como «Pendiente de actualizar».",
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
      nombre: "Análisis semanal BTC",
      descripcion:
        "Este proyecto aún no está creado. Cuando tenga dirección, se activará esta tarjeta.",
      tipo: "externa",
      destino: "",
      estado: "proximamente",
      textoEnlace: "",
    },
  ] satisfies TarjetaApp[],

  informes: {
    // Rutas relativas a la raíz del sitio publicado.
    carpetaBase: "informes/eurusd",
    indice: "informes/index.json",
    // Clave del índice que corresponde a esta serie de informes.
    claveIndice: "eurusd",
  },
};
