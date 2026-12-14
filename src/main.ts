// Punto de entrada: enrutado simple por hash (#/ y #/<serie>) y carga de datos.

import { config } from "../config/config.js";
import { crearRepositorioInformes } from "./adapters/repositorioInformes.js";
import { cargarSemanaActual } from "./controllers/informesController.js";
import type { SerieInformes } from "./models/fuente.js";
import { renderInformeSemanal } from "./views/informeSemanalView.js";
import { renderInicio } from "./views/inicioView.js";

const raiz = document.getElementById("app");
const series: Record<string, SerieInformes> = config.series;

function cargarSerie(clave: string) {
  const serie = series[clave];
  return serie ? cargarSemanaActual(crearRepositorioInformes(serie)) : Promise.resolve(null);
}

async function mostrarRuta(): Promise<void> {
  if (!raiz) return;
  const clave = window.location.hash.replace(/^#\//, "");
  const serie = series[clave];

  if (serie) {
    document.title = `${serie.titulo} · ${config.titulo}`;
    raiz.replaceChildren();
    try {
      renderInformeSemanal(raiz, serie.titulo, await cargarSerie(clave));
    } catch {
      renderInformeSemanal(raiz, serie.titulo, "error");
    }
    return;
  }

  document.title = config.titulo;
  const resumenes = Object.fromEntries(Object.keys(series).map((k) => [k, cargarSerie(k)]));
  renderInicio(raiz, config.titulo, config.subtitulo, config.tarjetas, resumenes);
}

window.addEventListener("hashchange", () => void mostrarRuta());
void mostrarRuta();
