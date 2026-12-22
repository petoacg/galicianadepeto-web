# Crítica Impeccable de la PWA · pública 0.7.15

Pasada móvil en vivo (375×812, tema oscuro, letra al 100 %) por Inicio, Explorar, Gardados vacío, Resultados («Salceda») y Visor. Método degradado: un solo contexto, sin subagentes. Detector sobre `pwa/src`: 0 hallazgos. **Nota: 32/40 (Bueno).** Historial de `pwa-src`: 34 → 34 → 31 → 36 → 32.

| ID | P | Qué | Estado |
|---|---|---|---|
| F1 | P2 | Una portada de «Tal día como hoxe» que falla una vez se quedaba en «Sen miniatura» hasta recargar. La espera de Explorar ya respiraba; la lectura inicial fue errónea. | Corregido en 0.7.16: reintenta a los 2,5 s y a los 6 s |
| F2 | P2 | «19 obras · 50 páxinas por agora» no aclaraba la unidad | Corregido en 0.7.16: «páxinas cargadas» |
| F3 | P3 | El aviso «Nota abre a ficha de referencia.» ocupa una fila sobre el primer resultado | Abierto: lo fija una regla de `DESIGN.md`; pendiente de decisión de la persona responsable |
| F4 | P3 | «Instalar» mide 40 px | Falso positivo: su zona táctil ya llega a 48 px. El control de 108×40 no se identificó |
| F5 | P3 | La Mesa de traballo mostró «1» sin total | Abierto: probablemente fue el índice aún sin llegar; tocar la Mesa exige decisión de la persona responsable |

Limitaciones: no se probó el tema claro, la letra al 115 %, el Pixel ni los estados de error. Copia completa en `.impeccable/critique/` del repositorio (ignorado por git).
