# Tanda 3 · interrupt-ui

Se revisaron las capas y transiciones de visor, Nota, Cartafol, Estoxo,
Resultados, menús, diálogos, hojas, navegación, teclado, Escape, Atrás,
movimiento reducido, cierre durante la entrada, reapertura durante la salida,
arrastre y cambios rápidos de pantalla.

La batería Playwright ejecutada con servidor local válido pasó **58/58**. No se
reprodujeron saltos, clics perdidos, pérdida de foco, cierres que ignorasen la
última acción ni hojas que no pudieran recuperarse a mitad de transición. La
primera ejecución sin permisos falló con `listen EPERM` al abrir el servidor;
se repitió con permisos de red local y todos los casos pasaron.

No se modificó código en esta tanda porque las transiciones existentes ya
retoman desde el estado visible y las pruebas de interrupción lo verifican.
No hubo nueva publicación: el commit público anterior sigue siendo la base
válida.
