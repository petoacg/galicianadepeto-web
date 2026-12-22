# Aplicación de la crítica global de la PWA 0.6.170

Origen: `2026-12-18-impeccable-critica-pwa-0.6.170-completa.md`. Encargo de la persona responsable: aplicar íntegramente los cinco hallazgos con los criterios específicos de Impeccable. Se han usado los playbooks `quieter`, `distill`, `layout`, `clarify`, el suelo de oficio y la pasada final de `polish`. Se conserva el mundo visual y todas las funciones existentes.

## Cambios

- F1, Gardados: la nota de cada página muestra dos líneas; la cita OCR y la búsqueda que la produjo se abren en «Detalles». La miniatura sigue abriendo la página; la nota se edita desde la fila; carpeta y menú siguen visibles.
- F2, Resultados: el número de obras y páginas queda como estado y «Opcións» como botón independiente. Cuando el resultado principal contiene una sola obra, esta no repite sus páginas: solo añade el número de extractos si existe. En grupos secundarios se conserva el recuento por obra.
- F3, Filtros: cuatro temas de entrada y «Ver todos os temas». Los ocho siguen disponibles. El tema elegido permanece visible al cerrar la lista y no pierde el foco al deseleccionarlo.
- F4, Visor: menú dividido en «Gardar e anotar», «Ler e exportar» y «Fonte». Nota y Cartafol quedan al principio; el zoom se presenta directamente con los controles de ampliar, alejar y ajustar. El resto de acciones y controles continúa accesible.
- F5, Explorar: Hemeroteca, Coleccións e Índices reciben resúmenes breves. La línea del tiempo se abre con «Explorar por ano» y conserva su estado al ir a un día y volver. Las vistas previas de colecciones ocupan menos alto y sus nombres se limitan visualmente a dos líneas; el nombre completo sigue en la etiqueta accesible.

## Comprobación

- Compilación y TypeScript correctos.
- 69 pruebas unitarias.
- 186 pruebas Playwright (8 tandas para evitar el cierre automático de Chrome del Mac). Se ajustaron pruebas de la disposición anterior y se añadieron recorridos de selección de tema y Detalles de Gardados.
- Capturas locales de 390 × 844: Explorar, filtros, resultados, menú del visor y Gardados con una nota larga. Se revisó lectura, jerarquía, barra inferior y ausencia de desbordamiento en estas vistas.
- `impeccable detect --scope layout`: sin hallazgos.
- `layout_apply.py`: cinco «ya».
- Pendiente de comprobación física por la persona responsable en el Pixel; Playwright no representa el color de la barra del sistema ni la respuesta táctil real.

## Decisión de producto

Se conserva la navegación móvil actual y se aplica revelación progresiva a información secundaria. No se modifica la paleta, el comportamiento de las pestañas ni la física del visor. Las cinco propuestas se han completado sin retirar funciones.

## Publicación

- Fuente: `8232bd2` («Aclarar as listas, os filtros e as accións de lectura»).
- Compilación y subida automática: `e73df20` («Publicar la web compilada»).
- Versión resultante: **0.6.171**.
- GitHub Actions `Publicar` y `pages build and deployment` del SHA compilado: **success**.
- Comprobación HTTP de GitHub Pages: sirven el módulo con `0.6.171` y el módulo que contiene «Ver todos os temas».
- Adjuntos locales `.codex-attachments/` no incluidos en el commit.
