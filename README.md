# portal-web-macro

Web contenedora que reúne en un solo sitio los proyectos de mercado:

- **Análisis semanal EURUSD**: lee los informes `.md` del agente y los muestra en HTML (plan de la semana y actualizaciones).
- **Semáforos del mercado macro**, **Análisis Trading** y **Análisis semanal BTC**: tarjetas que enlazan a cada proyecto.

Es una web estática (TypeScript compilado con `tsc`, sin framework ni dependencias en producción), pensada para GitHub Pages. No hay login, base de datos ni secretos.

## Instalación y uso local

Requisitos: Node.js 22 o superior.

```bash
npm install
npm test        # tests
npm run dev     # compila, monta la carpeta site/ y sirve en http://localhost:5173
npm run build   # compila y monta site/ (lo que se publica)
```

## Cómo subir los informes del agente

1. El agente sube los ficheros `.md` a **una sola carpeta**: `informes/eurusd/`. No hacen falta carpetas por semana.
2. **El nombre del fichero debe empezar por el año y la semana**: `AAAA-Wss-...md` (por ejemplo `2026-W51-PS.md` o `2026-W51-U1.md`). De ahí se toma la semana. Si el nombre no la lleva, se usa la línea `ID:` del propio informe.
3. El portal muestra **solo la semana más reciente** (`2026-W52` es posterior a `2026-W51`; `2027-W01` a `2026-W52`).
4. Dentro de esa semana, el fichero **sin `ACT` en el nombre** es el **plan** (por ejemplo `2026-W51-PS.md`). Los que llevan `-ACTn` (`2026-W51-ACT1.md`, `2026-W51-ACT2.md`...) son las **actualizaciones**, ordenadas por ese número: la más alta primero. La hora de generación de cada informe se muestra, pero no decide el orden.
5. Al subir un fichero, el workflow de GitHub vuelve a publicar la web: lee la cabecera de cada informe y regenera el índice.
6. Los informes de semanas anteriores pueden quedarse en la carpeta (pesan KB) o borrarse cuando quieras.

Si el formato de un informe no se reconoce, el portal muestra su texto original en lugar de fallar. Un `.md` sin ninguna semana reconocible (ni en el nombre ni en la línea `ID`) se ignora.

## Configuración

Todo lo parametrizable está en `config/config.ts`: tarjetas (nombre, descripción, URL, estado) y rutas de los informes. Para activar una tarjeta nueva (por ejemplo BTC) cambia su `destino` y pon `estado: "activo"`.

## Despliegue en GitHub Pages

1. Sube el repositorio a GitHub (público).
2. En **Settings → Pages**, elige **Source: GitHub Actions**.
3. Cada `push` a `main` ejecuta `.github/workflows/desplegar.yml`: instala, pasa los tests, compila y publica `site/`.
4. En **Settings → Code security** activa el **escaneo de secretos** (secret scanning).
5. Recomendado: activar la verificación en dos pasos (2FA) en la cuenta de GitHub.

Esta web es pública: no subas datos privados al repositorio.

## Estructura

```
config/config.ts          configuración centralizada
src/models/               tipos
src/services/             parser de informes, selección de semana, formato y seguridad
src/adapters/             lectura de informes (única pieza que conoce la fuente)
src/controllers/          coordinan servicios y adaptador
src/views/                presentación (inicio y página EURUSD)
scripts/                  índice de informes, montaje del sitio y servidor local
public/                   index.html y estilos
informes/eurusd/          informes del agente (todos en la misma carpeta)
tests/                    tests (node:test + tsx)
```

## Permisos

| Rol | Puede | No puede |
|---|---|---|
| Visitante | Ver el portal y los informes | Modificar nada |
| Administrador (dueño del repositorio) | Cambiar configuración, subir informes, lanzar el workflow | Nada fuera de los permisos de GitHub |
| Agente EURUSD | Subir `.md` a `informes/eurusd/` | Cambiar código o configuración |

## Seguridad

El contenido de los informes viene de fuera: se muestra siempre como texto (nunca como HTML) y solo se enlazan URLs http/https. Los tests comprueban estos casos.
