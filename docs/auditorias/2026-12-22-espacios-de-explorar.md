# Espacios de Explorar: auditoría y arreglos (22 dic 2026)

Revisados con Impeccable (`audit`), Emil (`emil-design-eng`) y UI UX Pro Max: Explorar, Coleccións y sus familias, Son, Vídeo, Partituras, Arquivos persoais, Hemeroteca, por ano, Índices, fichas y la búsqueda dentro de cada colección.

## Puntuación (Impeccable, 0 a 4)

| Dimensión | Antes | Después | Por qué |
|---|---|---|---|
| Accesibilidad | 2 | 3 | El error del son no tenía salida. Ahora hay reproductor con nombre, teclado y avisos con `role=alert`. Queda el ajuste fino para lector de pantalla |
| Rendimiento | 3 | 3 | Nada se descarga hasta que hace falta; las portadas del portal se piden al acercarse. La app pesa unos 14 KB más |
| Tema y tokens | 3 | 4 | Un solo símbolo por tipo de documento; todo con variables, en claro y oscuro |
| Adaptación | 2 | 4 | «Consultar todo» se salía 20 px. Comprobado a 320 y 412 px, con la letra al 130 % |
| Integridad de la implementación | 1 | 4 | El son y el vídeo no se podían abrir, y había portadas de otras colecciones |
| **Total** | **11/20** | **18/20** | |

## Hallazgos

| Prioridad | Qué pasaba | Causa | Arreglo |
|---|---|---|---|
| P0 | Un disco o un vídeo abría el visor de páginas y acababa en error | Galiciana los entrega con la forma de un libro de una página | Se reproducen en su ficha. Un enlace antiguo al visor lleva también allí |
| P0 | Aun abriendo el archivo, el son no podía avanzar ni retroceder | Galiciana sirve los MP3 sin admitir trozos (`Range`) | Ruta nueva `/audio` en el servidor. Si falla, el archivo se pide directo a Galiciana |
| P1 | Libros, Mapas o Manuscritos enseñaban portadas de otra colección; Carlos Casares salía vacío | Identificadores repetidos y ajenos | Cada colección lleva una obra suya |
| P1 | Las grabaciones enseñaban el logotipo de una institución como si fuera su portada | Es la miniatura que da Galiciana | Se dibuja su tipo («Son») salvo que haya una imagen propia |
| P1 | Las fotos del portal conjunto salían sin portada | Sus tarjetas no la traen | Se pide a la ficha de cada una al acercarse |
| P1 | Buscar en una colección y encontrar una sola obra daba error | Galiciana salta a la ficha en lugar de dar una lista | El servidor sigue ese salto y la app enseña la obra |
| P1 | Una obra restringida decía al final que no tenía copia | El motivo no se leía | Aviso arriba, con el motivo |
| P2 | «Consultar todo» descolocado | Ancho completo más márgenes | Fila «Ver todas as obras» al final, y búsqueda arriba en las familias |
| P2 | «20 obras cargadas» no decía cuántas hay | No se leía el total | «20 de 6.578 obras» |
| P2 | Hueco entre el título y el autor | Altura mínima del título | Retirada; el esqueleto conserva la suya |
| P2 | Etiquetas en español en la ficha en gallego | Se pide la versión en español | Se traducen al mostrarlas |
| P2 | Símbolos distintos para lo mismo en Explorar y en Coleccións | Dos listas de iconos | Una sola, en `covers.ts` |

## Qué aporta cada skill

- **Impeccable**: terminar cada estado (cargando, vacío, restringido, fallo con salida) antes de adornar.
- **Emil**: el botón se hunde al 97 % en 160 ms; nada se anima con el teclado ni con movimiento reducido.
- **UI UX Pro Max**: nada suena sin pedirlo, controles de 48 px o más, errores con reintento y alternativa.

El vídeo usa los controles del teléfono: pantalla completa, envío a la tele y velocidad están donde la mano los espera.

## Segunda tanda: dos decisiones de la persona responsable

- **Números de la Hemeroteca en filas con miniatura**, como en Historial. Medido antes con Galiciana real: el índice de cada portada pesa unos 5 KB comprimido y tarda entre 0,5 y 2,5 s la primera vez. Un año tiene más de 300 números, así que sólo se piden las filas próximas, de tres en tres. Las que pasan deprisa ceden el turno.
- **La portada vuela también al abrir una ficha**, con la duración y la curva de entrada al visor. La cabecera de la ficha se pinta desde el primer fotograma con la portada tocada, y el resto llega después.

## Límites

- Comprobado con Galiciana real desde un servidor local y Chromium emulando un teléfono. No se ha probado en un teléfono físico.
- Los controles de la pantalla de bloqueo dependen del teléfono y no se han podido ver.
- Galiciana responde a veces con una página de control en lugar de la ficha. El servidor lo intenta tres veces; si persiste, la app lo dice y ofrece reintentar.
- Los Índices tardan casi un minuto porque ese es el tiempo de Galiciana. La pantalla ya lo avisa.
- Los nombres de los campos de la ficha usaban el azul de los enlaces sin ser pulsables. La persona responsable eligió el gris secundario el mismo día.
