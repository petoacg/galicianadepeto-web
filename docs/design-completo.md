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
rounded:
  small: "8px"
  medium: "12px"
  large: "16px"
  capsule: "la mitad del alto: 20px en 40, 24px en 48, 28px en la cápsula del visor"
spacing:
  scale: "4 · 8 · 16 · 24 · 32"
  label-to-content: "8px"
  row-to-row: "16px"
  group-to-group: "24px"
  margin: "20px"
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

**La PWA dirige el criterio; la APK se adapta a ella en lo posible.** Desde el 25 de noviembre de 2026 la **versión web instalable (PWA)** es la app principal y la norma de este documento. Cualquier decisión de diseño, texto o comportamiento se toma en la PWA; la APK la copia después, salvo donde Android no lo permita o lo resuelva de otra manera (eso, y sólo eso, va en «Sólo la APK»). Nunca al revés: la APK no fija criterio para la PWA. La PWA mejora por su cuenta y puede ser distinta de Android, y las ideas de la web que funcionen se llevan después a la APK.

**Cómo está ordenado este documento.** 1) Principios y reglas: lo que decide cualquier pantalla. 2) Sistema visual. 3) Movimiento, velocidad y tacto. 4) Pantallas: cómo es cada una hoy. 5) Sólo la APK. 6) Registro de decisiones, con fecha: es historia y explica el porqué; si algo del registro choca con las secciones 1–4, mandan éstas.

Las medidas van en px de CSS. En la APK, 1 dp equivale a 1 px y los sp siguen el tamaño de letra raíz.

## 1. Principios y reglas (PWA y APK)

**La APK se guía por este documento entero, no sólo por «Sólo la APK».** Lo que aquí se dice de la web vale también para Android, salvo lo que la plataforma resuelve a su manera y está en «Sólo la APK». Si dos entradas se contradicen, mandan las secciones 1–4 sobre el registro, y dentro del registro, la de fecha más reciente. Si una pantalla de la APK es distinta de la de la PWA y este documento no explica por qué, la referencia es la PWA (`pwa/src/`), y se copia su comportamiento, sus textos y sus medidas. 

Criterios que deciden cualquier pantalla nueva o rehecha, en las dos (se llaman igual al retomar la APK):

1. **Agilidad ante todo.** Nada hace esperar: ninguna animación retrasa contenido ni bloquea un toque, y todo se puede interrumpir («Movimiento», «Velocidad»).
2. **Texto que cambia y acciones fijas, cada uno en su sitio.** El texto dinámico ocupa el hueco que sobra y se corta con «…»; las acciones tienen sitio y ancho fijos (el de su texto más largo, en los dos idiomas) y nunca encogen ni saltan al cambiar el texto de al lado.
3. **Filas de botones previsibles.** Si no caben en una línea, se parten siempre por el mismo sitio y en columnas alineadas; nunca queda un botón suelto en otra línea según el ancho del teléfono.
4. **Un control dice lo que hace.** Nada de opciones que cambian de sentido al tocarlas otra vez: cada elección es su propia fila (p. ej. «Máis recentes» / «Máis antigos»), y la marca ✓ sólo indica cuál está puesta. Un texto en azul de acción es siempre algo que se toca.
   - **La acción principal de una pantalla nunca está muerta.** El «Buscar» de Inicio está siempre activo, en azul a plena fuerza; con el campo vacío lleva al campo y abre el teclado. Lo mismo vale para «Buscar» en Explorar (colección, Hemeroteca, Índices) y para «Ver» en «Un día na hemeroteca»: sin texto o sin fecha, llevan al campo (o abren el calendario). El gris de desactivado (fondo y texto grises de Material) queda sólo para lo que no puede hacerse, como una fecha fuera de rango o una espera en curso; nunca el azul de marca descolorido. Por qué: un botón principal apagado parece roto y no explica qué falta.
   - **El botón final nunca pierde lo escrito.** Si en «Gardar en» queda un nombre en el campo de cartafol nuevo, «Feito» lo crea (o marca el que ya se llama así) y guarda la página en él. Por qué: «Feito» es el botón grande que dice «ya está»; si ignora lo escrito, uno se va creyendo que está guardado.
5. **Agrupar por cercanía.** Lo que va junto, cerca (8 px entre un título y su campo); grupos distintos, separados (24 px); la acción final («Feito», «Gardar»), aparte del formulario (24 px).
6. **Toque mínimo de 48 × 48**, también en iconos y en botones de texto.
7. **Movimiento:** una sola curva para llegar, cambiar o irse; nada animado con el teclado; con «reducir movimiento», fundidos cortos y lo que mueve el dedo sigue al dedo; tiempos máximos y frecuencia en «Movimiento». El movimiento de la PWA es la referencia para toques, gestos del visor y cargas. Para revisarlo, se aplican los criterios de «Interacción» de `DESIGN.md` y el alcance aprobado según `CLAUDE.md`.
8. **Galego por defecto y español completo**: todo texto nuevo en los dos, con el vocabulario de «Idiomas».
9. **Datos honrados:** un error o una espera nunca se muestra como cero resultados; si Galiciana sólo tiene la ficha de una obra, se dice («Só con ficha no catálogo»).
10. **Ejemplos y pruebas con nombres inventados**, nunca de personas reales.
11. **El visor sigue el tema de Axustes.** El escenario del facsímil mantiene su fondo cálido. La APK aún sólo tiene oscuro.
12. **Bordes invisibles.** Lo que nadie nota y hace que la app se sienta sólida: el temporizador de los avisos se para con la pestaña oculta; un doble toque no dispara dos veces la misma acción; un gesto interrumpido sigue desde donde está; cada texto que cambia se prueba con el peor caso realista (nombre largo, título de varias líneas, cero, uno, mil).

13. **Detalles de oficio** (de la playbook de UI Skills, 29 nov 2026; sólo lo que faltaba aquí y no choca con lo anterior):
   - **Títulos repartidos:** `text-wrap: balance` en títulos y `text-wrap: pretty` en párrafos, para que no quede una palabra sola en la última línea.
   - **Radios anidados:** una caja redondeada dentro de otra lleva de radio el de fuera menos el relleno que las separa; si no, las esquinas no son paralelas.
   - **Primero espacio, luego líneas:** lo relacionado se agrupa con la distancia (regla 5); una línea divisoria sólo si el espacio no basta.
   - **Listas horizontales que asoman:** en una fila que se desliza de lado (como «Tal día como hoxe»), se ve un trozo de la siguiente tarjeta, para que se note que hay más.
   - **Esqueletos con la forma de lo que viene:** la espera dibuja lo que va a aparecer (líneas, portadas), no una rueda genérica.
   - **El color nunca va solo:** un estado (error, gardado, marcado) se dice también con texto o con icono.
   - **Errores junto a su campo**, debajo, y enlazados al campo para el lector de pantalla; nunca sólo arriba o en un aviso que se va.
   - **Campos con nombre visible:** el texto de ejemplo dentro del campo no sustituye a la etiqueta.
   - **Sin brillos en botones:** el principal destaca por color, contraste y sitio, nunca por un resplandor.
   - **Menús que se van rápido:** al cerrarse se funden en poco tiempo y en su sitio, sin viajar por la pantalla; la salida, más corta que la entrada.

### Cuándo está terminado un cambio

Antes de publicar, cada cambio de interfaz pasa por esta lista; lo que no se pudo comprobar se dice:

- Pruebas de `probas/` en Chrome y en Safari, y `npm test`.
- Anchos de 320, 360 y 412 px, y la pantalla ancha si la pantalla la tiene.
- Gallego y español, con los textos más largos de cada uno.
- Tema claro y oscuro en la interfaz, incluido el visor.
- Letra al 100 % y al 115 % (el ajuste real del teléfono de pruebas); las barras fijas, hasta el 130 %. La letra al 200 % y la horizontal quedan fuera por decisión de la persona responsable.
- Repaso de Emil (emil-design-eng) del cambio y de cómo encaja con el resto.
- **El teléfono lo prueba la persona responsable.** Claude no usa el teléfono de pruebas (adb, reinstalar, capturas) salvo que sea imprescindible: comprueba con el código y el navegador del Mac, publica y le da a la persona responsable una lista corta de qué mirar y en qué modo (gestos, pantalla completa, cargas, app instalada).
  Por qué: probar en el teléfono alarga mucho cada cambio.
- Publicar, sólo con permiso de la persona responsable, pedido por la app.

### Pendiente de decidir

- **Para la APK** (guía del 25 nov, sección 9): modo claro, resalte al pulsar (estilo Apple o la onda de Android), barras translúcidas y física de la hoja inferior. Por defecto, como en la PWA; lo confirma la persona responsable.
- **Aviso legal: el de Galiciana manda sobre sus documentos.** En los dos idiomas (`pwa/src/legal_gl.json`, `pwa/src/legal.json`) el aviso dice que quien usa los documentos tiene que cumplir también el aviso legal propio de Galiciana - Biblioteca Dixital de Galicia, que prevalece en lo que toca a sus contenidos, con el enlace https://biblioteca.galiciana.gal/es/contenido/avisolegal.do. Al rehacer el texto legal, ese párrafo y su enlace nunca se quitan ni se resumen. El aviso lleva autor y contacto (PRODUCT.md).
  Por qué: tiene que quedar claro que hay que cumplir el aviso de la Galiciana original. Lo vigila `pwa/tests/legal.test.ts`.
- **Licencia del código: GPL-3.0-only, en todas partes.** En los dos textos legales, en el enlace de Axustes (gnu.org) y en `LICENSE`. Para el código nunca vuelve a salir una licencia Creative Commons.
  Decidido el 9 dic. Antes un idioma decía CC BY-NC y el otro GPL, y no se vio hasta la revisión. Lo vigila `pwa/tests/legal.test.ts`.


## 2. Sistema visual

### Visión general

Archivo gallego contemporáneo. La identidad se apoya en el azul y la vieira. La interfaz da protagonismo al documento y al contexto de investigación. El usuario aprobó la navegación Buscar / Explorar / Gardados y el rediseño del lector y de las notas. El nombre exacto «Nota de referencia» es vinculante.

Lo que más importa en esta app es la **agilidad**: todo responde al instante y nada hace esperar (ver «Velocidad» y «Movimiento»). Tiene que sentirse como una app instalada en cualquier teléfono.

### Color

**Paleta vigente desde la PWA 0.6.166.** Usa los valores de `colors` al inicio de esta guía y la sección «Color y jerarquía en móvil» de `DESIGN.md`. El lienzo y las superficies forman una escala de grafito en oscuro y gris papel en claro. Las barras y la cápsula toman el tono de superficie que les corresponde. La interfaz del visor sigue en oscuro con ambos temas.

La vieira conserva el celeste. El azul señala la acción principal, la selección, el foco y enlaces concretos. Los documentos conservan sus colores, el hallazgo OCR su amarillo y las carpetas su ámbar. Usa tinta para el título y color secundario para la referencia. Distingue la selección también con su marca, icono o posición.

Las piezas que tocan el sistema conservan su opacidad. Las hojas y menús del visor usan su tema oscuro. La acción principal lleva el relleno de acento. Las franjas informativas usan gris neutro. Los títulos, etiquetas y números usan tinta o gris. El papel y las portadas ocupan el primer plano. Si una pantalla necesita dos acciones fuertes, se aplica el criterio de aprobación de cambios de `CLAUDE.md`.

**Decisión del 18 de diciembre de 2026.** La instrucción del 6 de diciembre fijaba superficies azul noche. La revisión aprobada para la 0.6.166 la sustituye por superficies neutras en ambos temas. Así el azul mantiene la reminiscencia gallega y ayuda a distinguir jerarquías, botones y funciones. La foto del visor del 6 de diciembre documenta la paleta que tenía entonces.

**Arreglos de la crítica integral (6 dic 2026, 28/40).**
- **Resultados:** las obras sin texto reconocido en ninguna de sus páginas van al final, plegadas tras «N obras máis sen texto recoñecido». Sólo se pliegan si hay obras con texto; en la busca por catálogo, donde ninguna lo tiene, la lista sale entera. Cada extracto ocupa al menos 48 px de alto.
- **Visor:** «Buscar nas N páxinas» (antes «Todas as páxinas», cambiado el 12 dic) va fuera de la tira desplazable de páginas y nunca encoge; la que se desplaza es la tira.
- **Selección tonal:** la letra elegida en Hemeroteca y la página actual en el visor van en `--selection`, como los chips con ✓. El relleno azul queda para la acción de la pantalla («Buscar»).
- **Índices:** el modo (Índices / Por título) es un segmentado como el de Gardados. Los chips de debajo (Materias, Persoas, Lugares) sólo afinan el índice.
- **Iconos de los vacíos** (Historial, Gardados, `.native-empty-icon`) en gris: no se tocan, así que no van en azul.

**Carga de Explorar (optimize, 6 dic 2026).** El día de Explorar se mantiene hasta medianoche o hasta pulsar «Outro día» (`localStorage` `gdpeto-explorar-dia`). Volver a la pestaña, o reabrir la app, no pide otra plancha.
- Medido: al volver, antes pasaba de 1 a 12 s y 2,3 MB; ahora 46 ms y 0 KB.
- Con conexión rápida que no ahorra datos, el siguiente «Outro día» se descarga en segundo plano cuando el navegador está libre. Así «Outro día» sale al momento.
- La plancha entera se mantiene: Galiciana no da un tamaño intermedio, y la miniatura (~27 KB) se vería borrosa a lo ancho. Las miniaturas propias de `hoxe/mini/` están recortadas y no sirven de anticipo.
- Inicio ya usaba la mejor estrategia (miniaturas propias en WebP guardadas por el service worker, la primera sin espera) y no se toca.
- Tal día ya pide las portadas a medida que aparecen en pantalla, de tres en tres, y guarda el número de imagen. No se toca.

**El tema se elige en Axustes: «Escuro» (predeterminado), «Claro» o «Como o teléfono»** (`pwa/src/theme.ts`, atributo `data-theme` en `<html>`). Los colores viven como roles en `pwa/src/app.css` (`--md-*`): el oscuro es el de siempre, que salió de las capturas del Pixel, y el claro, su pareja con el mismo azul. Ningún rol queda en la paleta violácea por defecto de Material. Ningún color de interfaz se escribe a mano fuera de los roles: así cambiar de modo es cambiar un solo bloque.

La barra de pestañas y el área segura inferior dibujada por la PWA comparten la superficie opaca del tema de Axustes. En oscuro usan grafito `#212425` y en claro, blanco papel `#FCFCF9`. El texto, los iconos y la selección siguen la misma paleta. La cabecera y la cápsula del visor usan esa superficie. El escenario del visor usa gris piedra cálido `#D9D5CB` en claro y `#1C1A17` en oscuro. Se aplica al facsímil y al fondo del PDF. El estado de carga sigue el tema y el escaneo conserva su color original.

Los contenedores (diálogos, menús, hojas y avisos) suben en escalones desde el lienzo: en oscuro de #0C141B a #2B3D4C; en claro, de #FFFFFF a #E1E7EC. El aviso (snackbar) invierte la superficie: tinta sobre superficie.

Colores fijos fuera de los roles, intencionados:

- Escenario del documento: #1C1A17, cálido y neutro, para no teñir el facsímil. Sus textos de estado usan blanco y gris claro.
- Coincidencias OCR en la imagen: relleno ámbar translúcido (#40FFE36D; activa #66FFC54D) con borde #996700; la activa lleva borde azul #075A9C.
- Resaltado en extractos de texto: #FFE36D con tinta #1A1A1A, igual en los dos modos.
- Carpetas: icono ámbar (`--folder-amber`: #E6C27A en oscuro, #A06E00 en claro), el color de una carpeta de archivo, distinto del azul de acción.
- Vieira: celeste #7EC8E3 con nervaduras #12384F cuando la página está guardada; sin guardar, sólo el contorno en el gris de los textos secundarios.

**El texto va siempre en colores sólidos de la app: `--ink`, `--muted` o `--reco-voice`. Nunca tonos cálidos, marfil, sepia, amarillo u ocre en el texto, y nunca `text-shadow`.**
Por qué: se descartaron uno a uno el sepia, el amarillo, el ocre y el marfil porque deslumbraban o parecían ajenos a la app; sobre fondo oscuro, el texto sólido y mate es el que descansa la vista. El ocre `--reco-mark` es sólo para la línea de la zona, nunca para letra. Lo vigila `probas/gusto.spec.mjs`.

### Letra

**Roboto en Android y en Windows; la letra del sistema de Apple en Mac, iPhone y iPad.** Roboto va en la web como un archivo recortado de 60 KB (`pwa/public/fonts/Roboto-Android.woff2`), que se guarda la primera vez y no se vuelve a descargar. En los aparatos de Apple, `html.apple` (`pwa/src/main.tsx`) cambia `--app-font` a la letra del sistema, que trae sus tamaños ópticos.
Por qué: Apple recomienda la letra del sistema, que ya viene afinada para cada tamaño, y con Roboto la web se veía ajena al sistema en el Mac. En el Pixel no cambia nada.
`system-ui` nunca va en la lista general: en Android puede ser otra letra que Roboto. Por eso la elección se hace sólo para Apple.

Las únicas tipografías descargadas son ésa, los iconos Material Symbols recortados y Noto Sans, que sólo se carga al crear un PDF (capa de texto). No se añaden más.

**Cifras:** proporcionales en el texto corrido (un «1911» dentro de una frase no se ve separado); tabulares (`tabular-nums`) sólo donde los números cambian en su sitio o se alinean: recuentos, número de página, años y números en listas. La lista de clases está al final de `app.css`.

Titulares para destinos; títulos de publicación con jerarquía contenida; cuerpo legible para extractos y notas. Los controles respetan el tamaño de letra del sistema. Los textos extensos se desplazan o se amplían con una acción explícita; no desaparecen recortados sin acceso al contenido.

**Nunca cursiva, en ninguna parte de la app.** Para destacar se usa el peso, el tamaño o el gris `--muted`.
Por qué: la Roboto recortada de la app no trae cursiva y el navegador la inventa inclinando la normal, así que parece otra fuente. Lo vigila `probas/gusto.spec.mjs`.

**Una línea secundaria (subtítulo, nota, fecha, pie) nunca es más grande ni más gruesa que su título.** Va igual o más pequeña, en peso 400, en `--muted` o `--reco-voice`.
Por qué: si el texto pesa como el título, no se sabe qué es qué.

### Espacios

Escala única: **4 · 8 · 16 · 24 · 32 px**, cada paso con su papel:

- **8:** entre un título o etiqueta y lo suyo (un campo, una lista).
- **16:** entre filas o tarjetas de una misma lista.
- **24:** entre grupos distintos de una pantalla o una hoja, y antes de la acción final («Feito», «Gardar»).
- **20:** el margen lateral de todas las pantallas (`--md-margin`), fuera de la escala a propósito.
- **4:** sólo para ajustes ópticos dentro de un control.

No se escriben medidas sueltas: si algo pide 12 entre dos elementos, es que la agrupación no está clara.

### Estructura

Tres destinos estables en la barra inferior (riel lateral desde 600 px de ancho). El visor tiene navegación propia y puede ocultar sus controles para leer la imagen. Un único margen lateral de 20 px en todas las pantallas (`--md-margin`). El contenido y las cabeceras de Gardados comparten una lista desplazable. Los filtros y las carpetas son progresivos.

**Todo control táctil mide al menos 48 × 48 px**, también los botones de icono.

### Profundidad

**Las barras son siempre de cristal, nunca opacas, en todos los modos (pestaña, pantalla completa y app instalada).** Nunca se vuelven opacas para igualarlas con las franjas que pinta el sistema en la app instalada: ese encaje se resuelve en «Como una app instalada».
Por qué: el cristal ya funcionaba bien y se decidió conservarlo.

**Las barras son un material, no una franja opaca.** La cabecera fija de cada pantalla y la barra inferior son algo translúcidas (82 %), con lo que pasa por debajo difuminado (16 px). La cabecera muestra una línea finísima sólo cuando hay contenido por debajo; la barra inferior lleva siempre la suya encima, como en Apple. Con «reducir transparencia» o «más contraste» vuelven a ser opacas.

**En el visor, los controles flotan sobre la página**: la cabecera y la barra de abajo son opacas (sin desenfoque: repintaba cada fotograma al arrastrar o hacer zoom) y se ocultan para leer (un toque en la página, o el botón con FullscreenExit los devuelve). Leyendo sin controles, la barra de estado toma el color del escenario.

Hojas y diálogos: superficie del escalón correspondiente, con velo oscuro detrás.

### Formas

Radios 4/8/12/16/28 (`--md-shape-*`). Botones y chips son cápsulas: su radio es la mitad de su alto (20 px en los de 40, 24 px en los de 48), y la hoja inferior lleva 20 px arriba (9 dic 2026). Un vocabulario común de campos, botones y chips. La vieira conserva su silueta y su celeste, con una etiqueta accesible que explica la acción.

## 3. Movimiento, velocidad y tacto

### Movimiento

**Tiempos de hoy:**

- Cambio de pantalla hacia dentro (cartafol, visor, Axustes): la nueva entra con un fundido de 220 ms y un desplazamiento de 260 ms (200 y 240 al volver); la anterior desaparece sin animarse (`App.tsx`, `withTransition`).
- Cambio de pestaña (Buscar, Explorar, Gardados): son hermanas, no «adelante», así que nada se desplaza. La nueva aparece en su sitio con un fundido de 0 a 1 en 160 ms (ease-out fuerte); con «reducir movimiento», 120 ms lineal; con el teclado, sin animación (30 nov).
- Entrar en el visor o salir de él: la sala se oscurece o se aclara en 240 ms, al mismo tiempo que llega la pantalla.
- Halo de la coincidencia: 700 ms, tres veces.
- Hojas: entran en 300 ms y salen en 200 con la curva de cajón; si las lanza el dedo, salen a su velocidad.
- Paso de página: de 120 a 300 ms según la velocidad del lanzamiento; 300 con los botones.
- Pulsar: escala .97 y resalte al instante; el resalte se apaga en 150 ms.

**Tiempos máximos** (cualquier cosa nueva entra aquí o justifica su excepción):

- Respuesta al pulsar: al instante, y el resalte se apaga en ≤160 ms.
- Menús y desplegables: ≤200 ms (hoy, 120 ms).
- Hojas: 300 ms al entrar y 200 al salir; diálogos, igual o menos.
- Nada más de la interfaz pasa de 300 ms. Excepción escrita: el halo de la coincidencia, 700 ms tres veces, porque tiene que encontrarse en una página llena de letra.
- Salir siempre es más rápido que entrar.

**La frecuencia decide si algo se anima:**

- Lo que se usa decenas de veces al día (menú de orden, Seleccionar, chips, pestañas, filtros) se anima lo mínimo: una respuesta al pulsar y, como mucho, una entrada de 120 ms. Nunca escalonados ni recorridos largos.
- Lo ocasional (hojas, diálogos, cambio de pantalla) se anima con normalidad.
- Lo raro (la primera vez, instalar) puede tener un detalle más.
- Con el teclado, nada.

**Origen:** un menú o desplegable crece desde el botón que lo abre: desde el lado del botón y el borde que lo toca, también cuando el borde de la pantalla empuja el menú (`DropdownMenu`, `components.tsx`); un diálogo, desde el centro de la pantalla; una hoja, desde abajo. Nunca algo aparece desde la nada (`scale(0)`): como mínimo desde .95 y con fundido.

**Reglas:**

- **Una curva para todo lo que llega, cambia o se va: `--ease-out`, `cubic-bezier(.23,1,.32,1)`, que arranca rápido y frena.** Las hojas usan la curva de cajón `--ease-drawer`, `cubic-bezier(.32,.72,0,1)`. Sólo las barras de carga, que se repiten, usan la simétrica `--ease-loop`. No se escriben curvas sueltas.
  Por qué: con tres curvas de Material y dos de Apple mezcladas, la app parecía hecha a trozos; con una sola, todo se mueve con el mismo carácter.
- **Entrar en el visor oscurece la sala; nunca un corte de claro a oscuro.** Es un velo del color del escenario bajo la pantalla (`.app::before`), que sólo cambia de opacidad.
- **Con «reducir movimiento», lo que mueve el dedo lo sigue 1:1. Sólo el final, al soltar, va sin animación.** Afecta a pasar página en el visor y a arrastrar la hoja inferior.
  Por qué: ese movimiento lo produce el usuario, no la app. Quitarlo deja la pantalla quieta bajo el dedo. En esto la web se aparta de Android.
- **Nada se anima si se acciona con el teclado:**
  - menús, diálogos y hojas, al entrar y al salir;
  - cambio de pantalla y el oscurecer de la sala;
  - Anterior/Seguinte en el visor;
  - el cajón de «Datos da publicación».

  Escribir en un campo no cuenta como teclado; Escape sí. El mecanismo es `html[data-input=keyboard]` (`pwa/src/layers.ts`, `trackInputModality`) y `keyboardInput()`.
  Por qué: con el teclado las acciones se repiten muchas veces y la animación se nota como espera. Antes se perdía el segundo Intro durante el paso de página.
- **Todo control táctil responde al apoyar el dedo, con escala .97 y un resalte del control entero, como en Apple (`ripple.ts`).** El resalte aparece al instante y se apaga en 150 ms al soltar; no hay onda que crece desde el dedo. No se quita aunque se use muchas veces.
  Por qué: confirma el toque en el mismo momento, sin esperar a levantar el dedo. La onda era de Android; la persona responsable quiere que la web se sienta como una app de Apple.
- **Ninguna animación hace esperar.** Nunca retrasa la aparición del contenido, nunca bloquea un toque o una tecla, y siempre se puede interrumpir: un segundo toque durante un paso de página empieza el siguiente desde donde está.
  Por qué: la rapidez es lo que más se valora de la PWA.
- **Con «reducir movimiento» nada se desliza, pero no todo se queda quieto.** Hojas, menús, diálogos, avisos, cambios de pantalla y la sala del visor aparecen con un fundido corto (100–150 ms), y las barras de carga siguen vivas sin desplazarse: llenan su ancho y respiran (sólo opacidad, 2 s), igual que la página que se está cargando. Nunca una regla que pare todas las animaciones a la vez.
  Por qué: así lo hace Apple, y con todo parado la barra de «Buscando…» se quedaba congelada y parecía que la app se había colgado.
- **Al cambiar de pantalla, la nueva responde desde el primer momento.** Llega con un fundido y un pequeño desplazamiento sobre la página real, no con una transición de vista (`startViewTransition`), que convierte la página en una imagen y pierde los toques. Lo que llega de lado no puede ensanchar la página (`.app{overflow-x:clip}`).
  Por qué: «ninguna animación hace esperar».
- **Lo que sale de la pantalla empieza rápido y frena, nunca arranca despacio.** Si lo lanza el dedo, sale a la velocidad del dedo.

### Velocidad

Lo lento de esta app no es el teléfono sino el camino hasta los datos: GitHub Pages, Apps Script y Galiciana (la primera búsqueda puede tardar de 4 a 37 s por Galiciana). Por eso:

- **Sólo se anima `transform` y `opacity`.** La línea bajo la cabecera es su propia capa de 1 px que sólo cambia de opacidad. La única excepción es el cajón de «Datos da publicación», que se abre con `grid-template-rows` porque su altura es desconocida.
- **Nada se escribe en el estilo de toda la página a cada momento.** `--visible-height` se actualiza como mucho una vez por fotograma y sólo si la altura cambió (`main.tsx`).
- **El camino hacia Apps Script se abre antes de buscar.** Al tocar el campo de Inicio sale una petición mínima, una vez por visita (`api.ts`, `warmUp`). Apps Script la rechaza al momento y Galiciana no la recibe, pero la conexión ya está hecha cuando llega la búsqueda.
- **Lo que ya se vio se abre al momento:** las búsquedas recientes, lo guardado y sus notas, también sin conexión (service worker y `searches.ts`).
- Las imágenes que no se ven al abrir se cargan cuando hacen falta (`loading="lazy"`).
- **Las fuentes del primer momento se piden con la página**, no después de la hoja de estilo: los iconos siempre (si no, salen en blanco un instante) y Roboto sólo fuera de Apple. En Mac e iPhone no se descarga Roboto: `html.apple` se pone en la cabecera de la página, antes de pintar nada (`build.mjs`).
- **El JavaScript de arranque no se trocea más.** Lo grande (las herramientas de PDF) ya llega sólo al crear un PDF. Separar Gardados o la copia de datos ahorraría unos 30 KB comprimidos, pero dejaría la copia sin funcionar sin conexión la primera vez; no compensa.

### Tokens y tacto (web)

Una sola hoja de estilo, `pwa/src/app.css`. Empieza con los tokens: nacieron copiados del tema de la APK y desde el 25 nov 2026 evolucionan por su cuenta.

- **Colores:** roles `--md-*` en oscuro y en claro (ver «Color»); el visor vuelve a declarar los oscuros.
- **Formas:** 4, 8, 12, 16 y 28.
- **Tipografía:** la escala M3 con los pesos de archivo; `--app-font` decide la letra.
- **Marco:** cabecera de 64; barra o riel de 80 (el riel, desde 600 de ancho); toque mínimo de 48; márgenes de 20.
- **Movimiento:** tres curvas con nombre (`--ease-out`, `--ease-drawer`, `--ease-loop`); los tiempos están en «Movimiento».

**Estados:** al pulsar, un resalte de todo el control con el azul de acción al 16 % (ver «Movimiento»; no hay onda); en el ordenador, al pasar el ratón, al 8 %. En la barra y el riel el resalte va en la píldora.

**Ratón:** todo `:hover` va dentro de `@media (hover:hover) and (pointer:fine)`; en el teléfono, un hover suelto se queda pegado después de tocar.

**Tacto:** sin destello gris del navegador, sin espera de doble toque, sin seleccionar texto ni menú de pulsación larga en controles e imágenes, y sin rebote ni «tirar para recargar». El texto de las notas y los campos sí se puede seleccionar. Los campos miden al menos 16 px de letra en pantallas táctiles, para que el iPhone no amplíe la página.

### Como una app instalada

- **La web se usa sin instalar desde el primer momento.** Instalar se ofrece, no se exige: no hay pantalla previa que tape la app.
  - **Instalar copia a actualizar (30 nov 2026, noche).** Sin instalar, la franja de arriba «Instala a aplicación» / «Instala la aplicación» con «Instalar» (icono de descarga) está desde el principio. El diálogo ya no se abre solo (1 dic 2026): ni tras la primera acción ni al volver a Inicio. Sale sólo al tocar «Instalar», centrado, con «Agora non» e «Instalar» y el texto «Instalada vai mellor: ábrese ao momento desde a icona e sen barras do navegador.» La franja sigue con su texto corto, en una línea. El diálogo de una versión nueva sí se abre una vez por apertura. Ya no hay tarjeta en Inicio. La franja está desde el principio; el diálogo de actualizar no espera a ninguna busca. Instalada, la misma franja y el mismo diálogo pasan a ser los de actualizar, si hay versión nueva (App.tsx, notice).
  - **Nunca dos avisos a la vez.** El diálogo no sale en el visor ni encima de otro diálogo, hoja, menú o aviso: espera a que se vayan. Mientras se ofrece instalar, no se ofrece además la pantalla completa.
  - Axustes tiene una fila «Instalar GdPeto» y el interruptor «Lembrarme instalala» para apagar el aviso del todo.
  - «Instalar» abre la pantalla con los pasos de cada navegador (`?instalar`, `InstallGate.tsx`) al momento, sin recargar la página; Atrás la cierra y vuelve a la misma pantalla (Emil, 30 nov).
  - **Repaso de Emil (30 nov, noche).** Un diálogo abierto con el dedo pone el foco en el propio diálogo, así ningún botón parece pulsado; con teclado, en el primer botón (`AlertDialog`). Si una versión nueva llega mientras se lee (pasados 3 s desde que se abrió la app), la franja y el diálogo esperan a la siguiente pantalla, para que nada empuje el texto. En el visor, al pasar de zona con ‹ ›, las marcas cambian con un fundido de 0,2 s.
  - **No se ofrece la APK.** La PWA es la app principal y la APK va por detrás; la pantalla de instalar ya no enlaza a ella.

  Por qué: la meta es que la gente acabe instalándola, pero un muro delante de la app espanta a quien sólo quiere probar. La invitación llega cuando la app ya ha demostrado que sirve.
- **Compartir hacia la app:** en el menú de compartir de Android sale GdPeto (`share_target` del manifiesto). Lo compartido abre como búsqueda; los enlaces se descartan y un enlace solo abre Buscar (`pwa/src/launch.ts`).
- **Accesos directos:** al mantener pulsado el icono salen Buscar y Gardados (`shortcuts`). Con la app abierta, llegan por `launchQueue` como un paso más del historial.
- **Compartir una página:** «Compartir páxina» en las acciones del visor abre el menú del sistema con un enlace que abre **GdPeto** en esa misma página, y el enlace a Galiciana en el texto. Sólo aparece si el navegador tiene `navigator.share`.
- **Barra de estado.** La página comunica el color de la superficie activa. En pantalla completa del navegador el relleno superior del visor se desvanece al ocultar los controles.
- **Siempre `display: standalone`, nunca `fullscreen`.** La app instalada no se abre a pantalla completa, ni para quitar las franjas del sistema.
  Por qué (supuesto, sin confirmar): en la app instalada se quiere ver la hora y la batería como en cualquier app.
- **Barras, área de gestos y marco del visor (0.6.169).** La barra de pestañas y el área segura inferior dibujada por la PWA comparten la superficie opaca del tema de Axustes. En oscuro usan grafito `#212425` y en claro, blanco papel `#FCFCF9`. El texto, los iconos y la selección siguen la misma paleta. La cabecera y la cápsula del visor usan esa superficie. El escenario del visor usa gris piedra cálido `#D9D5CB` en claro y `#1C1A17` en oscuro. Se aplica al facsímil y al fondo del PDF. El estado de carga sigue el tema y el escaneo conserva su color original.
- La primera apertura usa «Escuro». Una elección explícita prevalece sobre la apariencia del teléfono. «Como o teléfono» responde a sus cambios. Al cambiar el tema se actualizan juntos los controles, el área segura y los metadatos de color de la ventana. El manifiesto conserva su dirección e identidad y declara la superficie oscura inicial. Se revalida en red y queda disponible sin conexión. Cuando Android reserva la franja fuera de la página, Chrome puede conservar el color de la instalación hasta renovar su WebAPK. La PWA carece de una API para adelantar esa renovación o imponer allí el color de cada cambio de tema.
- La cápsula flota a 12 px del borde seguro con radio 28. El filete superior separa las pestañas del contenido.

<details><summary>Antecedentes de las capturas y reglas hasta la 0.6.167, sustituidas el 18 de diciembre</summary>

- **Barra inferior uniforme en Android instalado.** Por debajo de 600 px, Buscar, Explorar y Gardados usan el color opaco de la franja en toda la barra, incluido el margen inferior. El color previsto en el manifiesto es grafito `#1E2021`. Firefox y la ruta anterior a Chrome 153 usan negro. El foco, las etiquetas y la pestaña activa se leen sobre oscuro en ambos temas. La cápsula del visor sigue su regla propia.
- **El manifiesto declara `theme_color: #1E2021`.** Las pruebas de `probas/barras.spec.mjs` comparan el color del manifiesto con el fondo de las tres pestañas y verifican aparte el negro de la instalación antigua.
- **La app empieza en oscuro (decidido el 9 dic 2026 con /impeccable; cierra lo aparcado de las franjas).** «Escuro» es lo predeterminado; «Claro» y «Como o teléfono» siguen en Axustes y se guardan.
  Por qué: instalada, Chrome pinta la franja de gestos con el único `theme_color` del manifiesto, y la página no puede pintar debajo. Todas las salidas para que case en claro ya se probaron y se descartaron el 29 nov: sin `theme_color` la franja sale casi negra; Chrome ignora `user_preferences`; la pantalla completa y las barras opacas no se quieren. El claro no puede casar con esa franja, así que no debe ser lo que se ve por defecto. En pestaña y a pantalla completa el oscuro no pierde nada: la barra de Chrome toma el `theme-color` de cada tema. Con un solo punto de partida, la app es la misma en los tres modos.
  - Quien elige «Claro» en la PWA Android instalada tiene contenido claro y la barra inferior oscura hasta el gesto del sistema.
  - El aparcado queda cerrado. Sólo se reabre si Chrome empieza a pintar la franja según el tema (por ejemplo, si llega a respetar `user_preferences`).
- **Visor instalado: la cápsula de abajo va a juego con la franja de gestos (fijado el 6 dic 2026). No se cambia sin preguntar.**
  - La franja de gestos la pinta Chrome con el `theme_color` (#1E2021).
  - La cápsula de navegación del visor flota 12 px por encima del borde seguro. Es de radio 28 y lleva la superficie del visor (#212425), que es casi el mismo tono.
  - Así la franja del sistema se lee como la base de la cápsula, no como una barra ajena pegada debajo, y la página queda entera entre las dos piezas oscuras.
  - Para que no se rompa, tienen que mantenerse a la vez:
    - el `theme_color` #1E2021;
    - la superficie del visor #212425, opaca;
    - la cápsula flotante, no una barra pegada al borde;
    - el hueco de 12 px sobre `--bottom-inset`.

  Ver `.native-viewer .viewer-bottom` en `pwa/src/app.css`.
  Por qué: un solo color abajo da continuidad entre la app y el sistema. Se prueba en Chrome.
  - **La causa: la cápsula pasó de translúcida a opaca.** Lo confirman una foto anterior al 6 dic y el código actual. La primera explicación del 6 dic (que esta zona no había cambiado y que la mejora venía del reparto del azul) era falsa.
    - **En la foto**, la tarjeta de abajo lleva «OBSERVACIÓNS» en ocre y mayúsculas, una X, el comentario y debajo ‹ 10/14 ›. Es gris pizarra (#2D3539) y la franja de gestos de debajo es azul noche (#13212D). Son dos piezas de colores distintos, una encima de la otra.
    - **Por qué era gris:** era `color-mix(in srgb, var(--surface) 86%, transparent)` con `blur(16px) saturate(140%)`. El 14 % que dejaba pasar era el papel beige del periódico (#D0C1A0), y la mezcla da #2F383D, lo mismo que se mide en la foto. El color de la tarjeta dependía de la página que hubiera debajo, así que nunca podía casar con la franja, que es fija.
    - **Qué la cambió:** la 0.6.2 del 1 dic (commit 263cd47, de Copilot), «barras do visor opacas», para que el zoom con pellizco fuera más fluido. Fue un cambio de rendimiento, no de color. En aquella versión la cápsula pasó a `background:var(--surface)` opaca: #15222D sobre cualquier página, a dos puntos de la franja.
    - **También cambió el contenido** (49dc24a, 30 nov): la tarjeta ya no tiene título ni X. Es sólo el comentario, en `--reco-voice`, dentro de la misma cápsula, separado de ‹ 10/14 › por una línea de 1 px (`rgba(255,255,255,.07)`). Un toque fuera la quita. Lo de la foto (título, X y tarjeta gris) es de antes, o de una versión guardada antigua.
    - **La idea vigente:** la cápsula es un objeto del sistema, no una ventana al papel. Opaca, de un grafito próximo al de la franja que Chrome pinta debajo, flota 12 px sobre la franja con radio 28, sombra y un borde interior de luz de 1 px. Lo único con color dentro es la voz de la recomendación y la zona ocre discontinua sobre la página. El papel queda arriba, entero. Lo oscuro de abajo se lee como una sola base.
    - **En la comprobación del 6 de diciembre se mantuvo** el `theme_color` #13212D. En `chrome://webapks` del Pixel (6 dic) sale Theme color rgba(19,33,45), Version code 1 y Last Update Completion: nunca.
  - **Regla: la cápsula del visor y todo lo que va dentro (comentario, coincidencias, ‹ n/N ›) son opacos.** Nada de `color-mix(... transparent)` ni `backdrop-filter`. La barra de pestañas de Android instalado se rige por «Barra inferior uniforme».
    Por qué: translúcida, toma el color del papel y deja de casar con la franja de gestos (6 dic).
- **Con las barras ocultas, el escenario cálido (#1C1A17) toca la franja de grafito de Chrome (#1E2021).** Se ve una línea horizontal entre los dos oscuros. Se deja así.
  Por qué: funciona y no compensa tocarlo (6 dic).
- **Fijado tal como se ve en las capturas de la persona responsable del 6 dic (app instalada, tema oscuro):**
  - Inicio: la barra de pestañas de cristal que se funde con la franja de gestos.
  - Visor con barras: la cápsula ‹ 3/4 › flotando sobre el escenario, a juego con la franja.
  - Visor sin barras: el escenario hasta la franja, sin nada más.

</details>

- **Nunca `user_preferences` en el manifiesto.** Chrome 158 lo ignora y pinta la franja de gestos con el color claro aunque la app esté en oscuro.
  Por qué: se vio en el Pixel el 29 nov 2026.
- **Teclado: todo campo de una línea que se confirma con Intro dice qué hace la tecla** (`enterKeyHint`). En las buscas, «Buscar» (`search`); en ir a una página, «Ir» (`go`); en los nombres, como los de cartafol, «Feito» (`done`). Ninguno autocompleta (`autoComplete="off"`). Las notas, que son de varias líneas, no lo llevan, porque ahí Intro hace un salto de línea.
  Por qué (de /mobile-native, aplicado el 9 dic con el visto bueno de la persona responsable): sin él, el teclado de Android enseña una flecha que no dice lo que pasa.

## 4. Pantallas

### Piezas

- Buscar: consulta directa, filtros desplegables y continuar leyendo.
- Resultados: cantidad y orden compactos; extractos breves ampliables; acciones de página separadas del texto.
- Gardados: páginas / notas de referencia, búsqueda que incluye las anotaciones, carpetas plegables, orden y selección.
- Visor: cabecera compacta, búsqueda plegable, navegación por coincidencias y hoja de acciones.
- Nota de referencia: editor protegido a pantalla completa, contexto de publicación y página, copia de referencia, hasta 4.000 caracteres y confirmación antes de descartar o eliminar. Al guardar, la nota se actualiza en todos sus sitios a la vez.

### Cada pantalla hoy
- **Inicio**: título «Galiciana de Peto» (19 px bajo 360 px de ancho), engranaje a Axustes y, en una pestaña del navegador sin instalar, un botón de pantalla completa. Debajo, por orden: el campo de busca con «?» de ayuda (o «×» si hay texto), con la lupa en un cuadrado tonal de 40 px al final del propio campo (desde el 6 dic; vacío, lleva al campo); también busca con la tecla del teclado, «Historial» y «Buscar con filtros»; sin «Proba con» ni buscas de ejemplo (quitado el 30 nov, noche: retirado); «Recomendacións da casa» (si hay algo publicado; ver «Recomendacións da casa», 30 nov); «Tal día como hoxe»; «Continuar lendo» y «Gardado hai pouco» (seis, con «Ver todos»). «Obras destacadas» se quitó el 30 nov. Sin nada leído ni guardado, «Continuar lendo» y «Gardado hai pouco» enseñan su forma vacía, no botones: una sola tarjeta que explica la vieira, sin tarjetas fantasma al lado.
- **Tal día como hoxe**: la portada de un diario gallego de este mismo día hace 60, 80 y 100 años (Galiciana no tiene diarios de 1986, por eso no 40). Si ese día no salió (los lunes), el número de hasta tres días antes, y se dice. Se pide 300 ms después de pintar Inicio y se guarda ese día (`gdpeto-hoxe-<fecha>`). En Explorar, «Un día na hemeroteca» abre todo lo que la Hemeroteca de Galiciana tiene de un día, de 1800 a 2021 (789 de sus 841 publicaciones, unos 391.000 números con fecha: diarios, semanarios, revistas, boletines; las demás no tienen números fechados en la Hemeroteca): primero lo que salió ese día y debajo, «Aínda circulaban», el último número de antes de cada publicación según su ritmo (del diario, hasta tres días; del semanario, la semana; de la revista, su mes o trimestre). Las revistas que sólo dicen el mes nunca «salieron ese día»: aparecen en «Aínda circulaban» con el mes escrito. Cuentan también las ediciones («Primeira/Segunda edición»), que antes se perdían. Si Galiciana se equivoca en el año de un número (1097 por 1897), manda el año de la página donde está. Sale de un índice por año en `dias/`, hecho recorriendo la Hemeroteca entera con `pwa/scripts/hemeroteca/` (se repite cuando Galiciana añade números); las portadas se piden sólo al verse la tarjeta, tres a la vez, y se guardan. El calendario del teléfono deja elegir cualquier fecha: si queda fuera, una línea fija bajo el campo dice de qué año a qué año va la Hemeroteca.
- **Resultados**: campo de busca arriba a todo el ancho (sin lupa suelta: busca con la tecla), el recuento («4 obras · 45 páxinas por agora», o «N fichas do catálogo» si sólo hay fichas), que con un ⌄ abre y cierra los detalles, y una sola fila: Filtros, Orde y, al final, Seleccionar. Cada resultado lleva la vieira y «Nota» con su nombre escrito. La primera vez, un globo oscuro (como el aviso de abajo) flota sobre la primera vieira y la señala con su pico, sin empujar la lista: «A vieira garda a páxina; «Nota» abre a súa Nota de referencia.» con «Entendido». Se va con «Entendido» o al tocar cualquier vieira, y no vuelve. Tocar su texto no abre la página. Entra con 160 ms de fundido y escala desde .97; con movimiento reducido, sólo fundido (4 dic: antes era una tarjeta que empujaba la lista). Tres niveles nombrados y, al final, «Só con ficha no catálogo».
- **Gardados**: tres segmentos con su número (Páxinas, Notas, Buscas). **El Arquivador xeral es Gardados entero** (30 nov): toda página guardada está siempre en él, y los cartafoles son etiquetas de más, opcionales y varias a la vez; meter una página en un cartafol no la saca del Arquivador. En Páxinas, arriba, la fila del Arquivador («Todo o que gardas · N páxinas · N cartafoles»), que no abre nada: sólo despliega o pliega los cartafoles de primer nivel. Debajo, el árbol de cartafoles: de la A a la Z, sangría de 20 px por nivel; la fila abre el cartafol y, si tiene subcartafoles, a la derecha un botón de 48 × 48 (separado de la fila por 24 px) con la flecha expand_more, que gira 180° al abrir y despliega o pliega sin entrar. Al principio sólo está abierto el Arquivador; lo que se abre o se cierra queda guardado en el dispositivo (`gdpeto-cartafoles-abertos`). Nada que se toque en las franjas del borde donde Android pone el gesto «atrás». Al final, «Novo cartafol», y debajo «Todas as páxinas». Una página nunca nombra el Arquivador en su línea de cartafoles; un enlace viejo al Arquivador abre la raíz de Gardados. Al volver, Gardados pinta la última lista y el último orden de Galiciana en el primer fotograma, sin reordenar después; «Ordenando…» va en el contador. Desde la barra de pestañas empieza arriba; sólo «Atrás» desde el visor vuelve a la fila que se abrió. Sin nada guardado no salen ni ese título ni Orde ni «Seleccionar»: sólo la frase que explica la vieira. Un cartafol se abre como paso propio, con su barra, ⋮ (Novo subcartafol, Renomear, Eliminar), sus subcartafoles y sus páginas. Los extractos van en texto normal, sin amarillo, y bajo ellos «Atopada buscando “…”» vuelve a lanzar esa busca. La lupa de la barra filtra; el recuento cede y el orden y «Seleccionar» guardan su ancho; cada página tiene un solo ⋮ con Nota, Cartafoles y Quitar. Las buscas guardadas viven aquí; las hechas, en Historial.
- **Axustes** (antes Acerca de), en dos partes. Arriba los ajustes: Idioma, Tema (Escuro, el predeterminado desde el 9 dic / Claro / Como o teléfono; el visor usa el tema y el papel conserva su color), Historial (el interruptor «Anotar as obras que abro», apagado por defecto, sólo en este navegador y fuera de la copia, y «Ver o historial») y Esta app no teléfono. Abajo, Acerca de: identidad, aviso legal y fuentes.
- **Visor**: abajo, una cápsula flotante en lugar de tres bandas. Arriba la busca («Castelao», «1/1», ↑ ↓ entre coincidencias; tocar la busca la edita, sin lápiz) y abajo ‹ páginas con coincidencias · «11 / 85» ›. Sin busca, sólo ‹ 11 / 85 ›. La lupa de la barra superior sólo está mientras no hay busca. La palabra encontrada se marca como un rotulador ámbar, sin el recuadro azul. En las acciones, Nota, Cartafol, Descargar y (si el sistema sabe compartir) Compartir son mosaicos; Gardar es la vieira de la cabecera. El interruptor «Marcar as coincidencias» va encendido por defecto (antes «Ocultar as marcas», al revés). Saltar a otra coincidencia o hacer doble toque acerca la página en 300 ms con una curva suave de entrada y salida (la de salida fuerte parecía chocar y rebotar, 30 nov), desde donde estaba; el dedo lo interrumpe, y con teclado o movimiento reducido no hay animación. Saltar a una coincidencia de otra página desliza como los chips. La página nace con la proporción de su miniatura o de las otras páginas de la obra, y la barra de abajo guarda su sitio mientras localiza. Mientras llega la imagen grande se ve la miniatura de la propia página, algo borrosa (las de ±2 páginas se cargan antes); si la espera se vio (más de 120 ms), se funde en 0,16 s sobre la página nítida. A los 4 s, «Localizando…» pasa a «Agardando a Galiciana…». Los avisos quedan 8 px por encima de la cápsula, sin cruzarla. La barra superior conserva su color porque de él sale el de la barra de estado.
- **Gardar en**: arriba y aparte, Arquivador xeral, marcado y desactivado («Sempre · aquí vai todo o que gardas»), con la ayuda «Queda sempre no Arquivador xeral. Marca tamén os cartafoles que queiras.»; debajo, el árbol de cartafoles con sangría de 24 px por nivel y la casilla a la derecha, filas de 48 px; al final, «Novo cartafol», que se convierte en su campo con «Dentro de» (para hacerlo subcartafol), «Cancelar» y «Crear». «Feito» a 24 px. Sin papeleras: eliminar es cosa de Gardados. Nada se guarda hasta «Feito».
- **Historial**: una sola pantalla con las buscas hechas (las 40 últimas, que van en la copia) y, si está encendido, las obras abiertas, de la más nueva a la más vieja y agrupadas por día (Hoxe, Onte, fecha); filtro Todo / Buscas / Lecturas. Cada busca lleva un solo icono, para guardarla (o la marca de que ya lo está). «Borrar o historial» quita buscas recentes y lecturas, no las buscas gardadas. Se llega desde «Historial» en Inicio y desde Axustes.
- **Como buscar**: guía propia en secciones desplegables (la primera abierta), desde el «?» del campo de Inicio y desde «Como buscar mellor» del formulario.
- El movimiento hecho con Copilot (toques, visor, cargas) no se tocó en ningún rediseño.

### Comportamiento acordado (recogido el 29 nov 2026)

Salen de las decisiones del 13–21 nov, de los cuatro cambios hechos con Copilot (PR 1–4, 26–27 nov), de la auditoría técnica del 28 nov y de las reglas de trabajo de la persona responsable. Valen para la PWA y para la APK.

**Navegación**
- Tres destinos: Buscar · Explorar · Gardados; las raíces, sin flecha.
- **Atrás es estrictamente secuencial (29 nov):** devuelve el paso anterior exacto y deja la lista donde estaba. Orden: hoja o diálogo → selección → formulario → cartafol → pantalla. Lo elegido dentro de una pantalla que cambia lo que se ve (segmento de Gardados, filtro de Historial) se guarda en su paso del historial (`useStepState`), así que Atrás desde una busca guardada vuelve a Gardados › Buscas. Un paso abierto desde una pestaña la mantiene encendida abajo (`route.tab`). En el teléfono, el Atrás del sistema hace lo mismo.
- **Los tres modos de uso (29 nov):** toda pantalla y cambio se piensa y se prueba instalada, en pestaña del navegador y en pestaña a pantalla completa. «Instalada» quiere decir instalada **desde Chrome y desde Firefox**, cada una en tema claro y oscuro: Firefox también instala la app (sin barra del navegador), aunque no lo llame así, y pinta las franjas del sistema de otra manera (se usa instalada desde los dos). A pantalla completa, el Atrás de Android sólo quita la pantalla completa; la app lo toma también como un paso atrás (salvo si lo quitó la propia app o se cambió de app) y vuelve a ofrecer la pantalla completa.
- Diálogos, hojas y menús siempre con el estilo de la app, nunca ventanas del navegador o del sistema.

**Esperas (las tripas no se ven nunca)**
- Ni imagen rota, ni marcas antes que la imagen, ni texto suelto mientras carga.
- Cada espera tiene forma: pantalla de arranque con la vieira, silueta del papel con rayas en el visor, filas silueta y barra fina en las listas.
- La pantalla de arranque (`#gdp-splash` en `index.html`) copia a mano `#17191A`, `#F3F3EF`, `#8DCAE6`, `#2C4451`, `#DCEAF0` y `#505658`, y un radio de 2 px. No puede leer los tokens: se pinta antes de `app.css`.
- Resultados aparece en cuanto llega la respuesta de Galiciana; los números de página del índice (METS) se completan detrás, sin hacer esperar la lista. Abrir o guardar una página cuyo número aún no se sabe espera a ese índice y deja reintentar si falla (Copilot, PR 1).
- Una búsqueda que sólo cambia en espacios o en comillas equivalentes reutiliza la anterior, también si está en curso. Mayúsculas, tildes y filtros sí cuentan como búsqueda distinta (Copilot, PR 2).

**Visor**
- Manda la imagen del resultado: si el índice da otro número de página, se corrige el número, no la imagen.
- Se precarga sólo la página abierta y una vecina a cada lado. Las páginas de los chips de coincidencias sólo se anuncian; al tocar un chip se cargan esa página y sus dos vecinas. Los chips muestran el número corregido y abren la imagen del propio resultado.
- El paso de página responde al arrastre sin esperar la descarga; si la página nueva no ha llegado, enseña su silueta de carga y deja reintentar. Todo movimiento del visor se puede interrumpir (Copilot, PR 3).
- Si la imagen visible falla una vez por un corte pasajero, se reintenta sola una vez antes de mostrar «Reintentar» (Copilot, PR 4).
- En pantalla completa, la altura útil se recalcula al entrar y salir, al girar el teléfono, al cambiar el tamaño de la ventana y al volver a la pestaña; los dos botones de pantalla completa usan el mismo camino (Copilot, PR 4).

**Búsqueda**
- Las obras de las que Galiciana sólo tiene ficha en el catálogo (sin páginas en línea) salen en su propio bloque al final, «Só con ficha no catálogo · N»: las cinco primeras y «Ver as N fichas»; cada una abre su ficha (28 nov).
- «· Xa aberta» marca las páginas ya abiertas.

**Gardar y copias**
- La vieira guarda en un solo gesto; en Resultados aparece entonces el cartafol ámbar para organizar.
- La copia de datos es un ZIP que sirve igual en la APK y en la web. «Combinar» es lo predeterminado; «Substituír» pide confirmación.
- La Nota de referencia admite 4.000 caracteres: si se pega más, se recorta y se avisa.

**Accesibilidad (auditoría del 28 nov)**
- El campo de busca de Inicio enseña un anillo de 2 px en el azul de acción sólo cuando se llega con el teclado; con el dedo no sale.
- Idioma y tema (Axustes y bienvenida) son botones con `aria-pressed` dentro de un grupo, no radios que no responden a las flechas.
- Todo lo que se toca mide 48 px al dedo aunque su dibujo sea menor (capa invisible `::before`); también los ejemplos de «Como buscar».
- La letra de 11 px de las tarjetas de «Gardado hai pouco» se queda: es texto secundario y coincide con la APK.

**Filas con scroll lateral**
- **Toda fila con scroll lateral queda donde estaba al volver de la pantalla que abrió** (`useRowPlace`, en `pwa/src/components.tsx`, que la coloca antes de pintar, sin salto). Por qué: volver y encontrarte la fila al principio te hace perder el sitio. Hoy lo cumplen Recomendacións y «Tal día»; las demás filas de Inicio se arreglan sólo cuando la persona responsable lo diga.

**Reglas de trabajo:** las de la sección 1 («Cuándo está terminado un cambio») y, además: pruebas y ejemplos con nombres inventados, nunca datos personales reales; el movimiento hecho con Copilot y emil-design-eng no se toca; en el teléfono de pruebas, avisar antes de usarlo, probar en `.debug`, dejar los ajustes como estaban y borrar las capturas personales.

### Qué sí y qué no

Conservar los datos existentes, los controles nativos y la distinción entre resultados precisos y aproximados. No presentar la falta de metadatos o un error de red como cero resultados. No añadir tipografías descargadas, fondos ornamentales ni movimiento que retrase la tarea. No cambiar «Nota de referencia» por un nombre genérico. No escribir colores de interfaz fuera de los roles.

Las listas de publicaciones identifican el contexto: título, año, número y página de índice no son equivalentes. La paginación del índice usa Anterior / Siguiente con estado explícito. Los años se eligen en un selector con búsqueda. Las fichas no abren el visor solas al cargarse. El contexto bibliográfico disponible acompaña al lector y a la Nota de referencia.

## 5. Sólo la APK

- Tema: un único esquema oscuro (`DarkColors`), sin modo claro; carpetas en `FolderAmber`.
- Tipografía nativa de Android mediante Material 3; medidas en dp y sp.
- Pasar página dura 200 ms; con «Quitar animaciones» la nueva aparece sin movimiento.
- Al pulsar, la onda de Android (*ripple*), con primary al 16 %.
- Cambiar de idioma hace `recreate()`.
- Icono adaptativo en capas, compatible con máscara circular y capa monocroma, con variantes rasterizadas para densidades heredadas. Comprobado en el lanzador del Pixel.
- Lector de pantalla: TalkBack. Hay aviso legal gallego.
- Antes de tocar la APK: leer la sección 1. El fallo «Orde: Data» roto en gallego desaparece al llevar a la APK el menú de orden de la PWA (ver «Registro», 29 nov).

## 6. Registro de decisiones

Las anotaciones fechadas sobre el visor siempre oscuro y la franja fija documentan versiones anteriores. El criterio vigente para los controles y el área segura está en «Como una app instalada», versión 0.6.168.

Historia de lo decidido, con fecha y motivo. Si algo de aquí choca con las secciones 1–4, mandan ellas.

### Investigación y copias · 0.4.0

Inicio identifica ejemplares con cabecera breve, fecha y número cuando la fuente los ofrece; conserva el título original. El formulario de búsqueda agrupa publicación/persona/lugar y periodo, mantiene Buscar accesible fuera del desplazamiento y permite guardar y reutilizar consultas.

Las fichas muestran etiqueta y valor, derechos y enlace al registro original; los campos largos y el texto íntegro se despliegan sin eliminar contenido. Las galerías reservan una superficie consistente para miniaturas ausentes.

Copia de tus datos está en el ⋮ de Gardados. Exportar y abrir una copia son acciones distintas; la vista previa muestra cantidades y diferencias antes de importar. «Combinar cos meus datos» es la opción predeterminada; «Substituír…» («Reemplazar…» en español) pide confirmación. La interfaz no usa jerga de checksum, preferencias tipadas o manifiestos para explicar la tarea.

### Icono

Vieira celeste #7EC8E3 sobre azul noche #15222D, con siete nervaduras #12384F y silueta suavizada. Etiqueta del icono: GdPeto. Nombre de la app: Galiciana de Peto.

### Crítica del 13 de noviembre de 2026

Vocabulario único: el lugar se llama «Gardados» y su contenido «páxinas gardadas»; no se usa «favoritos» ni «páginas marcadas». «Quitar» retira una página de Gardados; «Eliminar» destruye una carpeta o una Nota de referencia; «Borrar» queda para vaciar texto o el historial. Todo diálogo de retirada dice qué ocurre con la Nota de referencia.

Visor: la vieira con estado vive en la barra superior, y la línea de página añade «Gardada» o «Gardada con nota». Quitar una página desde el visor es inmediato y reversible con «Desfacer». Abrir «Organizar en cartafoles» no guarda nada hasta pulsar «Listo». La hoja de acciones no invade la barra de estado.

Gardados: sin cartafol abierto se muestran y se buscan todas las páginas. «Arquivador xeral» es el cartafol principal y por defecto (donde va lo que no tiene otro); se puede desmarcar, pero va siempre primero y aparte. *(Superado el 30 nov 2026: el Arquivador lo contiene todo y no se desmarca; ver «O Arquivador xeral é Gardados».)* Los cartafoles se anidan sin límite, como los marcadores del navegador: un subcartafol se guarda como «Pai › Fillo» en la misma lista de siempre, así la copia ZIP y la APK siguen funcionando (la APK lo verá como un nombre hasta que aprenda el árbol). Renomear o eliminar un cartafol arrastra lo que tiene dentro.

Resultados: mientras Galiciana no responde se muestra «Buscando en Galiciana…», nunca un recuento a cero. Un fallo ofrece «Reintentar» y conserva consulta y filtros. La primera vez que hay resultados, una pista explica la vieira y el icono de nota.

Barras de altura fija (etiquetas de navegación, títulos del visor y del editor de notas): el texto sigue el tamaño del sistema hasta el 130 %. El contenido escala sin límite. La cabecera de Inicio queda fija y el contenido no se desliza bajo la barra de estado. Axustes, Aviso legal, Historial de lectura y Copia de tus datos cuelgan de Buscar (se llega desde el engranaje de Inicio); las fichas siguen el destino desde el que se llegó.

### Idiomas · gallego por defecto

La interfaz se ofrece en gallego (por defecto) y en español, a elegir en Axustes. Cambiar el idioma recarga la página en la web (`pwa/src/i18n.ts`) y recrea la pantalla en la APK, sin reiniciar la app. Los textos viven en el código como pares `tr("galego", "español")`; todo texto nuevo va en los dos idiomas. Vocabulario gallego: «Gardados», «páxina gardada», «cartafol», «busca», «Nota de referencia» (sin cambios), «Arquivador xeral», y «Quitar» / «Eliminar» / «Borrar» con el mismo reparto que en español. Los términos siguen la versión gallega de Galiciana.

No se traducen: los títulos, extractos y campos que llegan de Galiciana; los temas orientativos de la busca (son palabras que se añaden a la consulta sobre prensa en español); el nombre guardado del cartafol «Archivador general», del que sólo se traduce la etiqueta, para no alterar datos guardados ni copias. El aviso legal tiene versión gallega propia.

Términos gallegos confirmados por la persona responsable: «Gardados» (pestaña), «cartafol» (carpeta) y el lema «Galiciana, de peto.».

### Detalles finales · 13 de noviembre de 2026

Visor: deslizar horizontalmente con un dedo sobre la página entera pasa de página; con la página ampliada el gesto desplaza la imagen, y pasa de página cuando ya está en el borde de ese lado, como en cualquier lector. Las fuentes externas se abren desde una fila de acciones más, con icono. Cerrar la Nota de referencia devuelve al visor. Tras fallar la búsqueda ampliada, «Reintentar» repite esa búsqueda, no la normal.

Pasar página: la página anterior sale hacia el lado del gesto mientras la nueva entra por el contrario, sin esperar a que se descargue su imagen: si aún no ha llegado, entra con la misma silueta y la carga, y permite reintentar si falla. Para la salida se guarda una copia ajustada a la pantalla, nunca la imagen completa, y se libera al terminar. Con «reducir movimiento» la nueva aparece sin movimiento al soltar, pero mientras se arrastra la página sigue al dedo.

Navegación: una búsqueda escrita en Inicio abre directamente los resultados y Atrás vuelve a Inicio; el formulario sólo es un paso cuando se ha abierto. Explorar y Gardados comparten barra sin flecha; Inicio lleva «Galiciana de Peto» como título y un único engranaje que abre Axustes; Explorar ya no repite Acerca de.

Inicio: el campo es la búsqueda. Se lanza con la tecla del teclado o con el botón de buscar dentro del campo, que aparece al escribir; el botón ancho «Buscar» sólo se muestra cuando hay texto. *Superado el 28 nov: ver «Cada pantalla hoy».*

Formulario de búsqueda: un solo nombre, «Buscar con filtros», en Inicio y en el formulario, con un interruptor.

Resultados: las notas de alcance viven en Detalles; sólo se avisa arriba cuando el orden por fecha se aplica a resultados parciales. Los tres niveles se nombran y se explican en una línea («Coincidencias exactas», variantes de OCR, coincidencias más amplias); el primero sólo lleva encabezado cuando hay otros niveles. En Gardados la Nota de referencia se lee completa bajo demanda y precede a un único extracto en tono secundario. Copia de datos y Exportar referencias están en el menú de la barra de Gardados.

Coleccións: los tipos de fondo se muestran como mosaicos iguales con un símbolo propio, no con portadas de muestra. Una obra sin portada muestra el icono de su tipo de fondo y su año en el espacio de la portada. Los títulos recortados por la fuente se muestran con una sola elipsis.

Carpetas: el icono de cartafol es siempre ámbar, en resultados, Gardados y la hoja de cartafoles. Crear cartafol usa el icono de carpeta nueva en el azul de acción.

Copias: los tipos de diferencia son valores fijos dentro de las copias; sólo su etiqueta se traduce.

Letra grande: las etiquetas de chips y botones de cabecera no se parten; se acortan («Notas», con el nombre completo para el lector de pantalla) o pasan a otra línea. Los botones de texto de cabeceras y filas de acciones miden al menos 48 px.

### 28 nov 2026, tarde y noche: «Tal día» precalculado, revisión Emil, Inicio completo, textos y acciones fijas, Como buscar y tema

- **«Tal día» no espera a Galiciana.** `pwa/scripts/hoxe-precalcular.mjs` calcula día a día las portadas de hace 60, 80 y 100 años y escribe `pwa/public/hoxe/AAAA-MM.json`. El mes en curso va dentro de la app (`pwa/src/hoxe-mes.json`, lo genera el build); los demás son ficheros pequeños en `hoxe/` que el móvil baja solo, 300 ms después de pintar Inicio, y desde el día 20 baja ya el mes siguiente. Si falta un día, se pregunta a Galiciana como antes. Volver a lanzar el script una vez al año (`node pwa/scripts/hoxe-precalcular.mjs AAAA-MM-DD AAAA-MM-DD`, reanudable) y publicar.
- **Campo de fecha de «Un día na hemeroteca».** En Android un `input type=date` vacío se pinta como una flecha suelta. El campo es ahora una etiqueta que llena la fila, con «Escoller data» y una icona de calendario; el input nativo va encima, transparente, y abre el selector del sistema. «Ver» tiene su propio ancho (el `.m3-filled-button` es de ancho completo por defecto).
- **Revisión Emil de toda la PWA.** Sin `transition: all`, sin `ease-in`, sin `scale(0)`, todo `:hover` dentro de `(hover:hover) and (pointer:fine)`. Todos los botones tienen respuesta al pulsar (la capa de `ripple.ts` y `scale(.97)`), las cifras usan `tabular-nums`, y el foco por teclado se ve en todo. El movimiento de Copilot no se ha tocado.
- **Inicio vuelve a tenerlo todo (28 nov, noche).** Orden: busca (con «Historial» y «Buscar con filtros»), «Tal día como hoxe» sin cambios, tarjeta de instalar (también en Axustes), «Continuar lendo», «Gardado hai pouco» y, al final, Obras destacadas. Sin nada leído ni guardado, «Continuar lendo» y «Gardado hai pouco» muestran su forma real (misma caja y tamaño, borde fino e icono como en Coleccións, más dos marcos discontinuos en la fila). No son botones. Obras destacadas usa la misma banda y el mismo papel que «Tal día», con tarjetas algo más pequeñas.
- **Textos que cambian y acciones fijas (28 nov, noche).** Regla: el texto dinámico ocupa el hueco que sobra y se corta con «…»; las acciones tienen su sitio fijo y no encogen. En el visor, el aviso de la página («Non está nesta páxina», «Sen marcas…») y lo revisado van en una línea propia sobre el pie, con «Todas as páxinas» a la derecha; la píldora de busca sólo lleva la busca y «n / N». En el pie sólo van flechas, páginas y contador. En Resultados, «Orde: …» y «Detalles/Menos» guardan el ancho de su texto más largo para que la fila no salte. En Inicio el botón «Buscar» está siempre (apagado si no hay texto) y sin lupa repetida dentro del campo; la barra de busca mide lo mismo en Inicio y en Resultados con cualquier tamaño de letra; lo que sigue a «Tal día» queda a 24 px.
- **Pantalla completa a la vista (28 nov, noche).** En una pestaña del navegador sin instalar, Inicio lleva junto a la rueda un botón de pantalla completa (y «Saír da pantalla completa» cuando está activa). Sigue también en Axustes. En teléfonos de menos de 360 px el título de Inicio baja a 19 px para no cortarse. Comprobado en pestaña y en pantalla completa: mismo orden y alturas; en pantalla completa sólo aparece la franja de 24 px arriba para la hora.
- **Como buscar (28 nov 2026).** Guía propia (`SearchHelp.tsx`, pantalla `searchhelp`) en secciones desplegables; la primera viene abierta. Entradas: el «?» al final del campo de busca de Inicio, que comparte hueco fijo con el «×» de borrar (vacío: ayuda; con texto: borrar), y «Como buscar mellor» en el formulario, que sustituye el párrafo corto de antes. Las reglas se comprobaron contra Galiciana: sin comillas, todas las palabras en cualquier orden; con comillas, seguidas y en orden; mayúsculas y acentos dan igual; `?` es una letra y `*` un final; no hay O/OR ni exclusión. Los ejemplos lanzan la busca; los nombres de persona son inventados.
- **Tema.** El tema elegido en Axustes manda desde el primer pintado (pantalla de carga, fondo, barra de estado) y el cambio se hace en un solo fotograma. El visor sigue siempre oscuro: se probó claro y el borde negro de los escaneos y la barra inferior sobre la página quedan peor.

### Orden, filas de botones y «Gardar en» (29 nov 2026)

Revisado con impeccable (audit y layout) y con Emil. Todo esto va también a la APK.

- **Menú de orden, en Resultados y en Gardados.** Siete opciones, cada una con su sentido: Relevancia, Máis recentes, Máis antigos, Título A–Z, Título Z–A, Autor A–Z, Autor Z–A. Elegir una la pone; tocar otra vez la misma no invierte nada. El botón dice la elegida («Orde: Máis recentes», también en Gardados desde el 12 dic). Antes era «Data · descendente ✓» y había que volver a tocar la opción para invertirla: parecía ya elegida y nadie adivinaba el gesto. Código común en `components.tsx` (`sortChoices`, `sortLabel`, `sortItems`).
- **Fila de botones de Resultados.** *Superado el 29 nov, noche: una sola fila y Detalles en el recuento.* Filtros, Orde, Detalles y Seleccionar en una rejilla: en el teléfono, dos columnas alineadas (Filtros sobre Detalles, Orde sobre Seleccionar); desde 540 px, los cuatro en una línea. «Orde» guarda el ancho de su texto más largo en los dos idiomas (161 px), y Seleccionar/Cancelar y Detalles/Menos, el suyo, para que nada se mueva al cambiar. Antes la fila se partía por donde podía y dejaba «Cancelar» solo en otra línea.
- **Fila de orden de Gardados.** El recuento de páginas es el texto que cede («…»); el botón de orden y Seleccionar no se parten en dos líneas ni salen del margen.
- **Cabecera de Resultados con sólo fichas.** Si una búsqueda (p. ej. ordenada por más antiguos) sólo trae obras con ficha en el catálogo, la cabecera dice «50 fichas do catálogo · 0 páxinas por agora», no «0 obras».
- **Menús desde su botón.** El origen del crecimiento se calcula con la posición real del botón; antes, si el borde de la pantalla desplazaba el menú, crecía desde su propia esquina y no desde el botón.
- **Panel «Gardar en».** Dos grupos: la lista de cartafoles y, a 24 px, «Novo cartafol» con su campo a 8 px; «Feito» a 24 px del campo. «Novo cartafol» es el título del campo, en color de texto (no azul de acción) y al tocarlo pone el cursor en el campo.

### Historial, cartafoles anidados y Atrás (29 nov 2026)

Revisado con Emil y probado en el Pixel en pestaña, a pantalla completa, en claro y en oscuro.

- **Una busca guardada se abre sin saltos.** La pestaña de abajo no cambia (seguía en Gardados y saltaba a Buscar) y Atrás vuelve a Gardados › Buscas, no a Páxinas.
- **Historial único** en lugar de «As túas buscas» y del historial de lectura de Axustes (ver Pantallas).
- **Gardados y «Gardar en» rehechos** (ver Pantallas): cartafoles como filas con jerarquía en vez de chips, Arquivador xeral aparte, extractos sin amarillo con la busca que los encontró. La línea de cartafoles de una página sólo dice los más hondos y no repite el que tienes abierto.
- **Visor.** Al abrir una página desde Gardados no se relanza la busca vieja: una línea fija ofrece «Atopada buscando «…» · Marcar». El aviso del visor es oscuro (el visor lo es siempre) y queda a 8 px de la cápsula. La cápsula no cambia de alto mientras busca: la línea de aviso guarda su sitio, y «no está en esta página» se dice una sola vez, en esa línea.
- **Inicio.** «Buscar» apagado se ve como el botón que será (el azul a 38 %), no como un segundo campo gris. Los títulos de «Gardado hai pouco» se parten entre palabras.
- **Pantalla completa: la franja de la cámara.** Arriba queda una franja del color de la cabecera (translúcida, con el mismo desenfoque) y las cabeceras fijas se paran debajo de ella. Antes, al bajar, el título se metía bajo la cámara. En el visor manda su propio fondo oscuro de entrada (`.app::before`, intocable); la franja va en `.app::after`.
- **Axustes › Pantalla completa** dice «Saír» cuando ya lo está, y el chevrón de cada fila va pegado al borde derecho (el icono no se estira como el texto).
- **Cartafoles.** El número de páginas de un cartafol cuenta también las de sus subcartafoles. «Atopada buscando «…»» ocupa una línea y se corta con puntos suspensivos.
- **Historial.** Una consulta vacía no se anota. Con las lecturas apagadas, el texto vacío no repite lo que ya dice el aviso.
- **Visor.** En un periódico, debajo del título va la fecha del número, que es lo que el título largo esconde al cortarse; la página ya está en el pie. En un libro sigue «Páxina X de N».
- **Explorar y Hemeroteca.** Las filas que llevan a otra pantalla usan el mismo chevrón que el resto, no una flecha. Explorar se centra en vertical entre su barra y la de pestañas: el alto libre se reparte arriba y abajo, no se queda pegado arriba (30 nov, noche); «Un día na hemeroteca» lleva 24 px de aire encima. La paginación del índice no pone un rótulo sin número.

### Auditoría impeccable aplicada (29 nov 2026, noche)

Sobre la versión 1df640c.
- **Visor sin tirones.** Los cuatro saltos medidos quedan resueltos. Ir a una coincidencia de otra página desliza en vez de parpadear en gris. La caja nace con su proporción. El zoom a la coincidencia y el doble toque se animan (transform, 280 ms) y el dedo los interrumpe. La barra de abajo no cambia de ancho al terminar de localizar.
- **Una sola entrada a la busca en Inicio.** Se quita el botón grande «Buscar»; el campo busca con la tecla del teclado. Sustituye lo decidido el 28 nov.
- **Resultados en una fila**, como se dice arriba.
- **Textos en positivo.** «Marcar as coincidencias» y «Nota» escrita.
- **Estados vacíos sin controles.**
- **Lo que no se toca.** Los chips de 32 px ya tienen 48 px de zona táctil con `::before`. Los 11 px de las tarjetas guardadas son una decisión. El JS no se trocea más.


### Primeiro uso (29 nov 2026, noite)

- ~~**Inicio:** «Proba con» con dúas buscas reais.~~ Quitado o 30 nov, noite .
- **Busca sen resultados:** non mostra «0 obras · 0 páxinas» nin «Orde». Di «Nada con «…» nas páxinas de Galiciana» e explica que o OCR trabuca letras.
- **Gardados:** «Notas» baleiro distingue entre non ter notas e que o filtro non atope ningunha. «Buscas» baleiro di onde se garda unha busca.

### Árbore de cartafoles e vídeo do 30 nov 2026

- **Árbore en Gardados.** Todos os cartafoles nacen do Arquivador xeral. Cada nivel que ten fillos leva un chevrón (40×48) á esquerda: tocalo desprega ou prega ese nivel sen entrar nel; tocar a fila entra no cartafol. Sangría de 20 px por nivel. Ao principio só está aberto o Arquivador; o que la persona responsable abre ou pecha queda gardado no dispositivo (`gdpeto-cartafoles-abertos`). O chevrón xira 90° en 0,18 s ease-out e os fillos aparecen cun fundido; con movemento reducido, nada se move.
- **Dobre toque sen golpe.** A causa era que escalar a caixa `.facsimile` encollía o desbordamento do visor e o navegador recortaba o scroll a media animación. Agora anímase o contido da caixa, nunca a caixa; a caixa xa ten o tamaño final desde o primeiro fotograma. A física do visor non se tocou.
- **Páxina que tarda.** Mentres carga a imaxe grande vese a miniatura da propia páxina (lixeiramente borrosa) en vez dun rectángulo baleiro, e as miniaturas de ±2 páxinas cárganse antes. Despois de 4 s, «Localizando…» pasa a «Agardando a Galiciana…»: a espera é de Galiciana, non da app.
- **Formulario de cartafol único.** O diálogo e a folla «Gardar en» usan o mesmo campo con etiqueta flotante e reservan o oco do erro, así nada salta ao aparecer «Xa existe un cartafol con ese nome aquí.». Co teclado aberto, «Crear» queda á vista.
- **Foco.** O anel de foco só aparece co teclado (`:focus-visible`), nunca despois dun toque.
- **Remate (repaso Emil).** O chevrón da árbore ilumínase ao pousar o dedo (capa ao 14 %, sae en 0,2 s). Se a espera da páxina se viu (máis de 120 ms), a miniatura borrosa desvanécese en 0,16 s sobre a páxina nítida; se chegou rápido, aparece sen fundido.
- **Aviso no visor.** Queda 8 px por riba da cápsula e entra cun fundido e 6 px de subida, sen cruzala.
- **Textos.** En Buscas baleiro, unha soa liña antes de «Ir ao formulario». As páxinas gardadas desde «Tal día» non din «O extracto orixinal non quedou gardado».

### Transicións sen golpes (30 nov 2026, segundo vídeo)

- **Pestanas.** Entre Buscar, Explorar e Gardados non hai desprazamento lateral: son irmás, non «adiante». A pantalla nova aparece no sitio cun fundido de 0 a 1 en 160 ms (ease-out forte); con movemento reducido, 120 ms lineal; co teclado, nada. As navegacións cara a dentro (cartafol, visor, axustes) seguen como estaban.
- **O primeiro fotograma é o definitivo.** Gardados garda en memoria a última instantánea e a última orde que deu Galiciana, así que ao volver debuxa a mesma lista na mesma orde ao momento, sen orde local e reordenación despois. «Ordenando…» vai no contador, nunca nunha liña que empurre a lista.
- **Posición.** Desde a barra de pestanas, Gardados empeza arriba. Só «Atrás» desde o visor volve á fila que se abriu, e esa posición ponse antes de pintar. Ao entrar nun cartafol, a subida ao principio tamén se fai antes de pintar.
- **Árbore.** O botón de despregar vai á dereita: 48×48, separado da fila por un fío de 24 px, frecha expand_more que xira 180° ao abrir. A fila abre o cartafol. Nada que se toque nas franxas do bordo onde Android pon o xesto «atrás».

### O Arquivador xeral é Gardados (30 nov 2026)

- Toda páxina gardada está sempre no Arquivador xeral; os cartafoles son etiquetas de máis, opcionais e varias á vez. Meter unha páxina nun cartafol xa non a saca do Arquivador.
- O Arquivador non ten páxina propia: a súa fila só desprega ou prega os cartafoles de primeiro nivel (chevrón dentro da fila, á dereita, xira 180°). Debaixo xa están «Todas as páxinas». Unha ligazón vella ao Arquivador abre a raíz de Gardados.
- A fila di «Todo o que gardas · N páxinas · N cartafoles». Nas fichas, a liña de cartafoles nunca nomea o Arquivador.
- «Gardar en»: o Arquivador aparece marcado e desactivado («Sempre · aquí vai todo o que gardas»), e a axuda di «Queda sempre no Arquivador xeral. Marca tamén os cartafoles que queiras.»

### Critique de Inicio (30 nov 2026, tarde)

Nota 28/40. Aplicado con el visto bueno de Emil:
- **Nunca una portada rota.** Si una miniatura falla y no hay otra distinta que probar, se ve la caja «Sen miniatura», no el icono roto con su texto alternativo (`Thumbnail`, `components.tsx`).
- **«Buscar con filtros» se lleva lo escrito** al formulario.
- ~~«Proba con»~~ quitado el 30 nov, noche. «×» devuelve el foco al campo.
- **«Tal día»:** tarjetas de `min(196px, (100vw − 82px)/2)`: dos enteras y asoma la tercera en cualquier ancho; el año baja de 32 a 28 px y, si no cabe, «hai N anos» pasa entero debajo; la fecha de la cabecera no se parte.
- **Un solo tamaño de título de sección** en Inicio (title-l, 22 px), y las franjas se separan sólo con el fondo, sin líneas arriba y abajo.
- **`--paper` (#E8E2D4)**: el tono del papel detrás de las portadas mientras cargan, igual en los dos temas, en lugar del color escrito a mano.
- **Descartado:** un enlace «Ver o día enteiro» en «Tal día»: las tres portadas son de tres años distintos y un solo enlace no sabría a qué día llevar.
- **mobile-native (30 nov).** Inicio ya cumplía la base (sin zoom en el campo, sin destello al tocar, hover sólo con ratón, muesca, barra de estado por tema). Añadido: el campo de busca no autocorrige ni ofrece autocompletar del navegador (los nombres antiguos y las grafías de la prensa no se cambian solos), y la galería de «Gardado hai pouco» no arrastra la página al llegar al final, como las demás filas.
- **harden (30 nov).** Un número sin numerar de Galiciana («Num. s.n.») ya no se cuela en el título corto: «Continuar lendo» dice «El Pueblo Gallego» y debajo «30/11/1966 · Páxina 1», sin la fecha repetida (`publication.ts`, con prueba). Comprobado además: un doble toque en una portada o en un chip abre una sola pantalla (un Atrás vuelve a Inicio); los títulos de 100 caracteres se cortan con «…» a 320 px sin desbordar; sin conexión, las portadas que no llegan son «Sen miniatura».
- **clarify (30 nov).** Si no se pueden leer los datos del teléfono, Inicio lo dice con su nombre («Non se puideron ler as túas lecturas e páxinas gardadas neste navegador.») y ofrece «Reintentar», en vez de un error genérico. El vacío de «Gardado hai pouco» es una sola frase («As páxinas que gardes aparecen aquí.»), repartida con `text-wrap: balance`, en lugar de dos trozos sueltos. El resto de textos de Inicio ya decían lo que hacen y se quedan.

### Actualizaciones que llegan antes (30 nov 2026)

- **Por qué tardaba el aviso.** La app sólo volvía a mirar si había versión nueva al regresar a ella cuando habían pasado 30 minutos; la app instalada en Android vuelve del segundo plano sin recargar, así que podía pasar media hora sin mirar. Ahora mira al volver a primer plano si ha pasado un minuto, y al recuperar la conexión (`pwa/src/updates.ts`). El aviso «Hai unha actualización dispoñible» sale en cuanto la versión nueva termina de bajar, como antes.
- **Axustes › Actualizacións.** Fila «Buscar unha versión nova» con el botón «Buscar»: «Buscando…», «Xa tes a última versión.», «Hai unha versión nova lista.» (el botón pasa a «Actualizar» y abre el diálogo de siempre) o «Non se puido comprobar. Mira a conexión e téntao de novo.». El botón conserva el ancho de su texto más largo, así nada salta. Sin animación.
- **Pruebas** (`probas/publicada.spec.mjs`): volver a la app encuentra la versión nueva sin recargar (y no pregunta antes del minuto); el botón de Axustes pasa por los tres estados con el mismo ancho y actualiza.
- **El aviso, más visible (30 nov, noche).** Mismo tamaño y forma; sólo cambia el interior: fondo `--md-primary-container`, texto «Nova versión dispoñible» / «Nueva versión disponible» en seminegrita con un punto del color de acento que respira tres veces al aparecer (sólo opacidad; quieto con movimiento reducido), y «Actualizar» relleno en `--primary` con presión a 0,97.
- **Diálogo al abrir (30 nov, noche).** Cada vez que se abre la app con una versión esperando, sale sola, una vez por apertura y a los 0,6 s, el diálogo «Hai unha versión nova da aplicación» («Ao actualizar, a aplicación volverá cargar. Garda antes o que esteas escribindo.») con «Agora non» y «Actualizar». Nunca en el visor ni encima de otro diálogo, hoja, menú, aviso o de la pantalla de instalar: espera a que se vayan. Sin instalar, la franja y el diálogo son los de instalar (ver «Como una app instalada»). «Agora non» deja el aviso de arriba, cuyo botón abre el mismo diálogo.
- **Publicar es compilar.** GitHub Pages sirve la compilación de la raíz (`index.html`, `sw.js`, `assets/`, `fonts/`), no `pwa/src`: cada cambio se publica con `build.mjs` y la copia a la raíz. Los arreglos de Inicio de esta tarde llegaron a la web con esta publicación.

### Recomendacións da casa (30 nov 2026, noche)

**Texto, color y enmarque: manda `docs/recomendacions-guia-tipografica.md`.** Lo de abajo describe el resto. Donde hable de letra o color, vale la guía.

Sustituye a «Obras destacadas» (una lista fija de ocho obras, casi todas programas de fiestas). Lo elige la persona responsable a mano.
- **Inicio.** Primera sección tras la busca, antes de «Tal día como hoxe». Título «Recomendacións da casa»; subtítulo en letra normal (sin cursiva), más pequeño: «O admin ensínache, ilusionado, a última parvada que atopou e insiste en que a vexas.» (con su versión en español). Tarjetas de 4:3, una algo más estrecha que la pantalla para que asome la siguiente (a todo el ancho si sólo hay una): la imagen es **el fragmento marcado, encuadrado sobre la imagen grande de la página** (la primera zona llena la ventana 4:3 con un poco de aire; si es muy pequeña, el plano se abre hasta un quinto de la página), sin marcas encima: el encuadre ya lo dice (o la página, si no hay zonas o es una publicación entera), después la publicación y la fecha (dicha como en «Tal día»: «12 de agosto de 1934», no como la escribe Galiciana), y el comentario de la primera zona (o la Nota de referencia, si no hay zonas) en tres líneas en Roboto 400, 14 px, interlineado 1,5, en `--reco-voice` (82 % tinta sobre `--muted`): el mismo estilo que el comentario del visor, sólo más pequeño (30 nov). Lo separa de la ficha el sitio y la letra normal frente al título en negrita, no un color raro. Si la imagen no llega, «Sen miniatura» centrado, como en «Tal día». Al volver del visor, la fila de tarjetas (y la de «Tal día») queda donde estaba el dedo (30 nov, noche). Sin nada publicado, la sección no existe; sólo la primera visita, sin copia en el teléfono, guarda su sitio mientras pregunta, para que «Tal día» no salte después.
- **El visor.** Abre la página entera, la deja ver poco más de medio segundo (un dedo sobre la página antes de eso la deja quieta) y se acerca a la primera zona con un recorrido lento y suave (900 ms, aceleración y frenada): la zona ocupa unos dos tercios del ancho, sin pasar de 4×, y queda un poco por encima del centro. La zona se señala con **una línea fina de rayas en ocre** `#BE9236` (1,5 px, rayas de 5 px y huecos de 4 px con extremos redondos, iguales en pantalla a cualquier zoom), 4 px separada de las letras y sobre un halo continuo color papel que la despega de la tinta; nada se oscurece, para que la vista pueda pasear por lo que hay alrededor (30 nov: el paspartú encerraba demasiado la imagen; noche: prefiere la línea discontinua). Sólo se dibuja la primera zona (30 nov, noche). Sin línea ni punto que lleven a la zona. Abajo, el comentario va **sobre la propia barra, un solo material** y **sin ninguna etiqueta encima** (30 nov: sólo el texto escrito por el admin): el texto de la primera zona (o la Nota) en Roboto 400, 17 px, interlineado 1,5, gris claro (82 % tinta sobre `--muted`), **y nada más**: ni «×», ni «Fragmento 1 de N», ni flechas (30 nov). La tarjeta ya no se quita sola: un toque en la página es el de pantalla completa, y la tarjeta y la línea se van con las barras y vuelven con ellas al siguiente toque (1 dic: que no desaparezca). Para el teclado hay un «Pechar o comentario» oculto que se ve al recibir el foco. Todas las recomendaciones llevan la misma tarjeta, y en Inicio todas la misma forma: título en una línea y fecha debajo. Los detalles, en `docs/recomendacions-guia-tipografica.md`. Un filete de 1 px separa el comentario de la navegación de páginas. Clásica y sencilla: sin ficha de papel ni fondo propio. Si la zona sale de la pantalla, ofrece «Volver ao fragmento». La nota aparece con un fundido corto y la línea con otro. Al tocar para pantalla completa, la línea se va y vuelve exactamente como las barras y la nota (opacidad, 0,12 s al irse y 0,16 s al volver); con movimiento reducido, sin desplazamiento y sin recorrido de zoom.
- **El admin (sólo en su teléfono).** Siete toques en la línea de la versión, en Axustes, piden la clave (la misma que `CLAVE_ADMIN` en las propiedades del script); se guarda sólo en ese navegador y no viaja en la copia. Las recomendaciones salen del cartafol «Recomendacións da casa» de Gardados, como mucho ocho, en el orden que el admin les da con las flechas ‹ › de la vista previa (las nuevas entran primeras); la Nota de referencia es el porqué. En el visor, ⋮ › «Sinalar para Recomendacións»: arrastrar marca una zona (hasta seis), tocar una la elige, cada zona tiene su comentario, con un tick «Copiar a Nota de referencia» que lo rellena con la Nota de esa página y, al quitarlo, lo vacía (1 dic), y «Toda a publicación» la abre en su primera página. «Gardar» guarda las zonas y mete la página en el cartafol. En Axustes, la sección «Admin · Recomendacións da casa» enseña las tarjetas tal como saldrán, avisa de lo que falta («Sen nota», «Sen zonas») y publica.
- **Dónde vive.** Lo publicado está en las propiedades del script de Google (Apps Script), en trozos; leerlo es libre y publicar exige la clave. Inicio guarda en el teléfono la última lista y la enseña al instante.
- **La imagen de la tarjeta es la imagen grande de la página, encuadrada; no se recorta ni se aligera.** Por qué: medido el 30 nov, el recorte que cabe en el Apps Script (30 000 caracteres) sale a unos 400 px y borroso, y esa misma imagen es la que abre el visor, que la encuentra ya descargada.
- **La línea de la zona es fija:** ocre `--reco-mark`, 1,5 px, rayas de 5 y huecos de 4, halo de papel debajo. No se toca sin preguntar; la vigila `probas/recomendacions.spec.mjs`.

### 6 dic 2026 · crítica de impeccable aplicada (0.6.41)

- **Una sola forma de buscar en Explorar.** Colección, Hemeroteca e Índices usan lo mismo: campo y, a su lado, un «Buscar» relleno en azul de acción, de 56 px, la altura del campo (`.search-go`). Nada de lupa suelta en una pantalla y botón tonal en otra. Por qué: tres formas para la misma acción obligan a aprender tres veces.
- **Azul sólo para lo que se toca** (regla 4, ahora también en la letra pequeña). «Ver ficha do catálogo» va en azul de acción cuando abre algo; «Sen ficha dispoñible», en gris.
- **Iconos de destino en Explorar:** baldosa tonal de 48 px, radio 12, fondo `--muted-surface` e icono en azul de acción. Por qué: el icono suelto flotaba y no se leía como parte de la fila.
- **Espaciado de letra:** de 16 px para arriba, como mucho `--sp-0_1`; el espaciado ancho de Material (0,4–0,5) queda para 12–14 px.
- **Número de página en Resultados:** si la app ya tiene el índice de la obra, enseña el número que mostrará el visor (`knownPosition`); si no, el de Galiciana, que puede diferir en una o dos páginas. Por qué: el visor manda («la imagen es la página»), y el número de la lista debe coincidir con el que se abre.
- **Páginas sin extracto en Resultados:** una sola fila compacta, miniatura de 48 × 68 junto a su etiqueta y sus acciones; no una tarjeta alta y vacía.
- **Consejo de la vieira:** cuelga debajo de la fila de acciones, con la flecha arriba, para no tapar los extractos que explica.
- **Pie del visor:** «Todas as páxinas» va al final de la tira de páginas con coincidencias, dentro de ella, con 24 px de aire al final para que la máscara no lo corte.
- **Gardados:** «Novo cartafol» sólo aparece dentro de un cartafol, cuando aún no hay ninguno o con el Arquivador abierto; no compite con las páginas en la vista general.
- **Inicio vuelve a tener botón de buscar** (supera lo del 29 nov, noche: «sólo la tecla del teclado»): un cuadrado de 40 px dentro del campo, al final, con esquinas de 8 px (concéntricas con las de 12 del campo), fondo `--selection` (el de la pestaña activa) y lupa en azul de acción; al pulsar, escala 0,97. La «?» o la «×» quedan a su lado. Debajo, «Historial» y «Buscar con filtros» llevan un icono de 18 px delante (reloj y filtros) y van a 14 px: se leen como accesos, no como títulos. Antes se probó un círculo azul relleno (0.6.43) y no gustó: forma ajena al campo y el azul más fuerte de la pantalla. El campo sigue siendo una sola barra a todo el ancho. Primero se probó un «Buscar» con texto al lado (0.6.42) y recargaba la primera vista: tres cosas azules compitiendo. Explorar mantiene su «Buscar» con texto, porque allí el campo es secundario. Por qué: buscar sólo con la tecla no es evidente para mucha gente, y sin botón principal «Buscar con filtros» parecía la acción principal.

### 6 dic 2026 · segunda crítica de impeccable (0.6.45)

- **Busca de Explorar:** el «Buscar» tiene su ancho y el campo ocupa el resto (en la 0.6.41 el botón se comía el campo en Hemeroteca).
- **Azul sólo para lo que se toca, también en etiquetas:** «Páxina 11» en Resultados va en tinta (gris si ya se abrió); los títulos de sección de Axustes, en gris, 14 px, peso 600.
- **Franja «Instala a aplicación»:** sigue en todas las pantallas menos en Axustes, que ya tiene su fila «Instalar GdPeto». Su botón es tonal (azul de acción al 18 % y texto azul), no relleno: el azul más fuerte de una pantalla es la acción de esa pantalla.
- **Contadores del visor:** las coincidencias se leen «1 de 7» y las páginas «2 / 12», para no confundirlas.
- **Hojas y menús del visor: siempre oscuros**, aunque el teléfono esté en claro. Por qué: junto a la página iluminada, una hoja clara deslumbra y rompe la sala oscura del visor. Esto sustituye lo que decía antes este documento («siguen el modo del teléfono»).

### 6 dic 2026 · auditoría técnica aplicada (0.6.46)

- **Botón relleno en fila: una sola regla, `.m3-filled-button.inline`** (se ajusta a su texto, 48 px, radio 24). La usan la busca de Explorar (que sube a 56 px con `.search-go`), el «Ver» de «Un día na hemeroteca», la barra de recorte y el PDF. Por qué: las copias sueltas por pantalla perdían contra el `width:100%` del botón a todo el ancho (fallo de Hemeroteca, 0.6.41). Lo vigila `probas/anchos.spec.mjs` a 320, 360 y 412 px.
- **Consejo de la vieira:** sigue flotando, pero el primer resultado guarda debajo, desde el primer momento, el hueco que ocupa el globo; así no tapa el extracto siguiente y nada se mueve al aparecer. Al cerrarlo, el hueco se cierra.
- **Zona de toque:** la lupa de Inicio se ve de 40 px y responde a 48 px.
- **Colores del visor en variables** (`--reader-stage`, `--reader-wait`, `--ocr-fill`, `--ocr-stroke`, `--ocr-fill-active`, `--ocr-stroke-active`, `--ocr-ring`, `--ocr-pulse`), con los valores que ya se veían. Sin variante clara: el visor es siempre oscuro.


### Tercera crítica (6 dic 2026, sobre la 0.6.46)

- **El número de página de un resultado no cambia a la vista.** Mientras llega el índice de la primera obra, su número queda como un hueco del mismo ancho (como mucho 4 s; luego se pinta el del buscador). La etiqueta para lector de pantalla dice siempre el mismo número que se ve.
- **Franja de instalar:** banda neutra (`--muted-surface`) de 52 px, sin azul de fondo, y botón tonal al 8 % que pasa AA en los dos temas (4,6:1 en claro). Sigue fuera de Axustes. Sustituye a la franja azul del 6 dic.
- **Hoja ⋮ del visor:** sólo lo que la cabecera no hace ya. Las baldosas son Nota, Cartafol, Descargar y, si el sistema sabe compartir, Compartir; «Gardar» vive en la vieira de la cabecera. Desaparece «Volver ao inicio» (lo hacen Atrás y las pestañas). «Datos da publicación» y «Abrir orixinal» van bajo el título «Fonte».
- **Pie del visor:** las flechas de coincidencias llevan el tono de la píldora de la busca; las de página quedan desnudas.
- **Gardados vacío:** vieira grande, qué aparecerá aquí y «Ir a buscar». Sin nada que filtrar, la lupa no está; el ⋮ sí, porque desde él se restaura una copia.
- **Párrafos:** `text-wrap: pretty` en todos, para que ninguno termine con una palabra sola.

### Explorar como estante (6 dic 2026, frontend-design)

- **Explorar enseña el propio archivo.** Arriba, un día al azar del mes incluido en la app (nunca el de hoy, que ya está en Inicio): la cabecera impresa de ese número, recortada por arriba (16:7, radio 12, fondo `--reader-paper` mientras llega), la fecha (22/600), el periódico y su número, «Ver ese día» y «Outro día». El calendario junto a la fecha elige cualquier otro día de 1800 a 2021. Si la portada no llega, prueba otro día dos veces como mucho; sin red no insiste.
- **Debajo, tres partes separadas por una línea** (no tarjetas): Hemeroteca dice lo que guarda (789 xornais e revistas, 390.899 números, de 1800 a 2021); Coleccións enseña sus secciones reales en un estante que se desliza en horizontal (miniatura de 112 × 148, radio 8); Índices son tres puertas: Materias, Persoas, Lugares. Cada cabecera de parte lleva el chevrón y abre su pantalla.
- **La propuesta B (folio impreso del periódico en vez de «Páx. N») se descarta:** Galiciana sólo da «Pág. N», que es el orden de la imagen; el número impreso no está en los datos.
- **Visor:** sus colores fijos pasan a variables (`--reader-viewport`, `--reader-controls`, `--reader-skeleton`, `--reader-paper`, `--reader-snackbar`, `--reader-snackbar-ink`, `--reader-snackbar-action`). Mismos valores; sigue siempre oscuro.
- **«Buscar» de Explorar nunca está gris:** se puede pulsar mientras carga la lista; cambiar de pantalla cancela lo que estuviera en curso.
- **Resultados:** el aviso de otras grafías dice «Reintentar» también en gallego, como el error principal.
- **Arranque más ligero:** Axustes, Aviso legal y Como buscar llegan en su propio archivo (sw.js los guarda; sin red se abren igual). Los trozos que el arranque necesita se piden a la vez que la app (`modulepreload`).

### Segunda pasada de frontend-design (6 dic 2026, sobre la 0.6.48)

- **Coleccións:** cada sección es su imagen (4:3, radio 12) con el nombre debajo, en dos columnas desde 320 px. El icono espera bajo la imagen y se queda si no llega. Por qué: a 360 px el nombre junto al icono tenía 76 px y se cortaban palabras («audiovisuai»); y así la pantalla enseña lo mismo que el estante de Explorar.
- **Tal día:** cada número dice «Número 279, 2 de decembro», como escribe fechas el resto de la app; el año sólo si no es el del día pedido. El título que recibe el visor no cambia (de él se lee la fecha).
- **Historial vacío:** un solo bloque, como Gardados: icono, qué aparecerá aquí y, si el historial de lectura está apagado, «Acendelo en Axustes». Con entradas, el aviso de apagado sigue arriba como antes.

### Revisión completa (6 dic 2026, sobre la 0.6.49)

- **Busca con filtros:** «Buscar» siempre en azul; con todo vacío lleva al campo y su teclado (la regla de la acción principal). Sólo se apaga con un periodo imposible o mientras busca.
- **Gardados:** el nombre de la obra va en dos líneas y luego «…», como ya decía el código.
- **Sin conexión:** la franja de instalar espera; queda sólo la de conexión.
- **Cartafoles:** un cartafol guardado como texto suelto que empieza por «[» («[Vigo] fotos») es un nombre, no una lista rota. Antes impedía leer Gardados y hacía rechazar la copia que lo traía.

### Volver a Inicio y visor a fondo (6 dic 2026)

- **Atrás devuelve la pantalla a su sitio aunque su contenido llegue tarde.** La posición guardada se mantiene mientras la página crece (2,5 s como mucho); un toque, la rueda o una tecla lo cortan. Antes, Inicio volvía más arriba porque al restaurar aún no medía lo bastante.
- **Visor sin conexión:** el aviso flota bajo la cabecera con los colores del visor y no mueve nada; antes empujaba el visor 92 px y el pie quedaba fuera de la pantalla.
- **Cabecera del visor:** no repite lo que dice la línea de abajo. «Num. s.n.» (sin número) no se muestra, la fecha va en largo («6 de decembro de 1966») y, si la línea de abajo la da, no se repite en el título. El título completo sigue en «Datos da publicación».

### Auditoría de 0.6.48–0.6.51 (6 dic 2026)

- **Quitar `html body` dejó ganar dos reglas viejas.** El botón «Instalar» volvió al tonal del 18 % (4,04:1 en claro) y la barra de Explorar y Gardados dejó de quedarse fija. Se borran las reglas viejas: el botón vuelve al 8 % (4,6:1 en claro, 6,5:1 en oscuro) y la barra vuelve a ser fija. Comparado con estilos calculados: el `app.css` de antes contra el mismo sin capas, con la franja de instalar visible. No queda ninguna otra diferencia.
- **Explorar, para lector de pantalla:** cada sección es un título con un botón dentro; el botón cubre la fila entera y el anillo de foco rodea la fila. La línea de debajo es su descripción. El estante de Coleccións es una lista de botones, cada uno con el nombre de la sección.
- **Calendario de Explorar:** si el navegador no lo abre, se va a Tal día de esa fecha, que tiene su propio campo. El foco nunca va al campo oculto.
- **Buscar, visor, Gardados y Coleccións llegan aparte.** Al abrir sólo se ejecuta Inicio (140 KB comprimidos frente a 191). Las cuatro se piden en cuanto la app queda libre y `sw.js` las guarda al instalarse, así que funcionan sin conexión y tras actualizar. Una vez aquí se pintan al momento. Si se tocan antes de que lleguen, el foco espera al título de la pantalla nueva (2 s como mucho).

### Pulido global (6 dic 2026, `/impeccable polish`)

Recorrido entero, con todas las pantallas a 320, 360, 412 y 768 px y en claro y oscuro. Se midió:
- contraste, zona de toque real, desbordes, nombres y saltos de maquetación;
- consola y lo que se pide a la red;
- los estados de vacío, error, sin conexión y red lenta;
- Atrás con scroll y foco.

Todo pasaba salvo lo que sigue.

- **La silueta de carga va donde irá la lista.** En Hemeroteca y en una colección, el título y el buscador ya están desde el primer momento, así que las filas silueta van debajo de ellos, a 16 px del buscador. Antes iban encima y, al llegar la lista, todo saltaba hacia arriba (un salto de 0,32; lo aceptable es menos de 0,1).
  - «Cargar máis obras» muestra su silueta y su error al pie, junto al botón, que es donde está quien lo tocó.
  - Lo vigila `probas/polido.spec.mjs`.
- **Fila de Resultados a 320 px:** sigue siendo una sola fila. Sus dos extremos se alinean con el margen del texto, como en Inicio, y con menos de 360 px de ancho el relleno se estrecha. Así «Seleccionar» cabe en gallego y en español. Antes se salía 32–40 px por la derecha.
- **«Instalar» de la franja** sigue dibujándose a 40 px, para que la franja no crezca, pero responde a 48 px con una capa invisible, como los chips.
- **Como buscar:** las secciones se abren con un fundido de 200 ms y ya no animan la altura, que sólo puede animar el cajón de «Datos da publicación». Con el teclado no se anima nada.
- **Limpieza:**
  - Se borraron las reglas de 27 clases que ya no usa ningún componente: chips y pestañas viejas de Gardados, Obras destacadas, campos rellenos M3, pantalla completa de Inicio y Axustes, e historial antiguo, entre otras. Unos 10 KB menos de CSS.
  - La fila de Resultados pasó de tres capas de reglas que se pisaban a una sola.
  - Comprobado con estilos calculados antes y después en todas las pantallas, claro y oscuro, a 320 y 412 px: no cambia nada.
- **Lo que se dejó como está, con su porqué:**
  - Las miniaturas que no cargan en las pruebas automáticas son cosa de Galiciana, que responde con error al navegador sin ventana («HeadlessChrome»). Con un navegador normal llegan.
  - Las flechas ▸ de los desplegables nativos (por ejemplo, «Controis de ampliación») son lo que el usuario ya conoce.
  - Los cambios de color al pulsar duran 150 ms: son cambios de estado, no movimiento.

## Arreglos de la auditoría del 6 dic (capturas del Pixel)

- **Desplegables de Buscar con filtros:** «Publicación, autor e lugar» y «Período de publicación» llevan `aria-expanded` y un chevron (`expand_more`/`expand_less`), como «N obras máis sen texto». Así no se confunden con los enlaces.
- **Botones de texto al principio o al final de una línea:** el texto cae sobre el margen de 20 px. El relleno sigue siendo área táctil, pero queda fuera de la columna, con un margen negativo igual al relleno. Afecta a «Historial» y «Buscar con filtros» en Inicio, y a «As túas buscas», «Gardar busca», «Como buscar mellor» y los desplegables.
- **Datos de Galiciana con un solo formato** (`publication.ts`):
  - fechas siempre largas, «6 de decembro de 1926», con `longDate`;
  - «Número» siempre entero, con `issueText`;
  - un título sin mayúsculas después de la primera letra se escribe como nombre: «El Pueblo Gallego» (`paperName`). Los títulos que ya traen mayúsculas no se tocan. La ficha y el texto de compartir conservan el título original.
- **Chips:** todos con el radio M3 de 8 px (filtro, sugerencia, elección). Las píldoras quedan para los botones.
- **Concha guardada:** el relleno es el token `--shell-fill` (mismo valor, #7EC8E3). «Páxina» y su número van unidos por un espacio duro.
- **Sin tocar:** los dos tonos de lo seleccionado (`--container` en los segmentos frente a `--selection` en los chips). Afecta a la paleta fijada y lo decide la persona responsable.

## Gardados por cartafoles (6 dic, Arquitectura A del brief)

La persona responsable vuelve a Gardados para retomar una investigación, así que la portada son los cartafoles y no una lista de páginas. 

- **Portada:** primero «Todo o gardado» (el Arquivador xeral con el nombre de lo que es; el nombre guardado no cambia), después los cartafoles de primer nivel ordenados por última actividad y, al final, «Novo cartafol». Cada fila dice «N páxinas · M notas · última: hoxe / onte / hai N días / fecha», sin miniaturas. *Superado el 12 dic (crítica F7):* aunque no haya cartafoles, la portada empieza por «Todo o gardado» y «Novo cartafol»; Gardados ya no cambia de forma al crear el primero.
- **Dentro de un cartafol o de «Todo o gardado»:** una sola lista, sin segmentado. Los cartafoles hijos van arriba como filas. El orden predeterminado es «Última actividade», que es el primer orden del menú; A–Z sigue ahí.
- **Notas:** la pestaña desaparece. Queda el chip «Con nota» como filtro. Si no hay notas en el filtro, una línea y «Quitar o filtro».
- **Quitar una página con nota** pregunta «Quitar as dúas» (o «Quitar coas notas» en grupo) y se lleva la nota. Ya no quedan notas sueltas. La concha de Resultados y del visor sigue quitando sin preguntar y guarda la nota para «Desfacer».
- **Agrupar por obra** sólo cuando hay dos o más páginas de la misma obra en la vista, con una cabecera de una línea: título corto de la publicación y «fecha · número · N páxinas». Una página sola lleva su obra en la propia fila: título corto en negrita y la fecha debajo.
- **Buscas guardadas:** salen de Gardados y viven en Historial, en la sección «Gardadas», encima de las recientes. Historial es la única puerta.
- **Inicio:** «Ver todos» de «Gardado hai pouco» abre «Todo o gardado» por última actividad.
- **Datos:** cada fila de `fav_json` gana `at` (milisegundos) al guardar, anotar o cambiar de cartafol. No hay claves nuevas, así que la copia ZIP no cambia de formato. Las filas viejas sin `at` cuentan como 0 y conservan su orden. Una sola vez (`gdpeto-notas-soltas` en localStorage), las notas sueltas vuelven como páginas guardadas en el Arquivador y una snackbar dice cuántas.
- **Arreglos del audit (6 dic, noche):**
  - Las páginas guardadas antes de las fechas ordenan por su posición en la lista (`-índice`): van por debajo de todo lo fechado y nunca muestran una «última» inventada.
  - Abrir un cartafol cuenta como actividad. Se guarda sólo en el dispositivo (`gdpeto-cartafoles-abertos`), fuera de la copia.
  - Al guardar con la concha en Resultados o en el visor, si estabas en un cartafol hace menos de media hora (`gdpeto-ultimo-cartafol`), el aviso ofrece «Engadir a [cartafol]». En el visor sustituye a «Organizar».
  - Quitar con la concha una página con nota pregunta «Quitar as dúas». Sin nota sigue siendo un toque. «Desfacer» devuelve la página y la nota.
  - Quitar una busca guardada en Historial ofrece «Desfacer».
  - La portada es sólo texto, sin miniaturas (decisión de la persona responsable).
  - El icono de «Todo o gardado» sigue en azul, como el Arquivador en «Gardar en», que está fijado: el Arquivador es azul y los cartafoles, ámbar.
- **Fuera de alcance:** la APK, abandonada por ahora. Lo seleccionado se ve todavía de dos maneras (punto 5 de la auditoría), a la espera de la persona responsable.
- **Arreglos del /break-ui (6 dic, noche):**
  - El filtro «Con nota» vale sólo para la vista donde se pone: otro cartafol, o la app al volver a abrirse, empiezan sin filtro. «Atrás» lo recupera. Los subcartafoles se ven siempre, también con el filtro puesto.
  - Un recuento nunca se corta: si no cabe, la fila salta de línea, y los botones de orden y de selección también.
  - Cada página dice sólo su último cartafol, en una línea. La ruta completa queda para el lector de pantalla y para el `title`.
  - Las filas de cartafol cuentan lo que hay dentro sin bajar de nivel: «1 páxina · 1 cartafol», igual que al entrar.
  - Un nombre de cartafol largo ocupa como mucho 2 líneas en la cabecera; la ruta de debajo lo da entero.
  - La letra grande de Android escala con `androidTextScale.ts`. Una prueba que sólo cambie la letra raíz tiene que avisar con `resize`, o parecerá que media pantalla no crece.
  - La prueba de rotura está en `probas/rotura-gardados.mjs`, con los estados demo, peor, baleiro, un y mil. Es sólo para desarrollo.

## Repaso de polish de toda la PWA (6 dic, noche)

- **Recorrido:** 16 pantallas en oscuro a 412 y 320 px y en claro a 412 px, con datos de prueba. Sin errores de consola ni desbordes; el detector de impeccable, limpio en el código y en la web compilada.
- **Tal día sin fecha** (`#screen=day` sin `date`, o con una fecha rota): antes decía «Esa data non é válida.» y no había salida. Ahora muestra el selector de fecha («Escoller data» y «Ver»), sin repetir el título, y al elegir sustituye la entrada del historial. `OnThisDay.tsx` (`DayPage`, `DayPicker titled`), `App.tsx`.
- **Aviso de la vieira a 320 px:** el globo empezaba a 106 px del borde y el texto salía en columnas de dos palabras. Ahora mide al menos 288 px (o todo el ancho) y la flecha sigue apuntando a la vieira. `app.css` (`.actions-tip`).
- **PRODUCT.md:** Gardados descrito con la arquitectura A y la APK, en pausa.
- **Se queda como está:** la paleta (incluidos los azules de Copia), los títulos del aviso legal (texto legal) y el marcador de «Título da publicación» cortado a 320 px (sólo el marcador; al escribir se ve entero).

## Arreglos de la crítica entera (9 dic)

Crítica: 29/40. Arreglado todo, también lo menor.

- **Resultados con la identidad de Gardados:**
  - La cabecera de cada obra con número o fecha es el título corto y, debajo, «15 de xuño de 1930 · Número 3».
  - La ficha completa del catálogo queda en `title` y para el lector de pantalla.
  - Los libros y los documentos sin fecha siguen con su título entero.
  - En código: `Search.tsx` (`.work-when`).
- **La fila de acciones ya no salta:** el cartafol aparece a la izquierda de la vieira, así que la vieira y «Nota» no se mueven al guardar.
- **Un solo nombre:** el Arquivador se ve como «Todo o gardado» en todas partes, también en «Gardar en». El nombre guardado sigue siendo «Archivador general». En código: `folders.ts` (`folderLabel`).
- **Una sola forma de fecha:** el visor usa `longDate()`, como Gardados y Resultados.
- **La franja «Instala a aplicación»:** sólo en Inicio. Axustes tiene su propia fila.
- **«Nota» con nota:** se anuncia como «Ver a nota de referencia…».
- **Extractos:** «Ver N máis» cuando hay más de dos; «Ler os extractos completos» cuando son dos y están cortados.
- **Hemeroteca:** sin «Ver anos e números» repetido; el chevrón ya lo dice.
- **Tal día a 320 px:** dos columnas.
- **Dentro de un cartafol con páginas:** primero las páginas y al final «Novo subcartafol».
- **«Atopada buscando…»:** salta de línea en vez de cortarse.
- **Hoja de acciones del visor:** el estado de «Cartafol» también lo dice el icono relleno, no sólo el color.
- **PRODUCT.md:** ya no habla de «Proba con».

### Polish final antes del uso público (9 dic 2026)

Revisado a 412 y 320 px, en oscuro y claro, en gallego y castellano, con la letra al 100 % y al 115 %, sin conexión y con datos vacíos, con algunos y con muchos (240 páginas, 12 cartafoles, notas de 4000 caracteres).

- **El punto medio nunca empieza una línea.** En las líneas de datos («15 de xuño de 1930 · Número 3 · Páxina 4», «2 páxinas · 1 nota · última: hoxe»), el «·» va unido a lo de antes con un espacio duro (`'\u00a0· '`), y «última: hoxe» no se separa.
  Por qué: a 320 px con la letra al 115 % las líneas partían en «… 1930» / «· Número 4000 ·» y «última:» / «hoxe», que se leen como basura.
- **La cabecera del visor nombra un número de prensa como el resto de la app:** el título corto («El Agro») y debajo la fecha. El título completo sigue en «Datos da publicación».
  Por qué: Resultados, Inicio y Gardados ya decían «El Agro», y el visor cortaba «El agro : semanari…». No se añade el número a la línea de abajo, porque a 320 px la parte en dos y empuja el título.
- **«órgano…», «idearium…», «quincenal…» y similares son subtítulos:** el título corto los quita igual que «semanario» o «diario» (`publication.ts`, con prueba).
  Por qué: la tarjeta de Recomendacións decía «El agrario : órgano oficial del Centro Protección Agrícola de Salceda» al lado de «El Pueblo Gallego».
- **Una fila de controles que no cabe pasa a dos líneas, no recorta.** En Resultados, «Seleccionar» baja a la derecha. En Hemeroteca y en los índices del catálogo, el botón baja cuando el campo se quedaría sin sitio para unas 11 letras (`flex-wrap`).
  Por qué: a 320 px con la letra al 115 % se leía «Selecciona» y «Título de la p».
- **El contador de páginas de la cápsula del visor («4 / 4») va siempre en una línea** (`.viewer-page-count`, `white-space:nowrap`). Lo demás de la cápsula no cambia.
  Por qué: a 320 px con la letra al 115 % se partía en «4 /» y «4». La persona responsable lo aprobó el 9 dic.

### Prueba de rotura de Resultados y visor (9 dic 2026, `probas/rotura-resultados.mjs`)

- **El resaltado de la busca marca sólo palabras enteras** (`Mark`, components.tsx), sin acentos y sin distinguir mayúsculas.
  Por qué: Galiciana busca por palabra; marcar «fala» dentro de «falaron» señalaba una coincidencia que no existe. Decidido siguiendo a /ask-emil por encargo de la persona responsable.
- **Un número sin fecha ni número («Número s.n. - s.f.») se nombra por su periódico** («A Nosa Terra»), igual que un número con fecha. Lo de «En:» no se repite debajo; el título completo sigue en el `title`.
  Por qué: el título grande decía «Número s.n. - s.f.» y el periódico quedaba en letra pequeña.
- **En la cápsula del visor, la fila de páginas con coincidencias se aparta cuando no cabe ni una página entera** (`data-cramped`, `visibility:hidden`). Queda el mismo hueco que cuando no hay páginas, y «Todas as páxinas» sigue ahí; al terminar de revisar, ese botón desaparece y la fila recupera su sitio.
  Por qué: a 320 px sólo asomaba «1:» debajo de «Todas as páxinas», y a 412 px las páginas de cuatro cifras se pisaban. Se aprobó tocar la cápsula para esto.
- **Resultados no se virtualiza ni usa `content-visibility`.** La vuelta desde el visor restaura el scroll por píxeles (App.tsx), y con alturas estimadas caería en otra obra.
  Por qué: medido el 9 dic, 240 páginas con la CPU 6× más lenta se desplazan a 60 fps; no hay coste que justifique perder el sitio.


## Arreglos de la crítica del 12 dic (sobre la 0.6.69)

Crítica de impeccable con dos agentes: 27/40, 23 hallazgos (8 P2 y 15 P3). Lo que cambiaba algo decidido se preguntó antes y la persona responsable lo aprobó.

- **Errores (F1):** la cuota de Apps Script se dice «Galiciana está a recibir moitas buscas. Volve tentalo nun minuto.», y una excepción o traza del script nunca se enseña tal cual (`friendlyError`, api.ts).
- **Visor:**
  - El botón de revisar el documento dice lo que hace, «Buscar nas N páxinas», y su nombre accesible es ese mismo texto (F2, WCAG 2.5.3).
  - Al acabar, la línea de ámbito dice «Aparece en N de M páxinas»; ya no queda una franja vacía (F3).
  - Con chips de páginas visibles, «2 / 6» se oculta: el chip marcado ya dice la página. Si la tira está apretada (`data-cramped`), «2 / 6» vuelve (F4).
  - El contador dice su ámbito: «1 de 3 nesta páxina»; los chips y la línea de ámbito hablan del documento (F5). La cápsula no cambia de controles.
  - Mientras se edita la busca, la cápsula vacía no deja una franja de 8 px (`.viewer-bottom:empty`, F16).
- **Nota de referencia:** «Páxina 2» y «Busca: …» del editor van en gris; no se tocan (F6, «Azul sólo para lo que se toca»). «Descartar cambios» lleva el estilo de peligro (F17).
- **Gardados:**
  - La selección tiene sus acciones abajo, como en Resultados: «Cartafol», «Quitar» y «Descargar (N)» (F9).
  - «Cartafol» abre «Gardar en» para toda la selección; los cartafoles marcados se añaden a cada página y no se quita ninguno (`FolderSheet hits`, F8).
  - El chip «Con nota» va en la fila del recuento; sólo tiene fila propia cuando el filtro deja la lista vacía (F20).
- **Resultados:**
  - Guardar con la concha avisa «Páxina gardada · Organizar», como el visor; quitar avisa «Páxina quitada · Desfacer» (F10, antes silencioso a propósito).
  - Los detalles del recuento se abren justo debajo de él, en palabras llanas (F14).
  - Sin resultados, «Como buscar mellor» enlaza la guía; con un error y sin páginas no se ofrece «Orde» (F15).
  - En búsquedas de texto completo el menú de orden no ofrece autor (F18); sigue en el catálogo y en Gardados.
- **Filtros:** la pantalla se titula «Buscar con filtros». Los temas pierden el chip doble «Sucesos y sociedad», y la línea explica que las palabras van en castellano porque así se escribían los periódicos (F13).
- **Títulos (F11):** `paperName` («El Pueblo Gallego») sólo se aplica a números de periódico (con fecha, número o «Número s.n.» bajo su cabecera), y lo hace `publicationIdentity` para todas las pantallas. Un libro conserva las mayúsculas del catálogo. El visor usa el título corto también con número y sin fecha.
- **Historial (F19):** con las lecturas apagadas y nada leído no hay chip «Lecturas», y el aviso para encenderlo sólo sale en la vista vacía.
- **Como buscar (F21):** la entrada empieza a 24 px del encabezado, como las demás pantallas.
- **Instalar (F22):** el botón principal nunca sale gris y muerto mientras Chrome decide; si se toca antes de su oferta, abre la guía.
- **Explorar (F23):** la fecha de «Un día» va a 18 px, como los demás títulos de sección; el único de 22 px es «Explorar».
- **Pruebas:** el presupuesto de JavaScript de la primera carga pasa a 721 KB (`publicada.spec.mjs`).

## Arreglos de la crítica 0.6.70 (12 dic, tarde; la persona responsable aprobó todos)

- **Texto al 115 %:** los tamaños `--md-*` salen de los `--sp-*`, así siguen el ajuste de texto de Android igual que el resto. Por qué: los títulos de Gardados quedaban más pequeños que su línea de datos.
- **Cápsula del visor:** el contador es «2/5» y la palabra buscada guarda al menos 10 caracteres. «N nesta páxina» pasa a la línea de debajo, delante de lo que se sabe de las otras páginas.
- **«Gardar en»:** cada marca se guarda al tocarla (como las etiquetas de Gmail). No hay «Feito»; cerrar la hoja no pierde nada, y un nombre que quede escrito en el campo se crea al cerrar. «Dentro de» es una lista dentro de la hoja, no el selector del sistema. La lista de cartafoles no tiene scroll propio.
- **Gardados, modo selección:** el recuento dice «N seleccionadas» y se ocultan Orde y el total.
- **Gardados:** se ve un extracto por página; el resto con «Ver N máis».
- **Historial:** sin lecturas no hay filtro (sólo quedaría Todo y Buscas).
- **Visor:** la cabecera sigue diciendo «Páxina N de M»: cuando salen los chips, el contador de la cápsula se oculta y es el único sitio que lo dice. Volver va después del título en el orden del teclado y primero en pantalla.
- **Nota nueva:** abre con el cursor en el campo. Gardar sigue arriba a la derecha, como los diálogos de pantalla completa de Material.
- **Técnicos:** el pulso del cargador de «Tal día» se para con reducir movimiento; «Instalar» del aviso en claro con azul más hondo; al arrancar sólo se precargan Buscar y Visor.

## Delight (12 dic)

- **Primera página guardada:** la primera vez en el dispositivo, el aviso dice «A túa primeira páxina. Está en Gardados»; luego, «Páxina gardada» como siempre (`gdpeto-primeira-gardada`).
- **La vieira se rellena** a la vez que crece (150 ms). Con teclado o reducir movimiento, cambia sin animar.
- **Fechas señaladas:** el 17 de mayo y el 25 de julio, «Tal día como hoxe» añade a la fecha «Día das Letras Galegas» o «Día de Galicia».
- **Esperar a Galiciana:** si una búsqueda pasa de 4 s, «Buscando en Galiciana…» pasa a decir qué hace: lee el texto de las páginas digitalizadas, o mira en las fichas del catálogo.
- **Gardados vacío:** «O teu arquivo empeza coa primeira páxina».

## Overdrive (12 dic, la persona responsable eligió las tres)

- **A. Recorte de prensa:** el botón del recorte dice «Recortar». Lo recortado se levanta de la página desde el sitio y el tamaño del recuadro y se posa en el centro como un recorte de papel, algo torcido (−1,2°), con la referencia impresa debajo, sobre un velo oscuro. Sube con un muelle (amortiguación 0,78) y la sombra crece al despegarse. Debajo: Pechar, Descargar y, si el sistema puede compartir archivos, Compartir (botón lleno). Los botones funcionan desde el primer fotograma. Con teclado no se anima; con reducir movimiento sólo aparece, sin inclinación (`Clipping.tsx`).
- **B. Liña do tempo:** en Explorar, bajo Hemeroteca, una barra por año de 1800 a 2021, tan alta como la raíz de los números que guarda (`src/anos.json`, de `scripts/anos-resumo.mjs` sobre `public/dias/`). Se mueve con el dedo, se ajusta año a año y el año de la línea central se lee arriba con sus números; las décadas llevan etiqueta. «Ver o día máis cheo» abre el día de ese año con más números. Con teclado es un deslizador: flechas un año, avance y retroceso de página una década. Empieza en el año de hace cien años.
- **C. Lupa de lectura:** en el visor, un dedo quieto 450 ms sobre la página saca una lupa redonda de 136 px encima del dedo (debajo si no cabe arriba) con la letra 2,2 veces más grande y las marcas de la búsqueda. Sigue al dedo y se va al levantarlo; no mueve la página ni cuenta como toque. Un segundo dedo antes de tiempo la anula. Sólo con el dedo (no con el ratón). Con reducir movimiento aparece sin crecer (`Loupe.tsx`).

## Crítica de las capturas del iPhone (0.6.73 → 0.6.74)

- La lista de una colección lleva el margen de página (20 px) en búsqueda, contador, vacío, esqueleto y «Cargar máis obras».
- Respuesta vacía de Galiciana: «Galiciana non devolveu obras desta colección» / «…os datos desta ficha» con «Reintentar». «Non hai obras con estes criterios» solo con busca, y nunca mientras carga más.
- Ficha sin URL de catálogo: dice que Galiciana solo ofrece la copia digital. Título desde el campo Título de la ficha cuando el del listado viene cortado («...»); « :» con espacio duro.
- Rejilla de obras: sin «Ver ficha do catálogo» (la tarjeta abre la ficha); solo «Sen ficha dispoñible» cuando falta.
- «Consultar todo» lleva el nombre localizado de la colección.
- iPhone instalado: la franja de la hora toma el color de la barra de abajo (`--reader-bar` en el visor).
- Campo de nombre de cartafol: `name="search-cartafol"` para que Safari no proponga contactos.
- Visor: sin cápsula «1 / 1» en documentos de una página sin busca.
- Lupa: solo se redibuja la lente; el menú de imagen de Chrome Android se bloquea para el dedo (el ratón lo conserva).
- Línea del tiempo: el anillo de foco va en la pista, fuera de la máscara.
- Pendiente: título del visor borroso en iPhone (sin causa en el CSS; mirar con el inspector de Safari).

## Audit da captura do Pixel: «Libros e monografías» (0.6.75 → 0.6.76)

- Ao entrar nunha colección sen busca (agás FOTOS) a listaxe pide só obras con copia dixital (`busq_objetosmultimedia=true`): xa non sae unha parede de «Sen miniatura».
- As tarxetas levan autor (rft.au, rft.aucorp ou o texto `.autor`) e ano (catro cifras de rft.date) do OpenURL de cada rexistro.
- A reixa de obras aliña co campo de busca: padding 8px 12px máis a marxe de 8px da tarxeta dan os 20px da marxe.
- Landmarks: revisados, sen cambios (cabeceiras por pantalla dentro de main, nav fóra).

## Barra de estado opaca no iPhone (0.6.77)

- Coa app instalada no iPhone, a barra translúcida (`black-translucent`) facía que iOS difuminase o título do visor e a vieira. La persona responsable escolleu a barra opaca (`black`): a páxina empeza debaixo do reloxo. Android non le esa etiqueta e non cambia.

## Coreografía (13 dec, /emil:choreograph)

- Revisados todos os momentos con máis dunha peza en movemento: cambio de pantalla, follas, diálogos, paso de páxina, marcas de zona, Gardados. Sen escalonados en toda a app, como debe ser.
- A páxina do visor chega como un só cambio: a miniatura provisional sae e a capa de texto e as marcas entran, as tres en 160 ms coa mesma curva (antes 160 ms ease-out fronte a 200 ms linear/ease-out).
- A lupa nace desde 0,9 en vez de 0,4 (la persona responsable: opción 2).

## Saltos de maquetación (13 dec, /fix-layout-shift)

- Arnés: Slow 4G, caché fóra, 390 e 1440, ponte real; 10 pantallas e dous fluxos.
- Busca: a liña de espera («Buscando…») mide o mesmo que o contador que a substitúe (4 + 44 px); a nota «Galiciana está preparando…» ten o seu oco desde o inicio da espera e vaise cos primeiros resultados; a barra de progreso deixa os seus 4 px ao irse. Filtros e Orde xa non baixan 20–28 px e a lista non baixa 36 px.
- Visor: a banda «N nesta páxina» garda o seu sitio mentres chega a conta; a cápsula non medra 44 px baixo o dedo.
- Visor en escritorio: o espazo mídese antes do primeiro pintado (useLayoutEffect), así que a páxina nace co seu tamaño e non enche todo o escenario un fotograma (0,30 → 0,007).
- Pendente: o «Localizando…» → «1/3» cambia de ancho (só o texto).
