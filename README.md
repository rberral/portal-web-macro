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

1. Cada semana tiene su carpeta, con el nombre `AAAA-Wss` (por ejemplo `2026-W51`), dentro de `informes/eurusd/`.
2. El agente sube ahí los ficheros `.md`, con el formato de su plantilla (`# Plan Semanal`, `ID: ... | Generado: ...`, `ESTADO:`, `REGISTRO:` y las secciones `##`).
3. El portal muestra **solo la carpeta más reciente por nombre**.
4. Dentro de esa carpeta, el informe con la hora `Generado` más antigua es el **plan**; los demás son **actualizaciones** (la más reciente primero). No importa cómo se llamen los ficheros.
5. Al subir un fichero, el workflow de GitHub vuelve a publicar la web con el índice actualizado.

Si el formato de un informe no se reconoce, el portal muestra su texto original en lugar de fallar.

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
informes/eurusd/<semana>/ informes del agente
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
