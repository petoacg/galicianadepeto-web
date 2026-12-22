# Instrucciones de trabajo

Este repositorio es **público** y reúne la PWA, su servidor, las pruebas, las guías y las skills de trabajo.

Lee primero [el estado publicado](docs/traspaso.md), [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md) y las [decisiones vigentes](docs/decisiones-vigentes-2026-12-18.md). Índice de todo: [docs/README.md](docs/README.md). Prevalecen las instrucciones actuales de la persona responsable y las decisiones más recientes.

| Carpeta | Uso |
|---|---|
| `pwa/` | Fuentes de la app (React, TypeScript, Vite) y pruebas unitarias |
| `probas/` | Pruebas de interfaz con Playwright |
| `gateway/` | Servidor propio en Google Cloud Run |
| `docs/` | Guías, decisiones, auditorías, mediciones y herramientas |
| `.claude/skills/` | Skills de terceros que se usan en el proyecto ([procedencia y licencias](.claude/skills/LICENCIAS.md)) |
| raíz (`index.html`, `sw.js`, `assets/`…) | Web compilada: la escribe el CI, no se edita a mano |

## Lo que nunca se sube aquí

- Citas literales de mensajes o conversaciones: la decisión se escribe con palabras neutras y su fecha.
- Datos personales: nombres, correos, cuentas, rutas de un ordenador, capturas o vídeos con datos reales. En pruebas y ejemplos, nombres inventados.
- Claves, configuraciones locales, enlaces o identificadores de sesiones de trabajo.
- Trazas de navegador sin revisar: pueden llevar direcciones y datos del aparato.

Antes de cada commit con documentos, busca esos datos en el diff y léelo entero.

## Criterio del visor

**Arriba se consulta el documento. Abajo se trabaja sobre la página.**

- La lupa superior y el atajo `/` abren la búsqueda documental. Reutiliza los folios de la búsqueda general, vinculados a su imagen. Sólo una acción expresa inicia la revisión de texto pendiente. Conserva el progreso al plegar el panel. Distingue páginas sin texto y fallos de lectura. Reintenta únicamente lo pendiente.
- La cápsula «Mesa de traballo» o «Mesa de trabajo» reúne la búsqueda local, el número pulsable, el paso de página, Subliñador y Estoxo. Las flechas verticales recorren sólo la página abierta. Las horizontales pasan de página. Los resultados de otras páginas y la revisión global se quedan arriba. Borrar la consulta local conserva los resultados del documento.
- Al elegir un resultado superior, abre la imagen correspondiente al folio y enfoca la primera coincidencia localizable. Respeta las anotaciones. Distingue Localizar de Subliñador y comprueba el texto de las citas frente al original. Una selección aproximada requiere confirmación. Los borradores de citas son temporales y privados.
- Comprueba gallego y español, claro y oscuro, texto ampliado, teclado, Atrás y Escape. Usa [las pruebas e informes de la mesa](docs/auditorias/pwa-175-190/README.md) como referencia. Las capturas simuladas no acreditan el comportamiento de un teléfono físico.

## Skills

- [Qué skill usar para qué](docs/herramientas/skills-proyecto.md). Al empezar un trabajo de diseño, movimiento, accesibilidad, PWA o rendimiento, lee esa guía y el `SKILL.md` que toque.
- Impeccable no está en `.claude/skills/`: se instala aparte con `npx impeccable install --global -y`. No la dupliques.
- `DESIGN.md`, `PRODUCT.md` y la guía tipográfica mandan sobre lo que diga cualquier skill.
- Si falta una skill solicitada, indícalo y distingue las comprobaciones manuales de las herramientas ejecutadas.
- Al añadir una skill de terceros: clónala, revisa sus scripts, copia sólo la carpeta necesaria (sin ganchos ni binarios grandes), comprueba que su licencia permite redistribuirla y anótala en `LICENCIAS.md`.

## Publicar

Cuando el encargo sea ejecutar o aplicar cambios de la PWA, incluye publicar y verificar. Una auditoría o propuesta por sí sola se entrega como informe. Los cambios que sólo tocan `docs/`, `.claude/` o los `.md` de la raíz **no** suben la versión de la app.

1. Comprueba los tipos, la compilación, las pruebas de `pwa/` y **la batería completa de `probas/`** antes de cada push a `main` que toque la app. Mientras corriges un fallo, repite sólo lo que falló; antes del push, la batería entera. Indica qué ejecutaste y las limitaciones. Para cambios del visor incluye teclado, navegación pendiente, folio impreso, citas y búsqueda documental.
2. Revisa el diff y prepara sólo los archivos correspondientes. Commit en gallego, sin línea de coautoría (lo vigila `.githooks/commit-msg`): un commit por tarea, con su prueba. Cada cambio va directo a `main`, siempre con respaldo previo de la versión publicada:
   - Etiqueta `respaldo/<versión>-<sha>` sobre `origin/main`, o al menos su SHA anotado en [el estado publicado](docs/traspaso.md). Las etiquetas no activan el CI. Guía: [docs/respaldo.md](docs/respaldo.md).
   - `git pull --rebase origin main` y `git push origin HEAD:main`. Si se rechaza porque el CI subió la versión, repite el `pull --rebase`.
   - No reescribas el historial de `main`.
3. Los cambios en `pwa/**` o en `.github/workflows/publicar.yml` activan **Publicar**, que sube la versión y genera el commit «Publicar la web compilada». Comprueba que **pages build and deployment** termina bien para su SHA.
4. Verifica la versión publicada y anota el resultado en [docs/traspaso.md](docs/traspaso.md), el único sitio donde se apuntan versión, SHA y respaldo.

### Probar desde la nube

```bash
(
  set -e
  cd pwa
  node_modules/.bin/tsc --noEmit --noUnusedParameters --noUnusedLocals
  npm test
  export GDP_APPS_SCRIPT_URL=$(grep -oE 'https://[^"]*/exec' ../index.html | head -1)
  test -n "$GDP_APPS_SCRIPT_URL"
  node experiments/apps-script-reference/build.mjs
)
```

La salida queda en `pwa/experiments/apps-script-reference/build/pages/`. Para las pruebas de interfaz:

```bash
(cd probas && GDP_SITE=../pwa/experiments/apps-script-reference/build/pages/ npx playwright test --reporter=line --trace off)
```

Si hace falta el navegador del sistema, usa una configuración temporal `probas/pw-local.config.mjs` con `launchOptions.executablePath` y retírala al terminar. Para revisar lo ya publicado, las pruebas pueden usar directamente la raíz del repositorio.

## Servidor

`gateway/` corre en Google Cloud Run y se despliega con Cloud Build desde `main`. La PWA instalada puede ser antigua: funciones nuevas al lado de las de siempre; nunca cambies la forma de una respuesta existente. Las claves viven sólo en sus variables de entorno. La pasarela anterior (Google Apps Script) está retirada.

## Limpieza del código

De vez en cuando, `node scripts/limpieza.mjs` desde la raíz: ejecuta `tsc`, `knip` y `jscpd` sobre `pwa/src` y deja `.limpieza/informe.md`. **Sólo informa, no borra nada**. Enseña la lista antes de tocar; lo muerto va en un commit propio. `knip` da falsos positivos (`experiments/`, `scripts/`, `tests/viewer-gestures.mjs` y los `default` de `Archive` e `History`): comprueba cada línea. Compila y pasa las pruebas antes y después.

## Reglas

- Antes de tocar la interfaz, lee `DESIGN.md`, `docs/recomendacions-guia-tipografica.md` y `PRODUCT.md`. Mandan sobre cualquier costumbre general.
- **Haz sólo lo pedido.** Un cambio de criterio se puede proponer si se justifica qué mejora en el conjunto; para aplicarlo tiene que estar dentro de lo aprobado.
- **No toques la paleta, la tipografía, la cápsula ni la física del visor** (gestos, muelles, umbrales, zoom) sin encargo expreso.
- **Avisa antes de cambiar el formato de los datos guardados** (Gardados, notas, cartafoles, copias): puede dejar inservibles las copias de las personas.
- El móvil es la prioridad: PWA instalada, después navegador del móvil y, por último, escritorio.
- Interfaz en gallego por defecto y en español: todo texto nuevo va en los dos idiomas, `tr('galego','español')`. Las respuestas de trabajo, en español de España.
- Nada hace esperar: ninguna animación retrasa el contenido ni bloquea un toque o una tecla. Con el teclado no se anima nada. Con «reducir movimiento» nada se desliza (detalle en `DESIGN.md` › Movimiento de la Mesa).
- Accesibilidad: se arregla lo evidente (contraste, tamaño de toque, foco). El ajuste fino para lector de pantalla se anota y se hace por tandas.
- Las críticas se entregan completas, con puntuación de cada heurística, hallazgos, prioridades, pruebas y límites.
- Las dudas de diseño se plantean con una tabla: qué responde cada skill y cuál es la opción recomendada.
- Sin subagentes, salvo encargo expreso.
- Avisa antes de empezar si la tarea pide otro modelo o un chat nuevo.
- La PWA dirige el criterio de la app; la APK de Android se adapta a ella y queda fuera de las tareas de la PWA.
