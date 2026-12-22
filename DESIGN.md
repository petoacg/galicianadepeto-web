---
name: Galiciana de Peto
description: Archivo gallego contemporáneo, centrado en buscar, leer y documentar hallazgos.
colors:
  galiciana-blue: "#8DCAE6"
  galiciana-blue-deep: "#304E5C"
  galiciana-blue-light: "#225F7C"
  shell-celeste: "#7EC8E3"
  canvas: "#17191A"
  canvas-light: "#F3F3EF"
  surface: "#212425"
  surface-light: "#FCFCF9"
  surface-muted: "#303435"
  ink: "#F0F0EB"
  ink-light: "#202323"
  ink-muted: "#BEC2C1"
  selection: "#2C4451"
  outline: "#484D4E"
  reader-stage: "#1C1A17"
  reader-stage-light: "#D9D5CB"
typography:
  headline:
    fontFamily: "Roboto (Android, Windows) · letra del sistema de Apple (Mac, iPhone, iPad)"
    fontSize: "32px"
    fontWeight: 700
  title:
    fontFamily: "Roboto · letra del sistema de Apple"
    fontSize: "22px"
    fontWeight: 600
  body:
    fontFamily: "Roboto · letra del sistema de Apple"
    fontSize: "16px"
    fontWeight: 400
  label:
    fontFamily: "Roboto · letra del sistema de Apple"
    fontSize: "14px"
    fontWeight: 500
  scale-in-use: "12 · 14 · 16 · 18 · 20 · 22 · 24 · 28 · 32. Sin fraccionarios: lo que se pinta ya estaba en la escala salvo 13 px (→14) y 15 px (→16 en el texto de «Como buscar», 14 en su botón de ejemplo)"
rounded:
  extra-small: "4px"
  paper: "6px"
  small: "8px"
  medium: "12px"
  large: "16px"
  extra-large: "28px"
  capsule: "la mitad del alto: 20px en 40, 22px en 44, 24px en 48, 28px en la cápsula del visor"
spacing:
  scale: "4 · 8 · 12 · 16 · 24 · 32; 2 y 6 sólo dentro de lo pequeño"
  thumbnail-to-text: "16px"
  label-to-content: "8px"
  row-to-row: "16px"
  group-to-group: "24px"
  margin: "20px"
icons:
  badge: "16px"
  with-text: "18px"
  alone-or-row-start: "24px"
  tile: "28px"
  empty-state: "48px"
components:
  primary-action:
    backgroundColor: "{colors.galiciana-blue}"
    textColor: "{colors.surface}"
    height: "48px minimum"
  reference-note:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.medium}"
---

# Design System: Galiciana de Peto

 <!-- impeccable:design-map -->
Name: Galiciana de Peto
Colors: galiciana-blue #8DCAE6, galiciana-blue-deep #304E5C, galiciana-blue-light #225F7C, shell-celeste #7EC8E3, canvas #17191A, canvas-light #F3F3EF, surface #212425, surface-light #FCFCF9, surface-muted #303435, ink #F0F0EB (+5 more in the frontmatter)
Fonts: Roboto (Android (headline); Roboto · letra del sistema de Apple (title, body, label)
Spacing: scale 4 · 8 · 12 · 16 · 24 · 32 (2 y 6 sólo dentro de lo pequeño), thumbnail-to-text 16px, label-to-content 8px, row-to-row 16px, group-to-group 24px, margin 20px
Radius: extra-small 4px, paper 6px, small 8px, medium 12px, large 16px, extra-large 28px
Icons: badge 16px, with text 18px, alone or opening a row 24px, tile 28px, empty state 48px
Map: pwa/src/
Map: probas/
Map: pwa/src/theme.ts
Map: pwa/src/app.css
Map: probas/gusto.spec.mjs
Map: pwa/src/main.tsx
Map: pwa/src/layers.ts
Map: pwa/tests/manifest.test.ts
Full: docs/design-completo.md (read a section when you need its detail)

## Color y jerarquía en móvil

El fondo oscuro es grafito y las superficies elevadas ganan luminosidad. En claro, el fondo es gris papel y los paneles se acercan al blanco. La vieira identifica Gardados. El azul señala la acción principal, la selección, el foco y enlaces concretos. Los hallazgos OCR usan amarillo y las carpetas mantienen su indicación ámbar. Los controles seleccionados conservan su icono, marca o posición del interruptor.

El reparto del azul mantiene la referencia gallega y permite reconocer jerarquías y acciones. Comprueba los fondos y superficies de ambas guías con `node docs/herramientas/comprobar-paleta.mjs` desde la raíz del repositorio.

**Al simplificar listas, menús y ajustes, identifica primero las acciones y los datos repetidos.** Da a cada uno una presencia clara, conserva visible la acción principal y deja una entrada reconocible para cada función secundaria. El objetivo es leer menos de un vistazo y seguir haciendo todo desde esa parte de la app.

En las listas de páginas guardadas, la nota comparte el fondo de la fila. El lápiz junto a su texto abre el editor. La referencia bibliográfica se distingue por tamaño y color secundario. Las filas se separan con una línea fina.

## Prioridad de plataformas

- **Se diseña, se prueba y se decide en este orden: 1) la PWA instalada en el móvil, 2) el navegador del móvil, 3) el escritorio. Cuando dos chocan, gana la de arriba. El escritorio solo tiene que funcionar y no romperse: no se le dedican pases de pulido propios ni se cambia nada del móvil para favorecerlo.**
  Por qué: el proyecto es «de peto», no «de escritorio»; para el escritorio ya está la Galiciana original.

**Toda maqueta parte de la pantalla real de la PWA móvil donde se usará la propuesta.** Muestra el recorrido hasta la función y la pantalla resultante con las decisiones funcionales y visuales aplicadas. Buscar, Explorar y Gardados conservan su navegación inferior. Así se compara lo que se gana o se pierde en la app real.

## Arranque

La pantalla `#gdp-splash` de `index.html` repite a mano el claro y el oscuro (`#17191A`, `#F3F3EF`, `#8DCAE6`, `#2C4451`, `#DCEAF0`, `#505658`) y un radio de 2 px en la barra. Existe antes de `app.css`, así que no puede usar los tokens. El texto de fallo en claro (`#505658` sobre `#F3F3EF`) pasa 4.5:1.

- **En el iPhone, la app instalada nunca usa `apple-mobile-web-app-status-bar-style` `black-translucent`: `black` en tema oscuro y `default` en claro (se aplica al arrancar y al cambiar de tema).**
  Por qué: con la barra translúcida, iOS difuminaba el título del visor y la vieira. Android y los navegadores no leen esta etiqueta. Lo vigila `probas/gusto.spec.mjs`.

- **En pantallas táctiles (`pointer: coarse`), las barras de arriba y la de abajo son opacas, del color `--surface`, sin desenfoque. Separan del contenido sus filetes: el de arriba aparece al hacer scroll y el de abajo está siempre. Con ratón siguen translúcidas con desenfoque de 16 px. Vale también para la app instalada y para la franja de arriba en pantalla completa.**
  La barra de pestañas y el área segura inferior dibujada por la PWA comparten la superficie opaca del tema de Axustes. En oscuro usan grafito `#212425` y en claro, blanco papel `#FCFCF9`. El texto, los iconos y la selección siguen la misma paleta. La cabecera y la cápsula del visor usan esa superficie. El escenario del visor usa gris piedra cálido `#D9D5CB` en claro y `#1C1A17` en oscuro. Se aplica al facsímil y al fondo del PDF. El estado de carga sigue el tema y el escaneo conserva su color original.

La primera apertura usa «Escuro». Una elección explícita prevalece sobre la apariencia del teléfono. «Como o teléfono» responde a sus cambios. Al cambiar el tema se actualizan juntos los controles, el área segura y los metadatos de color de la ventana. El manifiesto conserva su dirección e identidad y declara la superficie oscura inicial. Se revalida en red y queda disponible sin conexión. Cuando Android reserva la franja fuera de la página, Chrome puede conservar el color de la instalación hasta renovar su WebAPK. La PWA carece de una API para adelantar esa renovación o imponer allí el color de cada cambio de tema.
  Por qué: en Android el desenfoque se recalculaba en cada fotograma del scroll y daba tirones (auditoría y `mobile-native`, 13 dic). Diseño de `emil-design-eng`: se decide por la capacidad del dispositivo, no por su nombre.
 <!-- Lo vigila `probas/barras.spec.mjs` -->
- **Todo cambio en barras, fondos o colores del sistema se comprueba también como app instalada (`display-mode: standalone`) y en pantalla completa, en claro y oscuro, no solo en el navegador.**
  Por qué: ha fallado dos veces lo mismo: en el navegador se veía bien y en la app instalada no.
 <!-- Lo vigila `probas/barras.spec.mjs` (las cuatro barras, instalada y pantalla completa) -->

## Escalas: iconos, espacios, radios y letra (0.7.58, 22 dic 2026)

La persona responsable eligió cada escala con las respuestas de Emil, Impeccable (layout) y UI UX Pro Max delante. Rigen fuera de la Mesa y del visor, que conservan sus medidas. Las vigila `pwa/tests/disposicion-fonte.test.ts`.

- **Iconos por función:** 18 junto a un texto; 24 solos o abriendo una fila; 16 en sellos y junto a letra de 12; 28 en mosaicos; 48 en estados vacíos. Excepción: la vieira de Resultados, a 22. El tipo `IconSize` de `components.tsx` no deja escribir otro tamaño en `MaterialIcon`.
  Por qué: el tamaño junto al texto ya era discreto y correcto; lo que faltaba era una sola regla para todos.
- **Espacios de 4 en 4**, con 2 y 6 sólo dentro de lo pequeño (sellos, etiquetas, pares de icono y dato). **De la miniatura al texto, 16 en todas las listas**, y el filete empieza donde el texto. El margen de pantalla sigue en 20.
- **Radios:** 4, 8, 12, 16, 28 y la cápsula, siempre por variable (`--md-shape-*`, `--shape-pill-*`), y 6 para el papel (`--shape-paper`). El 14 desaparece: la tarjeta de Estoxo pasa a 16 y los botones de Recortar, a 12.
- **Letra:** nada por debajo de 12 ni a 13. El dato de «Gardado hai pouco» sube a 14 y el de las obras sin portada, a 12.
- **La letra crece con la del teléfono (22 dic):** todo tamaño se escribe con su variable `--sp-*`, y esa variable tiene que estar en la lista de `main.tsx`; si falta, ese texto se queda quieto. Lo que no quepa baja de línea: nada se sale ni se corta al 200 %. El 13 de la Mesa y del visor queda fuera a propósito. Lo vigilan `disposicion-fonte.test.ts` y `probas/audit-0.7.75.spec.mjs`.
- **Colores:** los que se repetían sueltos tienen variable (`--page-white`, `--scrim-plain`, `--passage-*`, `--pen-*`). La paleta no cambia.
- **Excepciones a propósito:** en la Mesa y el visor, la letra de 13, el radio 21 y los espacios de 3, 5 y 9; los 11 y 15 que compensan un borde de 1 px; los 3 alrededor de la casilla; los radios diminutos (1, 2, 3 y 7), el 10 de los focos sobre papel, el 6 de las teclas y el 18 del botón del aviso; los negros de máscaras y sombras.

## Espacio

- **Todo bloque de una pantalla (buscador, contador, rejillas, avisos, listas) empieza en el margen de 20 px (`--md-margin`). Si las tarjetas llevan margen propio, el contenedor lo descuenta: `padding` del contenedor + margen de la tarjeta = 20 px.**
  Por qué: un desfase de pocos píxeles entre el buscador y lo que hay debajo se ve como un descuido. Lo vigila `probas/gusto.spec.mjs` en la rejilla de una colección.

- **Bajo la cabecera sólo hay dos medidas (22 dic 2026): 16 px en listas y buscadores (Resultados, Historial, Explorar, Coleccións, Hemeroteca, Índices, un día, Gardados) y 24 en lo que se lee o se ajusta (Inicio, fichas, Axustes, ayuda, copia, aviso legal).**
  Por qué: había ocho medidas entre 0 y 52, y al pasar de una pantalla a otra el contenido subía y bajaba. Lo vigila `probas/pulido-final.spec.mjs`.
- **El texto de un botón sin caja empieza y acaba en el margen; lo que sobresale es su zona de toque.** Vale también para la primera columna de «Lectura e fonte», donde el icono va en el margen.
- **Las filas de una lista no llevan caja:** cartafoles, subcartafoles, Hemeroteca, Índices, Historial y números comparten margen, filete y «›». Las filas que se deslizan a los lados llegan al borde de la pantalla, también el abecedario y los meses de la Hemeroteca.
- **Lo seleccionado lleva el mismo marco en Resultados y en Gardados:** 2 px del color principal y radio 8, sin fondo, con 8 px de aire hasta la miniatura y hasta el marco siguiente. Se dibuja dentro del hueco de la fila: al elegir no se mueve nada. Al seleccionar, en las dos pantallas responde la fila entera, no sólo la casilla.
- **En Axustes toda fila mide al menos 64 px,** plegada o no, con un filete entre filas y la flecha en el margen derecho. El dato va a la derecha si es corto y debajo del título si es una frase.
- **Un fondo al pasar por encima (`:hover`) va siempre dentro de `@media (hover:hover)`:** en el móvil la última fila tocada se quedaba marcada.

- **Un solo buscador en toda la app (`ClearableField`), con la forma del de Inicio: el campo ocupa la fila; al final, «?» (Como buscar) mientras está vacío y × cuando hay texto; y el cuadrado azul con la lupa para enviar, dentro del campo. Gardados lo tiene siempre a la vista y filtra al escribir, sin cuadrado azul. Nada se anima salvo la etiqueta y la pulsación.**
  Por qué: había cuatro buscadores distintos (crítica del 13 dic, noche, F6); la cápsula «Buscar» aparte del 6 dic queda fundida en el campo. Lo vigila `probas/anchos.spec.mjs`.

- **Gardados abre con un estante, no con una lista: arriba, «Todo o gardado» en una tarjeta (`--surface-high`, radio 16) con las tres últimas páginas guardadas en miniatura, un poco giradas como recortes; debajo, el título «Cartafoles» con «Novo» a la derecha y los cartafoles en filas sin caja, con la miniatura en el margen de 20 px. Cada cartafol lleva la miniatura de su página más reciente con la carpeta ámbar como sello; si está vacío, la carpeta ámbar sola. Los filetes empiezan en el texto. El buscador está siempre visible. Dentro de un cartafol, lo mismo: «Subcartafoles» con «Novo» y las mismas filas con miniatura (con su desplegable si tienen más dentro), y cada obra en un bloque redondeado con sus páginas dentro.**
  Por qué: «parece una lista apilada sin más»; todas las filas pesaban igual y ninguna enseñaba lo guardado, que son páginas de periódico (`/impeccable` layout, 13 dic).
- **Dentro de un cartafol no hay ninguna fila suelta «Novo subcartafol», tampoco al final de las páginas cuando no tiene subcartafoles: se crea desde su ⋮ (o desde «Novo» en «Subcartafoles», si los hay).** Sólo el primer nivel de Gardados sin cartafoles enseña «Novo cartafol» como fila.
- **Los cartafoles tienen un orden fijo, el que guarda el lector (`fav_folders`): ni la actividad ni entrar y volver lo cambian, y los subcartafoles siguen el mismo orden en Gardados y en la hoja «Gardar en». «Reorganizar» (en el título «Cartafoles» o «Subcartafoles») pone en cada fila ↑, ↓ y «Mover a…» (dentro de otro cartafol o al primer nivel) y no abre el cartafol hasta «Feito». El ⋮ de un cartafol lleva «Novo subcartafol», «Renomear», «Mover a…» y «Eliminar»; no hay filas sueltas de «Novo subcartafol».**
  Por qué: el orden por actividad movía los cartafoles cada vez que se entraba en uno.
- **Todas las vistas de cartafol tienen la misma cabecera: buscador; luego el recuento con «Seleccionar» a la derecha, en la misma línea, y debajo «Con nota» y «Orde» (a la derecha). En las tarjetas de obra el título y la fecha ocupan todo el ancho; las acciones (cartafol, Nota, ⋮) van en su propia fila.** El texto de «Seleccionar» y de «Orde» acaba en el margen de 20 px, no su caja.
  Por qué: la misma lista cambiaba de aspecto según por dónde se entrara, y con las acciones al lado el título quedaba en una columna de una palabra.

- **«Gardar en» y «Mover a…» son el estante de Gardados en una hoja, no listas ni menús.** «Gardar en»: arriba la propia página como recorte (o las tres primeras si son varias) con «Gardar en» y la obra · página; debajo una tarjeta tranquila «Todo o gardado · Sempre está aquí» con ✓ fijo; luego «Cartafol actual» (tonal, a un toque, sin repetirse debajo si no tiene subcartafoles); luego el título «Cartafoles» con «Novo», y un solo bloque redondeado con cada cartafol, su portada (la página más reciente, la carpeta ámbar de sello) y su recuento. Los subcartafoles van plegados tras el botón de 48 px del final; sólo se abren solos las ramas que llevan a un cartafol marcado o al actual, y una rama plegada dice «N marcados dentro». Las casillas, en una sola columna al final. «Mover a…»: hoja «Mover «X»» con su portada y «Agora en…»; «Primeiro nivel» primero si está dentro de otro; el cartafol donde vive, marcado «Está aquí» y sin tocar; un toque en un destino lo mueve y cierra la hoja. La cabecera de las dos hojas queda fija al desplazar.
  Por qué: el menú de «Mover a…» se salía por arriba de la pantalla, tapaba las filas que movía y hacía saltar la lista (vídeo de la persona responsable, 14 dic), y «Gardar en» apilaba todos los niveles sangrados a la vez. Skills: `impeccable layout`, `emil-design-eng`, `mobile-native`; el arrastre de la hoja (`gestures`) no cambia. Lo vigilan `probas/reorganizar.spec.mjs`, `capas.spec.mjs` y `gardar-en.spec.mjs`.

## Estados

- **Regla común para listas, búsquedas y visor:** separar estado de carga, ausencia confirmada, error recuperable y falta de conexión. Un fallo nunca se presenta como «sin resultados» ni como «sin texto». Contextualizar el estado vacío con la consulta/filtros; reservar la silueta durante la carga cuando evite saltos; conservar página, filtros, selección y datos locales si algo falla; ofrecer reintento solo si la causa puede ser transitoria, y una salida útil cuando no lo sea. En móvil, el estado debe caber, anunciarse y permitir recuperar el foco sin mover de forma innecesaria las acciones. Criterio verificado en 0.7.15: [19 pruebas focalizadas y límites](docs/auditorias/2026-12-19-cierre-estados-0.7.15.md).

- **Cuando Galiciana no devuelve datos (colección vacía, ficha sin campos), nunca se deja la pantalla en blanco ni un hueco callado: aviso «Galiciana non devolveu…» (`.catalogue-nodata`) con botón «Reintentar».**
  Por qué: había pantallas que no acababan de cargar y no se podía saber si seguían cargando, si habían fallado o si no había nada.

- **Un solo bloque de error (22 dic):** los fallos de red usan `Status` con `remote` en todas las pantallas: icono, qué pasó, qué sigue a salvo, «Reintentar» de contorno y «Copiar detalles do erro». No se escribe otro a mano. Los textos propios de la app (visor, son y vídeo, cita, recorte y «Comprobar» versión) sólo hablan de la conexión cuando el dispositivo está sin red: acaban con `tryAgain()` (`network.ts`). Lo vigila `probas/erros-iguais.spec.mjs`.
- **Una espera larga se explica (22 dic):** a los 3 s, «Galiciana está tardando máis do habitual…» (`useSlow`). En una colección va en la línea del recuento, que ya está reservada, y los huecos llenan la pantalla con el latido de siempre. Lo vigila `probas/critica-0.7.74.spec.mjs`, como las cuatro reglas siguientes.
- **Enlaces que salen de la app (22 dic):** todos acaban en el icono de salida (`External`), sin escribir «navegador»; sólo se subrayan las palabras.
- **Elegir entre vistas (22 dic):** una sola forma, la cápsula de 48 px (`.archive-segments`), en Índices y en Cronoloxía.
- **Abecedario (22 dic):** una fila que se desliza y, con «Todas as letras», las 27 a la vista en una cuadrícula que se despliega ahí mismo. Al elegir una, se recoge y la fila queda centrada en ella.
- **Ficha (22 dic):** autor y año bajo el título, desde el primer fotograma si se viene de una tarjeta. El título no se repite entre los datos. Un término técnico va detrás de su explicación: «Con dereitos de autor · In Copyright (InC)».
- **Flechas (22 dic):** hacia abajo, despliega ahí mismo y gira al abrir; «›», cambia de pantalla.
- **Los errores recuperables (Status, Resultados, listas del catálogo) llevan «Copiar detalles do erro» junto a «Reintentar»: copia versión, fecha, app instalada o navegador, el texto mostrado y el técnico (`CopyErrorDetails`, `components.tsx`; el técnico lo guarda `errorText` en `api.ts`). No copia lo que se buscó ni lo que se leía. El botón dice «Detalles copiados» o «Non se puido copiar» durante 3 s y vuelve.**
  Por qué: auditoría DX (hallazgo 7): con la app en manos del público, los informes de fallos llegarían sin detalles.
- **Los atajos del visor se listan en Axustes («Atallos de teclado»: ← → pasar de página, + − ampliar, / buscar, Intro barras, Esc cerrar) sólo con `(hover:hover) and (pointer:fine)`; en el móvil no se ven.** No añaden ni cambian atajos: documentan los que ya había.
  Por qué: auditoría DX (hallazgo 6): existían y nadie los descubría. Escritorio es prioridad 3: una sola sección, sin pase de pulido propio.
- **Eliminar un cartafol (con sus subcartafoles) ofrece «Desfacer» en el aviso de abajo, como quitar una página de Gardados: devuelve los cartafoles a su sitio en el orden fijo y cada página a sus cartafoles. Lo que cambió entre medias (cartafoles nuevos, páginas ya quitadas de Gardados) se respeta (`deleteFolder` → `FolderUndo`, `restoreFolder` en `storage.ts`). La confirmación previa se conserva.**
- **Con teclado, el foco no se pierde ni deja fuera lo que acaba de aparecer.** El aviso con «Desfacer» le da el foco al botón (sólo si la entrada es de teclado) y no se cierra mientras lo tiene; en «Copia dos teus datos», al acabar de guardar, abrir o cancelar el foco vuelve al botón de antes, y la vista previa y el resultado reciben el foco en su título. Por qué: los botones se desactivan mientras trabajan y el foco caía a la página, y el aviso, al final del documento, caducaba antes de poder llegar con Tab.
- **Todo lo que borra páginas o notas se puede deshacer, venga de donde venga.** Quitar páginas desde Gardados (una con nota o varias) deja el aviso «Páxina e nota quitadas» o «N páxinas quitadas» con «Desfacer», que devuelve cada página con su nota y sus cartafoles, sin pisar una nota más nueva. Por qué: Resultados, el visor y eliminar un cartafol ya lo ofrecían y sólo Gardados perdía las notas sin vuelta atrás.
- **La copia de los datos tiene entrada propia en Axustes** («Os teus datos › Copia dos teus datos»), además de Gardados › ⋮. Por qué: los datos viven sólo en el navegador y la copia era lo único que los protege; no puede depender de un menú que quizá nunca se abra.
- **Una busca sin resultados se prueba con una consulta propia del simulador (`consultaBaleira`), a 320, 360 y 412 px y con una palabra larga sin espacios.** El texto de «Nada con «…» nas páxinas de Galiciana» rompe la palabra en vez de salirse por el borde. Por qué: la primera comprobación sólo medía la caja y no veía el texto cortado; la prueba mide el texto mismo.
- **Los gestos del visor se explican en «Lectura e fonte» (el título o ⋮ del visor), en una entrada recogida «Axuda», no en Axustes.** La fila dice ya, sin abrirla, «Lupa de lectura, achegar e pasar de páxina»; al abrirla (mismo despliegue que «Datos da publicación», sin animación con teclado) va primero la lupa (dedo quieto), luego achegar y pasar de página. Con ratón no hay lupa: muestra Ctrl + rueda, + y −, ← y →. Se recoge cada vez que se abre la hoja. Axustes conserva sólo «Atallos de teclado» con ratón. Por qué (20 dic): achegar y pasar de página no necesitan explicación y la lupa sí; Axustes no era el sitio donde la gente se entera. La hoja va encima: la página no cambia de altura. Lo vigila `probas/capas.spec.mjs` («Lectura e fonte» lleva la Axuda…).
- **La pestaña «Gardados» lleva la vieira como icono (rellena si está activa, de línea si no), la misma de «Gardar páxina»; el marcador queda sólo para «Busca gardada» en Historial.** La vieira de la pestaña no hace la animación de confirmación de guardar (`still`): las pestañas se pulsan muchas veces al día. Por qué: guardar con la vieira y encontrar lo guardado bajo un marcador eran dos símbolos para una sola idea.
  Por qué: auditoría DX (hallazgo 8): el diálogo explicaba bien, pero la acción no tenía vuelta atrás.
- **Una página que la pasarela no puede traer por grande (más de 2,8 MB, C3) se dice al momento y con salida: «Esta páxina é demasiado grande para traela ata aquí. Podes vela en Galiciana.» y «Abrir en Galiciana» (la página en el visor de Galiciana, en otra pestaña). No se reintenta, porque fallaría igual, ni hay barra de carga; la cápsula sigue pasando páginas.**
  Por qué: auditoría de la pasarela del 15 dic: esa imagen tardaba hasta 85 s en base64 y a veces no llegaba; mejor un no rápido con salida que una espera sin explicación (`emil-design-eng`, rendimiento percibido). Lo vigila `probas/pasarela-imaxe.spec.mjs`.
- **Un error dice qué pasa con los datos del lector y qué puede hacer; nunca texto de parser, claves internas ni español suelto en la interfaz gallega.**
  - Importar un archivo que no es una copia da un solo mensaje («Este ficheiro non é unha copia válida de Galiciana de Peto. Os teus datos actuais non cambiaron. Proba con outro ficheiro ou fai unha copia nova en Axustes.»); el detalle técnico va a `console.warn` (`importFailure` en `backup.ts`). Se conservan, porque ya hablan al lector, «A copia está danada…» y los límites de tamaño (`BackupMessage`).
  - Una búsqueda que la pasarela no admite (dato no válido, demasiado larga, sin consulta) dice «Revisa a busca…», nunca «erro inesperado»: reintentarla falla igual. «Inesperado» queda para las excepciones de verdad (`friendlyError`, `api.ts`).
  - Un guardado que falla añade la causa probable con `storageCause()` (`storage.ts`): espacio del dispositivo y datos del sitio bloqueados por el navegador. Vale para el fallo de la transacción, «Gardar a busca» (Historial) y la Nota de referencia. El error original del navegador va a la consola.
  Por qué: la auditoría DX del 14 dic. Quien restaura una copia dañada no sabía si sus datos seguían a salvo, y el «inesperado» invitaba a repetir lo que no sirve. Lo vigila `pwa/tests/mensajes-erro.test.ts`.
  - Hallazgos de esa pasada que no se tocan: «Non se puido reordenar.» (`storage.ts`) es una comprobación de la lista, no un fallo de guardado, y la causa de espacio no le cuadra. Un error de navegador que llegue como excepción síncrona de `put` (no por la transacción) sigue pudiendo enseñar su texto en inglés en el editor de Nota. El tope de JS de la primera carga (`publicada.spec.mjs`) subió a 753 KB por estos textos y a 756 KB por los tres añadidos de interfaz.

## Auditoría de diseño (14 dic)

- **Nada de texto por debajo de 12 px.** `--md-label-s` (años de la línea del tiempo) pasó de 11 a 12 px.
- **Los anillos de foco alrededor del papel llevan radio 10**: el papel es de 6 y el anillo se separa 4, así que son concéntricos. Vale para «Tal día como hoxe», las Recomendacións da casa y `.day-page-issue` (14 dic; antes 8).
- **El borde de la tarjeta vacía «Novo cartafol» usa `--md-outline` (≥ 4:1)**; los filetes y bloques con texto siguen con `--md-outline-variant`, que es un separador y no un límite de control.
- **Letra redondeada a la escala (14 dic):** los valores heredados de las reglas viejas (`.95rem`, `1.075rem`, `1.2rem`, `1.9rem`…) pasaron a 12/14/16/18/20/32. Todos estaban tapados por reglas nuevas, así que no cambió nada visible; lo que sí cambió: 13 → 14 px (colecciones y nota de Explorar, barra de busca del visor) y 15 → 16 px en el texto de «Como buscar» (su botón de ejemplo, a 14). Medido antes y después en 11 pantallas: sólo esos cambios; sin desbordes a 320 y 412 px. Quedan los 22 radios (casi todos concéntricos o cápsula) y el campo de búsqueda sin borde (1,3:1), por la decisión de tener un solo buscador: no se cambian sin preguntar.
- **El informe midió mal una cosa:** las zonas táctiles de `Coleccións` e `Índices do catálogo` (Explorar) eran de 56 px, no de 24; la medición fue con el elemento fuera de pantalla.
  Por qué: `docs/revisiones/audit-as-design-eng.md`.
- **CSS huérfano retirado (14 dic):** `.catalogue-query-field`, `.archive-bulk`, `.folder-sheet-done`, `.history-off` y `.m3-filled-button.search-go` (10 reglas) no aparecían en ningún `.tsx`, ni en el bundle, ni en las pruebas. `.catalogue-collections` se queda: la clase se construye en `Catalogue.tsx` (`catalogue-${screen}`). `Tile` y `ts` eran comentarios, no clases. Medido: batería igual (119 y 1 saltada).
- **CSS muerto por pantalla (14 dic):** se instrumentó la batería entera (119 pruebas) para apuntar cada clase que llega a pintarse; de las 556 clases del CSS, 126 nunca aparecieron. 118 son estados reales que las pruebas no recorren (copias, recorte, lupa, ficha, guía de instalación…) y se quedan. Ocho no las pone ningún `className` ni `classList`: `.home`, `.continue`, `.legal`, `.list`, `.loading`, `.lead`, `.scope` y `.featured`. Eran nombres de la web antigua: hoy Inicio es `.native-home` y «Continuar lendo» es `.native-continue`. Se quitaron sus 19 reglas, y `.catalogue-page>.loading` se quitó del selector que compartía con `.error`. Ojo al buscar: las palabras sueltas como `home`, `list` o `full` salen en el código como rutas, roles ARIA o textos, así que hay que mirar dentro de `className`, no el texto entero. Medido: batería igual (119 y 1 saltada).
- **Radios repasados uno a uno (14 dic):** se midió con la batería entera el radio que de verdad pinta cada elemento, con su alto. Se normalizan cuatro: los botones (relleno, contorno y texto) pasan de 20 a 24, cápsula exacta en sus 48 px, como ya eran `.inline` y los del panel de zonas; las casillas de Accións del visor (`.viewer-action-tile`) pasan de 20 a 16 (grande); el icono de los vacíos (`.native-empty-icon`) pasa de 10 a 12, y la hoja `.modal` del catálogo (letra, año, imagen) pasa de 20 a 28, como las demás hojas. Se quedan, a propósito: 28 en hojas, diálogos y la cápsula del visor (superficies que llegan del borde; 28 es un criterio del visor); los radios propios de M3 en menú (4), aviso (4), campo con contorno (4) y casilla (2); las cápsulas y detalles diminutos (barra de progreso 2, línea del tiempo 3/1, flecha del consejo 2), y el papel, aparte.
- **El papel lleva siempre radio 6 (14 dic, decidido con `emil-design-eng`; desde el 22 dic también en Coleccións, fichas, Historial y números, y en la portada que vuela):** miniaturas de resultados, vista previa de Gardados, «Tal día como hoxe», esqueletos, imagen de página, portadas y recortes del estante, y el recorte de la cabecera de «Gardar en». Son páginas impresas, no controles: no siguen la escala 8/12/16 de la interfaz, sino una sola forma de papel con cualquier tamaño, la que ya tenía el estante. Antes había 4, 6 y 8. Un anillo de foco alrededor del papel suma su separación: 6 + 4 = 10. En el pulido del mismo día se extendió a las portadas que se habían quedado fuera: «Tal día como hoxe» y «Gardado hai pouco» en Inicio, «Continuar lendo», las Recomendacións da casa, la cabecera y el estante de Explorar (antes 8 y 12).
- **Arreglos de la auditoría técnica (14 dic):** los párrafos del Aviso legal parten las palabras demasiado largas (`overflow-wrap:break-word`): la dirección del aviso de Galiciana se salía 143 px a 320 de ancho. En Explorar, la cabecera de la línea del tiempo puede ocupar dos líneas: el año y «N números» nunca se parten, y «Arrastra para cambiar de ano» baja entero a la línea de abajo, a la derecha, cuando no cabe. Los tres controles de 40 px que marcó la auditoría (la lupa y «Instalar» de Inicio, los chips) ya respondían en 48–54 px gracias a su `::before`: se midió con toques en pantalla, no la caja. Lección: medir el área de toque con `elementFromPoint`, nunca con la caja.
- **CSS sin declaraciones muertas (14 dic):** se quitaron 69 declaraciones que el mismo selector, en el mismo contexto (`@media`, `@supports`), volvía a poner más abajo y por tanto nunca ganaban, y las 19 reglas que quedaron vacías. Se comprobó comparando el estilo calculado de cada elemento antes y después (11 vistas, claro y oscuro, 412 y 320 px): idéntico. No se fundieron los 175 selectores repetidos ni se quitaron los `html body`: entre una aparición y otra hay reglas de otros selectores que dependen del orden, así que moverlos cambia lo que gana. Eso sólo se puede hacer a mano, por bloques, con la misma comparación.
- **Selectores repetidos fundidos (14 dic):** de los 104 selectores que aparecían más de una vez en el mismo contexto, 20 se fundieron en una sola regla. Sólo se movió una regla cuando ninguna de las que había entre sus dos apariciones tenía la misma especificidad, apuntaba a la misma caja (el elemento o su `::before`/`::after`) y tocaba una propiedad de la misma familia (`padding` con `padding-left`, `font` con `line-height`, `top` con `inset`…). Sólo en ese caso decide el orden; en los demás gana la más específica, esté donde esté. Comprobado: 13.150 cajas con el mismo estilo calculado en 15 vistas, claro y oscuro, a 412, 320 y 1280 px. Los 84 que quedan sí dependen del orden y se dejan: fundirlos cambiaría lo que se ve.

- **Axustes › Acerca de:** la versión va 4 px bajo el lema y el párrafo que sigue, 16 px bajo la versión (antes iban pegados).
- **Crítica integral de móvil (14 dic):** PWA instalada, navegador y pantalla completa, oscuro y claro, letra al 100 y al 115 %. Falsas alarmas que conviene recordar: las capturas de página entera de Playwright (`fullPage`) cambian la emulación táctil y enseñan «Atallos de teclado» en lugar de «Xestos no visor»; y sembrar los Gardados con la página abierta deja «Gardado hai pouco» vacío hasta recargar. Para la letra al 115 % no vale `html{font-size}`: hay que dar los `--sp-N` multiplicados, como hace `androidTextScale.ts`.

## Contenido

- **Las listas de cosas guardadas o consultadas (Gardados, Historial, Lendo) enseñan la página con una miniatura de periódico, no un icono genérico; el icono, como mucho, va de sello sobre la miniatura.**
  Por qué: lo que se guarda son páginas y se reconocen por la imagen, no por un nombre junto a una carpeta («parece una lista apilada sin más»).

- **Al entrar en una colección sin buscar, la lista pide solo obras con copia digital (`busq_objetosmultimedia=true`). Las demás aparecen al buscar.** Vale solo para las colecciones.
  Por qué: una pared de «Sen miniatura» parece una app rota y no lleva a nada que se pueda leer.
- **Las tarjetas de obra llevan bajo el título una línea «autor · año» cuando Galiciana los da (OpenURL `rft.au`/`rft.aucorp`/`.autor`, cuatro cifras de `rft.date`). Si no los da, no se pone nada en su lugar.**
  Por qué: el título solo no basta para distinguir obras parecidas.

## Movimiento: un solo criterio (22 dic 2026)

Esta sección manda sobre las notas de movimiento anteriores de este archivo. La física del visor, la cápsula y el latido de las portadas mientras cargan no cambian. Mapa pantalla por pantalla: [docs/auditorias/2026-12-22-movimiento-un-criterio.md](docs/auditorias/2026-12-22-movimiento-un-criterio.md).

**Lo que se ve es material, no efectos.** Cada cosa sale de donde se tocó, ocupa su sitio empujando a lo demás y vuelve por el mismo camino. Si se cambia de idea a la mitad, da la vuelta desde donde está. Ninguna pantalla se queda sin transición y ninguna estrena una propia.

| Qué pasa | Cómo se mueve | Pieza | Tiempo |
|---|---|---|---|
| Se entra en un sitio (otra pantalla, una colección, una publicación, un índice, un cartafol, el visor) | La nueva entra por la derecha y pasa por encima; la vieja cede un cuarto y se oscurece un poco | `withTransition` (`travel.ts`) + `placeKey` | `--motion-route` 380 |
| Se vuelve con el botón | La de arriba se aparta hacia la derecha; la de abajo ya estaba | `withTransition` | `--motion-route` 380 |
| Se vuelve con el gesto del teléfono | Lo mueve el teléfono; la app no añade nada | `systemMoved` (`layers.ts`) | el del sistema |
| Se cambia de pestaña | Una se funde sobre la otra, sin dirección | `withTransition` | `--motion-route-tab` 280 |
| Se abre una portada | Toda miniatura a la vista viaja a su sitio y vuelve a su tarjeta, esté o no cargada la página | `data-cover` | `--motion-viewer-arrival` 420 |
| Llegan datos que faltaban | Una ola: seis filas como mucho, con separaciones que menguan (`WAVE`) | `useContentArrival` | `--motion-route` 380 |
| Algo se despliega bajo su botón | La altura se abre como un cajón y empuja lo de abajo; la flecha gira a la vez | `Reveal` + `Chevron`; `<details class="folds">` con `.fold` | `--motion-reveal` 320 / `--motion-reveal-exit` 240 |
| Una fila se quita, vuelve o cambia de orden | Las demás se deslizan a su sitio; la que se va se apaga donde estaba | `Glide` | `--motion-glide` 320 / `--motion-leave` 160 |
| Se abre un menú | Crece desde su botón y se recoge hacia él | `.m3-menu` + `useExit` | `--motion-menu` 260 / `--motion-menu-exit` 170 |
| Se abre un diálogo | Sube y se asienta; al cerrar, baja un poco | `.m3-dialog` + `useExit` | `--motion-dialog` 300 / `--motion-dialog-exit` 200 |
| Sale una barra de selección o un aviso | Sube desde el borde de abajo y vuelve a él | `PickBar`, `NoticeSnackbar` | 300 / 180–200 |
| Se abre una hoja | Sigue el dedo; sube 460 y baja 300 | `Sheet` | `--motion-sheet` / `--motion-sheet-exit` |

Reglas:

1. **Dos curvas.** `--ease-out` para lo que aparece o responde; `--ease-drawer` para lo que viaja o se despliega. En código, `EASE.out` y `EASE.move` (`motion.ts`). `EASE.hold` es sólo para la pantalla que se deja mientras se monta la siguiente. El visor conserva la suya.
2. **Los tiempos son los `--motion-*`.** La salida dura menos que la entrada y es más sencilla.
3. **Una entrada por conjunto.** Si se despliega el panel, sus filas ya están dentro. Si llega la pantalla, su contenido viene con ella.
4. **Todo se puede interrumpir.** Transición CSS, o animación que parte del valor en pantalla. Nada bloquea un toque ni espera a que acabe otra cosa.
5. **Teclado: sin animación. Movimiento reducido: como mucho un fundido breve,** sin viaje ni ola; lo que se despliega cambia al instante.
6. **Transform y opacidad.** La única excepción es la altura de lo que se despliega (`grid-template-rows`), porque lo de abajo tiene que moverse con ello.
7. **Lo que no se mueve, a propósito:** cambiar el orden, el filtro o la letra de una lista entera (es otra lista: un baile de filas no se puede seguir); las filas de un menú; cada miniatura al terminar de cargar (parpadeo); los datos que se están leyendo.

8. **Las pantallas son hojas sobre una mesa.** Nunca se pasa por una pantalla vacía ni por negro: mientras se monta la nueva se ve una copia quieta de la vieja (`pageCopy.ts`). Una portada se entrega cuando ya se ha posado, con la página entera debajo.
9. **Una acción, una animación.** Una tarjeta nueva que abra el visor o una ficha lleva `data-cover`. Lo que el sistema ya movió no se mueve otra vez.
10. **Un aviso, un sitio.** Hay uno como mucho, siempre sobre la barra de abajo, y no se mueve con la pantalla que cambia. Con el teclado abierto, la barra se aparta en cualquier campo (`typing.ts`).
11. **Los bordes laterales son del teléfono.** Un dedo que empieza a menos de 28 px de un lado no pasa página en el visor (`CROP_GUTTER`) ni cuenta como toque en ella: no esconde los controles. Un dedo que frena una lista no ilumina lo que tiene debajo.
12. **Atrás cierra lo de arriba sin foto vieja.** En Android, menús, hojas, diálogos y el Subliñador se cierran con la petición de cierre del sistema (`CloseWatcher`, en `useBackDismiss`), sin paso en el historial. Con ese paso, el gesto enseña una imagen que el navegador tomó antes de abrirlos. Donde no exista `CloseWatcher`, y en escritorio, sigue el paso en el historial. En las pruebas, `atras(page)` hace de teléfono; `page.goBack()` sólo mueve el historial.

Lo vigilan `pwa/tests/movemento-criterio.test.ts`, `probas/movemento.spec.mjs` y `probas/viaxe.spec.mjs`. Un desplegable, una lista o una capa nuevos usan estas piezas, no otras.

## Interacción

- **Antes de compartir una versión con el público se repasa con `docs/prompt-pulido-publico.md` (pulido de `/impeccable polish`): todas las pantallas, primero como app instalada (también en pantalla completa), luego en el navegador del móvil y, por último, que el escritorio no se rompa; en claro y oscuro, con la letra al 100 % y al 115 %.** Del primer pase (14 dic) salieron tres reglas: «Tal día como hoxe» lleva radio 16 cuando no toca los bordos (≥ 860 px); el cursor de escritura es `--primary` y los párrafos usan `text-wrap: pretty`; con teclado, el campo de busca no dibuja su anillo cuando el foco está en un botón de dentro; un botón de guardar hace lo que decía al tocarlo («Gardar» nunca quita una página), y Resultados recuerda qué estaba guardado para no enseñarlo un instante como «Gardar» al volver. El pase sobre la app instalada (14 dic, con `display-mode: standalone` activado también en JS) confirmó que en ella desaparecen la franja «Instala a aplicación», el botón de pantalla completa de Inicio y la fila «Instalar» de Axustes; los botones de texto sueltos alinean su texto, no su caja, con la columna.
  Por qué: pulido previo a compartir la app con más gente.

- **Toda lista que pueda medir más de dos pantallas lleva «Arriba» (`BackToTop` en `components.tsx`): una píldora que sale al subir tras bajar mucho, se esconde al bajar, lleva al principio de golpe con el foco en el título y cede el sitio a un aviso o a la barra de selección. Resultados tiene la suya; el resto de pantallas la comparten desde `App.tsx`.**
  Por qué: en una lista larga, volver arriba a mano obliga a rehacer todo el recorrido.
 <!-- Lo vigila `probas/arriba.spec.mjs` -->

- **Volver a una pantalla devuelve a la misma fila, no a los mismos píxeles (22 dic).** Cada fila de una lista lleva `data-place` y `place.ts` la coloca donde estaba desde el primer fotograma. Una lista nueva lo lleva también. No se tapa un salto con un fundido.
  Por qué: las filas fuera de pantalla tienen altura estimada y los mismos píxeles pueden ser otra fila.
 <!-- Lo vigila `probas/volta-ao-sitio.spec.mjs` -->

- **Cuando un gesto táctil es de la app (la lupa del visor), no aparece el menú del sistema (`contextmenu` con `preventDefault` en táctil) y solo se mueve lo que manipulas: ni la página ni el facsímil.**
  Por qué: el menú de imagen de Chrome y el desplazamiento de la página rompen el gesto.

- **En el visor, ocultar las barras no crea un paso en el historial: Atrás vuelve directamente a la pantalla de origen. Un toque en la página o «Mostrar controis de lectura» devuelve las barras en la página que se está leyendo. Pasar páginas nunca crea retrocesos repetidos.**
  Comprobado en un teléfono real el 18 de diciembre.
  Por qué: la persona responsable mostró que el paso añadido obligaba a retroceder dos veces aunque ocultar las barras fuera un simple toque. En el navegador, el modo de pantalla completa es una preferencia de presentación de la sesión, independiente del historial. Lo vigilan `probas/visor-atras.spec.mjs` y `probas/pantalla-completa.spec.mjs`.
- **En Inicio, a pantalla completa del navegador, la franja «Instala a aplicación» lleva el color de las barras (`--surface`), el de la zona de la cámara: cámara, franja y cabecera se leen como una sola banda, como en el visor. Fuera de pantalla completa conserva su tono (`--muted-surface`). Al irse la franja con el scroll, la cámara sigue en `--surface` como en el resto de pantallas; no se sigue el scroll.** La app instalada no tiene esta franja.
  Por qué: la zona de la cámara era `--surface` y la franja de debajo `--muted-surface`: dos tonos juntos. Lo vigila `probas/pantalla-completa.spec.mjs` (claro y oscuro).
- **Pantalla completa del navegador (18 dic, 0.6.162):** comportamiento nativo de Chrome y del sistema. Con el modo activo, los botones internos de la app navegan manteniéndolo. Atrás del sistema puede revelar las barras o salir de pantalla completa según el navegador; la ruta no se modifica por esa salida. Sólo una acción explícita de pantalla completa la activa. La PWA instalada conserva el funcionamiento propio de su ventana. El teclado mantiene sus posiciones y el alto visible medido por `visualViewport`. La persona responsable prefiere que el usuario instale la aplicación o use los botones internos antes que interferir en los gestos del sistema. Véase `probas/pantalla-completa.spec.mjs`.
- **Actualizaciones (18 dic):** la PWA busca versiones al entrar y al volver. Aplica una que esté lista en el arranque o cuando Inicio/Axustes estén disponibles y sin edición, publicación, capas o pantalla completa. El worker exige ser el único cliente de su ámbito antes de activarse automáticamente. Una versión instalada se confirma una vez con el aviso y el número. La comprobación manual sigue en Axustes. El shell almacenado abre sin esperar a la red. Desde el 22 dic, el cambio espera a que Inicio no esté pidiendo nada, y lo que se pide de fondo (`inBackground`, en `updates.ts`) espera al cambio: si coinciden, Chrome deja la versión nueva atascada. La pantalla no queda bloqueada más de 2 s; si el cambio llega más tarde, se recarga en el siguiente momento libre.
- **En el paso de página u otro arrastre directo, el contenido sigue al dedo.** Al soltar, continúa desde la posición alcanzada. El scroll conserva la física nativa. Tocar una pestaña utiliza la transición de navegación definida para las pestañas. El objetivo es que se perciba continuidad entre la mano y lo que se mueve en pantalla.
- **Navegación, listas, desplegables y capas:** véase «Movimiento: un solo criterio (22 dic 2026)». Las listas recuperadas desde memoria no repiten la espera ni la entrada escalonada, y Gardados enseña un esqueleto mientras se lee la primera copia local.
- **Arranque en el toque (21 dic, revisado el 22):** al tocar, la pantalla vieja empieza a irse en ese mismo fotograma y la nueva se monta en la tarea siguiente; una copia quieta sigue el movimiento desde donde iba. Si vuela una portada, la portada espera en su sitio hasta despegar; al volver, las barras del visor se van primero. Nada espera a que React termine para empezar a moverse. Con teclado, cambio inmediato; con «reducir movimiento», un fundido de 140 ms. Medido en el [informe de fluidez](docs/auditorias/2026-12-21-fluidez-animaciones.md) y en [ir y volver](docs/auditorias/2026-12-22-ir-y-volver.md).
- **Pantalla completa (pulido del 14 dic, `/impeccable polish` + `mobile-native`, `gestures`, `fix-layout-shift`, `emil-design-eng`):**
  - Lo que hay bajo la cámara lleva el color de lo que tiene debajo: en el visor, en la pantalla completa del navegador, la franja de arriba es la barra del visor (`--reader-bar`), no el escenario, y la barra y la franja se leen como una sola banda. Con los controles ocultos (`quiet`) la franja se funde con las barras, con los mismos tiempos (se van en 0,12 s y vuelven en 0,16 s, `--ease-out`), y el escenario llega arriba del todo. `.app` lleva la clase `quiet` para eso.
  - Nada del visor suma otra vez `env(safe-area-inset-top)`: el visor ya empieza debajo de la zona segura (instalada, por el relleno de `.app`; en pantalla completa, por `--fullscreen-top`). El botón de salir de `quiet` va a 12 px del borde de arriba del visor y respeta el recorte lateral al girar.
  - Con el teclado no se anima nada al salir de `quiet` (barras, franja, botón y zonas), y el foco pasa a la página que se lee, no se pierde: las flechas siguen pasando páginas.
  - El botón de salir de `quiet` responde al pulsarlo como los demás (`scale(.97)`; sin escala con «reducir movimiento»).
  - Medido: entrar y salir de `quiet` no mueve la página ni un píxel; la pantalla completa del navegador (Inicio y visor) mueve el contenido una sola vez, en el mismo fotograma del toque; en `quiet` la página sigue al dedo 1:1 y deslizar pasa páginas sin salir de `quiet`; Atrás vuelve a la pantalla anterior. Al girar, `--visible-height` sigue el alto visible y `quiet` se conserva.
  - **Un dedo puede encadenar páginas sin esperar a que acabe el giro.** Mientras gira, la capa de la página que sale (`.turn-layer.leaving`) recoge el toque y se lo pasa al visor; la página que llega se coge donde va. Y si la imagen de la página nueva aún no está lista, un arrastre claramente horizontal pasa de página igual (ampliar, mover y la lupa sí esperan a la imagen). Antes, un deslizamiento en los primeros ~150 ms caía en `.viewer` y el navegador lo cancelaba. Los muelles y los umbrales no cambian.
  Por qué: la pantalla completa se comporta igual en todas las pantallas. Lo vigila `probas/pantalla-completa.spec.mjs`.
- **Mientras llega el índice de páginas de la obra (METS), ningún visor dice que la obra acaba ahí.** Vale para todos (Resultados, Gardados, Hemeroteca, Inicio…):
  - La barra fina de carga bajo la cabecera (`.viewer-progress`) sigue hasta que el índice llega o falla, no sólo mientras cargan la imagen o las marcas. Es la única señal de «aún viene algo».
  - Mientras llega el índice, el número de la mesa conserva su tinta normal. El total pendiente sigue en el nombre accesible.
  - «›» (y «‹» si no es la página 1) siguen vivas. Pulsarlas, o las flechas del teclado, **apunta el paso**: la flecha queda en `--primary` y la página pasa sola en cuanto llega el índice, con el giro de siempre (sin animación si fue con teclado).
  - Deslizar sigue al dedo 1:1, sin la resistencia del final, con una hoja en blanco asomando; al soltar más allá del umbral, la página vuelve y el paso queda apuntado. La resistencia (`rubberband`) significa sólo «no hay más páginas». Los muelles y los umbrales no cambian.
  - El paso apuntado se olvida si el índice falla (sale el aviso con «Reintentar» y las flechas se apagan), y al ampliar, recortar, marcar zonas o buscar.
  - Los índices se piden de antemán, juntos en un lote de la pasarela (versión 27, `indexesAhead` en `works.ts`), sólo donde es muy probable abrir: Gardados (las 25 obras guardadas más recientes), Inicio («Tal día como hoxe», «Continuar lendo» y las 6 de «Gardado hai pouco») y el día elegido en la Hemeroteca (los números que salieron ese día, hasta 12). Nunca en las listas largas del catálogo (pedir decenas para abrir una) ni sin red o con ahorro de datos; lo que ya está en el dispositivo no se vuelve a pedir.
  Por qué: en el vídeo de la persona responsable, en Gardados la página cargaba, no se podía pasar y nada salvo «Páx. 4 / …» en gris decía que hubiera más: se podía abandonar la publicación creyendo que se había acabado. En Resultados se veía la barra sólo porque coincidía con la carga de las marcas. Decisión con `emil-design-eng` (`ask-emil` no estaba instalada). Lo vigila `probas/indice-en-camino.spec.mjs`.
- **Con la página ampliada, arrastrar mueve la página y nunca la pasa. En el borde se detiene: no hay resistencia ni retorno elástico. Sus cuatro esquinas pueden quedar quietas a la vista, con 16 px a los lados y el pie al menos 8 px por encima del panel flotante. Para pasar de página: doble toque para encajarla y deslizar, o las flechas.**
  Por qué: el rebote permitía ver momentáneamente las esquinas, pero al soltar el dedo las escondía bajo el panel. El visor comparte esta regla en búsqueda, Gardados, recomendaciones y pantalla completa. El gesto ampliado no debe pasar página.
 <!-- Lo vigila `probas/visor-atras.spec.mjs`. -->

- **Al guardar una página, el aviso es siempre «Páxina gardada · Organizar», en Resultados y en el visor, salvo la primera vez en el dispositivo: «A túa primeira páxina. Está en Gardados · Organizar»** (17 dic, crítica F14, la persona responsable: mantenerlo; quien guarda por primera vez aún no sabe dónde queda; `pageSavedText`, `FolderSheet.tsx`; prueba en `gardar-en.spec.mjs`). El cartafol en el que se está trabajando (abierto ahora o en la última media hora) va primero en la hoja «Gardar en», en una fila tonal con «Cartafol actual», a un toque; si no tiene subcartafoles no se repite debajo.**
  Por qué: «Engadir a [cartafol]» salía por una regla que no se veía y escondía la opción general. Un aviso con un solo botón y siempre el mismo se aprende; las dos opciones viven en la hoja (`/impeccable`, 14 dic). Lo vigila `probas/gardar-en.spec.mjs`.
- **Detalles con carácter, sacados del propio mecanismo de la app (`/impeccable delight`, 14 dic):**
  - Sin conexión, el aviso no es un callejón: dice «Os teus Gardados ábrense sen conexión» y lleva «Abrir Gardados» (vieira quieta) junto a «Reintentar». Vale para Resultados, las listas de Galiciana, el visor y «Tal día como hoxe» (`OfflineWayOut`, `components.tsx`). **Salvo en el visor de una página guardada** (17 dic, crítica F3): allí «Abrir Gardados» devolvía a donde se venía, a una imagen que tampoco está en el dispositivo; dice «Esta páxina vese cando volva a rede.» y lo que está a salvo («A túa nota e os teus cartafoles están a salvo.», o sólo la nota, o los cartafoles, o «Segue nos teus Gardados.»), con Reintentar y, si hay nota, «Ver a nota» (abre la Nota, que funciona sin red). Es verdad: lo guardado y sus notas se abren sin red (`publicada.spec.mjs`).
  - Vibración por década en la línea del tiempo: QUITADA el mismo día. Ni con 8 ms ni con 20 ms (sin depender de «reducir movimiento») se notaba en el teléfono de pruebas (14 dic). No se vuelve a proponer vibración web en la línea del tiempo.
  - En «Tal día como hoxe», los tres aniversarios llevan «hai N anos» en una línea propia, en color principal y con el mismo peso. La persona responsable pidió el 17 dic igualarlos al de 100 años; sustituye la distinción de aniversarios redondos del 14 dic.
  Por qué: se aprobaron las tres propuestas. Lo vigila `probas/deleite.spec.mjs`.

- **Organizar es una sola hoja (critique de `/impeccable` + `emil-design-eng`, `gestures`, `mobile-native`, `fix-layout-shift`, 14 dic):**
  - Tras la vieira, «Páxina gardada · Organizar» abre la hoja «Organizar»: arriba la fila «Nota de referencia» (Engadir/Editar, con las dos primeras líneas de la nota), debajo «Todo o gardado» y los cartafoles. La nota se escribe encima de la hoja y al guardarla se vuelve a ella. Al guardar una nota desde ⋮ › Nota, el aviso es «Nota gardada · Organizar», a la misma hoja. El menú ⋮ no cambia. **Salvo dentro de un cartafol** (17 dic, crítica F6): el ⋮ de una página que está en ese cartafol añade «Sacar deste cartafol» entre «Organizar en cartafoles» y «Quitar de Gardados»; la saca sólo de ahí (sigue en Gardados con su nota y sus otros cartafoles) y avisa «Páxina sacada de «X» · Desfacer». Antes sólo se podía «Quitar de Gardados», que borra también la nota.
  - La hoja («Organizar» y «Gardar en», también «Mover a») tiene altura fija (`min(78dvh, 100dvh − 72px)`): crecer en cartafoles desplaza la lista dentro, la hoja no sube. Se cierra con «Feito» («Cancelar» en Mover) a la altura del pulgar en la cabecera, además del tirador, Atrás y tocar fuera.
  Por qué: escribir una nota de referencia también es organizar; dos avisos obligaban a elegir y el segundo quedaba por el camino largo. La hoja crecía con cada cartafol y sólo se cerraba desde el tirador. Lo vigila `probas/organizar.spec.mjs`.
- **Mesa de traballo / Mesa de trabajo (0.6.190).** La cabecera abarca el documento y la cápsula pertenece a la página. Para decidir dónde añadir un control, comprobar si puede cambiar la consulta o los resultados de toda la obra.
  - La lupa superior y el atajo / abren «Buscar no documento». Mostrar los folios ya conocidos en Resultados y destacar el actual. Bajar el teclado conserva el panel. El usuario decide si quiere completar la revisión del texto. Nunca iniciar un barrido de la obra al abrir la lupa.
  - El panel superior conserva su consulta al editar o borrar la local. Elegir un folio copia el término a la página y enfoca la primera coincidencia localizable. Plegar el panel sin elegir conserva la lectura. Los estados de revisión, pausa, ausencia de texto y reintento pertenecen arriba.
  - Integrar el rótulo «Mesa de traballo» en la navegación, en tinta secundaria sobre el número, sin reservar otra barra. Mantener Subliñador y Estoxo rotulados y al alcance del pulgar. La hoja con lupa abre «Buscar nesta páxina» abajo. Cuando hay término, ese botón se integra en la fila de coincidencias con su contador.
  - **Señalética de la búsqueda local (0.6.192):** la fila mantiene su altura al buscar, mostrar el resultado o una incidencia. No añade debajo mensajes visibles de palabras: en el contador aparece la barra de progreso, `0/0` cuando la ausencia está confirmada o un icono de información si hay detalles. El icono abre la explicación y permite reintentar o editar cuando corresponda; los lectores de pantalla reciben el estado completo. Con movimiento reducido el indicador es estático.
  - Las flechas verticales recorren sólo la página y vuelven al inicio o al final. Con menos de dos coincidencias se desactivan. Las horizontales pasan una página. Nunca añadir a la mesa la lista de otras páginas, el estado del barrido ni la acción de buscar en toda la obra.
  - Respetar el tamaño de letra elegido. Cuando falta anchura, agrupar las herramientas en una línea adicional antes de partir sus nombres. Mantener áreas táctiles de al menos 44 × 44 px y foco visible en ambos temas.
- **La busca en la página vive mientras se escribe: se abre con el teclado y se cierra cuando el teclado se va (Atrás, su flecha, tocar la página), además de con «Buscar» o Esc. Al cerrarse vuelven la barra de la busca («palabra 1/8», que se toca para editar) y la cápsula. Mientras el teclado está arriba sólo tapa la página: el marco no encoge ni la página se mueve. Sin teclado en pantalla (escritorio), el campo sigue abierto hasta «Buscar» o Esc.**
  Por qué: en el vídeo de la persona responsable, al bajar el teclado el campo quedaba abierto, tapaba el alto de la página y escondía la cápsula, y sólo se cerraba enviando; con el teclado, la página encogía y volvía a saltar. Decisión con `emil-design-eng` (un modo que se abre con el teclado se cierra con él; nada salta por un teclado). Lo vigila `probas/visor-busca-teclado.spec.mjs`.
- **En la mesa, el × del campo de busca local quita busca y marcas de una vez y deja el campo abierto y vacío mientras se escribe (al bajar el teclado se cierra); ya no hay ligazón «Quitar busca e marcas». La lupa de la cabecera está siempre.**
  Por qué: el × borraba las marcas pero la barra seguía ofreciendo «Quitar busca e marcas» como única salida.
- **Al empezar un recorte, el marco deja 28 px (`CROP_GUTTER`) a cada lado: la página se encaja más estrecha y las asas quedan fuera de la zona de Atrás del sistema (~24–32 px). Con la página ampliada, el recorte puede abarcar más de una pantalla: dos dedos acercan y desplazan el papel, y arrastrar un asa hacia un borde hace avanzar el papel para seguir ampliando el marco. El marco permanece ligado a la misma región de la imagen.**
  Por qué: la persona responsable mostró que el límite de pantalla impedía ampliar la zona elegida después de hacer zoom. La protección de los bordes se conserva al abrir el recorte; durante la ampliación prima poder alcanzar el contenido completo. Solo la persona responsable confirma el gesto en el Pixel 10.
 <!-- Lo vigila probas/organizar.spec.mjs. -->
- **El recorte también se puede ajustar sin arrastrar:** «Axustar bordos» despliega el borde superior, derecho, inferior o izquierdo y dos botones de 48 px para reducirlo o ampliarlo en pasos del 2 % de la imagen. Las asas aceptan flechas de teclado (Mayús, 5 %) y cada paso anuncia la posición al lector de pantalla. El control queda plegado por defecto; no cambia el gesto principal ni la referencia del archivo.
  Por qué: el arrastre era el único modo de modificar los cuatro límites, pese a que las asas parecían botones. La alternativa de un solo puntero y teclado sigue la revisión `ui-ux-pro-max` de la 0.6.150. La persona responsable confirma la comodidad y TalkBack en el Pixel 10.
 <!-- Lo vigila probas/organizar.spec.mjs (toques, teclado y 320 px). -->
- **En Índices y Por título, la carga y el error van dentro de los resultados, bajo «Resultados de…», en el estilo de remoto (sin la barra de progreso que cruzaba la cabecera). «Copiar detalles do erro» incluye el texto técnico del último fallo (de menos de 2 min).**
  Por qué: la barra atravesaba el diseño y el error copiado no decía nada. La causa de que no carguen es Galiciana: su SPARQL tarda ~51 s en cualquier consulta (medido el 14 dic, incluso `LIMIT 3`), y Apps Script lo corta.

## Prueba de rotura (15 dic, `/break-ui`)

Datos extremos pero verosímiles (títulos de 200 caracteres, cartafoles de 60 caracteres en 5 niveles, nombres sin espacios, 0 · 1 · 1284 elementos), a 412 y 320 px, claro y oscuro, letra al 115 %. Arneses sólo de desarrollo: `probas/rotura-estante.mjs`, `probas/rotura-app.mjs`, `probas/rotura-resultados.mjs`.
- **La cabecera de «Organizar» y «Gardar en» lleva el título corto de la publicación (como la cabecera de grupo de «Todo o gardado»), en 2 líneas como máximo, y debajo, en una línea propia, la fecha y la página.** El título entero, en el `title`. Por qué: el título entero de Galiciana ocupaba 11 líneas a 320 px y, como la cabecera queda fija, se comía media hoja.
- **Dentro de un cartafol, la ruta bajo el título termina con el propio nombre del cartafol, y el icono va en la primera línea.** En un cartafol del primer nivel la ruta sólo sale cuando el título tuvo que cortarlo. Por qué: el título se corta en 2 líneas y el nombre entero no se veía en ningún sitio (cumple la regla del 6 dic).
- En Reorganizar, los nombres ocupan hasta 2 líneas; en el Historial, la búsqueda hasta 3 y los detalles hasta 2 (entera en el `title`); los títulos de obra sin espacios de una colección se parten; «1 obra cargada» y, con 0, sin recuentos encima del aviso; en el montón de «Todo o gardado» sin imágenes, el icono de imagen rota sólo en la de delante; «Ver todos» de Inicio termina en el margen de 20 px.
- Decidido el 15 dic (la persona responsable delegó): **el Historial va por tramos de 50, sin botón, como «Todo o gardado»** (se pintaban las 500 lecturas, 86.000 px a 320). **Una página en varios cartafoles nombra el primero y «+N»**, que nunca se corta. **Un cartafol sin nada dice «Baleiro»**; con sólo subcartafoles, sólo esos («1 cartafol»), nunca «0 páxinas». El nombre entero de un cartafol profundo va al final de la ruta, no en un título de 3 líneas.

## Crítica de UX (17 dic)

Arreglos de `/impeccable critique` que no cambian criterios (`docs/auditorias/2026-12-17-critica-ux-pwa.md`):
- **Una imagen en camino no se pinta como rota.** Mientras la miniatura aún no tiene dirección (portadas del día de la Hemeroteca), `Thumbnail` con `waiting` es papel liso que respira como los esqueletos (sin animación con «reducir movimiento»); la marca «Sen miniatura» sólo sale cuando de verdad no hay imagen (F4). **La animación de carga se mantiene siempre mientras la portada viene, y para cuando llega (22 dic):** no se queda en bucle ni vuelve a empezar al regresar del visor. Un fallo de una animación se arregla por su causa, sin quitarla. Lo vigila `probas/portadas-quietas.spec.mjs`.
- **En el visor, el aviso flotante «Sen conexión» se aparta cuando el visor enseña su propio error**: antes lo tapaba y sólo se leía «Os teus Gardados ábrense sen conexión» (F2). El texto y la salida del error no cambian (F3 sigue como propuesta).
- **Un diálogo con campo da el foco al campo también con el dedo** («Novo cartafol», «Renomear»…), para que salga el teclado; la regla del 30 nov (el diálogo toma el foco para que ningún botón parezca pulsado) sigue para los diálogos sólo de botones (F5).
- **Un resultado que espera el índice de su obra dice «Páxina …»** (la cifra oculta de siempre), no «Páxina sen número» que luego se convierte en número; «sen número» queda para cuando el índice falla o no se pide (sin red o con ahorro de datos) (F7).
- **«Buscar tamén páxinas sen todas as palabras» sólo con dos palabras o más** (F9).
- **Índices do catálogo avisa antes de buscar: «Galiciana tarda case un minuto en responder aquí.»** (F8; la espera de ~51 s es de Galiciana, 14 dic).
- **El filtro de meses del año de una publicación sólo sale con más de 12 números y más de un mes**; sin filtro, no se filtra aunque quedase un mes guardado (F10).
- **«Copiar detalles do erro» va en su propia línea con el texto en la columna del error, y el icono de «Ano … · Cambiar» empieza en el margen de 20 px** (el botón ya no se estira ni centra su contenido) (F11).
- **Explorar sin conexión: «Un número ao chou» dice «Sen conexión: este día ábrese cando volva a rede.» y apaga «Ver ese día» y la cabecera** (F13); «Outro día» sigue vivo.
- **Explorar › «Un número ao chou» sortea entre los años con números indexados en la Hemeroteca**, y elige una fecha real y una publicación con portada. Cada año se consulta por separado; la fecha elegida se conserva hasta el día siguiente o «Outro día». Ante error mantiene un número disponible y permite reintentar. Antes sólo sorteaba los datos de efemérides del mes, limitados a tres años (17 dic).
- **Inicio › «Gardado hai pouco» › «Ver todos» abre «Todo o gardado» con un botón visible «Ver cartafoles» en la cabecera** («Ver carpetas» en castellano). Abre la vista general de Gardados, igual que la pestaña, y limpia la búsqueda de la lista para mostrar las carpetas. Atrás desde el acceso directo sigue volviendo a Inicio. Si llegaste a la lista desde la vista general de Gardados, Atrás vuelve a esa vista (18 dic).
- **Las efemérides alternan diarios que salieron ese día**, escogidos a partir del índice local y sólo si se puede obtener su portada; la selección se guarda durante el día. Las tarjetas precalculadas se ven mientras se buscan alternativas, y se conservan en ausencia de red o si falla la consulta (17 dic).
- **Numeración de la mesa.** Mostrar el folio impreso o «Imaxe» con su posición cuando no hay folio. Conservar la relación completa entre folio, imagen y total en la descripción accesible y en «Ir á páxina». Las fichas de resultados de la lupa superior usan el folio y abren la imagen correspondiente.
- **F3: el visor sin red de una página guardada no manda a Gardados**: dice que se verá cuando vuelva la red y qué está a salvo, y ofrece «Ver a nota» (regla en «Detalles con carácter»; prueba en `publicada.spec.mjs`).
- **F6: dentro de un cartafol, ⋮ › «Sacar deste cartafol»** (regla en Organizar; prueba en `probas/sacar-do-cartafol.spec.mjs`).
- **F12: «Todo o gardado» lleva la vieira de línea (`ShellIcon` quieta, sin rellenar) también en las hojas Organizar, Gardar en y Mover, y en la fila del árbol de Gardados**; antes, una caja de archivo (`inventory_2`). La vieira nombra Gardados en todas partes.
- **F14: se mantiene el aviso del primer guardado y queda apuntado como la única excepción** a «Páxina gardada · Organizar» (regla de Gardar en).
- **F15: en el editor de la Nota, con cambios sin guardar, «Gardar» también abajo** (botón lleno, a la derecha, en una franja con borde superior); como el teclado encoge la página (`interactive-widget=resizes-content`), queda justo encima de él. Sin cambios no está; el «Gardar» de la cabecera sigue (`NoteEditor.tsx`; prueba en `probas/nota-gardar-abaixo.spec.mjs`).

## Carga de portadas en listas y cuadrículas móviles (17 dic 2026)

La persona responsable elige **Explorar → Ver ese día** como referencia para pantallas similares. Cuando ya se conocen los títulos, mostrar cada uno con sus datos y reservar el hueco definitivo de la portada. Mientras se resuelve, el papel en ese hueco cambia suavemente de opacidad. Cada portada aparece en su sitio al estar lista, sin esperar al resto, mover las filas ni bloquear los toques. Las imágenes ya disponibles se muestran de inmediato.

Reutilizar `IssueCard` de `OnThisDay.tsx` como ejemplo y `Thumbnail` con `waiting` de `components.tsx`. En `app.css`, `.thumbnail.waiting` usa `gdp-breathe` de 1,6 s con `ease-in-out` y opacidad mínima de 0,55. Con movimiento reducido el hueco permanece estático. Reservar «Sen miniatura» para la ausencia confirmada. Revisar este patrón en otras listas con portadas progresivas. Mantener la carga del visor, el trabajo en segundo plano y la posición de lectura independientes del efecto.


## Ajustes de la 0.6.156 (18 dic)

- Una obra que Galiciana ofrece sólo como PDF se lee dentro del visor cuando la fuente permite descargarla. El motor y sus recursos llegan cuando se abren PDFs. Se renderiza una página a la vez con controles de página y ampliación. Si la fuente no entrega el documento, se ofrece reintentar o abrir su original. Las páginas internas del PDF no se confunden con los identificadores de imágenes del catálogo.
- En Android se confirma la instalación cuando el navegador acredita que la PWA está instalada. Mientras sólo se ha aceptado la solicitud, se explica cómo reconocer el icono GdPeto al completarse y se conserva la ayuda de instalación.
- Inicio solicita la lista editorial desde el HTML, antes del transporte completo. El resultado actualiza las tarjetas. Al abrir una recomendación, la petición existente de su original pasa a prioridad alta.

## Cabeceras de catálogo y visor (0.6.157, 18 dic)

- La cabecera fija de la ficha identifica la pantalla con «Ficha do catálogo» (o «Ficha da publicación» en la ficha destacada). El título bibliográfico ocupa el cuerpo, con el valor completo del campo Título del catálogo cuando está disponible. Las cabeceras de colección conservan su nombre, con 8 px de aire vertical y ajuste de línea para títulos largos.
- El visor admite hasta dos líneas de título antes de los puntos suspensivos, mantiene los 48 px de las acciones y un margen vertical de 4 px. El título completo se conserva en las acciones y los datos de la publicación. Se usa el título bibliográfico de la ficha al abrir la copia, también si la lista lo había abreviado dentro de corchetes. La prueba de regresión verifica 320 y 412 px, los límites del visor y Atrás.

## Citas y referencias verificadas en la 0.6.170

- El editor de la Nota de referencia conserva íntegro el borrador pegado. Si supera los 4.000 caracteres, anuncia cuánto sobra junto al campo y bloquea Guardar hasta corregirlo. Al volver, el borrador recuperado mantiene ese texto.
- Las diferencias de una copia ZIP identifican obra y página interna de PDF también al comparar versiones conservadas. La sustitución deja inspeccionar las diferencias sin controles de resolución por versión y exige su confirmación. Si falla el portapapeles, la versión queda seleccionable.
- Cápsula, título de pestaña y nombre accesible del visor distinguen folio impreso y número de imagen cuando difieren. Una búsqueda sólo por filtros se explica por sus criterios. El aviso de período inválido queda junto al año final y visible sobre la navegación. La cronología conserva el año al volver desde un día.
- La 0.6.170 se probó en un teléfono real con valoración positiva. El detalle de las doce correcciones, el pulido y sus pruebas está en [el cierre](docs/auditorias/2026-12-18-impeccable-polish-pwa-0.6.170.md).

## Integridad de referencias y adaptación móvil (0.6.158, 18 dic)

- La página interna del PDF se identifica por `pdfPage`, separada de la posición del objeto digital y su `imageId`. La página interna 1 conserva la clave histórica; cada página posterior tiene clave propia. Notas, archivado, cartafoles, historial, copia ZIP, referencias compartidas y reapertura conservan la página. Las notas antiguas se mantienen en la página 1 registrada; no se puede deducir una posición anterior que nunca se almacenó.
- El lector PDF ofrece salto directo a una página, zoom agrupado, textos disponibles bajo demanda y recuperación sin red con «Ver a nota». Las exportaciones individuales respetan la página seleccionada; el PDF conserva su capa de texto original. El lector y sus recursos se cargan al abrir un PDF o exportar una imagen PDF.
- En ancho estrecho, los temas orientativos están a la vista en filas, la consulta del visor puede ocupar dos líneas y las acciones de Resultados se agrupan. La ayuda inicial de la vieira se puede cerrar por encima de la navegación inferior. Tipografía de ayuda y títulos de pestañas sigue la escala `--sp`; los títulos envuelven si es necesario. El símbolo de miniatura ausente sobre papel tiene un color oscuro propio. La ayuda dirige al nombre vigente «Historial».
- Historial de lectura conserva el número impreso cuando se conoce, con posición de imagen independiente. Para referencias antiguas sin número impreso muestra la posición como imagen hasta que el índice permita conocer el número.

## Pulido móvil e instalación (0.6.172, 18 dic)

- Explorar enseña un número del índice local al entrar, estable durante el día; «Outro día» conserva el sorteo amplio y el error recuperable. La fecha y la acción no esperan al índice remoto. La portada sigue cargando según el patrón progresivo existente.
- Resultados enseña un extracto OCR por página al principio y permite desplegar todos los demás. En Buscar, «Tema orientativo» se pliega con la selección visible y deja acceder a los ocho temas. Esta regla sustituye la frase de la 0.6.158 que decía «los temas orientativos están a la vista en filas».
- Si se abre Filtros durante una consulta pendiente, la acción indica «Buscar de novo» y explica que la busca anterior sigue en marcha. Puede repetirse con los mismos criterios o lanzarse con otros.
- «Recomendacións da casa» conserva el contenido y el gesto horizontal; muestra posición/total en móvil y se compacta lo necesario para que «Tal día como hoxe» quede visible en el primer pliegue a 320×760. La guía de texto, color y enmarque de recomendaciones sigue vigente. En Coleccións, una miniatura que falla se sustituye por la categoría reconocible dentro del mismo hueco.
- Icono, insignia, tarjeta social y las tres capturas de instalación usan la paleta grafito/celeste y la interfaz móvil real. El manifiesto describe lo que muestra cada captura. El icono mantiene la vieira y su área segura para Android y iPhone. La PWA sigue oscura por defecto; no se alteran los temas de la app.
- Esta revisión corresponde a F1–F10 de [la crítica y el plan](docs/auditorias/2026-12-18-impeccable-critica-plan.md). La puntuación 34/40 es anterior a las correcciones y no se eleva sin otra crítica independiente. Pasaron 69 unitarias, 191 Playwright en 16 bloques, TypeScript, revisión visual 320/390 en claro/oscuro y CI Pages. La prueba física en Pixel 10 queda a la persona responsable.

## Regresión de instalación y ancho de Inicio (0.6.173, 18 dic)

- Cada tarjeta del carrusel de Inicio delimita su propio texto accesible oculto con `position:relative`. La etiqueta absoluta de posición añadida en la 0.6.172 se escapaba del carrusel y provocaba un documento de 2218 px en un móvil de 390 px, desplazando la barra de pestañas y el diálogo de instalación. Se conserva el contador y su anuncio.
- Toda prueba de una fila horizontal comprueba el ancho del documento y de la ventana con datos completos, además del desplazamiento de la fila. La regresión de instalación se prueba desde Inicio, en modo navegador, con las ocho recomendaciones cargadas, y confirma que se puede llegar al botón y solicitar la instalación. En el caso de la PWA de producción se verificó la 0.6.173 con las recomendaciones reales y el service worker activo.
- [Auditoría de la regresión](docs/auditorias/2026-12-18-audit-regresion-0.6.172-instalacion.md).

## Recuperación en navegadores con una versión anterior (0.6.174)

- La posición accesible de la recomendación forma parte del nombre accesible del botón junto al comentario, la publicación y la fecha. Se elimina el elemento absoluto dentro de la fila. El worker nuevo repara específicamente la hoja de estilo almacenada de la 0.6.172 incluso mientras su activación espera a otras ventanas. `abrir.html` brinda una entrada directa de red con la misma identidad, origen y ámbito de instalación, sin borrar datos. Se debe verificar la recuperación desde la versión anterior con datos completos y varias pestañas, además de la apertura limpia. [Auditoría de la regresión](docs/auditorias/2026-12-18-audit-regresion-0.6.172-instalacion.md).

## Lectura, referencias y recuperación (0.6.175)

- Los indicadores de posición del facsímil en táctil se muestran al desplazar o ampliar y permanecen 200 ms tras levantar el último dedo; se desvanecen en 150 ms. Con movimiento reducido se ocultan sin transición. El indicador está por encima del papel y no intercepta el gesto. La física, el desplazamiento del papel y el zoom siguen independientes. La persona responsable probará la sensación en Pixel.
- El menú muestra sólo controles de lectura que funcionan en el dispositivo. Para una recomendación con comentario se puede ocultarlo o mostrarlo desde ese menú, además del comportamiento de pantalla limpia al tocar la página. El comentario se ajusta a la escala de letra del teléfono conservando 17 px a escala normal.
- Las referencias compartidas usan la página actual; cuando hay una etiqueta de fuente, se señala que la numeración procede de Galiciana. METS de Cadernos de Lingua entrega LABEL=ORDER=130 aunque la imagen muestra 128, por lo que la numeración de catálogo no se presenta como verificación del folio físico.
- Las versiones antiguas recuperan la ayuda de instalación diferida de 0.6.172 desde su caché. Los fallos de portada de Explorar mantienen el día elegido y ofrecen reintentar. Las consultas idénticas pendientes vuelven a Resultados.
- El detalle de las 18 correcciones y las pruebas está en [la implementación](docs/auditorias/2026-12-18-impeccable-implementacion-0.6.175.md).

### Mesa compacta (0.6.193)

La dirección Compacta elegida por la persona responsable sitúa el rótulo sobre el número de página, entre las flechas, y mantiene juntas las herramientas de página. El Subliñador funciona como se describe en «Subliñador dun só xesto (0.7.33)». Estoxo conserva su cuadrícula y todas sus funciones. La búsqueda mantiene altura estable y usa señales sin fila de estado visible. En tamaños y textos ampliados se permite adaptar los controles sin recortarlos; nunca reducir las áreas táctiles para mantener una fila.

### Movimiento de la Mesa (aprobado en 0.6.194; revisado en 0.7.0)

La persona responsable aprobó retirar la prohibición general del movimiento. La animación solo se usa cuando comunica continuidad espacial, estado o respuesta; nunca por decoración. La rapidez de la app permite transiciones cuidadas, pero no justifica atrasar el dedo, la lectura, el teclado, la búsqueda ni una acción frecuente. Las acciones de teclado y los cambios repetidos siguen instantáneos o con feedback casi imperceptible; las hojas y diálogos ocasionales pueden tener entradas y salidas progresivas, breves e interrumpibles. Los gestos directos siguen el dedo sin atraso; al soltar, la respuesta retoma desde la posición visible. Preferir `transform` y `opacity` y los tokens de curva existentes; no mover datos que la persona esté leyendo.

Respetar siempre `prefers-reduced-motion` del sistema: mantener el desplazamiento y el arrastre mientras los controla el dedo, eliminar movimientos automáticos de posición y dejar que el estado cambie al instante o con un fundido discreto de hasta 150 ms. En el visor, aplica también a las capas OCR, las marcas de zona y la Nota de recomendación: conservar sólo el fundido breve, sin desplazamiento; al usar teclado, los tres estados son instantáneos. Si en el futuro se añade una preferencia interna de movimiento en Axustes, debe aplicar el mismo criterio. Aplicar la regla también al soltar o interrumpir una hoja, no solo a la animación de entrada: con movimiento reducido no puede quedar activa una transición CSS de posición que reanime la hoja cuando termina el arrastre. Conservar la altura estable de la búsqueda, selección, borradores, datos y foco. Comprobar teclado, aperturas y cierres interrumpidos, movimiento reducido y rendimiento; la sensación física final debe verificarse en un teléfono real antes de certificarla.

**Fundido de salida de las capas (decisión de la persona responsable, 19 dic 2026; cambio del 18 dic, `9ca2a94`):** la salida de una capa (`useExit`, antes `useFadeOut`) no se salta con movimiento reducido. En ese caso la copia sólo cambia la opacidad, sin desplazamiento, y entra en el fundido discreto que permite la regla anterior. La persona responsable lo decidió con el visto bueno de Emil (ask-emil): la app ya es lo bastante ágil para añadir algo más de movimiento y ganar belleza. No se trata como regresión ni se vuelve a poner el freno sin un encargo expreso. Con teclado la salida sigue siendo instantánea.

Estas reglas cubren el visor y todos los recorridos de la Mesa: controles de página, cápsula y busca local, Estoxo, Subliñador, Nota de referencia, Cartafol, recorte, cita, descarga, compartir, zoom, ajuste, menús y desplegables. Cada capa debe conservar el contexto de la acción que la abrió; Atrás o Escape cierra la capa superior y devuelve el foco. Si una acción cambia de herramienta, la capa anterior y la nueva se enlazan sin solaparse ni destellos, y el usuario puede invertir o interrumpir la transición sin perder el borrador ni la selección. Los menús propios del sistema se abren al instante y conservan su comportamiento nativo.


### Subliñador dun só xesto (0.7.33, decisión de la persona responsable del 20 dic 2026)

Variante A de la auditoría de la Mesa de traballo (archivos del proyecto, `mesa-de-traballo/auditoria-mesa-de-traballo-0.7.32.md`).

- **La imagen del visor jamás cambia de altura ni de tamaño por nada**, y la cápsula de la Mesa no cambia de tamaño al usar sus opciones. Su estado inicial no se toca.
- El lápiz es un interruptor (`aria-pressed`): al pulsarlo, el rótulo dice «Arrastra no texto» y se atenúan o desactivan las demás herramientas. Un arrastre sobre el papel crea el subrayado y **lo guarda al soltar**. **El lápiz sigue encendido** tras guardar, Quitar o Desfacer: sólo se apaga con el propio lápiz, Atrás, Escape o al cambiar de página (20 dic, tras su vídeo: al apagarse solo, el siguiente toque caía en el visor). Un toque que tiembla menos de 10 px, o una caja de menos de 24 × 12 px, no guarda nada. Bajo el lápiz los subrayados conservan su relleno; un toque coge la caja más pequeña bajo el dedo y «N de M» cuenta de arriba abajo.
- Las acciones van en el aviso inferior, no en una barra propia: «Subliñado gardado» con Citar y Desfacer; al tocar un subrayado, «Subliñado N de M» con Citar y Quitar; tras quitar, Desfacer. Con flechas se sigue moviendo y ajustando el seleccionado.
- Fuera: «Enteira» (basta el pellizco), «Novo subliñado», «Ver subliñado», la chincheta al tocar papel vacío y el zum automático al abrir una página con subrayados.
- Mostrar u ocultar los subrayados de la página pasa a Estoxo («Subliñados á vista» / «Subliñados ocultos»), sólo cuando la página los tiene.
- No cambia el formato de los datos guardados.

## Revisión de navegación y conservación de datos (0.6.195)

- La Nota de referencia se mantiene opaca durante el relevo sobre otra capa: no se mezclan sus textos. Si se reabre durante su salida, vuelve desde la posición visible del clon de la misma página; una nota distinta no hereda esa posición. El foco vuelve al control de origen y teclado o movimiento reducido omiten el desplazamiento.
- En Organizar, un nombre pendiente no se pierde ante fallo de almacenamiento: se conserva y se muestra el error. Las selecciones de carpeta se confirman correctamente, incluso durante una creación lenta; retirar varias páginas es una sola transacción.
- Un aviso tras guardar una página o una Nota (la vieira) ofrece sólo «Organizar»: no repite Subliñador, que siempre está a la vista en la Mesa (20 dic 2026). Los resultados numéricos de la búsqueda documental se identifican como páginas; la búsqueda local conserva altura y señales sin fila de texto.
- Preparar un recorte y descargar una página se nombran según lo que ocurre; un fallo de colecciones se distingue de una lista vacía y permite reintentar.
- [Crítica, evidencia, pruebas y límites](docs/auditorias/2026-12-19-revision-navegacion-publicacion.md). La persona responsable hará la comprobación física.


## Claridad y recuperación (0.6.196)

- (Sustituido en la 0.7.33: ya no hay «Novo»; véase «Subliñador dun só xesto».)
- Estoxo dice «Ler texto»/«Leer texto» cuando primero abre la lectura; copiar sigue dentro.
- Si crear o renombrar un cartafol falla, el nombre, el error y el foco se conservan para reintentar. Desfacer en Resultados restaura página y nota en una operación y ofrece reintento ante fallo.
- Las etiquetas de colecciones deben poder leerse completas con texto ampliado sin recortar contenido. La revisión de vídeo continuo y la comprobación física siguen pendientes.
- [Evidencia, pruebas y límites](docs/auditorias/2026-12-19-continuacion-196.md).

## Criterios flexibilizados tras Cloud Run (20 dic 2026)

- **Permitido desde 0.7.48:** vuelo compartido desde cualquier tarjeta con imagen decodificada (Hoxe, Recomendacións, Búsqueda y Gardados), salidas rápidas (120–150 ms) y asentamiento direccional en menús y diálogos, velo suave con backdrop-filter en capas modales (con respaldo para prefers-reduced-transparency), barrido shimmer en esqueletos de fila, llegada escalonada breve (máx. 6 elementos / 120 ms de retardo total), entrada calmada de estados vacíos y pulido @media (hover: hover) en escritorio.
- **Límites permanentes (no flexibilizados):** paleta editorial y contraste WCAG, tipografía y escala actual, cápsula y físicas del visor, cero espera de red antes de navegar, cero animación con teclado (html[data-input=keyboard]), degradación suave en prefers-reduced-motion: reduce, solo propiedades de compositor (transform, opacity, backdrop-filter) y topes de disposicion-fonte.test.ts (<= 14 html body, <= 23 !important, 3 page-standin).

### Calibración de fluidez (0.7.49, 20 dic 2026)

- **Curvas y duraciones en ms:** `--ease-out: cubic-bezier(.16,1,.3,1)` y `--ease-drawer: cubic-bezier(.32,.72,0,1)`. Ruta 380 ms (±32 px y escala sutil), pestaña 280 ms (asentamiento vertical 10 px), visor/vuelo compartido 420 ms (fundido final al 72 %, en `document.body`), menú 260 ms (salida 170 ms), diálogo 300 ms, hoja 460 ms (salida 300 ms), handoff 320 ms y nota 340 ms.
- **Límites intactos:** barras opacas en `pointer: coarse`, físicas del visor sin cambios, teclado instantáneo, `prefers-reduced-motion` con fundido breve sin desplazamiento y topes de `disposicion-fonte.test.ts`.

### Corrección de unidades y resorte iOS (0.7.50, 20 dic 2026)

- **Lectura segura de tokens CSS:** `motionMs()` convierte valores minificados por Vite (`.38s` → `380 ms`) además de `ms`, asegurando que WAAPI ejecute la duración real en producción.
- **Curvas calibradas:** `--ease-drawer: cubic-bezier(.33,.86,.45,1)` (recorrido equivalente a un resorte amortiguado de iOS) y `--ease-out: cubic-bezier(.22,1,.36,1)`.

### Vuelo compartido continuo (0.7.51, 20 dic 2026)

- **No cancelar llegadas en `replace()`: `withTransition()`** retorna antes de limpiar `arriving` cuando `changed === false`, evitando que la actualización inicial de metadatos del visor corte el vuelo de portada a los 17 ms.

## Actualización de criterio físico y fluidez (0.7.50 · Cloud Run, 20 dic 2026)

- **Pasarela Cloud Run y presupuesto real (sustituye referencias a la lentitud de Apps Script):** la PWA opera sobre la pasarela Cloud Run con LCP inicial de ~180 ms y renderizado estable a 60 fps. La prioridad de diseño ya no es recortar movimiento por peso de dibujado, sino mantener respuesta inmediata al toque (`0 ms`), navegación sin esperas de red y continuidad física.
- **Desenfoque (`backdrop-filter`) en táctil (`pointer: coarse`):** aclara y sustituye la prohibición total de la regla de Arranque del 13–14 dic. Las barras fijas sobre listas con scroll (`.tab-root-bar`, `.page-title`, `.bottom-nav`) siguen opacas sin desenfoque en móvil; las **capas modales estáticas** (`.m3-sheet-veil`, `.m3-dialog-scrim`, `.modal-backdrop`) sí usan `blur(4px)` en móvil y escritorio, siempre con respaldo sólido bajo `prefers-reduced-transparency: reduce` y `prefers-contrast: more`.
- **Escala temporal física e interrumpibilidad (sustituye los topes `180/220 ms` del 18 dic):** con curvas de ataque rápido `--ease-out` (`cubic-bezier(.22,1,.36,1)`) y `--ease-drawer` (`cubic-bezier(.33,.86,.45,1)`), se aprueban `380 ms` en ruta jerárquica (`--motion-route`), `420 ms` en vuelo compartido de portada (`--motion-viewer-arrival`), `460 ms` abrir / `300 ms` cerrar hoja (`--motion-sheet` / `--motion-sheet-exit`), `280 ms` en pestañas (`--motion-route-tab`), `260–300 ms` en menús/diálogos y `100–160 ms` al pulsar. Ninguna transición bloquea toques; los componentes interactivos (menús, diálogos, hojas, pestañas) deben usar transición/WAAPI interrumpible en vez de `@keyframes` que reinician desde cero.
- **Tacto uniforme, pestañas discretas y `reduced-motion` completo:** todo botón y tarjeta pulsable responde en `:active` en ≤`100 ms` con escala coherente (`scale(.97)` en botones, chips y tarjetas compactas; `scale(.985)` en filas anchas). La barra de pestañas (`.bottom-nav`) evita rebotes horizontales por `@keyframes` (mantiene la regla de quietud del 14 dic). Nunca se apilan dos entradas sobre el mismo nodo (`.archive-first`). Con `prefers-reduced-motion: reduce`, además de quitar desplazamientos, se suprime la onda táctil `.gdp-ripple-layer` (conservando el fundido discreto aprobado para la salida de las capas).

### Pulido post-auditoría en vídeo (0.7.52, 20 dic 2026)

- **Vista previa de Recortar:** `.native-viewer.clipping` oculta a cápsula e a barra de coincidencias detrás dun scrim escuro con `blur(6px)`.
- **Navegación sen pantallazos `Abrindo…`:** precarga en idle de `Archive`, `Catalogue` e `About` (+ `pointerdown` en `Gardados`) e retardo de `150 ms` no fallback de `Suspense`.
- **Voo compartido limpo e regras de tacto:** `.facsimile` funde no último tramo do voo (sen dobre páxina), retírase `gdp-nav-pill`, menús/diálogos pasan a `@starting-style` interrumpibles, `.archive-first` entra unha soa vez, `:active` unifícase (`0.97` / `0.985`), `.gdp-ripple-layer` desactívase en movemento reducido, `Lectura e fonte` incorpora botón `×` e `.bottom-nav` ocúltase co teclado aberto en `Buscar`.

## Colecciones, son y vídeo (22 dic 2026)

- Una grabación o un vídeo se escucha o se ve en su ficha, bajo el título. Nunca se abre en el visor de páginas. Nada suena sin que la persona lo pida.
- El son usa un solo reproductor para todas las caras del disco; el vídeo, los controles propios del teléfono.
- Una obra sin imagen propia lleva el símbolo y el nombre de su tipo (`covers.ts`), igual en Explorar, en Coleccións y en las listas. Un logotipo no es una portada. El son tiene su propio criterio, en el punto siguiente.
- **Toda grabación lleva imagen, elegida siempre en este orden (`soundCovers.ts`):**
  1. La suya, si Galiciana la tiene.
  2. Una publicación de Galiciana sobre quien la interpreta (programa, álbum o postal).
  3. Una sobre su tipo de canto: alalá, foliada, muiñeira o alborada.
  4. La portada de una partitura gallega.

  El símbolo «Son» queda sólo para cuando la imagen falla. Dos grabaciones de una lista no repiten imagen mientras queden libres. En las tarjetas, la marca de son va en la esquina, como la de reproducir en los vídeos. La ficha lleva la misma imagen y, si es prestada, dice cuál es: «Imaxe relacionada: …». La lista de imágenes es fija y no añade consultas al servidor. Las fichas de Resultados siguen siendo filas de texto, sin imagen para ningún tipo de obra.
- La portada de una colección es siempre una obra de esa colección. Única excepción: Gravacións sonoras lleva «Cantares gallegos», una partitura ilustrada con músicos.
- Una lista dice cuántas obras enseña y cuántas hay: «20 de 6.578 obras».
- Si Galiciana no ofrece la copia, la ficha lo dice arriba, con el motivo.
- Los números de una publicación van en filas como las de Historial: portada pequeña, número y fecha escrita («1 de enero de 1930»). Cada portada se pide al acercarse su fila, con el hueco reservado.
- Al abrir una ficha desde una colección, la portada tocada vuela a la cabecera con el movimiento de entrada al visor (`--motion-viewer-arrival`) y vuelve a su tarjeta con Atrás. Sin vuelo con el teclado ni con movimiento reducido.
- Los nombres de campo de una ficha van en gris secundario (`--muted`), con letra de grosor medio. El azul queda para lo que se puede tocar.
