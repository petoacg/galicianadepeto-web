# Auditoría integral móvil de la PWA · ui-ux-pro-max · 0.6.150

17 de diciembre de 2026. Fuente pública `78c5875`, compilación publicada `48b5241`. GitHub Actions «Publicar» y Pages terminaron en éxito; los nombres de los assets del HTML público coincidieron con los locales. La corrección del recorte de esta versión ya estaba publicada antes de empezar esta auditoría. Este informe no modifica el producto ni la pasarela.

## Alcance y método

Prioridad: PWA instalada, navegador móvil y navegador móvil en pantalla completa. El escritorio sólo debe seguir funcionando. La instalación física, TalkBack, los gestos del Pixel 10 y el teclado real pertenecen a las comprobaciones de la persona responsable. La automatización usa Chromium móvil y mocks; no representa esas pruebas físicas.

Se leyó `PRODUCT.md`, `DESIGN.md`, la guía de tipografía de recomendaciones, los informes del 17 de diciembre, `pwa/src` y las pruebas. `ui-ux-pro-max` se ejecutó con consultas específicas de navegación Atrás, arrastre táctil, descubrimiento y carga de imágenes, desbordes móviles, foco visible y rendimiento de listas React. Se contrastaron sus reglas 1–3 y su lista de entrega con las decisiones ya escritas de este producto. No se generó un diseño visual nuevo porque la PWA ya tiene un sistema decidido en `DESIGN.md`.

- **Función y regresión:** TypeScript correcto; 66 pruebas unitarias pasan; 149 pruebas Playwright pasan y una se omite por la referencia ALTO externa ausente. La batería incluye pantalla instalada emulada, navegador, pantalla completa, Atrás, datos locales, pasarela simulada, errores, zoom, recorte, temas y anchos pequeños.
- **Estrés visual:** 32 capturas de Inicio, Historial, Lendo, Explorar, colección, Axustes, copia y nota con títulos de más de 200 caracteres, notas de 4.000, 320/412 px y letra al 115 %. Se añadieron ocho capturas con 1.284 guardados y 500 lecturas simuladas, y Resultados/visor a 320 px con 115 % y a 412 px en español claro. Los guiones no informaron de desbordes ni errores JavaScript. Capturas representativas: [Inicio 320](2026-12-17-ui-ux-pro-max-0.6.150-assets/inicio-320-extremo.png), [colección 320](2026-12-17-ui-ux-pro-max-0.6.150-assets/coleccion-320-extrema.png) y [Axustes claro, emulación Pixel 7](2026-12-17-ui-ux-pro-max-0.6.150-assets/axustes-claro-pixel7.png). En capturas de página completa, la barra fija aparece a media imagen por el método de captura; no se observó así en el viewport.
- **Producción:** Lighthouse móvil dos veces, visita fría a Inicio. Una prueba puntual en Chromium móvil abrió el visor de la primera recomendación 84 ms después del toque tras esperar 1,4 s en Inicio; al volver y abrir de nuevo, 256 ms. Son dos observaciones de laboratorio, no una distribución ni una medición del Pixel 10.

### Lighthouse de la 0.6.150

| Medida | Corrida 1 | Corrida 2 | Lectura |
| --- | ---: | ---: | --- |
| Rendimiento | 87 | 89 | Variación pequeña; no hay bloqueo sostenido del hilo principal en estas corridas. |
| Accesibilidad de Inicio | 100 | 100 | No certifica el resto de las pantallas ni TalkBack. |
| Buenas prácticas | 92 | 96 | Una miniatura remota dio `ERR_EMPTY_RESPONSE` sólo en la primera. |
| FCP | 1,243 s | 1,121 s | Primer contenido. |
| LCP | 3,971 s | 3,813 s | Sigue por encima de 2,5 s. |
| TBT | 30 ms | 3 ms | No justifica refactorizar React a ciegas. |
| CLS | ≈0 | ≈0 | Sin salto medible en Inicio. |
| Transferencia total | 2.040 KiB | 2.089 KiB | Domina la página completa precargada. |

SEO obtuvo 63 por `noindex, nofollow`, decisión existente; no se propone cambiarlo para subir una puntuación.

## Hallazgos actuales

| Prioridad | Estado y evidencia | Acción recomendada y criterio de aceptación |
| --- | --- | --- |
| **P1 · Carga inicial de Inicio** | Confirmado en dos corridas: LCP 3,81–3,97 s. El LCP es el primer recorte WebP de `Recomendacións da casa` (99 KiB), solicitado sobre los 2,22 s. Lighthouse marca que no es descubrible en el HTML inicial y mide 2,02 s de demora antes de su petición. Una imagen original de Galiciana de 1.699.202 bytes se solicita sobre los 2,69 s; por código, la precarga del visor de una tarjeta visible de `Recomendacions.tsx` es la explicación probable. | Perfilar cronología de JS, datos de recomendaciones, recorte y precarga del original. Comparar variantes que descubran el recorte antes y pospongan **sólo si conviene** la página completa hasta después de mostrarlo. Medir dos corridas móviles por variante, bytes, LCP y toque→visor tanto frío como caliente; conservar una entrada al visor al menos tan rápida como la actual. No precargar todos los originales ni reemplazar el recorte ligero por la página completa. |
| **P2 · Alternativa accesible al arrastre de recorte** | Confirmado por código: las ocho asas de `CropFrame.tsx` son botones de 44 × 44 px cuyo ajuste depende de eventos Pointer; no tienen manejo de flechas ni una opción visible que cambie los cuatro bordes sin arrastrar. El zoom por doble toque o rueda no sustituye al ajuste del marco. `ui-ux-pro-max` señala la alternativa con un solo puntero y teclado para operaciones de arrastre. | Diseñar un ajuste compacto de los bordes por pasos, accesible con teclado y lector de pantalla, sin tapar la página ni alterar el gesto principal. Probar movimiento, tamaño mínimo y anuncio de posición; verificar después en Pixel 10 con la persona responsable. |
| **P2 · Falsa cobertura del arnés de estrés visual** | Confirmado en las capturas: `rotura-app.mjs` cambia `colorScheme`, pero no `ui_theme`; la app tiene oscuro como preferencia predeterminada. Su modo `c412` salió oscuro y, en esa emulación manual, apareció la sección de atajos de teclado. Una comprobación separada con el perfil Pixel 7 y `ui_theme=light` mostró claro real, puntero grueso, atajos ocultos y gestos visibles. No es un fallo observado de la PWA. | Corregir el arnés para fijar la preferencia real y el perfil móvil. Repetir sus capturas claras antes de usarlo como prueba de color, puntero o contenido condicionado. Las capturas oscuras sí sirven para detectar desbordes y textos rotos. |
| **P3 · Miniatura de Galiciana intermitente** | Sólo la primera Lighthouse registró `ERR_EMPTY_RESPONSE` al pedir una miniatura externa; la segunda no. Esto explica la diferencia 92/96 de buenas prácticas. | Registrar frecuencia en una muestra mayor o en un informe de usuario antes de cambiar el fallback de `Thumbnail`. La app ya ofrece estado sin miniatura; no se atribuye el fallo a su código. |

No se reabren como problemas los 14 hallazgos de la crítica 0.6.146: su seguimiento 0.6.147 documenta los arreglos, y la suite actual sigue verde. El regreso catálogo→ficha→visor conserva datos y posición sin nuevas solicitudes en `probas/volta-catalogo.spec.mjs`. La 0.6.150 permite mover y ampliar el recorte con dos dedos y extenderlo al borde en `probas/organizar.spec.mjs`; la persona responsable aún debe confirmarlo en su teléfono. La carga progresiva de portadas de «Ver ese día» permanece como pauta aprobada. Las listas de Historial y Gardados se entregan por lotes; el caso grande no mostró desborde, pero el arnés no mide fotogramas ni latencia de desplazamiento.

## Prompt de ejecución para la siguiente mejora

> Parte de la versión publicada 0.6.150 y de este informe. Lee las reglas privadas de producto, diseño y tipografía antes de cambiar la PWA. Prioriza instalada, navegador móvil y navegador móvil en pantalla completa; sólo la persona responsable prueba el Pixel 10. Mantén las notas de trabajo privadas y el repositorio público sin menciones de IA.
>
> 1. Con `ui-ux-pro-max`, busca por separado el resultado observable de cada hallazgo; consulta React sólo para el detalle de implementación. Revisa primero su sección de accesibilidad y tacto, después rendimiento, diseño adaptable, texto, animación y navegación. Conserva los criterios ya decididos en `DESIGN.md`.
> 2. Perfil de Inicio: mide en producción y compilación local dos cargas frías y dos calientes con la misma red/CPU; registra LCP, FCP, TBT, CLS, bytes, petición del primer recorte, petición del original, espera de API y toque→imagen del visor. Usa `lighthouse` y `performance-and-web-vitals`. Prueba cambios aislados al descubrimiento del recorte y a la precarga del original. Mantén el resultado visual de la tarjeta y la rapidez al abrir el visor. No decidas sólo por la puntuación Lighthouse.
> 3. Con `gestures`, `mobile-native`, `fixing-accessibility` y `ui-ux-pro-max`, ofrece un método de ajustar los cuatro límites del recorte sin arrastre, con un solo puntero y teclado. Comprueba asas, pellizco, desplazamiento de dos dedos, avance al borde, referencia del JPEG exportado, cancelación, 320/412 px y pantalla completa. No cambies la física de lectura del visor. La persona responsable valida el gesto real en Pixel 10.
> 4. Corrige el arnés visual para que claro/oscuro activen `ui_theme` y el móvil use un perfil de puntero grueso. Repite 320/412 px, 100/115 % de letra, gallego/español, datos vacíos/uno/extremos y alto de teclado simulado. Usa `break-ui` sólo con datos ficticios. Revisa foco, contraste, áreas táctiles y barras seguras con `web-design-guidelines`; separa fallos reales de artefactos de captura.
> 5. Recorre Inicio, búsqueda, Resultados, ficha, visor, Atrás, Explorar, Hemeroteca, Índices, Ver ese día, Gardados, Notas, Axustes y copia; observa primera visita, regreso, red lenta, desconexión y error recuperable. Registra peticiones repetidas, posición, filtros, selección, imágenes y foco. Usa `impeccable critique` si aparece una decisión de jerarquía o lenguaje. La animación de portadas de «Ver ese día» se conserva salvo evidencia de perjuicio.
> 6. Corrige sólo defectos confirmados. Cada cambio lleva causa, prueba de regresión externa, datos antes/después, riesgo y criterio de aceptación. Ejecuta TypeScript, unitarias, Playwright completo y `layout_apply.py`. Para cambios de carga, repite Lighthouse y apertura del visor. Publica el lote autorizado en `main`, espera «Publicar» y Pages en éxito, coteja el HTML y los assets públicos y comunica la versión exacta a la persona responsable. Anota por separado lo que se compruebe físicamente.

## Límites de esta auditoría

No se probó el dispositivo físico, TalkBack, teclado real, instalación real ni conectividad celular. La accesibilidad 100 de Lighthouse corresponde a Inicio. Las capturas de estrés usan fondos simulados y, salvo la captura Pixel 7 citada, no prueban el tema claro real. El resultado de LCP puede variar con Galiciana y la red; las cifras de esta sección son dos corridas comparables, no métricas de campo. No se editó ni publicó la pasarela de Apps Script ni los datos del administrador.
