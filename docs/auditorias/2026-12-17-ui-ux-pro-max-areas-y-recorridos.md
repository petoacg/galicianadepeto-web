# Revisión móvil por áreas · ui-ux-pro-max

17 de diciembre de 2026. Ejecución del plan `2026-12-17-plan-ui-ux-pro-max-completo.md`, sobre la PWA 0.6.152 y la versión publicada **0.6.153** (fuente `3682f22`, compilación `e86b15e`). Publicar y Pages terminaron en éxito y los archivos JS/CSS públicos coinciden con la compilación. Alcance y observaciones: las pruebas en el Pixel 10 físico corresponden a la persona responsable. La automatización inicial usa Chromium móvil y datos simulados; Lighthouse usa red externa real. La instalación, el teclado y TalkBack en Android virtual se documentan más abajo. No se cambiaron la pasarela ni datos reales.

## Áreas

| Área | Evidencia revisada y límite |
| --- | --- |
| Accesibilidad | Lighthouse de Inicio 100/100 en dos corridas locales; pruebas de foco, diálogos, teclado, etiquetas y recorte por pasos en la batería. Esto no certifica el resto de pantallas ni sustituye TalkBack, contraste manual o una revisión completa con tecnologías de asistencia. |
| Tacto | Pruebas móviles emuladas de gestos del visor, recorte, navegación y áreas en 320/412. UI Pro Max pide alternativas a arrastres; el recorte las tiene. Pendiente comprobar la comodidad y los gestos del sistema en el Pixel. |
| Rendimiento | Lighthouse local sobre Inicio: antes/después de demorar la búsqueda de alternativas, LCP 5,94/5,06 s, FCP ≈2,11 s, puntuación 74/77, CLS ≈0,003, accesibilidad 100. Una corrida por variante, con red externa variable: orienta, no demuestra una mejora de campo. Al aplazar la consulta de efemérides el volumen observado bajó de 3.101.726 a 2.739.489 bytes durante la medición. La apertura del visor no cambió en este lote; no se ha medido en el Pixel. |
| Estilo y coherencia | Revisadas las reglas PRODUCT.md, DESIGN.md y la guía de recomendaciones. El texto «hai N anos» adopta el mismo color, peso y posición en las tres tarjetas, por petición de la persona responsable. |
| Adaptación | Arnés de datos extremos a 320/412 px, claro/oscuro, gallego/español y letra 115 %: no informó desbordes ni errores JavaScript. Capturas simuladas, no certificación de todas las combinaciones posibles. |
| Tipografía y color | Comprobados estilos de las tres etiquetas y reglas existentes de la guía; Lighthouse no detectó errores automáticos de accesibilidad en Inicio. No se ha medido manualmente cada combinación de colores de todas las pantallas. |
| Movimiento | Revisadas reglas de movimiento reducido y patrón de carga; la batería ejercita movimiento reducido y gestos interrumpibles. Se conserva la carga progresiva de «Ver ese día». |
| Formularios y avisos | La batería cubre copia, diálogos, errores, notas y foco; el sorteo informa de fallo y permite reintentar. No se probaron todos los posibles fallos de red de todos los formularios. |
| Navegación | Prueba nueva Inicio → «Ver todos» → pestaña Gardados → vista general → Atrás a Inicio. Suite existente cubre visor, pantalla completa, historial, catálogo y vuelta con posición. |
| Gráficos y datos | La línea del tiempo representa recuentos con barras y expone año y cantidad como texto de un control deslizante con teclado. Se conserva la selección por toque y arrastre; su comodidad y precisión táctil necesitan la comprobación física de la persona responsable. |

## Hallazgos corregidos

1. «Ver todos» entraba en la lista de todo lo guardado, pero la pestaña Gardados trataba esa lista como si fuera el estante principal. Ahora la pestaña lleva al estante; la lista sigue disponible y Atrás desde el estante regresa a Inicio.
2. «Un número ao chou» sorteaba el fichero del mes de efemérides: en diciembre de 2026 sólo 1926, 1946 y 1966. Ahora selecciona año, fecha e índice de la Hemeroteca y comprueba la portada. El sorteo es por año y después por número disponible; no afirma igualdad estadística entre todos los números. Guarda la selección, tiene límite de espera y aviso de error. Una prueba controlada alcanzó 1800 y 2003. Sin red se usa el contenido disponible.
   En la 0.6.153 publicada, una comprobación adicional con Chromium móvil y Galiciana real eligió el 9 de noviembre de 2001 y después el 25 de marzo de 1924, sin aviso de error. Es una muestra puntual.
3. Las tres etiquetas «hai N anos» tienen la misma presentación. El índice de diciembre de 2026 contiene candidatas alternativas para 89 de 93 tarjetas, con 12 títulos posibles frente a 4 en las efemérides precalculadas. La selección real comprueba portada y conserva la anterior si no la obtiene; las 12 cabeceras no están garantizadas. Se guarda la alternativa durante el día.

## Verificación

TypeScript y 67 pruebas unitarias correctas. La batería completa sobre la compilación previa al último ajuste de espera pasó 157 pruebas; tras ese ajuste se repitieron los recorridos afectados en la compilación final. Se comprobaron «Ver todos», selección y persistencia de fechas, fallo de índice, las tres etiquetas y rotación de diarios. `layout_apply.py` debe quedar en «ya» antes de publicar. Las cifras de Lighthouse son locales, no de la web ya publicada ni del Pixel.

## Comprobaciones adicionales en un Pixel 10 virtual

Se configuró un Pixel 10 con Android 16 estándar en este Mac. En WebView de Android se comprobó que Atrás oculta el teclado de Inicio y conserva el texto, que cierra la búsqueda del visor en la misma página y que un gesto desde el borde vuelve directamente a Inicio desde el visor sin barras, tanto en modo normal como a pantalla completa. El perfil estándar incluye WebView y teclado de Android. La comprobación en la imagen de Google Play se registró el 18 de diciembre, más abajo.

En Chromium móvil, axe detectó que el nombre accesible del contador del visor no contenía el texto visible. El ajuste incluye ese texto y conserva la explicación de la página impresa y el número de imagen. Al repetir axe sobre siete pantallas en cada tema, el aviso desapareció. En los pares de colores revisados manualmente en Inicio, Explorar y la barra inferior, el contraste mínimo medido fue 6,08:1. Pasaron 67 pruebas unitarias y 157 de Playwright.

En la 0.6.153 publicada, tres pares de visitas en Chromium móvil con 2 Mb/s de bajada, 100 ms de latencia y CPU a la mitad dieron un LCP de 2,86–3,56 s en frío y 92–136 ms tras recargar con caché. Desde el toque hasta que la primera recomendación mostró su página completa transcurrieron 5,90–6,51 s en la primera apertura y 18–43 ms al reabrirla. La muestra corresponde a un recorrido de laboratorio y a una recomendación concreta.

La corrección del contador está publicada en la 0.6.154. Se verificaron los archivos servidos por GitHub Pages tras el despliegue.

## 18 de diciembre. Instalación desde Chrome y TalkBack

- **PWA instalada.** Pixel 10 virtual, Android 16 con Google Play y Chrome 133. Tras el inicio de sesión manual, «Add to Home screen» > «Install» creó un paquete WebAPK y el icono GdPeto. La app publicada abrió desde Inicio de Android en una actividad WebAPK, con `display-mode: standalone` y el service worker activo. Desde Inicio se abrió el facsímil de *El Pueblo Gallego* del 13 de mayo de 1960 y Atrás volvió a Inicio en modo instalado.
- **TalkBack.** En un segundo Pixel 10 virtual con la misma imagen, Chrome 133 y TalkBack 16.0, se verificó la exploración táctil, el cambio de Buscar a Explorar y de vuelta y la apertura de una recomendación. El contador del visor recibió el foco y el árbol de accesibilidad lo expuso como botón con el nombre «Páx. 11 / 12, ir á páxina». Con TalkBack activo, el teclado abrió el selector y permitió pasar a la página 12.
- **Hallazgo para retomar.** Con el perfil sin sesión, Play Store rechazó el primer intento (`unknown_account`), mientras la pantalla de la PWA ya decía «Listo». El evento de Chrome confirma que se aceptó el diálogo antes de que Android termine de instalar el WebAPK. En una próxima revisión conviene distinguir en el mensaje la confirmación del diálogo y una instalación verificada. [Detección de instalación en Chrome](https://web.dev/learn/pwa/detection#app_installation)
- **Repetición local.** La imagen del SDK es `system-images;android-36;google_apis_playstore;arm64-v8a`. Los perfiles de prueba se llaman `galiciana_pixel10_play` y `galiciana_pixel10_talkback`. Para examinar anuncios de TalkBack en capturas, activar «Display speech output» en Developer settings de TalkBack. Para verificar instalación, comprobar el paquete WebAPK, abrir el icono de Android y confirmar `display-mode: standalone`. Las pruebas del Pixel 10 físico corresponden a la persona responsable.

## 18 de diciembre. Acceso a los cartafoles desde Inicio

En la **0.6.155** (`43ec317`, compilación `65fda32`), «Ver todos» abre «Todo o gardado» y la cabecera ofrece «Ver cartafoles» («Ver carpetas» en castellano). La etiqueta anticipa el destino y coincide con el nombre de la sección en la vista general. Abre esa vista incluso si había una búsqueda activa en la lista. Atrás desde el acceso directo sigue volviendo a Inicio. Desde el estante, «Todo o gardado» y Atrás siguen formando su propio recorrido.

La prueba de regresión reproduce que la 0.6.154 carecía de un acceso en la cabecera y comprueba la solución a 320 px, por la flecha, el historial y la pestaña inferior. Pasaron 67 unitarias y las 157 de Playwright en la compilación anterior al cambio de etiqueta. La prueba de Gardados se repitió con el texto definitivo. Publicar y Pages finalizaron correctamente y los archivos públicos corresponden a la 0.6.155.

En Android 16 virtual, Chrome en pestaña y la PWA instalada volvieron a Inicio con Atrás del sistema desde la lista o el estante, y «Ver cartafoles» abrió la vista general. En la pestaña a pantalla completa se verificó el mismo recorrido con la flecha y la navegación de la app, manteniendo el modo. Un gesto de borde inyectado no cambió la ruta y dos gestos posteriores volvieron a Inicio y salieron de pantalla completa. El gesto de sistema en ese modo queda para verificar en el Pixel físico.
