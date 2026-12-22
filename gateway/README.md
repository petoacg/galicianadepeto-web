# Pasarela de Galiciana de Peto (Cloud Run)

Servidor Node.js 22 **sin dependencias externas**, en producción en **Google Cloud Run** (`europe-southwest1`, Madrid) y compatible 1:1 con `pwa/experiments/apps-script-reference/transport.js` (`POST /` y `POST /exec`).

## Estructura

```text
galicianadepeto-web/
├── gateway/
│   ├── Dockerfile
│   ├── package.json
│   ├── server.mjs
│   ├── .dockerignore
│   ├── .env.example
│   └── README.md
├── pwa/
└── ...
```

Los cambios en `gateway/` despliegan el servicio en Cloud Run mediante el activador de Cloud Build (`/gateway/Dockerfile`, rama `main`). El flujo de GitHub Pages (`publicar.yml`) **no se dispara** por cambios en `gateway/`.

## Rutas

- `GET /`, `GET /health`, `GET /api/health` → estado JSON del servicio (`ok`, `service`, `apiVersion`, tamaño de caché).
- `GET /exec` → página HTML mínima que redirige visualmente a `https://petoacg.github.io/galicianadepeto-web/`.
- `GET /media?url=...` → descarga binaria directa de miniaturas y portadas JPEG/PNG permitidas (máx. 24 MB, `Cache-Control` 24 h y `ETag`).
- `GET /image?idImagen=...&ancho=...` → descarga binaria directa de páginas JPEG sin codificar en base64 ni límite de 2,8 MB (máx. 24 MB, `Cache-Control` 24 h y `ETag`).
- `GET /pdf?id=...` → descarga binaria directa de PDFs oficiales (máx. 32 MB, `Cache-Control` 24 h y `ETag`).
- `GET /audio?id=...` → audio de las colecciones en MP3 (máx. 24 MB), con `Range` para poder avanzar y retroceder; Galiciana sirve el archivo entero y sin rangos.
- `POST /`, `POST /exec` → operaciones RPC (`buscarReferencia`, `recursoReferencia`, `catalogoReferencia`, `imagenReferencia`, `pdfReferencia`, `leerRecomendaciones`, `publicarRecomendaciones`, `lote`), con compresión `gzip` nativa cuando la respuesta supera 4 KB y el cliente la admite.

## Variables de entorno en Cloud Run

- `CLAVE_ADMIN`: clave secreta del administrador para publicar «Recomendacións da casa».
- `GCS_BUCKET`: bucket privado en Cloud Storage donde se guarda `recomendaciones.json` (en producción: `gdpeto-recomendaciones-peto`, región `europe-southwest1`).
- `ALLOWED_ORIGINS`: por defecto `https://petoacg.github.io,http://127.0.0.1:5173,http://localhost:5173`.
- `MAX_CACHE_MB` (por defecto `96`), `RATE_LIMIT_PER_MIN` (por defecto `600` por IP e instancia; al agotarse responde `429` con `Retry-After`), `JPEG_MAX_PASARELA` (por defecto `2800000`).

> Si editas variables de entorno manualmente en Cloud Run, comprueba después de cada despliegue de Cloud Build que siguen aplicadas en la nueva revisión.

## Configuración de producción actual

- Servicio: `gdpeto-api` (`europe-southwest1`, acceso público permitido).
- URL base: `https://gdpeto-api-448793786528.europe-southwest1.run.app` (punto RPC `/exec`).
- Escalado: automático de `0` a `3` instancias, facturación por solicitud, alerta de presupuesto de `5 €/mes`.
- Almacenamiento: bucket privado `gdpeto-recomendaciones-peto` (acceso uniforme, sin acceso público).
