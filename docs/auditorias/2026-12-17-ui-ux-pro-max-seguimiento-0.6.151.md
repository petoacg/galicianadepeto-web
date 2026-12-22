# Seguimiento de la auditoría móvil · 0.6.151

17 de diciembre de 2026. La persona responsable eligió las cuatro opciones recomendadas del informe `2026-12-17-ui-ux-pro-max-auditoria-integral-0.6.150.md`: optimizar Inicio sólo si el visor mantiene su rapidez, añadir ajuste del recorte sin arrastre, corregir las capturas móviles y observar la miniatura externa antes de cambiar su código. Fuente pública: `cc40faa`; compilación publicada: `9085ad3`, versión **0.6.151**. «Publicar» y Pages terminaron en éxito; el HTML público contiene los mismos nombres de JS/CSS que la compilación local y `gdpRecsEarly`. 

## Qué cambió

1. **Inicio.** El HTML publicado comienza la única petición de recomendaciones después de instalar el transporte, mientras se descarga el módulo de la app. La respuesta se comparte con `HouseRecs`; no se repite al montar React. Cuando llega la lista, el primer recorte WebP estático se precarga con prioridad alta si existe. El visor conserva exactamente su precarga de la página completa al quedar visible la tarjeta y al tocarla. Si no hay recomendaciones o falla la red, sigue vigente la copia local.
2. **Recorte.** «Axustar bordos» permanece plegado al entrar y ofrece un selector de los cuatro bordes con botones −/+ de 48 px, pasos del 2 % de la imagen. Las asas aceptan flechas de teclado; Mayús usa pasos del 5 %. Los pasos anuncian la posición al lector de pantalla. Se conserva el arrastre, el desplazamiento del papel, la referencia y el tamaño mínimo. `probas/organizar.spec.mjs` comprueba toques, teclado, 320 px y el gesto previo de zoom/arrastre.
3. **Pruebas visuales.** `rotura-app.mjs` fija `ui_theme`, usa un perfil Pixel 7 táctil real, comprueba los medios y registra un fallo si un paso o JavaScript falla. Axustes se captura desplazando el viewport, porque la captura de página completa de Chromium llegaba a pintar atajos de escritorio que el viewport móvil no enseña. El guion admite español claro (`ce412`). Se repitieron 320/412 px, oscuro/claro, gallego/español, letra al 115 %, datos vacíos, uno, extremos y 1.284 guardados/500 lecturas. Sin desbordes ni errores JavaScript comunicados.
4. **Miniatura externa.** Cuatro corridas nuevas de Lighthouse local contra la pasarela y Galiciana no registraron otra petición fallida. No se modificó `Thumbnail`; se vigilará si la persona responsable vuelve a verlo en el Pixel.

## Medición de Inicio y visor

Lighthouse móvil, dos cargas frías por variante, con la misma máquina, Chrome y pasarela externa. Se sirvió la compilación publicada 0.6.150 y la nueva desde dos puertos locales. La red externa introdujo variación; estas cifras son laboratorio, no medidas del Pixel 10 ni sustituyen las dos corridas de producción de la auditoría anterior.

| Medida | 0.6.150 · dos corridas | 0.6.151 · dos corridas |
| --- | ---: | ---: |
| Rendimiento | 74 / 74 | 77 / 69 |
| FCP | 2,108 / 2,107 s | 2,106 / 3,628 s |
| LCP | 6,672 / 6,374 s | 5,057 / 5,905 s |
| TBT | 2 / 0 ms | 0 / 0 ms |
| CLS | ≈0,003 / ≈0,003 | ≈0,003 / ≈0,003 |
| Transferencia | ≈2.668 / 2.668 KiB | ≈2.672 / 2.672 KiB |

El primer recorte de 99 KiB se solicitó a 1.879/1.559 ms antes y a 1.422/1.552 ms después; en la nueva versión Lighthouse lo identificó como `link preload` de prioridad alta. El original de Galiciana (≈1,7 MB) continuó precargándose, a 2.345/2.021 ms antes y 1.899/2.018 ms después. No se cambió esa estrategia para proteger la entrada al visor.

En Chromium móvil, dos visitas independientes por variante, tiempo desde el toque hasta la imagen lista: primera apertura **259/264 ms → 250/247 ms**. Tras volver, reapertura **36/35 ms → 60/42 ms**. La reapertura difirió entre 7 y 25 ms en esta muestra pequeña; el código de carga del visor no cambió. No hay evidencia suficiente para atribuir esa diferencia al cambio. La persona responsable comprueba la fluidez real en el Pixel 10.

## Verificación y límites

TypeScript correcto, 66 pruebas unitarias, 151 Playwright correctas y una omisión conocida en la suite completa; una prueba adicional de petición única de recomendaciones pasó por separado. `layout_apply.py` imprimió «ya» en sus cinco pasos. Se inspeccionó el recorte abierto a 320/412 px y Axustes claro en viewport táctil. El teléfono físico, TalkBack, la instalación real y la conectividad celular quedan para la persona responsable. No se tocó la pasarela ni se modificaron los datos del administrador.

**Regla de seguimiento:** si la primera tarjeta publicada cambia de orden o de recorte, el HTML deduce su imagen a partir de la lista actual; no se fija el id de una página. Si un futuro fallo de miniatura se repite, registrar frecuencia y origen antes de cambiar el estado alternativo.
