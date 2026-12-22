Method: dual-agent (A: critica_diseno · B: critica_detector)

# Galiciana de Peto · Crítica móvil 0.6.146

17 de diciembre de 2026 · [Versión desplegada](https://github.com/petoacg/galicianadepeto-web/commit/04ead8e) · [Código](https://github.com/petoacg/galicianadepeto-web/commit/3f47354)

**30/40 · Buena.** El principal riesgo para una investigación es perder de vista sus límites. Una consulta puede seguir restringida por años después de cambiar las palabras. Dos búsquedas distintas pueden quedar idénticas en Historial. En el visor de pantallas estrechas el lector puede confundir el indicador de coincidencias con la flecha.

## Identidad y experiencia

Las portadas fechadas y la cronología convierten el propio fondo en la entrada a la colección. La vieira relaciona la acción de guardar y el archivo personal. La Nota de referencia preserva página, publicación y consulta en el momento de escribir. Son las tres fortalezas a preservar. La carga de portadas de «Ver ese día» elegida por la persona responsable deja leer los títulos mientras llega cada imagen.

El detector sobre pwa/src devolvió cero avisos. La revisión visual aporta F11. La lupa de 40 px amplía su área a 48 mediante ::before y las cabeceras de Explorar amplían la zona interactiva a toda la fila mediante ::after. Se descartan como falsos positivos de una medición de caja simple.

## Design Health Score

| H | Heurística | Sobre 4 | Para subir un punto |
|---|---|---|---|
| 1 | Estado visible | 3 | F1, F3 |
| 2 | Lenguaje del lector | 3 | F4, F5 |
| 3 | Control y libertad | 3 | F7 |
| 4 | Coherencia | 3 | F5, F9 |
| 5 | Prevención de errores | 3 | F1, F2, F6 |
| 6 | Reconocimiento sin memorizar | 2 | F1, F2 |
| 7 | Eficiencia | 3 | F7 |
| 8 | Claridad visual | 3 | F3, F10 |
| 9 | Recuperación de errores | 3 | F4, F6, F8 |
| 10 | Ayuda | 4 | Mantener la ayuda contextual y los ejemplos interactivos |
| | **Total** | **30/40** | **Buena** |

## Priority Issues

1. **F1 · P1 · /impeccable clarify**. Buscar solo por años y escribir «nova busca» deja el intervalo en la petición, aunque el campo parezca vacío. El lector puede confundir una consulta parcial con todo el fondo. Debe ver los límites al cambiar el término.
2. **F2 · P1 · /impeccable harden**. Distinguir «Ponte» por tema y lugar evita abrir la fila equivocada o retirarla sin querer. Conservar la opción de deshacer.
3. **F3 · P1 · /impeccable adapt**. El mínimo de 10ch y la reserva para localizar compiten con la lupa y el contador. Con 360 px al 115 % el contador termina en x=254 y el botón comienza en x=242. Con 320 px se superponen los símbolos. A 390 el margen es pequeño y a 412 quedan separados. Permitir contraer la cadena, sin mover las flechas ni variar la altura de las filas.

## Carga cognitiva, recorrido y perfiles

Carga moderada, con tres de ocho comprobaciones pendientes por memoria entre pantallas, tamaño de grupos y número de opciones. Hay ocho temas en una cinta, seis categorías completas de Coleccións más dos parciales y más de cuatro acciones en el visor al buscar. Las filas separan bien coincidencias y cambio de página.

La curiosidad de hojear portadas se convierte en confianza al localizar y anotar un fragmento. El punto débil aparece al volver a consultas difíciles de distinguir. Es una interpretación de los recorridos, sin entrevistas.

- Jordan, primera visita, descubre la vieira gracias a la ayuda y se atasca al elegir solo Sucesos.
- Casey, con una mano, guarda y anota cerca del pulgar. La flecha y el contador compiten en teléfonos estrechos.
- Alex, investigación recurrente, selecciona en lote pero necesita reabrir filas para reconocer consultas y borrar campos por separado.

## Observaciones menores y decisiones

Mantener el idioma de la interfaz y el texto legal, eliminar repeticiones y comprobar la legibilidad de la vieira en ambos temas. ¿Qué resumen debe seguir visible al cambiar las palabras? ¿Qué distingue dos búsquedas al volver mañana? ¿Cuánto espacio debe reservar «Localizando…» cuando ya llegó el contador?

## All Findings

14 hallazgos. 0 P0, 3 P1, 8 P2, 3 P3. F13 y F14 son propuestas de revisión por código, pendientes de validación con datos simulados.

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P1 | 1,5,6 | Search.tsx 195–210 | El intervalo 1910–1920 sigue aplicado al sustituir la consulta y queda oculto. | Resumir ámbito y filtros activos junto al recuento, con acceso a editar o quitar. |
| F2 | P1 | 5,6 | History.tsx 19–22 y 53–56 | Dos búsquedas de Ponte con Sucesos y Política se muestran iguales, incluidas las acciones de borrado. | Añadir tema y lugar al resumen y al nombre accesible de las acciones. |
| F3 | P1 | 1,8 | Viewer.tsx y app.css 1124–1127 | La lupa se sale y 1/2 invade la flecha anterior. | Permitir encoger la consulta, acotar match-sizer y reservar espacio estable para contador y flechas. |
| F4 | P2 | 2,9 | Search.tsx 212–214 | Catálogo sin resultados atribuye el vacío al OCR. | Distinguir fichas y páginas. Sugerir variar autor o título, o buscar en texto completo. |
| F5 | P2 | 2,4 | History.tsx 19 | Una búsqueda de texto por fechas se llama Consulta do catálogo. | Titular con el intervalo y conservar el ámbito real en la segunda línea. |
| F6 | P2 | 5,9 | Search.tsx 140–149, 172–180 | Seleccionar Sucesos solo devuelve el foco al término vacío. | Explicar qué otro criterio hace falta. Confirmar las capacidades de la pasarela antes de cambiar la consulta. |
| F7 | P2 | 3,7 | Search.tsx 172–190 | Cada restricción se debe borrar por separado. | Ofrecer Quitar filtros junto al resumen. Preservar el término y actualizar el borrador. |
| F8 | P2 | 9 | Search.tsx 140, 172 y 184–189 | Guardar con años invertidos enfoca el término y desplaza los años fuera de vista. | Llevar el foco al año conflictivo, relacionar el mensaje y conservar lo escrito. |
| F9 | P3 | 4 | Home.tsx 68, Search.tsx 172, History.tsx 46 | Historial y As túas buscas llevan al mismo destino, también con lecturas. | Unificar el rótulo o abrir la vista filtrada cuando se anuncien solo búsquedas. |
| F10 | P3 | 8 | About.tsx 102–108 y legal_gl.json | Aviso legal aparece en la barra y en dos encabezados seguidos. | Conservar el encabezado de navegación y una jerarquía sin repeticiones. Preservar el articulado. |
| F11 | P2 | 6 | components.tsx 9–17, Search, Viewer y App | Vieira vacía muy tenue en alta densidad. A DPR 2,625 el trazo calculado es 0,61 y el interior 0,44. | Comparar un mínimo de trazo CSS a 2× y 3× en ambos temas. Conservar símbolo y área de 48 px. Es una apreciación visual, sin atribuir infracción WCAG. |
| F12 | P2 | 3 | Explore.tsx 50–58 | Sin showPicker, Escoller outra data abre el día de la tarjeta. Reproducido desactivando el método en Chromium. | Proporcionar campo de fecha visible y accesible como alternativa, con rango válido y cancelación. |
| F13 | P2 | 1 | Recomendacions.tsx y recoCrop.ts | Por código, Publicando… cubre preparación en serie y envío. Si varias imágenes tardan, se desconoce el avance. | Dar progreso por puesto cuando haga falta, distinguir preparación y envío. Mantener el aviso por puesto fallido y la lista publicada anterior. |
| F14 | P3 | 4 | OnThisDay.tsx, components.tsx, Explore.tsx y app.css | Oportunidad por código. No todas las esperas de portadas equivalentes usan la pauta elegida por la persona responsable. | Probar el papel con gdp-breathe solo en huecos de imagen pendientes. Mantener título legible y espacio fijo, sin demora artificial ni animación con movimiento reducido. |

## Alcance y límites

Chromium móvil en contextos aislados con la compilación publicada y datos simulados. Inicio, Explorar, Hemeroteca, Coleccións, Índices, día, ficha, búsqueda, ayuda, resultados, visor, recorte, organización, notas, Gardados, Historial, instalación, Axustes, copia y aviso legal. Pasada adicional de 13 rutas en cada modo a 360, 390 y 412 px sin desbordamiento global. Instalada simulada, navegador móvil y Fullscreen API de Chromium. Temas claro y oscuro, gallego y castellano. La primera aproximación de letra por raíz CSS no equivale a Android. Para F3 se repitió la medición aplicando los valores --sp-N de androidTextScale.ts al 100 % y al 115 % en 320, 360, 390 y 412 px.

Producción, sesión móvil aislada, una muestra. El Compostelano usa un recorte de 640 × 480 y 87 298 bytes. Una vez precargado, el original JPEG de 3698 × 5233 estuvo visible a los 75 ms del acceso medido. No es una referencia de carga en frío. La publicación del administrador solo se probó con datos simulados. No se usó el Pixel 10, TalkBack real, la clave privada ni el ZIP personal. Las pruebas de la versión dieron 65 unitarias y 146 de navegación superadas, una omitida. Falta el archivo externo de referencia ALTO que condiciona esa prueba.
