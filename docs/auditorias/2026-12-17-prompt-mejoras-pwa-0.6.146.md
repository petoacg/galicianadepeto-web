# Prompt de trabajo · Galiciana de Peto móvil · 0.6.146

Copia desde aquí en una sesión del proyecto. Se recomienda GPT‑6 con esfuerzo alto. Para un retoque localizado de textos basta esfuerzo medio.

## Encargo

Actúa como responsable de diseño y desarrollo de la PWA Galiciana de Peto. Revisa y resuelve en orden los hallazgos de la crítica del 17 de diciembre de 2026 sobre la 0.6.146. Comprueba primero la versión que se sirve hoy y marca lo que ya se haya solucionado. Trata los documentos de auditoría como evidencia histórica. Sigue mis indicaciones actuales y los criterios vigentes. Antes de programar traduce cada hallazgo a una acción del lector o del administrador, un síntoma reproducible y una condición de aceptación. Si una observación cae al reproducirla, anótala con el motivo. Entrega cambios por lotes que se puedan probar y revertir por separado. Publica únicamente los lotes que yo haya autorizado.

## 1. Preparar una línea de base

1. Lee en el repo privado `galicianadepeto-notas` los archivos `CLAUDE.md`, `PRODUCT.md`, `DESIGN.md`, `docs/mapa-de-sitios.md`, `docs/traspaso.md`, `docs/recomendacions-guia-tipografica.md` y la crítica adjunta. Confirma los archivos vigentes. Al mover recursos, actualiza el mapa. Conserva los cambios ajenos.
2. En `galicianadepeto-web` compara HEAD, origin/main, `pwa/src/version.ts`, el último CI «Publicar» y Pages. La versión de partida de esta crítica es `04ead8e`, con fuente en `3f47354`. Edita la fuente en `pwa/src`, nunca los ficheros compilados de la raíz. Mantén fuera del repo público asistentes, auditorías, credenciales, capturas, ZIP y datos privados.
3. Revisa las skills instaladas y lee su SKILL.md antes de usarlas. Usa `/impeccable critique` como guía de producto y `/impeccable audit` para evidencias técnicas. Las skills citadas después son herramientas propuestas según el problema. No ejecutes una cadena de rediseños. Mantén la identidad del archivo gallego, vieira, colores originales, papel a 6 px, tipografía actual, fondo oscuro del visor y el término «Nota de referencia».
4. Usa datos de prueba aislados. Prepara perfiles de primer uso y recurrente con 0 y 8 recomendaciones, 10 candidatas, notas, varias carpetas anidadas, términos OCR con y sin coincidencias, resultados extensos, una página sin texto, JPEG normal, TIFF grande y PDF. La carpeta de administración y su orden son privados. No publiques listados de prueba, no pidas claves ni abras el perfil real. Evita cambios en Apps Script. Su fuente vive en el repo privado.
5. Prioridad de comprobación en vertical — instalada, pestaña móvil y pestaña móvil con Fullscreen API. Comprueba por separado el modo de lectura sin barras del visor. Trabaja a 360, 390 y 412 px, al 100 % y al 115 %, gallego y castellano, oscuro y claro, con y sin movimiento reducido. Incluye una pasada a 320 px para detectar recortes. No dediques el trabajo a escritorio. El Pixel 10 físico lo prueba exclusivamente la persona responsable. Distingue emulación de observación real.

## 2. Atender los hallazgos por orden de impacto

Usa `ui-ux-pro-max` como segunda revisión de jerarquía, legibilidad y uso táctil. Contrasta cada sugerencia con el producto y la evidencia. La dirección visual vigente tiene prioridad. Las skills citadas son recomendaciones para este trabajo posterior.

### A · Hacer reconocibles las búsquedas

Apóyate en /impeccable clarify, interaction-design, fixing-accessibility.

- **F1 · P1 · Search.tsx 195–210**. El intervalo 1910–1920 sigue aplicado al sustituir la consulta y queda oculto. Resumir ámbito y filtros activos junto al recuento, con acceso a editar o quitar.
- **F2 · P1 · History.tsx 19–22 y 53–56**. Dos búsquedas de Ponte con Sucesos y Política se muestran iguales, incluidas las acciones de borrado. Añadir tema y lugar al resumen y al nombre accesible de las acciones.
- **F5 · P2 · History.tsx 19**. Una búsqueda de texto por fechas se llama Consulta do catálogo. Titular con el intervalo y conservar el ámbito real en la segunda línea.
- **F7 · P2 · Search.tsx 172–190**. Cada restricción se debe borrar por separado. Ofrecer Quitar filtros junto al resumen. Preservar el término y actualizar el borrador.

### B · Corregir la cápsula del visor

Apóyate en /impeccable adapt, fix-layout-shift, frontend-design.

- **F3 · P1 · Viewer.tsx y app.css 1124–1127**. La lupa se sale y 1/2 invade la flecha anterior. Permitir encoger la consulta, acotar match-sizer y reservar espacio estable para contador y flechas.

### C · Corregir errores y salidas alternativas

Apóyate en /impeccable harden, break-ui.

- **F4 · P2 · Search.tsx 212–214**. Catálogo sin resultados atribuye el vacío al OCR. Distinguir fichas y páginas. Sugerir variar autor o título, o buscar en texto completo.
- **F6 · P2 · Search.tsx 140–149, 172–180**. Seleccionar Sucesos solo devuelve el foco al término vacío. Explicar qué otro criterio hace falta. Confirmar las capacidades de la pasarela antes de cambiar la consulta.
- **F8 · P2 · Search.tsx 140, 172 y 184–189**. Guardar con años invertidos enfoca el término y desplaza los años fuera de vista. Llevar el foco al año conflictivo, relacionar el mensaje y conservar lo escrito.
- **F12 · P2 · Explore.tsx 50–58**. Sin showPicker, Escoller outra data abre el día de la tarjeta. Reproducido desactivando el método en Chromium. Proporcionar campo de fecha visible y accesible como alternativa, con rango válido y cancelación.

### D · Visibilidad y carga progresiva

Apóyate en /impeccable optimize, review-animations, fixing-motion-performance.

- **F11 · P2 · components.tsx 9–17, Search, Viewer y App**. Vieira vacía muy tenue en alta densidad. A DPR 2,625 el trazo calculado es 0,61 y el interior 0,44. Comparar un mínimo de trazo CSS a 2× y 3× en ambos temas. Conservar símbolo y área de 48 px. Es una apreciación visual, sin atribuir infracción WCAG.
- **F13 · P2 · Recomendacions.tsx y recoCrop.ts**. Por código, Publicando… cubre preparación en serie y envío. Si varias imágenes tardan, se desconoce el avance. Dar progreso por puesto cuando haga falta, distinguir preparación y envío. Mantener el aviso por puesto fallido y la lista publicada anterior.
- **F14 · P3 · OnThisDay.tsx, components.tsx, Explore.tsx y app.css**. Oportunidad por código. No todas las esperas de portadas equivalentes usan la pauta elegida por la persona responsable. Probar el papel con gdp-breathe solo en huecos de imagen pendientes. Mantener título legible y espacio fijo, sin demora artificial ni animación con movimiento reducido.

### E · Unificar rótulos

Apóyate en /impeccable clarify, /impeccable polish.

- **F9 · P3 · Home.tsx 68, Search.tsx 172, History.tsx 46**. Historial y As túas buscas llevan al mismo destino, también con lecturas. Unificar el rótulo o abrir la vista filtrada cuando se anuncien solo búsquedas.
- **F10 · P3 · About.tsx 102–108 y legal_gl.json**. Aviso legal aparece en la barra y en dos encabezados seguidos. Conservar el encabezado de navegación y una jerarquía sin repeticiones. Preservar el articulado.

Para B reproduce «mestre canteiro» y compara 1/2 y 99/100 con «Localizando…». Mantén las tres filas fijas y las flechas de 48 px. Al simular Android usa `convertSpToDp` y los valores `--sp-N` de `androidTextScale.ts`. Variar solo el tamaño de la raíz no reproduce esta escala. Comprueba los rectángulos de cada hijo y cada control aunque el ancho del documento sea correcto. Repite con teclado, resultados pendientes, sin coincidencias y lector sin barras.

## 3. Recorrer la app de principio a fin

| Paso | Qué revisar y dónde | Skills recomendadas y evidencia de aceptación |
|---|---|---|
| 1. Abrir, instalar, actualizar | `InstallGate.tsx`, `Fullscreen.tsx`, `App.tsx`, `updates.ts`, generador del service worker. Primer acceso, enlace profundo, reabrir, rechazar, volver desde segundo plano, actualización lista, sin red y caché antigua | `pwa-development`, `web-pwa-service-workers`, `/impeccable onboard`. Verificar que diálogos, teclado y avisos no se pisan. Atrás cierra una sola capa. La actualización conserva notas y contexto. |
| 2. Inicio y recomendaciones | `Home.tsx`, `Recomendacions.tsx`, `recoFrame.ts`, `recoCrop.ts`, `recoData.ts`. Caché vacía, lista que tarda, desaparece o cambia, imagen rota, pie y nota largos, vuelta a la misma tarjeta | `frontend-design`, `fix-layout-shift`, `performance-and-web-vitals`. Primera zona encuadrada con contexto 4∶3, página sin zona alineada arriba, obra completa desde la primera página. Cambiar orden o texto no altera el encuadre. Cambiar zona sí. Revisar consumo y apertura en frío y caliente. |
| 3. Buscar y volver | `Search.tsx`, `SearchHelp.tsx`, `History.tsx`, `searches.ts`. Buscar con y sin filtros, años, frases y tildes, modificar, teclado, cancelar, consulta lenta, cero resultados, error, búsquedas guardadas y lecturas | `/impeccable clarify`, `interaction-design`, `fixing-accessibility`. Distinguir vacío de error, preservar consulta, filtro, orden, foco y desplazamiento tras el visor. No enseñar una respuesta obsoleta. |
| 4. Explorar | `Explore.tsx`, `Timeline.tsx`, `Catalogue.tsx`, `OnThisDay.tsx`. Otro día, calendario, día exacto, aún en circulación, año, hemeroteca, cabeceras, colecciones, índices, ficha y vuelta | `gestures`, `/impeccable adapt`, `review-animations`. Cada enlace da el destino prometido incluso sin selector nativo. Comprobar fecha imposible, ausencia de datos, espera larga, reintento y llegada desordenada de portadas. |
| 5. Leer e investigar | `Viewer.tsx`, `pageImages.ts`, `pageGateway.ts`, `viewerGeometry.ts`, `Loupe.tsx`, `CropFrame.tsx`, `Clipping.tsx`, `downloads.ts`, `dossier.ts`. Abrir desde todos los orígenes, tocar, arrastrar, ampliar, OCR, saltar, girar página, copiar referencia, recortar, compartir, descargar o cancelar, PDF y fallos | `emil-design-eng`, `gestures`, `animation-performance`, `/impeccable harden`. Sin cambio de página accidental con zoom. Número impreso distinto del de imagen. Comentario y marca visibles sin taparse. Original intacto al descargar. Salir devuelve al punto anterior. |
| 6. Guardar y organizar | `Archive.tsx`, `FolderSheet.tsx`, `NoteEditor.tsx`, `storage.ts`, `folders.ts`. Guardar, anotar, salir con borrador, buscar, reordenar, mover entre carpetas, retirar, deshacer, borrar y cancelar | `mobile-native`, `break-ui`, `fixing-accessibility`. Probar nombres repetidos y largos, teclado, 4000 caracteres, 500 lecturas, selección múltiple, cuota agotada y sin red. Confirmar con datos sintéticos que nada se pierde ni se duplica. |
| 7. Configurar y recuperar | `About.tsx`, `BackupScreen.tsx`, `backup.ts`, avisos y licencia. Cambiar idioma, tema e historial. Exportar ZIP de prueba, previsualizar, resolver conflictos, combinar, cancelar o sustituir, fichero corrupto y formato antiguo | `/impeccable clarify`, `/impeccable harden`. Comprobar recuentos, qué entra y qué queda fuera, persistencia tras reiniciar y recuperación ante fallo sin tocar datos reales. |
| 8. Administrar | `AdminSection`, `ZonePanel`, `draftList`, `prepareCards`, `publishRecos` con pasarela simulada. Añadir, marcar hasta seis zonas, editar nota y comentario, elegir obra completa, mover del puesto 9 al 8, publicar y reintentar | `/impeccable audit`, `interaction-design`, `/impeccable harden`. Comparar vista previa y lectura pública. Solo las ocho elegidas, sin filtrar descartes ni borradores. Probar sin clave, error en una miniatura, red caída, doble toque y lista vacía. |

## 4. Unificar la carga que la persona responsable quiere conservar

Toma el vídeo de «Ver ese día» como referencia. En el segundo 2 ya se leen títulos y fechas. Del 5 al 9 cada portada ocupa su hueco sin mover el resto. Esos momentos son evidencia visual, nunca retardos programados. Reutiliza `Thumbnail waiting` y `gdp-breathe` de 1,6 s cuando se espera una imagen y se conoce su geometría. Mantén estático el texto, anima solamente el hueco, apaga la animación con movimiento reducido y enseña el fallo solo cuando sea definitivo. Si está en caché, muéstrala al instante. Evalúa similitud en resultados, colecciones, historial, Gardados y recomendaciones antes de extenderlo. No fuerces el efecto en el visor ni en operaciones de escritura. Apóyate en `review-animations`, `fix-layout-shift` y `fixing-motion-performance`.

## 5. Demostrar que mejora el conjunto

- Con `performance-and-web-vitals`, `lighthouse` móvil y `/impeccable optimize`, mide primero la versión sin cambios. Repite al menos cinco veces en las mismas condiciones por recorrido crítico. Separa inicio frío y caliente, caché y red, red limitada y ahorro de datos. Guarda mediana y rango, bytes por origen, peticiones, tareas largas, LCP, CLS y tiempo desde toque hasta página legible. Lighthouse de navegación no sustituye la medición de gestos, OCR o apertura del visor.
- Contrasta recomendación, resultado, Gardados y portada del día. Prueba toque inmediato, después de estabilizar la tarjeta y tras deslizar rápidamente. Comprueba una única descarga compartida por imagen, sin ocho originales de golpe, sin solicitudes pesadas de pasarela para páginas vecinas y sin expulsar innecesariamente la página de retorno. No ajustes la estrategia general para resolver un solo documento. Si empeora un recorrido, aísla el cambio y vuelve a medir.
- Con `fixing-accessibility`, comprueba nombre, rol, estado, foco visible y restaurado, orden de lectura, ampliación, área táctil real incluidos pseudoelementos, contraste y anuncios de espera, error y éxito. Distingue prueba automática de TalkBack real, reservado a la persona responsable. Revisa teclado y áreas seguras en los tres modos.
- Con `/impeccable polish`, compara antes y después y verifica que cada cambio tenga una razón concreta. Registra por ID evidencia, resultado, archivos, decisiones pendientes y cómo revertir. No cambies patrones aprobados solo por una preferencia del detector.

## 6. Validar y entregar

Ejecuta la receta vigente de `docs/traspaso.md`. Desde la raíz, `python3 .github/layout_apply.py` debe indicar «ya» en las cinco líneas. En `pwa` ejecuta TypeScript, `npm test` y la compilación real de Pages con la configuración del proyecto. Desde `probas` ejecuta `GDP_SITE=../pwa/experiments/apps-script-reference/build/pages/ npx playwright test --reporter=line`. Comprueba qué prueba se omite y por qué. La referencia de 0.6.146 es 65 unitarias y 146 de navegación superadas, una omitida. No relajes presupuestos ni expectativas para ocultar regresiones.

Si se autoriza publicar, revisa el diff completo y los archivos seleccionados. Commit en gallego, sincroniza sin pisar trabajo ajeno y sube a main. Deja que «Publicar» suba la versión. Espera al éxito de Pages del último SHA compilado y verifica HTML, service worker y recursos de producción. Solo entonces avisa a la persona responsable con la versión, pasos de actualización y una lista corta para el Pixel. Actualiza la documentación privada. Repite `/impeccable critique` y compara por hallazgo, incluidas las áreas que no se pudieron verificar.
