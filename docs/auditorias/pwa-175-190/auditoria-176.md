# Galiciana de Peto · Auditoría técnica 0.6.176 · 70d2f00

| Dimensión | Puntos | Evidencia |
|---|---:|---|
| Accesibilidad | 2/4 | Foco oculto en el formulario |
| Rendimiento | 3/4 | 38 entradas de instalación, 1.087.078 bytes sin comprimir. PDF diferido |
| Temas | 4/4 | Cambio del sistema reflejado en fondo y barra |
| Adaptación | 3/4 | Sin desbordamiento global en 16 vistas. Pie fijo con filtros largos |
| Integridad | 4/4 | Detector sin avisos en código y ambas anchuras públicas |
| Total | 16/20 | Buena |

Integridad aprobada. Navegación, formularios y facsímil coherentes. 0 P0, 1 P1, 0 P2, 1 P3.

## Hallazgos

F1 · P1 · Accesibilidad y adaptación. Search.tsx 203–206, app.css 596, 1570 y 2098. Chromium 320 × 640, castellano, letra al 115 % CSS. Buscar Pontevedra, añadir Boletín Oficial de la Provincia de Pontevedra, plegar publicación, avanzar con Tab desde el texto. El pie fijo tapa el foco de Periodo de publicación y Tema orientativo. Este último queda totalmente cubierto entre y=460 e y=504. Incumple WCAG 2.2 AA 2.4.11 en el estado reproducido. A 390 × 844 al 100 % ambos quedan visibles. Reservar la altura efectiva del pie al desplazar el foco o usar flujo normal en alturas insuficientes. Verificar Tab y Mayús+Tab.

F2 · P3 · Historial. History.tsx 20–25. Busca de 1975 a 1980 repite 1975–1980 antes de Texto completo. Omitir el intervalo secundario si es el título, conservándolo para consultas con texto.

## Evidencia

Chromium emulado sobre compilación local con recursos externos bloqueados. Inicio, Explorar, Gardados vacío, filtros inválidos, Historial, Axustes, copia de datos y error del visor en oscuro 390 × 844 y claro 320 × 640 con movimiento reducido y ampliación CSS. Gesto sintético de Tal día como hoxe y retorno de foco a año final correctos en ambos. Confirmación en castellano en una línea. Axe señaló cuatro colecciones por tamaño al faltar portadas. El texto auxiliar añade categoría, el nombre accesible reproduce el título. Sin infracción confirmada por voz. La lupa y los chips amplían su área táctil mediante pseudoelementos. En producción, cambio del sistema reflejado en fondo y barra y dos recortes cargados de ocho al inicio. Sin mediciones de campo ni validación de TalkBack, Pixel, WebAPK o PDF.

## Acciones recomendadas

1. $impeccable adapt para el foco con pie fijo.
2. $impeccable clarify para evitar fechas duplicadas.
3. $impeccable polish para verificar idiomas y temas.
