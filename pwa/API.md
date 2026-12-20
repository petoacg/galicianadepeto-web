# Contrato de la pasarela HTTP (`gateway/`)

La PWA se comunica con la pasarela de producción en **Google Cloud Run** (`https://gdpeto-api-448793786528.europe-southwest1.run.app/exec`), implementada en `gateway/server.mjs` con Node.js 22 nativo y sin dependencias externas.

El contrato es compatible 1:1 con `pwa/experiments/apps-script-reference/transport.js`.

## Rutas HTTP

- `GET /`, `GET /health`, `GET /api/health` → estado JSON del servicio (`ok`, `service`, `apiVersion`, `cacheEntries`, `cacheMB`).
- `GET /exec` → página HTML mínima que enlaza a `https://petoacg.github.io/galicianadepeto-web/`.
- `GET /media?url=...` → descarga binaria directa de miniaturas y portadas JPEG/PNG oficiales (máx. 24 MB, `Cache-Control: public, max-age=86400` y `ETag`).
- `GET /image?idImagen=...&ancho=...` → descarga binaria directa de páginas JPEG sin codificación base64 ni límite de 2,8 MB (máx. 24 MB, `Cache-Control` 24 h y `ETag`).
- `GET /pdf?id=...` → descarga binaria directa de PDFs oficiales (máx. 32 MB, `Cache-Control` 24 h y `ETag`).
- `OPTIONS *` → respuesta CORS preflight para los orígenes permitidos (`ALLOWED_ORIGINS`).
- `POST /`, `POST /exec` → llamada RPC con cuerpo JSON `{ "name": "<operación>", "args": [...] }` y compresión `gzip` nativa cuando la respuesta supera 4 KB y el cliente la admite. Devuelve siempre `{ "ok": true, "value": ... }` o `{ "ok": false, "error": "..." }`.

## Operaciones RPC (`name`)

| Operación | Uso |
|---|---|
| `buscarReferencia` | Búsqueda OCR en Galiciana con paginación por cursor, ordenación y caché acotada (6 h con resultados, 10 min vacía). |
| `recursoReferencia` | Descarga de `mets`, `ocr`, `alto` (en base64 o `formato: 'texto'`) y `jpeg` (máx. `JPEG_MAX_PASARELA`, 2,8 MB). |
| `catalogoReferencia` | Listados de hemeroteca, colecciones y fichas permitidas mediante lista estricta de URLs HTTPS de Galiciana. |
| `imagenReferencia` | Miniaturas y portadas JPEG/PNG de hosts oficiales permitidos (máx. 16 MB). |
| `pdfReferencia` | Descarga de PDFs oficiales por identificador numérico (máx. 24 MB). |
| `leerRecomendaciones` | Lectura de «Recomendacións da casa» (persistidas en Cloud Storage vía `GCS_BUCKET`). |
| `publicarRecomendaciones` | Publicación protegida por `CLAVE_ADMIN` (comparación SHA-256 en tiempo constante y bloqueo temporal tras 30 fallos). |
| `lote` | Ejecución agrupada en paralelo acotado (máx. 25 operaciones rápidas de lectura; no permite búsquedas ni JPEG). |

## Límites y seguridad

- Cuerpo máximo: 20 KB en llamadas normales y 400 KB en `publicarRecomendaciones`.
- Límite de frecuencia por IP: `RATE_LIMIT_PER_MIN` (por defecto 180 req/min).
- Caché LRU en memoria acotada (`MAX_CACHE_MB`, por defecto 96 MB) y sesiones acotadas (2.000 entradas, 6 h).
- Salida HTTP a Galiciana con `redirect: 'manual'`, tiempos de espera explícitos y listas estrictas de dominios/rutas permitidas.
- El SPARQL de `datos-abertos.galiciana.gal` se consulta directamente desde el navegador, no pasa por la pasarela.
- La investigación personal (Gardados, notas, cartafoles, copias) nunca se envía ni se almacena en la pasarela.
