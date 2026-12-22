# UX Audit: Galiciana de Peto (PWA completa, versión 0.6.108)

**Perspective**: UX Engineer
**Date**: 14 dic 2026
**Plan**: la app tal como está publicada (no hay plan que revisar; se audita el producto entero, con foco en los viajes de un investigador que busca, lee, guarda y organiza).

## Cómo se ha hecho (y qué no cubre)

- Lectura de `PRODUCT.md`, `DESIGN.md` y las auditorías previas de `docs/revisiones/`.
- Recorrido en Chromium emulando un teléfono (Pixel 7, 1082 × 2200 de captura) sobre la web compilada, con Galiciana simulada: Inicio, Resultados, Gardados vacío, Historial vacío, Axustes, Explorar y sin conexión.
- Lectura del código de Gardados, Copia, Nota de referencia, avisos y diálogos.
- **No verificado**: el visor con gestos (zoom, arrastre, recortes), el estado «sin resultados» y el de «fallo del servicio» (el simulador siempre devuelve resultados), el comportamiento en el Pixel real, y VoiceOver o TalkBack. Lo que dependa de eso va marcado.
- Respeta las decisiones ya cerradas (paleta, vieira, «Nota de referencia», sin ejemplos en Inicio, landscape y letra al 200 % fuera de revisión). No propone cambiarlas.

## Plan Summary

Para quien la usa: una app instalable para buscar en Galiciana, leer páginas digitalizadas con OCR y guardarlas en cartafoles con notas. Todo lo guardado vive sólo en el navegador del teléfono.

## User Journey Map

| Paso | Disparador → Acción → Feedback → Resultado | Estado |
|---|---|---|
| Primer arranque | Abre la app → ve la caja «A túa busca», «Tal día como hoxe» con portadas reales y «Gardado hai pouco» con «Garda coa vieira» | OK |
| Entender la búsqueda | Sin ejemplos en Inicio (decisión 30 nov); los ejemplos están tras el «?» de la caja | WARN (coherente con lo decidido; la entrada real es «Tal día») |
| Buscar | Escribe → Resultados con «1 obra · 2 páxinas», extractos resaltados, orden y filtros | OK |
| Primer guardado | Ve la vieira sin etiqueta en cada resultado; aparece una vez un aviso «A vieira garda a páxina; «Nota» abre a súa Nota de referencia.» con «Entendido» | WARN (ver R1) |
| Guardar y organizar | Vieira → hoja de cartafol → aviso «Páxina gardada · Organizar» | OK |
| Nota de referencia | Abre el editor; el borrador sobrevive en la sesión; cerrar con texto sin guardar pregunta; fallo de guardado conserva el texto y da la causa | OK (el mejor flujo de la app) |
| Retomar | Gardados con cartafoles, «última: hoxe», portada de cada uno | OK |
| Gardados vacío | «O teu arquivo empeza coa primeira páxina», explica la vieira y ofrece «Ir a buscar» | OK |
| Quitar una página | En Resultados y visor: un toque + «Desfacer». En Gardados con selección: diálogo y sin vuelta atrás | FAIL (ver C2) |
| Eliminar un cartafol | Diálogo específico + «Desfacer» (nuevo en 0.6.106) | OK |
| Copia de seguridad | Sólo desde Gardados › ⋮ › «Copia dos teus datos»; nada la recuerda ni la anuncia | FAIL (ver C1) |
| Sin conexión | Banda «Sen conexión. Os teus gardados e notas consérvanse; os documentos precisan internet.» | OK |
| Error de servicio | Mensaje con causa, «Reintentar» y «Copiar detalles do erro»; sin cero resultados falso (según código y `PRODUCT.md`) | OK (no verificado en navegador) |
| Historial vacío | Explica que está apagado el historial de lectura y lleva a Axustes | OK |
| Visor | Gestos y barras | Sin verificar |

## Verdict: APPROVE WITH CHANGES

El flujo central está bien resuelto y los estados vacíos, de error y de conexión dicen qué pasa y qué hacer. Los dos problemas reales son de **reversibilidad y de datos**: lo que más vale al usuario (sus páginas y notas) vive en un solo sitio y hay una vía de borrado sin vuelta atrás.

## Critical Issues (Must Fix)

| # | Issue | Step in Journey | Impact on User | Fix |
|---|-------|----------------|----------------|-----|
| C1 | La copia de seguridad sólo se alcanza desde Gardados › ⋮, y nada la recuerda. Axustes no la menciona. El aviso «O navegador pode borrar o arquivo se precisa espazo» sólo aparece dentro de la propia pantalla de Copia. | Copia de seguridad | Quien nunca abre ese menú no sabe que existe, y sus notas dependen de que el navegador no limpie el almacenamiento. La pérdida sería silenciosa. | Añadir en Axustes una fila «Copia dos teus datos» que abra esa pantalla (sin diseño nuevo, igual que «Ver o historial»). Valorar además un recordatorio discreto a partir de cierto número de notas. Decidir contigo: toca un criterio de producto. Sin verificar si Chrome concede almacenamiento persistente a la app instalada. |
| C2 | «Quitar» varias páginas en Gardados (selección) es irreversible y se lleva las notas. En Resultados y visor, quitar una página ofrece «Desfacer» y el borrado de cartafol también. | Quitar una página | Un toque de más en «Quitar coas notas» pierde notas de investigación sin posibilidad de recuperarlas. Es inconsistente con el resto de la app. | Ofrecer «Desfacer» tras el borrado múltiple, reutilizando lo que ya hace `removeWithNote` en Resultados (restaura página, cartafoles y nota). El diálogo actual ya dice cuántas notas se pierden, así que es la única pieza que falta. |

## Recommendations

| # | Issue | Impact | Fix |
|---|-------|--------|-----|
| R1 | Icono de guardado (vieira) distinto del icono de la pestaña (marcador). La vieira no lleva etiqueta; sólo la explica un aviso único con «Entendido». | Quien descarta el aviso sin leerlo no relaciona la vieira con «Gardados». | La vieira es decisión de marca (se conserva). Opción mínima: repetir la explicación en el estado vacío de Gardados, que ya la cita, y en «Como buscar». Consultar antes. |
| R2 | Estados «sin resultados» y «fallo del servicio» no probados en navegador. | No se sabe si la explicación del OCR se ve completa en pantalla pequeña. | Añadir al simulador de pruebas una consulta sin resultados y pasarla por captura. |
| R3 | Descubribilidad de gestos del visor (zoom, recorte, barras con Intro) sin verificar. En Axustes sólo hay atajos de teclado, y sólo en escritorio. | Un usuario de móvil no tiene dónde aprender los gestos. | Revisar en el Pixel si hay alguna pista de gestos en el primer uso del visor; si no, valorar una sola línea en «Como buscar». Sin verificar. |
| R4 | El aviso «Desfacer» desaparece a los 4 o 10 s. | Con temblor, lectores de pantalla o distracción, puede perderse. | Ya mejorado con el foco por teclado en 0.6.108. En táctil se mantiene; sólo vigilar. |

## Nice-to-Haves

| # | Suggestion | Rationale |
|---|------------|-----------|
| N1 | En Axustes, agrupar las tres filas de instalación (Instalar, Lembrarme instalala, Pantalla completa) bajo un único encabezado ya existente. | Hoy son varias filas parecidas: la banda de Inicio, «Instalar GdPeto» y «Lembrarme instalala». |
| N2 | Tras restaurar una copia, el resultado ya recibe el foco (0.6.108); añadir un enlace directo a Gardados además de «Volver ao inicio». | Es lo siguiente que se quiere ver. |

## Interaction Consistency Check

- **Coherente**: avisos con `role="status"`, diálogos con acción específica («Quitar coas notas», «Substituír pola copia»), «Desfacer» en el mismo sitio, Nota con protección de cambios sin guardar, términos en gallego con equivalente en español.
- **Desviaciones**: el borrado múltiple de Gardados no ofrece «Desfacer» (C2) y la copia es la única función con su entrada escondida en un menú ⋮ (C1).

## Verdict Details

- Discoverability: CONCERNS (copia de datos, vieira sin etiqueta, gestos sin verificar)
- Flow Completeness: PASS
- Error Recovery: CONCERNS (borrado múltiple sin vuelta atrás)
- Feedback & Status: PASS
- Consistency: CONCERNS (un solo borrado sin «Desfacer»)
