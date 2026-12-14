// Utilidades de formato y seguridad para textos que vienen de fuera.

/** "2026-12-13 20:25" -> "13/12 20:25". Si no tiene ese formato, se devuelve igual. */
export function formatearGenerado(generado: string): string {
  const coincide = /^\d{4}-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/.exec(generado);
  if (!coincide) return generado;
  return `${coincide[2]}/${coincide[1]} ${coincide[3]}`;
}

/** Solo se enlazan URLs http o https; cualquier otra cosa (javascript:, data:...) se descarta. */
export function esUrlSegura(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/** Parte un texto en trozos normales y trozos en **negrita**, sin generar HTML. */
export function dividirNegritas(texto: string): { texto: string; negrita: boolean }[] {
  return texto
    .split(/(\*\*[^*]+\*\*)/)
    .filter((trozo) => trozo !== "")
    .map((trozo) =>
      trozo.startsWith("**") && trozo.endsWith("**") && trozo.length > 4
        ? { texto: trozo.slice(2, -2), negrita: true }
        : { texto: trozo, negrita: false },
    );
}

/** Clase visual de una dirección de operativa: Long en verde, Short en rojo, el resto neutro. */
export function claseDireccion(direccion: string | null): "long" | "short" | "neutra" {
  const d = (direccion ?? "").trim().toLowerCase();
  if (d.startsWith("long")) return "long";
  if (d.startsWith("short")) return "short";
  return "neutra";
}

/** Clase visual del impacto sobre EURUSD según su flecha inicial. */
export function claseImpacto(impacto: string): "sube" | "baja" | "neutro" {
  const inicio = impacto.trim().charAt(0);
  if (inicio === "↑") return "sube";
  if (inicio === "↓") return "baja";
  return "neutro";
}

/** Instante -> "jue 17/12 14:15" en hora de Madrid. */
export function formatearEvento(cuando: Date): string {
  const partes = new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    hourCycle: "h23",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(cuando);
  const valor = (tipo: string): string => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${valor("weekday").replace(".", "")} ${valor("day")}/${valor("month")} ${valor("hour")}:${valor("minute")}`;
}

/** Recorta un texto largo con puntos suspensivos. */
export function acortar(texto: string, maximo: number): string {
  return texto.length <= maximo ? texto : `${texto.slice(0, maximo - 1).trimEnd()}…`;
}
