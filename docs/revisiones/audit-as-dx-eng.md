# DX Audit: toda la app (pwa/src, versión 0.6.99)

**Perspective**: Developer Experience Engineer, traducida a una app de lectura para el público
**Date**: 2026-12-14
**Scope**: mensajes de error, valores por defecto, teclado, descubribilidad, respuesta de la interfaz y flujos de datos (copia, notas, carpetas). Orden de prioridad de la persona responsable: 1) PWA instalada, 2) móvil, 3) escritorio, que «sólo tiene que funcionar».
**Method**: lectura del código de `pwa/src` (5.005 líneas) con búsquedas sobre errores, teclado, diálogos y accesibilidad. No se ha ejecutado nada ni se ha cambiado código. La auditoría anterior, sobre cómo trabaja un agente en el repositorio, está en `docs/revisiones/audit-as-dx-eng-flujo.md`.

## Resumen
La base es buena: casi todos los fallos pasan por `friendlyError` (`api.ts:10`), que sustituye trazas y excepciones por frases comprensibles; los textos dicen qué falló y casi siempre qué hacer («Comproba a conexión e téntao de novo»), los diálogos destructivos explican qué pasa con los datos, y el teclado está bien resuelto donde existe (capas con Escape y trampa de foco, menús con flechas, línea del tiempo con Inicio/Fin). Los problemas están en los bordes: la importación de copias, un mensaje genérico que engaña, y mensajes cortos sin siguiente paso.

## Verdict: APPROVE WITH CHANGES

## Critical Issues (Must Fix)
| # | Issue | Impact | Fix |
|---|-------|--------|-----|
| 1 | **Los errores al importar una copia salen en bruto y a medias en español.** `backup.ts:36-37,97` lanza `Error('Cadena incompleta.')`, `Error('Objeto incompleto.')`, `Error('Valor inválido en la copia.')`, `Error('Carpetas inválidas.')` sin `tr()`, y `Archive.tsx:23` muestra `e.message` tal cual (sin pasar por `friendlyError`). Los demás (`Enteiro fóra de rango.`, `Obxecto non válido.`, `Conxunto con duplicados.`, `Campo duplicado na copia.`) están traducidos pero son jerga de parser | Quien restaura una copia dañada ve un texto técnico, a veces en el otro idioma, sin saber si sus datos siguen a salvo ni qué hacer | Un solo mensaje para cualquier fallo de lectura: «Este ficheiro non é unha copia válida de Galiciana de Peto. Os teus datos actuais non cambiaron. Proba con outro ficheiro ou fai unha copia nova en Axustes.» El detalle técnico va a `console.warn`. Conservar tal cual «A copia está danada…» (`backup.ts:78`), que ya es buena |
| 2 | **`friendlyError` responde «Produciuse un erro inesperado. Téntao de novo.» a errores que reintentar no arregla.** `api.ts:23` agrupa `no válid`, `no admitid`, `demasiado larg`, `necesita una consulta`: son fallos de la búsqueda del usuario, no inesperados | la persona responsable o el usuario reintentan la misma búsqueda y falla igual; el mensaje invita a hacer lo que no sirve | Para esa rama: «Revisa a busca: ten algún dato que Galiciana non admite (demasiado longo ou baleiro).» Reservar «inesperado» para las excepciones de verdad (línea 21) |
| 3 | **Los mensajes de almacenamiento no dicen la causa probable.** `storage.ts:16,19,20`, `History.tsx:31,46,49` y `Archive.tsx:249`: «Non se puido gardar a busca.», «Non se puido copiar a referencia.», «Non se puido reordenar.» | En la PWA instalada fallan casi sólo por espacio lleno o datos del navegador bloqueados, pero el mensaje no lo sugiere; «gardar» es lo que más hace la app | Añadir una frase: «Comproba que o dispositivo ten espazo e que o navegador non bloquea os datos do sitio.» Para «copiar a referencia», «O navegador non deixou copiar; selecciona o texto a man.» |

## Recommendations
| # | Issue | Why | Fix |
|---|-------|-----|-----|
| 4 | `backup.ts:56` filtra la clave interna al usuario («Non se pode ler fav_json») y compone el texto con un `.replace('ler ','leer ')` | Jerga interna; y el `replace` sólo funciona porque la frase en español empieza igual | Quitar `${key}` del texto y el `replace`; escribir las dos frases enteras |
| 5 | `backup.ts:117` lanza `Error()` vacío dentro de un `try`: es correcto porque lo captura, pero si alguna vez escapa se ve «Error» | Camino frágil | Darle un texto o una comprobación sin excepción |
| 6 | **Los atajos de teclado del visor no se descubren desde ningún sitio.** Existen (←/→, AvPág/RePág, +/−, Intro = pantalla completa, `/` = buscar, Esc) en `Viewer.tsx:97-103,424`, pero ni los `title`, ni Axustes, ni la ayuda de búsqueda los mencionan | Con prioridad 3 (escritorio) no es urgente; sin documentar, nadie los usa. **Intro para pantalla completa sorprende** | Una línea de «Atallos de teclado» en Axustes, visible sólo con puntero fino, o `title` con el atajo en los botones de zoom. Es interfaz nueva: se pregunta antes |
| 7 | No hay forma de que un usuario le pase a la persona responsable el detalle técnico de un fallo. `About.tsx` ya muestra `APP_VERSION`, pero ningún error ofrece copiar versión + mensaje | Si la app se comparte con el público, los informes serán «no me va» | Un botón «Copiar detalles do erro» en los errores recuperables o en Axustes («Informar dun problema»). Es interfaz nueva: se pregunta antes |
| 8 | El diálogo de eliminar carpeta no tiene deshacer (`Archive.tsx:224`) | El texto explica bien qué pasa con las páginas, así que es defendible; con las notas, no queda claro | Mantener la confirmación; plantearse un «Desfacer» de 8 s como en Gardados si la persona responsable lo ve necesario |

## Nice-to-Haves
| # | Suggestion | Rationale |
|---|------------|-----------|
| 9 | Unificar `message()` de `Archive.tsx:23` con `errorText()` | Dos funciones hacen casi lo mismo y una se salta `friendlyError` |
| 10 | Un único sitio con los textos de error (`serverMessages` ya existe en `api.ts`) para backup y almacenamiento | Hoy están repartidos en `backup.ts`, `storage.ts`, `downloads.ts` y los componentes; cuesta revisarlos juntos |

## Error Message Audit
| Escenario | Mensaje actual | Qué necesita el usuario | Mensaje sugerido |
|---|---|---|---|
| Restaurar copia dañada, campo duplicado | «Campo duplicado na copia.» | Saber que sus datos siguen a salvo y qué hacer | «Este ficheiro non é unha copia válida… Os teus datos actuais non cambiaron.» |
| Restaurar copia con lista incompleta | «Cadena incompleta.» (español, sin tr) | Lo mismo, en su idioma | El mismo mensaje único |
| Búsqueda con dato no admitido | «Produciuse un erro inesperado. Téntao de novo.» | Que debe corregir la búsqueda | «Revisa a busca: ten algún dato que Galiciana non admite.» |
| Guardar búsqueda sin espacio | «Non se puido gardar a busca.» | La causa probable | + «Comproba o espazo do dispositivo e que o navegador non bloquea os datos do sitio.» |
| Copiar referencia | «Non se puido copiar a referencia.» | Alternativa | + «Selecciona o texto a man.» |
| Sin conexión (visor) | «Non se puido abrir a páxina. Comproba a conexión e téntao de novo.» | — | Correcto |
| Galiciana no responde | «Galiciana non responde agora. Téntao de novo nuns minutos.» | — | Correcto |
| Demasiadas peticiones | «Galiciana está a recibir moitas buscas. Volve tentalo nun minuto.» | — | Correcto |
| Eliminar carpeta | Texto explica qué pasa con las páginas | — | Correcto |

## Developer Journey (usuario → uso diario → uso avanzado)
- **Primer uso:** instalar es claro (franja y diálogo con motivo, oculta en la app instalada). Sin cuenta ni configuración. Sin fricción.
- **Uso diario (móvil, instalada):** buscar → abrir → guardar. Respuesta inmediata, deshacer en las acciones frecuentes, avisos sin bloquear. Fricción: los errores de guardado no dan causa.
- **Uso avanzado:** carpetas, notas, copia y restauración. Es donde fallan los mensajes (hallazgo 1) y donde no hay deshacer al eliminar carpetas.
- **Teclado/escritorio:** funciona y está bien construido, pero no se descubre.

## Verdict Details
- Error Quality: CONCERNS (copia y almacenamiento; el mensaje genérico engaña)
- Defaults & Config: PASS (nada que configurar; por defecto lo que casi todos querrían)
- Keyboard Experience: PASS en funcionamiento (capas, menús, línea del tiempo), CONCERNS en descubribilidad
- Discoverability: CONCERNS (atajos; informar de un fallo)
- Workflow Integration: PASS (copia ZIP, offline explicado, deshacer en acciones repetidas)

## Qué requiere preguntar a la persona responsable antes de tocar
Los hallazgos 1–5 cambian sólo textos de error y no tocan nada decidido en `DESIGN.md`. Los 6, 7 y 8 añaden interfaz nueva o cambian un comportamiento, así que se preguntan.
