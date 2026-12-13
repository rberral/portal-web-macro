// Punto de entrada: enrutado simple por hash (#/ y #/eurusd) y carga de datos.

import { config } from "../config/config.js";
import { repositorioInformes } from "./adapters/repositorioInformes.js";
import { cargarSemanaActual } from "./controllers/eurusdController.js";
import { renderEurusd } from "./views/eurusdView.js";
import { renderInicio } from "./views/inicioView.js";

const raiz = document.getElementById("app");

async function mostrarRuta(): Promise<void> {
  if (!raiz) return;
  const ruta = window.location.hash;

  if (ruta === "#/eurusd") {
    document.title = `Análisis semanal EURUSD · ${config.titulo}`;
    raiz.replaceChildren();
    try {
      renderEurusd(raiz, await cargarSemanaActual(repositorioInformes));
    } catch {
      renderEurusd(raiz, "error");
    }
    return;
  }

  document.title = config.titulo;
  renderInicio(
    raiz,
    config.titulo,
    config.subtitulo,
    config.tarjetas,
    cargarSemanaActual(repositorioInformes),
  );
}

window.addEventListener("hashchange", () => void mostrarRuta());
void mostrarRuta();
