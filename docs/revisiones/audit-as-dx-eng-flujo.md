# DX Audit: cómo arranca y trabaja un agente en este repositorio

**Perspective**: Developer Experience Engineer
**Date**: 2026-12-14
**Plan**: `CLAUDE.md`, `.claude/settings.json`, `.github/copilot-instructions.md`, `pwa/README.md`, `.github/workflows/publicar.yml`, `docs/prompt-pulido-publico.md`

## Plan Summary
Aquí el «desarrollador» es el agente (Claude o Copilot) que abre un chat nuevo sin memoria de los anteriores. Lo que cuenta es si, leyendo sólo el repositorio, puede compilar, probar, publicar y entregarle a la persona responsable lo que espera sin preguntarle nada que ya esté decidido.

## Files Reviewed
| File | DX Role | Risk |
|------|---------|------|
| `CLAUDE.md` | Lo primero que lee Claude: ubicación, skills, reglas | Medio: sabe dónde está el proyecto, pero no cómo se publica |
| `.claude/settings.json` | Instala `/impeccable` en cada sesión | Bajo |
| `.github/copilot-instructions.md` | Reglas comunes a Claude y Copilot | Medio: repite reglas de `CLAUDE.md` y diverge de él |
| `pwa/README.md` | Compilar | Medio: no dice de dónde sacar la URL de la pasarela |
| `.github/workflows/publicar.yml` | Sube la versión y publica | Bajo, pero lo que hace no está escrito en ningún `.md` |
| `.github/layout_apply.py`, `polish_apply.py`, `audit-fix.patch` | Parches de una sola vez | Alto: hay que ejecutar uno antes de cada commit y eso sólo lo dice el prompt de pulido |
| `docs/prompt-pulido-publico.md` | El único sitio donde está escrito el ciclo completo de publicación | Medio: un agente que no haga un pulido no lo lee |

## Verdict: APPROVE WITH CHANGES

## Critical Issues (Must Fix)
| # | Issue | Impact on Developer | Fix |
|---|-------|-------------------|-----|
| 1 | El ciclo de publicación sólo está escrito en `docs/prompt-pulido-publico.md` (paso 2) y en la memoria de la sesión: `layout_apply.py` antes del commit, commit en gallego sin coautoría, `pull --rebase`, push, esperar a que el despliegue de Pages acabe **con éxito**, y después las órdenes del Mac | Un chat nuevo que no haga un pulido se salta `layout_apply.py`, añade la línea de coautoría o le dice a la persona responsable que actualice antes de que haya terminado el despliegue | Una sección «Publicar» en `CLAUDE.md` con los pasos en orden y la orden exacta de espera |
| 2 | La orden `zip` de copia está descrita («fecha, commit corto y versión»), pero no escrita | Cada chat se inventa la suya y los nombres de archivo de `~/Backups` dejan de seguir un mismo patrón | Pegar la orden literal con `<versión>` como único hueco |
| 3 | Las pruebas no funcionan con la orden documentada (`npx playwright test`) en la nube: faltan `GDP_SITE`, la ruta de Chromium (`/opt/pw-browsers/chromium`) y la configuración temporal | El agente pierde varios mensajes descubriéndolo; o, peor, da las pruebas por imposibles y no las ejecuta | Documentar las dos variantes (Mac y nube) en `probas/README.md`, o meter `pw-local.config.mjs` en el repositorio y que lea la ruta del navegador de una variable |

## Recommendations
| # | Issue | Why | Fix |
|---|-------|-----|-----|
| 4 | Compilar exige `GDP_APPS_SCRIPT_URL`; el README sólo dice «usa la URL del despliegue existente» | Ya está en `index.html`; buscarla cuesta un paso que siempre es el mismo | Dar en el README la orden que la extrae: `grep -o 'https://script.google.com/macros/s/[^"]*/exec' ../index.html \| head -1` |
| 5 | La regla de «hacer sólo lo pedido» está en `CLAUDE.md` y en `copilot-instructions.md` con redacciones distintas, y la de no animar con teclado sólo en el segundo | Dos fuentes divergen con el tiempo; Claude puede leer sólo una | Que `CLAUDE.md` mande leer `copilot-instructions.md` **al principio**, no al final, o que cada regla viva en un solo sitio |
| 6 | No está escrito que el CI sube la versión ni que el commit «Publicar la web compilada» lo hace el bot | Tras el push, el agente ve un commit que no hizo y puede intentar deshacerlo o pelearse con un `rebase` | Una línea en la sección «Publicar»: qué rutas disparan el CI (`pwa/**`) y qué commit añade |
| 7 | `polish_apply.py` y `audit-fix.patch` se quedaron en `.github/` aunque ya están aplicados | Un agente nuevo no sabe si hay que ejecutarlos; si lo hace, como mucho no cambian nada, o el parche falla | Quitarlos o explicar en una línea que son históricos |
| 8 | Que la interfaz es en gallego y las respuestas a la persona responsable en español de España no está en `CLAUDE.md` | Es lo primero que nota la persona responsable cuando falla | Una línea en «Reglas» |

## Nice-to-Haves
| # | Suggestion | Rationale |
|---|------------|-----------|
| 9 | Un `npm run publicar` (o un script en `scripts/`) que haga `layout_apply` → comprobación de tipos → pruebas → commit → push → espera del despliegue | Convierte siete pasos en uno; el agente no puede saltarse ninguno |
| 10 | Que la lista de skills diga para qué tarea se usa cada grupo, no sólo los nombres | Así el agente sabe cuál usar sin abrirlas todas |
| 11 | Mover el cierre obligatorio (pregunta final con opciones numeradas) a `CLAUDE.md` | Hoy sólo se sabe por haberlo hablado |

## Error Message Audit
| Error Scenario | Current Message | What Developer Needs | Suggested Message |
|---------------|----------------|---------------------|-------------------|
| Compilar sin `GDP_APPS_SCRIPT_URL` | Error del script de compilación (sin indicación de dónde sacarla) | De dónde se saca | «Falta GDP_APPS_SCRIPT_URL. Sácala de index.html: grep -o '…/exec' ../index.html» |
| Pruebas sin navegador en la nube | `browserType.launch: Executable doesn't exist` | Que use `/opt/pw-browsers/chromium` | Documentado en `probas/README.md` |
| Push rechazado porque el CI ya subió la versión | `rejected (fetch first)` | Que es normal y basta con `pull --rebase` | Línea en la sección «Publicar» |
| Falta un plugin al empezar | Ninguno: la skill no aparece y el agente improvisa | Avisar | Ya cubierto: «Si alguna falta al empezar, díselo en una línea» |

## Developer Journey
- **Primer uso (chat nuevo):** sabe dónde está el proyecto, qué skills hay y que antes de tocar la interfaz debe leer `DESIGN.md`. Se atasca al compilar (URL) y al probar (navegador).
- **Uso diario (arreglo y publicación):** el punto más frágil. Los pasos de publicar no están en ningún archivo que se lea siempre; dependen de la memoria del chat.
- **Uso avanzado (pulido con skills):** bien cubierto por `docs/prompt-pulido-publico.md` y `DESIGN.md`.

## Verdict Details
- Error Quality: CONCERNS (compilar y probar fallan con mensajes que no dicen qué hacer)
- Defaults & Config: PASS (`/impeccable` se instala solo; las reglas de ahorro y de ubicación ya están)
- Keyboard Experience: no aplica
- Discoverability: CONCERNS (publicar y la orden de copia sólo están en el prompt de pulido o en la memoria del chat)
- Workflow Integration: CONCERNS (el CI añade un commit propio sin que esté documentado; quedan parches de una sola vez en `.github/`)
