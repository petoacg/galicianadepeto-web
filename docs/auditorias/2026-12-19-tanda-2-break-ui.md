# Tanda 2 · break-ui

Se sometieron Subliñador, Nota, Cartafol, Estoxo, cita, recorte y zoom a casos
extremos disponibles en código: nota de 4.000 caracteres, carpeta de 60,
etiquetas bilingües largas, referencias extensas, estados vacíos, zoom 8× y
recortes con relación extrema. No apareció ninguna acción inaccesible ni
contenido ilegible.

El ajuste aplicado estabiliza las etiquetas de las herramientas de Estoxo: sus
títulos ocupan como máximo dos líneas, con altura reservada uniforme y
`overflow-wrap:anywhere`. Notas, nombres de carpeta, citas y recortes conservan
su contenido y siguen ajustándose al viewport sin truncar información esencial.

Validación: TypeScript, compilación, service worker y 82 unitarias aprobados.
Código público: `f881152`, sobre la compilación automática `91e0de1`.
No se ha realizado prueba física en teléfono.
