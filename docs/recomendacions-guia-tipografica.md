# Recomendacións da casa: guía de texto, color y enmarque

Escrita por impeccable el 30 nov 2026, a petición de la persona responsable. **Esta guía manda.** Lo que no aparece aquí no se toca. Un cambio fuera de la guía se le pregunta a la persona responsable antes.

## Lo que se pide

1. «Observacións»: **quitada** (30 nov: el comentario lleva sólo el texto escrito por el admin). Antes era la de 781fb6a.
2. Texto de las notas: lectura clara y descansada, sin brillo ni colores extraños; letra plana y con cuerpo.
3. Tamaños: se mantienen los actuales.
4. Enmarque: lo decide impeccable, color y forma.
5. Armonía y claridad con el resto de la app.

## Diagnóstico

- La letra con más cuerpo que sirve de referencia es la de 9190b02 y 1a19555: Roboto en color tinta, sólido, sobre la barra oscura. Después se fue apagando con grises, marfiles y mezclas. Sobre fondo oscuro, un gris claro y fino brilla y se lee peor; el texto sólido y con algo más de cuerpo es el que descansa.
- En el resto de la app, lo que se lee va en tinta y lo secundario en el gris `--muted`, siempre en Roboto. La sección tiene que hablar ese mismo idioma, sin colores propios para el texto.
- Una nota de Inicio en peso 500 pesaría más que el título de la obra, que va en 500. Allí el peso se queda en 400.

## Reglas

| Elemento | Letra | Tamaño | Peso | Color | Otros |
| --- | --- | --- | --- | --- | --- |
| Palabras del admin (Inicio, Axustes y visor) | Roboto | 14 px en las tarjetas, 17 px en el visor | 400 | `--reco-voice`: 82 % tinta sobre `--muted`, sólido | interlineado 1,5. **El mismo estilo en todas partes** (30 nov); sólo cambia el tamaño según el sitio |
| Comentario del visor | Roboto | 17 px | 400 | gris claro: 82 % tinta sobre `--muted`, sólido | interlineado 1,5. **Sólo el texto** de la primera zona (o la Nota): sin etiqueta, sin «×», sin «Fragmento 1 de N» (30 nov, noche). No se quita sola: se va con las barras al tocar para pantalla completa y vuelve con ellas al siguiente toque, con la línea (1 dic) |
| Texto de la tarjeta de Inicio | Roboto, letra normal (sin cursiva: la persona responsable, 30 nov); es el comentario de la primera zona, o la Nota si no hay zonas | 14 px (el nivel del subtítulo y de la fecha de «Tal día»; auditoría del 30 nov, noche) | 400 | `--reco-voice`, el de las palabras del admin | 2 px de aire sobre ella; tres líneas como máximo. El subtítulo de la sección, también sin cursiva |
| Línea de enmarque | — | 1,5 px | — | ocre `#A98230` | **discontinua** (30 nov), rayas de 5 px con huecos de 4 px y extremos redondos, al 100 %; esquinas de 6 px, 4 px de aire alrededor de las letras, sobre un halo color papel `#F4EFE3` de 4 px al 50 %, continuo bajo las rayas, que la separa de la tinta del periódico. El ocre se oscureció el 1 dic 2026 (`#BE9236` → `#A98230`) para pasar 3:1 sobre papel blanco (3.55:1) y sobre el halo (3.09:1). En el visor sólo se dibuja la primera zona. Al marcar zonas (admin), la misma línea, el mismo halo y las mismas rayas, sin relleno, con el número en ocre |

### Por qué así

- **Línea discontinua en ocre con halo de papel (30 nov, noche).** Se eligieron rayas en vez de línea continua. Para que no se pierdan entre los trazos de la letra impresa, van en ocre pleno y sobre el halo claro continuo, que las separa de la tinta sin rellenar nada.
- **Jerarquía.** En el visor, el comentario va solo, sin título. En Inicio, título de sección 22/600; subtítulo y fecha de «Tal día», 14/400 en `--muted`; título de la tarjeta, 14/500; la nota de la tarjeta, 14/400 en `--reco-voice`, la voz del admin, igual que en el visor. Las fotos de prensa, con el radio 6 del papel (`DESIGN.md` › Auditoría de diseño, 14 dic; antes 8). En Inicio, la nota y el subtítulo van en letra normal: la persona responsable quitó la cursiva (30 nov).
- **Un solo acento.** El ocre sirve para lo que marca la casa: la línea de la zona. El texto va en los grises de siempre.

## Todas iguales entre sí

La persona responsable, 30 nov, noche: en Inicio todas las tarjetas tienen la misma forma (título en una línea y la fecha siempre debajo) y en el visor todas llevan la misma tarjeta: sólo el texto, y sólo la primera zona marcada. Nada cambia de estilo de una recomendación a otra; sólo cambia el contenido.

## Lo que no se toca

El movimiento: el zoom guiado, los fundidos y cómo se va la línea en pantalla completa. Tampoco la tarjeta de Inicio, su encuadre, la barra del visor, el aviso de actualizar ni el diálogo.

## Cambios aprobados después de esta guía

Prevalecen sobre lo anterior (19 dic 2026: actualizar la guía con lo aprobado):

- 14 dic: el papel lleva siempre radio 6, también en las Recomendacións da casa; su anillo de foco, radio 10 (`DESIGN.md` › Auditoría de diseño).
- 0.6.172 (18 dic): en móvil, «Recomendacións da casa» muestra posición/total y se compacta lo necesario para que «Tal día como hoxe» quede en el primer pliegue a 320×760; conserva contenido y gesto horizontal (`DESIGN.md` › Pulido móvil e instalación).
- 0.6.175 (18 dic): el comentario del visor se puede ocultar o mostrar desde el menú y sigue la escala de letra del teléfono, con 17 px a escala normal.
