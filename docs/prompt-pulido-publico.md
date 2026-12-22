# Prompt: dejar Galiciana de Peto a punto para el público

Redactado el 14 dic 2026 tras un pase de `/impeccable polish` sobre toda la PWA (`pwa/src`). Sirve para repetir el
pase antes de cada versión que se vaya a compartir. Se puede pegar tal cual en una sesión nueva.

---

Vas a dejar la PWA Galiciana de Peto (`pwa/`) lista para compartirla con el público: suave, pulida y sin cabos sueltos.
Es un **pulido**, no un rediseño: conserva la identidad, los textos, el comportamiento y todo lo decidido.

## Antes de tocar nada

1. Lee `CLAUDE.md`, `DESIGN.md`, `PRODUCT.md` y `docs/recomendacions-guia-tipografica.md`. Mandan sobre cualquier costumbre general.
2. Lo que cambie algo ya decidido en `DESIGN.md` o en la guía se le pregunta a la persona responsable antes. No toques la paleta, la cápsula
   opaca del visor, la física del visor ni la letra del sistema sin preguntar.
3. La interfaz está en gallego; todo texto nuevo pasa por `tr('galego','español')`. A la persona responsable se le escribe en español de España.

## Recorrido (con capturas, no de memoria)

Compila (`pwa/`: `GDP_APPS_SCRIPT_URL=… node experiments/apps-script-reference/build.mjs`) y recorre con Playwright y los
datos simulados de `probas/galiciana.mjs`, en **claro y oscuro**, por este orden de prioridad (`DESIGN.md` › Prioridad de
plataformas):

1. **PWA instalada en el móvil** (412 px, táctil, `display-mode: standalone`), también en **pantalla completa**: aquí va el pulido.
2. **Navegador del móvil** (412 px, táctil).
3. **Escritorio** (1280 px, ratón): solo que funcione y no se rompa; sin pulido propio y sin cambiar nada del móvil por él.

Pantallas:

Inicio · Resultados · visor (con zoom, pantalla completa y menú) · Explorar y una colección · Gardados (estante, «Todo o
gardado», un cartafol con subcartafoles, «Reorganizar») · hoja «Gardar en» · nota de referencia · Historial · Axustes ·
Como buscar · Copia dos teus datos · Aviso legal.

En cada pantalla comprueba, por este orden:

1. **Tareas rotas o engañosas:** nada bloquea, nada se pierde, ningún estado miente. Consola sin errores propios.
2. **Estados completos:** cargando (sin saltos de maquetación), vacío (con una frase útil y la acción siguiente), error
   (dice qué pasó y cómo seguir, sin culpar al lector), éxito, desactivado y sin conexión.
3. **Jerarquía y coherencia:** lo principal de cada pantalla se ve primero; las mismas piezas tienen el mismo aspecto en
   todas partes (bloques de radio 16, filetes que empiezan en el texto, cabeceras de sección iguales).
4. **Texto:** nada cortado ni en columnas estrechas; con la letra del teléfono al 100 % y al 115 %; nombres largos de
   cartafol o de obra se recortan con «…» y no rompen la fila; la misma palabra para lo mismo en toda la app.
5. **Color y contraste:** texto ≥ 4,5:1 y controles ≥ 3:1 en claro y oscuro, también en estados pulsado y desactivado;
   solo tokens de `app.css`, ningún color suelto.
6. **Interacción:** objetivos táctiles de 48 px; foco visible con teclado y orden lógico; nada se anima con el teclado;
   con «reducir movimiento» nada se desliza; todo gesto sigue al dedo y se puede interrumpir.
7. **Superficies del navegador:** selección de texto, cursor de escritura, barras de desplazamiento y anillos de foco con
   los colores de la app; números tabulares donde cambian.
8. **Compartir e instalar:** título, descripción e imagen al compartir el enlace; manifiesto, iconos y accesos directos.

## Cómo arreglar

- Primero lo funcional, luego lo visual. Arregla la causa en el sitio más pequeño correcto (un token, la pieza
  compartida), nunca con un parche por pantalla.
- Cada regla nueva va a `DESIGN.md` con su porqué y la fecha; cada fallo que pueda volver, con una prueba en `probas/`.
- No añadas animación para que «se note» el pulido.

## Cierre

1. Pasa `impeccable detect` sobre lo cambiado y todas las pruebas de `probas/` contra la compilación.
2. Commit en gallego (sin línea de coautoría), etiqueta de respaldo `respaldo/<versión>-<sha>` del `origin/main` publicado, `git pull --rebase` y `git push` a `main` (`layout_apply.py` se retiró en la 0.7.21).
3. Espera a que «pages build and deployment» termine con **success** antes de decir a la persona responsable que actualice.
4. Informa en español: tabla de cambios, «para probar en el móvil» y lo que quede pendiente.
