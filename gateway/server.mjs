/**
 * Pasarela HTTP en Cloud Run para Galiciana de Peto.
 * Compatible 1:1 con pwa/experiments/apps-script-reference/transport.js
 * y con la validación /exec de build.mjs (acepta POST / y POST /exec).
 *
 * Cero dependencias externas: Node.js 22+ nativo.
 */

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const gzipAsync = promisify(zlib.gzip);

// ── Configuración ─────────────────────────────────────────────────────────────

const PORT = Number(process.env.PORT || 8080);
const HOST = '0.0.0.0';

const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || 'https://petoacg.github.io,http://127.0.0.1:5173,http://localhost:5173')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
);

const MAX_CACHE_BYTES = Math.max(8, Number(process.env.MAX_CACHE_MB || 96)) * 1024 * 1024;
const JPEG_MAX_PASARELA = Math.max(256_000, Number(process.env.JPEG_MAX_PASARELA || 2_800_000));
const RATE_LIMIT_PER_MIN = Math.max(30, Number(process.env.RATE_LIMIT_PER_MIN || 600));
const TRUST_PROXY_HOPS = Math.max(1, Math.min(8, Math.trunc(Number(process.env.TRUST_PROXY_HOPS || 1)) || 1));
const RATE_BUCKETS_MAX = 5_000;
const BINARY_CACHE_MAX_BYTES = 4 * 1024 * 1024;
const PDF_CACHE_MAX_BYTES = 2 * 1024 * 1024;
const TEXT_MAX_BYTES = 16 * 1024 * 1024;

const RECO_FILE = process.env.RECO_FILE || '/tmp/gdpeto-recomendaciones.json';
const GCS_BUCKET = (process.env.GCS_BUCKET || '').trim();
const GCS_OBJECT = (process.env.GCS_OBJECT || 'recomendaciones.json').replace(/^\/+/, '');

const SESION_MS = 21_600 * 1000; // 6 h
const CACHE_MS = 21_600 * 1000; // 6 h
const CACHE_VACIA_MS = 600 * 1000; // 10 min
const CATALOGO_MS = 3_600 * 1000; // 1 h
const BUSCA_VACIA_MS = 600 * 1000; // 10 min
const RECO_CACHE_MS = 300 * 1000; // 5 min

const BUSCA_INTENTOS = 3;
const BUSCA_TOPE_MS = 45_000;

const RECO_MAX = 8;
const RECO_ZONAS = 6;
const RECO_COMENTARIO = 600;
const RECO_RECORTE = 30_000;

const ADMIN_MAX_FALLOS = 30;
const ADMIN_BLOQUEO_MS = 300 * 1000;

const LOTE_MAX = 25;
const LOTE_CONCURRENCIA = 6;
const MAX_SESIONES = 2_000;
const MAX_BODY_BYTES = 400_000;
const MAX_BODY_NORMAL_BYTES = 20_000;

const GALICIANA_HOST = 'https://biblioteca.galiciana.gal';
const ORDENES = {
  Fecha: 'fechapublicacionorden',
  Titulo: 'tituloorden',
  Autor: 'autororden',
};

const FALLOS_OPERACIONES = new Set([
  'buscarReferencia',
  'recursoReferencia',
  'catalogoReferencia',
  'imagenReferencia',
  'pdfReferencia',
  'audio',
  'leerRecomendaciones',
  'publicarRecomendaciones',
  'lote',
  'otra',
]);

const CATALOGO_URL_RE =
  /^https:\/\/(?:biblioteca\.galiciana\.gal\/es\/(?:publicaciones\/(?:listar_cabeceras|numeros_por_mes)|consulta\/(?:resultados_busqueda|resultados_ocr|registro)|oai\/oai|cms\/coleccion)\.do|www\.galiciana\.gal\/arpadhub\/es\/(?:consulta\/resultados_busqueda|registros\/registro)\.do)(?:\?[^#]*)?$/;

const IMAGEN_URL_RE =
  /^https:\/\/(?:biblioteca\.galiciana\.gal\/es|www\.galiciana\.gal\/arpadhub\/es|arquivo\.galiciana\.gal\/arpadweb\/es)\/(?:media\/object-miniature|catalogo_imagenes\/imagen_id)\.do\?[^#]+$/;

const PRECARGA_CATALOGO_RE =
  /^https:\/\/biblioteca\.galiciana\.gal\/es\/(?:publicaciones\/(?:listar_cabeceras|numeros_por_mes)|cms\/coleccion|consulta\/registro)\.do\?[^#]*$/;

const UUID_RE = /^[a-f0-9-]{36}$/;
const NUM_1_12_RE = /^[0-9]{1,12}$/;

const USER_AGENT = 'GalicianaDePeto-Gateway/1.0 (+https://petoacg.github.io/galicianadepeto-web/)';

// ── Utilidades de caché LRU acotada y sesiones ────────────────────────────────

class BoundedCache {
  constructor(maxBytes) {
    this.maxBytes = maxBytes;
    this.bytes = 0;
    this.map = new Map();
  }

  get(key) {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.delete(key);
      return null;
    }
    // Mover al final (más reciente)
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key, value, ttlMs, sizeBytes) {
    const size = Math.max(1, sizeBytes | 0);
    if (size > this.maxBytes * 0.25) return;
    if (this.map.has(key)) this.delete(key);
    while (this.bytes + size > this.maxBytes && this.map.size > 0) {
      const oldestKey = this.map.keys().next().value;
      this.delete(oldestKey);
    }
    this.map.set(key, { value, size, expiresAt: Date.now() + ttlMs });
    this.bytes += size;
  }

  delete(key) {
    const entry = this.map.get(key);
    if (!entry) return;
    this.bytes -= entry.size;
    this.map.delete(key);
  }
}

class BoundedSessions {
  constructor(maxEntries, ttlMs) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
    this.map = new Map();
  }

  set(key, value) {
    if (this.map.has(key)) this.map.delete(key);
    while (this.map.size >= this.maxEntries) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
    }
    this.map.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  get(key) {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.map.delete(key);
      return null;
    }
    return entry.value;
  }
}

const dataCache = new BoundedCache(MAX_CACHE_BYTES);
const searchSessions = new BoundedSessions(MAX_SESIONES, SESION_MS);
const listSessions = new BoundedSessions(MAX_SESIONES, SESION_MS);
const inFlightSearches = new Map();
const inFlightBinary = new Map();
const fallosPorDia = new Map();

// Control de fuerza bruta para publicarRecomendaciones
let adminFallos = 0;
let adminBloqueoHasta = 0;

// Límite de peticiones por IP: cada una tiene un cupo de RATE_LIMIT_PER_MIN que se repone poco a poco, así que quien
// lo agota sólo espera unos instantes y no a que acabe el minuto. Devuelve 0 si puede pasar o los segundos de espera.
const rateBuckets = new Map();
function pruneRateBuckets(now) {
  // Un cupo sin actividad durante al menos un minuto ya está lleno al 100 % y no conserva estado.
  for (const [k, b] of rateBuckets) {
    if (now - b.at >= 60_000) rateBuckets.delete(k);
  }
  while (rateBuckets.size >= RATE_BUCKETS_MAX) {
    const oldest = rateBuckets.keys().next().value;
    if (oldest === undefined) break;
    rateBuckets.delete(oldest);
  }
}
function rateWait(ip, now = Date.now()) {
  const perMs = RATE_LIMIT_PER_MIN / 60_000;
  let bucket = rateBuckets.get(ip);
  if (bucket) {
    // Refrescar orden LRU para no expulsar IPs activas al acotar el mapa.
    rateBuckets.delete(ip);
    rateBuckets.set(ip, bucket);
  } else {
    if (rateBuckets.size >= RATE_BUCKETS_MAX) pruneRateBuckets(now);
    bucket = { left: RATE_LIMIT_PER_MIN, at: now };
    rateBuckets.set(ip, bucket);
  }
  bucket.left = Math.min(RATE_LIMIT_PER_MIN, bucket.left + Math.max(0, now - bucket.at) * perMs);
  bucket.at = now;
  if (bucket.left >= 1) { bucket.left -= 1; return 0; }
  return Math.max(1, Math.ceil((1 - bucket.left) / perMs / 1000));
}

class BodyTooLargeError extends Error {
  constructor() {
    super('Archivo demasiado grande para la pasarela.');
    this.code = 'TOO_LARGE';
  }
}

async function readResponseBuffer(response, maxBytes) {
  const declared = Number(response.headers?.get?.('content-length') || 0);
  if (declared > maxBytes) {
    try { await response.body?.cancel?.(); } catch {}
    throw new BodyTooLargeError();
  }
  if (!response.body || typeof response.body[Symbol.asyncIterator] !== 'function') {
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > maxBytes) throw new BodyTooLargeError();
    return buffer;
  }
  const chunks = [];
  let total = 0;
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw new BodyTooLargeError();
      }
      chunks.push(Buffer.from(value.buffer, value.byteOffset, value.byteLength));
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  return Buffer.concat(chunks, total);
}

function etagMatches(ifNoneMatch, etag) {
  if (typeof ifNoneMatch !== 'string' || !ifNoneMatch.trim() || !etag) return false;
  const norm = v => v.trim().replace(/^W\//i, '');
  const target = norm(etag);
  return ifNoneMatch.split(',').some(part => {
    const item = part.trim();
    return item === '*' || norm(item) === target;
  });
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function sha256Key(prefix, text) {
  return prefix + crypto.createHash('sha256').update(text, 'utf8').digest('base64url');
}

function igualSeguro(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ha = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

function anotarFallo(nombre) {
  const dia = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const op = FALLOS_OPERACIONES.has(nombre) ? nombre : 'otra';
  const key = `${dia}:${op}`;
  fallosPorDia.set(key, (fallosPorDia.get(key) || 0) + 1);
  if (fallosPorDia.size > 200) {
    const oldest = fallosPorDia.keys().next().value;
    fallosPorDia.delete(oldest);
  }
}

function cookiesDe(response) {
  const list = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : [];
  if (list.length) return list.map(v => v.split(';')[0]).join('; ');
  const single = response.headers.get('set-cookie');
  return single ? single.split(';')[0] : '';
}

async function fetchGaliciana(url, options = {}, timeoutMs = 40_000) {
  const headers = {
    'User-Agent': USER_AGENT,
    ...(options.headers || {}),
  };
  return fetch(url, {
    ...options,
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function conReintento(pedir) {
  const inicio = Date.now();
  try {
    return await pedir();
  } catch (error) {
    if (Date.now() - inicio > 15_000) throw error;
    console.warn('[reintento]', String(error));
    await sleep(1_000);
    return pedir();
  }
}

// ── Búsqueda OCR y sesiones ───────────────────────────────────────────────────

async function buscarOcr(incluirHtml, campos) {
  const inicio = Date.now();
  const payload = new URLSearchParams({
    busq_general: '',
    busq_titulo: '',
    busq_autor: '',
    busq_lugaredicion: '',
    busq_rango0_fechainicial__fechafinal: '',
    busq_rango1_fechainicial__fechafinal: '',
    busq_objetosmultimedia: 'true',
    ...campos,
  }).toString();

  const respuesta = await fetchGaliciana(
    `${GALICIANA_HOST}/es/consulta/resultados_ocr.do`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: payload,
    },
    45_000,
  );
  const buffer = await readResponseBuffer(respuesta, TEXT_MAX_BYTES);
  const html = buffer.toString('utf8');
  const datos = {
    estado: respuesta.status,
    bytes: buffer.length,
    milisegundos: Date.now() - inicio,
    bloquesDeExtractos: (html.match(/<ul[^>]*texto_ocurrencias/gi) || []).length,
  };
  if (!incluirHtml) return datos;
  return { ...datos, html, cookie: cookiesDe(respuesta) };
}

function rutaSiguiente(html) {
  const enlace = html.match(/<a\b(?=[^>]*\bid=["']boton_siguiente["'])[^>]*\bhref=["']([^"']+)["']/i);
  if (!enlace) return { error: 'Galiciana no devolvió el enlace Siguiente esperado.' };
  const href = enlace[1].trim().replace(/&amp;|&#0*38;|&#x0*26;/gi, '&');
  const local = href.startsWith(`${GALICIANA_HOST}/`)
    ? href.slice(GALICIANA_HOST.length)
    : href.startsWith('//biblioteca.galiciana.gal/')
      ? href.slice('//biblioteca.galiciana.gal'.length)
      : href;
  const partes = local.match(/^([^?#]*)(\?[^#\s]+)(?:#.*)?$/);
  if (!partes || /[:\\]/.test(partes[1]) || partes[1].startsWith('//')) {
    return { error: 'El enlace Siguiente tiene un formato no admitido.' };
  }
  const segmentos = partes[1].startsWith('/') ? [] : ['es', 'consulta'];
  const camino = partes[1] || 'resultados_ocr.do';
  for (const segmento of camino.split('/')) {
    if (segmento === '..') segmentos.pop();
    else if (segmento && segmento !== '.') segmentos.push(segmento);
  }
  const destino = '/' + segmentos.join('/');
  if (!/^\/es\/consulta\/resultados(?:_ocr|_busqueda)?\.do$/.test(destino)) {
    const archivo = segmentos.at(-1) || '';
    return {
      error: 'Ruta Siguiente no admitida. Archivo: ' +
        (/^[a-z_]+\.do$/i.test(archivo) ? archivo : '(no reconocido)'),
    };
  }
  return { ruta: destino + partes[2] };
}

async function pedirPagina(ruta, cookie) {
  const inicio = Date.now();
  const respuesta = await fetchGaliciana(
    GALICIANA_HOST + ruta,
    { headers: cookie ? { Cookie: cookie } : {} },
    45_000,
  );
  const html = (await readResponseBuffer(respuesta, TEXT_MAX_BYTES)).toString('utf8');
  return {
    estado: respuesta.status,
    milisegundos: Date.now() - inicio,
    html,
  };
}

function rutaOrdenada(ruta, campoOrden, sentido) {
  const qIdx = ruta.indexOf('?');
  const camino = qIdx >= 0 ? ruta.slice(0, qIdx) : ruta;
  const consulta = qIdx >= 0 ? ruta.slice(qIdx + 1) : '';
  const partes = consulta
    .split('&')
    .filter(Boolean)
    .filter(campo => !['campoOrden', 'ordenDesc', 'posicion'].includes(decodeURIComponent(campo.split('=')[0])));
  partes.push(`campoOrden=${campoOrden}`, `ordenDesc=${sentido}`, 'posicion=1');
  return `${camino}?${partes.join('&')}`;
}

async function renovarSesion(sesion) {
  const inicial = await buscarOcr(true, sesion.campos);
  const siguiente = inicial.estado === 200 ? rutaSiguiente(inicial.html) : {};
  if (!siguiente.ruta) return null;
  const propios = ['posicion', 'campoOrden', 'ordenDesc'];
  const nombre = campo => decodeURIComponent(campo.split('=')[0]);
  const qIdx = sesion.ruta.indexOf('?');
  if (qIdx < 0) return null;
  const viejos = sesion.ruta.slice(qIdx + 1).split('&').filter(campo => propios.includes(nombre(campo)));
  const sIdx = siguiente.ruta.indexOf('?');
  const camino = siguiente.ruta.slice(0, sIdx);
  const nuevos = siguiente.ruta.slice(sIdx + 1).split('&').filter(campo => !propios.includes(nombre(campo)));
  return {
    ...sesion,
    ruta: `${camino}?${nuevos.concat(viejos).join('&')}`,
    cookie: inicial.cookie,
  };
}

function guardarSesion(sesion) {
  const cursor = crypto.randomUUID();
  searchSessions.set(cursor, sesion);
  return cursor;
}

function leerSesion(cursor) {
  if (typeof cursor !== 'string' || !UUID_RE.test(cursor)) return null;
  return searchSessions.get(cursor);
}

async function buscarConCursor(cursor, fecha, campos, campoOrden) {
  let pagina;
  let sesion;
  if (cursor) {
    if (!UUID_RE.test(cursor)) return { error: 'Cursor no válido.' };
    sesion = leerSesion(cursor);
    if (!sesion) return { error: 'La sesión de búsqueda ha caducado. Vuelve a buscar.' };
    if (fecha) {
      if (!['N', 'S'].includes(fecha)) return { error: 'Orden por fecha no válido.' };
      sesion = {
        ...sesion,
        ruta: rutaOrdenada(sesion.ruta, campoOrden || 'fechapublicacionorden', fecha),
        ordenAplicado: campoOrden,
      };
    }
    pagina = await pedirPagina(sesion.ruta, sesion.cookie);
    if ([302, 404, 410].includes(pagina.estado) && sesion.campos) {
      const renovada = await renovarSesion(sesion);
      if (renovada) {
        sesion = renovada;
        pagina = await pedirPagina(sesion.ruta, sesion.cookie);
      }
    }
  } else {
    pagina = await buscarOcr(true, campos);
    sesion = { cookie: pagina.cookie, campos };
    delete pagina.cookie;
  }
  if (pagina.estado !== 200) return pagina;
  if (sesion.ordenAplicado) pagina.ordenAplicado = sesion.ordenAplicado;
  const siguiente = rutaSiguiente(pagina.html);
  if (siguiente.ruta) pagina.cursor = guardarSesion({ ...sesion, ruta: siguiente.ruta });
  return pagina;
}

function camposDeBusqueda(preset) {
  if (!preset || typeof preset.query !== 'string') throw new Error('Consulta no válida.');
  const fields = {
    busq_general: preset.query,
    busq_titulo: preset.advanced ? preset.title || '' : '',
    busq_autor: preset.advanced ? preset.author || '' : '',
    busq_lugaredicion: preset.advanced ? preset.place || '' : '',
    busq_rango0_fechainicial__fechafinal: preset.advanced ? preset.yearFrom || '' : '',
    busq_rango1_fechainicial__fechafinal: preset.advanced ? preset.yearTo || '' : '',
  };
  if (Object.values(fields).some(v => typeof v !== 'string' || v.length > 2000)) {
    throw new Error('Consulta no válida.');
  }
  if (preset.fullText !== false && preset.query.trim()) fields.general_ocr = 'on';
  return fields;
}

async function busquedaNueva(campos, campoOrden, sentido, cursorEnPantalla) {
  const enPantalla = campoOrden && leerSesion(cursorEnPantalla);
  if (enPantalla && JSON.stringify(enPantalla.campos) === JSON.stringify(campos)) {
    const ordenada = await buscarConCursor(cursorEnPantalla, sentido, null, campoOrden);
    if (ordenada.estado === 200) return ordenada;
  }
  const result = await buscarConCursor(null, null, campos);
  return campoOrden && result.cursor
    ? buscarConCursor(result.cursor, sentido, null, campoOrden)
    : result;
}

function busquedaGuardada(clave) {
  const guardada = dataCache.get(clave);
  if (!guardada) return null;
  const pagina = {
    estado: guardada.estado,
    html: guardada.html,
    milisegundos: 0,
    guardada: true,
  };
  if (guardada.ordenAplicado) pagina.ordenAplicado = guardada.ordenAplicado;
  if (guardada.sesion) pagina.cursor = guardarSesion(guardada.sesion);
  return pagina;
}

function guardarBusqueda(clave, pagina) {
  const conResultados = /unidad_textual|nav_registro/i.test(pagina.html || '');
  const sesion = pagina.cursor ? leerSesion(pagina.cursor) : null;
  const ttl = conResultados ? CACHE_MS : BUSCA_VACIA_MS;
  dataCache.set(
    clave,
    {
      estado: pagina.estado,
      html: pagina.html,
      ordenAplicado: pagina.ordenAplicado,
      sesion,
    },
    ttl,
    Buffer.byteLength(pagina.html || '', 'utf8') + 1024,
  );
}

async function buscarReferencia(preset, cursor, sort, asc, sesion) {
  const campos = cursor ? null : camposDeBusqueda(preset);
  const campoOrden = Object.hasOwn(ORDENES, sort) ? ORDENES[sort] : null;
  const sentido = asc ? 'N' : 'S';
  const clave = campos && sha256Key('gdp-busca-1:', JSON.stringify([campos, campoOrden, campoOrden && sentido]));

  if (clave) {
    const guardada = busquedaGuardada(clave);
    if (guardada) return guardada;
    if (inFlightSearches.has(clave)) {
      const compartida = await inFlightSearches.get(clave);
      const deCache = busquedaGuardada(clave);
      return deCache || compartida;
    }
  }

  const ejecutar = async () => {
    const inicio = Date.now();
    for (let intento = 1; intento <= BUSCA_INTENTOS; intento++) {
      if (Date.now() - inicio >= BUSCA_TOPE_MS) break;
      const empieza = Date.now();
      try {
        const respuesta = cursor
          ? await buscarConCursor(cursor, null, null)
          : await busquedaNueva(campos, campoOrden, sentido, sesion);
        if (respuesta.error) return respuesta;
        if (
          respuesta.estado === 200 &&
          /unidad_textual|nav_registro|navegacion_resultados|sin resultados|no hay resultados|no se (?:han? )?encontrado/i.test(
            respuesta.html || '',
          )
        ) {
          if (clave) guardarBusqueda(clave, respuesta);
          return respuesta;
        }
      } catch (error) {
        console.warn('[buscarReferencia]', String(error));
      }
      if (intento === BUSCA_INTENTOS) break;
      if (Date.now() - empieza < 5_000) await sleep(1_000 * intento);
    }
    return { error: 'Galiciana no devolvió una respuesta válida. Reintenta la búsqueda.' };
  };

  if (!clave) return ejecutar();
  const promesa = ejecutar();
  inFlightSearches.set(clave, promesa);
  try {
    return await promesa;
  } finally {
    inFlightSearches.delete(clave);
  }
}

// ── Recursos del visor (METS, OCR, ALTO, JPEG) ────────────────────────────────

function anchoJpeg(ancho) {
  return /^[0-9]{3,4}$/.test(String(ancho || '')) ? String(ancho) : '7000';
}

function claveCacheVisor(recurso, p) {
  return (
    `gdp-visor-3:${recurso}:${p.path}` +
    (recurso === 'mets' ? '' : `:${p.posicion}:${p.idImagen || ''}${recurso === 'jpeg' ? `:${p.ancho}` : ''}`)
  );
}

async function recursoDelVisor(recurso, parametros) {
  const path = String(parametros.path ?? '');
  const posicion = String(parametros.posicion ?? '');
  const imagen = String(parametros.idImagen ?? '');
  if (![path, posicion, imagen].every(v => NUM_1_12_RE.test(v))) {
    return { error: 'Identificador o página no válidos.' };
  }
  const ancho = anchoJpeg(parametros.ancho);
  const rutas = {
    ocr: `catalogo_imagenes/descargarTextoOCR.do?path=${path}&posicion=${posicion}`,
    alto: `catalogo_imagenes/descargarAlto.do?path=${path}&posicion=${posicion}`,
    mets: `media/group/export-mets.do?path=${path}`,
    jpeg: `catalogo_imagenes/imagen_id.do?idImagen=${imagen}&formato=jpg&ancho=${ancho}`,
  };
  const respuesta = await fetchGaliciana(`${GALICIANA_HOST}/es/${rutas[recurso]}`, {}, 40_000);
  if (respuesta.status !== 200) return { error: `Galiciana respondió HTTP ${respuesta.status}` };
  let buffer;
  try {
    buffer = await readResponseBuffer(respuesta, recurso === 'jpeg' ? JPEG_MAX_PASARELA : TEXT_MAX_BYTES);
  } catch (error) {
    if (error && error.code === 'TOO_LARGE') {
      return recurso === 'jpeg'
        ? { error: 'Imagen demasiado grande para la pasarela.', grande: true }
        : { error: 'Recurso demasiado grande para la pasarela.' };
    }
    throw error;
  }
  if (recurso === 'jpeg' && (buffer[0] !== 255 || buffer[1] !== 216)) {
    return { error: 'Galiciana no devolvió el JPEG esperado.' };
  }
  if (recurso === 'jpeg') return { ruta: rutas[recurso], buffer };
  const inicio = buffer.subarray(0, 4000).toString('utf8');
  if (/fwb_dat/.test(inicio)) throw new Error('Galiciana no está disponible en este momento.');
  const sano =
    recurso === 'mets'
      ? /<(?:\w+:)?mets[\s>]/i.test(inicio)
      : recurso === 'alto'
        ? /<(?:\w+:)?alto[\s>]/i.test(inicio)
        : !/^\s*<(?:html|!doctype)/i.test(inicio);
  if (!sano && recurso === 'mets') throw new Error('Galiciana no devolvió el índice de páginas.');
  return { ruta: rutas[recurso], buffer, ...(sano ? {} : { sinGuardar: true }) };
}

async function recursoConCache(recurso, parametros) {
  const pedir = () => conReintento(() => recursoDelVisor(recurso, parametros));
  const ancho = Number(parametros.ancho);
  if (recurso === 'jpeg' && !(ancho > 0 && ancho <= 2400)) return pedir();
  const clave = claveCacheVisor(recurso, parametros);
  const guardado = dataCache.get(clave);
  if (guardado) return { ruta: guardado.ruta, buffer: guardado.buffer };
  const respuesta = await pedir();
  if (!respuesta.error && !respuesta.sinGuardar && !(recurso === 'jpeg' && respuesta.buffer.length > JPEG_MAX_PASARELA)) {
    const ttl = recurso === 'ocr' && respuesta.buffer.length === 0 ? CACHE_VACIA_MS : CACHE_MS;
    dataCache.set(clave, { ruta: respuesta.ruta, buffer: respuesta.buffer }, ttl, respuesta.buffer.length + 128);
  }
  return respuesta;
}

async function recursoReferencia(recurso, path, posicion, idImagen, ancho, formato) {
  if (!['mets', 'ocr', 'alto', 'jpeg'].includes(recurso)) throw new Error('Recurso no admitido.');
  const respuesta = await recursoConCache(recurso, {
    path,
    posicion,
    idImagen,
    ancho: anchoJpeg(ancho),
  });
  const { buffer, ...limpia } = respuesta;
  if (respuesta.error || !buffer) return limpia;
  if (formato === 'texto' && recurso !== 'jpeg') {
    return { ...limpia, texto: buffer.toString('utf8') };
  }
  return { ...limpia, [recurso]: buffer.toString('base64') };
}

// ── Catálogo, imágenes y PDF ──────────────────────────────────────────────────

function esAviso(url, html) {
  return (
    /^https:\/\/biblioteca\.galiciana\.gal\/es\/(?:publicaciones|consulta|cms)\//.test(url) &&
    (html.length < 5_000 || /fwb_dat/.test(html.slice(0, 4_000)))
  );
}

function segundosCatalogo(url) {
  const anyo = (url.match(/[?&]anyo=(\d{4})(?:&|$)/) || [])[1];
  if (/\/publicaciones\/numeros_por_mes\.do\?/.test(url) && anyo && Number(anyo) < new Date().getFullYear()) {
    return CACHE_MS;
  }
  return CATALOGO_MS;
}

/** La dirección de la ficha a la que lleva una búsqueda con una sola obra, sólo si es una ficha de la Biblioteca. */
function fichaUnica(location, desde) {
  try {
    const ficha = new URL(location, desde);
    const control = ficha.searchParams.get('control') || '', id = ficha.searchParams.get('id') || '';
    if (ficha.origin !== GALICIANA_HOST || ficha.pathname !== '/es/consulta/registro.do') return null;
    const clave = /^[A-Z0-9]{4,30}$/i.test(control) ? `control=${control}` : NUM_1_12_RE.test(id) ? `id=${id}` : '';
    return clave ? `${GALICIANA_HOST}/es/consulta/registro.do?${clave}` : null;
  } catch {
    return null;
  }
}

async function paginaDeCatalogo(url, options) {
  let pase = (url.match(/[?&]gdp=([a-f0-9-]{36})(?=&|$)/) || [])[1];
  let destino = url.replace(/([?&])gdp=[^&]*(&|$)/, (_, antes, despues) => (despues ? antes : ''));
  let lista = pase ? listSessions.get(pase) : null;

  const buscar = (direccion, cookie) =>
    conReintento(() =>
      fetchGaliciana(
        direccion,
        {
          ...options,
          headers: {
            ...(options.headers || {}),
            ...(cookie ? { Cookie: cookie } : {}),
          },
        },
        30_000,
      ),
    );

  const pedir = async (direccion, cookie) => {
    const primera = await buscar(direccion, cookie);
    const texto = await primera.text();
    if (primera.status !== 200 || !esAviso(direccion, texto)) {
      return { status: primera.status, text: texto, response: primera };
    }
    let otra;
    for (const espera of [1_500, 2_500]) {
      await sleep(espera);
      const respuesta = await buscar(direccion, cookie);
      otra = { status: respuesta.status, text: await respuesta.text(), response: respuesta };
      if (otra.status !== 200 || !esAviso(direccion, otra.text)) break;
    }
    return otra;
  };

  let res = await pedir(destino, lista?.cookie);
  if (res.status === 410 && lista) {
    const abierta = await conReintento(() => fetchGaliciana(lista.origen, lista.options, 30_000));
    const abiertoHtml = await abierta.text();
    const id = (abiertoHtml.match(/resultados_(?:busqueda|ocr)\.do\?[^"']*?\bid=(\d+)/) || [])[1];
    if (abierta.status === 200 && id) {
      lista = { ...lista, cookie: cookiesDe(abierta) };
      destino = destino.replace(/([?&]id=)\d+/, `$1${id}`);
      res = await pedir(destino, lista.cookie);
    }
  }

  // Con una sola obra, Galiciana no da la lista: lleva directamente a su ficha. Se devuelve la ficha con su dirección dentro.
  if (res.status === 302 || res.status === 303) {
    const ficha = fichaUnica(res.response.headers.get('location'), destino);
    if (ficha) {
      const unica = await pedir(ficha, cookiesDe(res.response));
      if (unica.status === 200 && !esAviso(ficha, unica.text)) {
        return unica.text.replace(/<head>/i, `<head><meta name="gdp-ficha" content="${ficha}">`);
      }
    }
  }

  if (res.status !== 200 || esAviso(destino, res.text)) {
    throw new Error('Galiciana no devolvió el catálogo solicitado.');
  }
  if (!/^https:\/\/biblioteca\.galiciana\.gal\/es\/consulta\/resultados_/.test(destino)) {
    return res.text;
  }
  if (!lista) {
    const cookie = cookiesDe(res.response);
    if (!cookie) return res.text;
    lista = { cookie, origen: destino, options };
    pase = null;
  }
  pase = pase || crypto.randomUUID();
  listSessions.set(pase, lista);
  return res.text.replace(
    /(resultados_(?:busqueda|ocr)\.do\?)([^"'\s>]*\bid=\d+)/g,
    `$1gdp=${pase}&amp;$2`,
  );
}

async function catalogoReferencia(url, payload) {
  if (typeof url !== 'string' || url.length > 16_000 || !CATALOGO_URL_RE.test(url)) {
    throw new Error('Ruta de catálogo no admitida.');
  }
  const options = {};
  if (payload !== undefined && payload !== null) {
    if (
      !url.startsWith(`${GALICIANA_HOST}/es/publicaciones/listar_cabeceras.do`) &&
      url !== `${GALICIANA_HOST}/es/consulta/resultados_ocr.do`
    ) {
      throw new Error('Formulario de catálogo no admitido.');
    }
    if (typeof payload !== 'string' || payload.length > 12_000) {
      throw new Error('Formulario demasiado largo.');
    }
    options.method = 'POST';
    options.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    options.body = payload;
  }
  const guardable =
    !options.body && /^https:\/\/biblioteca\.galiciana\.gal\/es\/(?:publicaciones|consulta|cms)\//.test(url);
  const clave = guardable && sha256Key('gdp-catalogo-1:', url);
  if (clave) {
    const guardado = dataCache.get(clave);
    if (typeof guardado === 'string') return guardado;
  }
  const html = await paginaDeCatalogo(url, options);
  if (clave && html.length > 20_000 && html.includes('</html>')) {
    dataCache.set(clave, html, segundosCatalogo(url), Buffer.byteLength(html, 'utf8') + 128);
  }
  return html;
}

async function imagenReferencia(url) {
  if (typeof url !== 'string' || url.length > 2_048 || !IMAGEN_URL_RE.test(url)) {
    throw new Error('Ruta de imagen no admitida.');
  }
  const respuesta = await conReintento(() => fetchGaliciana(url, {}, 40_000));
  if (respuesta.status !== 200) throw new Error('Galiciana no devolvió la imagen.');
  let buffer;
  try {
    buffer = await readResponseBuffer(respuesta, 16 * 1024 * 1024);
  } catch (error) {
    if (error && error.code === 'TOO_LARGE') throw new Error('Formato o tamaño de imagen no admitido.');
    throw error;
  }
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
  const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const mime = isJpeg ? 'image/jpeg' : isPng ? 'image/png' : '';
  if (!mime) {
    throw new Error('Formato o tamaño de imagen no admitido.');
  }
  return { mime, base64: buffer.toString('base64') };
}

async function pdfReferencia(id) {
  if (typeof id !== 'string' || !NUM_1_12_RE.test(id)) {
    throw new Error('Identificador de PDF no válido.');
  }
  const url = `${GALICIANA_HOST}/es/catalogo_imagenes/imagen_id.do?idImagen=${id}`;
  const respuesta = await conReintento(() => fetchGaliciana(url, {}, 60_000));
  if (respuesta.status !== 200) throw new Error('Galiciana no devolvió el PDF.');
  let buffer;
  try {
    buffer = await readResponseBuffer(respuesta, 24 * 1024 * 1024);
  } catch (error) {
    if (error && error.code === 'TOO_LARGE') throw new Error('Formato o tamaño de PDF no admitido.');
    throw error;
  }
  const isPdf = buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  if (!isPdf) {
    throw new Error('Formato o tamaño de PDF no admitido.');
  }
  return { base64: buffer.toString('base64') };
}

// ── Recomendaciones da casa (archivo local o Google Cloud Storage opcional) ───

const RECO_CLAVE = 'gdp-reco-1';

async function gcsToken() {
  const res = await fetch(
    'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
    { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(5_000) },
  );
  if (!res.ok) throw new Error('No se pudo obtener el token de servicio.');
  const data = await res.json();
  return data.access_token;
}

async function cargarRecomendacionesDisco() {
  if (GCS_BUCKET) {
    const token = await gcsToken();
    const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(GCS_BUCKET)}/o/${encodeURIComponent(GCS_OBJECT)}?alt=media`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 404) return { items: [], publicado: 0 };
    if (!res.ok) throw new Error('No se pudieron leer las recomendaciones de Cloud Storage.');
    return res.json();
  }
  try {
    const texto = await fs.readFile(RECO_FILE, 'utf8');
    return JSON.parse(texto);
  } catch (err) {
    if (err && err.code === 'ENOENT') return { items: [], publicado: 0 };
    return { items: [], publicado: 0 };
  }
}

async function guardarRecomendacionesDisco(datos) {
  const texto = JSON.stringify(datos);
  if (GCS_BUCKET) {
    const token = await gcsToken();
    const url = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(GCS_BUCKET)}/o?uploadType=media&name=${encodeURIComponent(GCS_OBJECT)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: texto,
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error('No se pudieron guardar las recomendaciones en Cloud Storage.');
    return;
  }
  const tmp = `${RECO_FILE}.tmp`;
  await fs.writeFile(tmp, texto, 'utf8');
  await fs.rename(tmp, RECO_FILE);
}

function recoUnidad(v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}

function recoTexto(v, max) {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

function limpiarRecomendaciones(lista) {
  if (!Array.isArray(lista)) throw new Error('Petición no válida.');
  const salida = [];
  const vistos = new Set();
  for (const r of lista) {
    if (salida.length >= RECO_MAX) break;
    if (!r || typeof r !== 'object' || !NUM_1_12_RE.test(String(r.path || ''))) continue;
    const position = Math.trunc(Number(r.position));
    if (!(position >= 1 && position <= 100_000)) continue;
    const clave = `${r.path}|${position}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const item = {
      path: String(r.path),
      position,
      title: recoTexto(r.title, 300).trim() || 'Documento',
      note: recoTexto(r.note, 4_000).trim(),
      zones: [],
    };
    if (NUM_1_12_RE.test(String(r.imageId || ''))) item.imageId = String(r.imageId);
    const padre = recoTexto(r.parentTitle, 300).trim();
    if (padre) item.parentTitle = padre;
    if (r.whole === true) item.whole = true;
    if (!item.whole && Array.isArray(r.zones)) {
      for (const z of r.zones) {
        if (item.zones.length >= RECO_ZONAS) break;
        if (!z || typeof z !== 'object') continue;
        const x = recoUnidad(z.x);
        const y = recoUnidad(z.y);
        const w = Math.min(recoUnidad(z.w), 1 - x);
        const h = Math.min(recoUnidad(z.h), 1 - y);
        if (w < 0.01 || h < 0.005) continue;
        const ax = Math.min(x + w, Math.max(x, typeof z.ax === 'number' ? recoUnidad(z.ax) : x + w / 2));
        const ay = Math.min(y + h, Math.max(y, typeof z.ay === 'number' ? recoUnidad(z.ay) : y + h / 2));
        item.zones.push({ x, y, w, h, ax, ay, text: recoTexto(z.text, RECO_COMENTARIO).trim() });
      }
    }
    if (
      typeof r.crop === 'string' &&
      r.crop.length <= RECO_RECORTE &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.crop)
    ) {
      item.crop = r.crop;
    }
    salida.push(item);
  }
  return salida;
}

async function leerRecomendaciones() {
  const guardado = dataCache.get(RECO_CLAVE);
  if (guardado) return guardado;
  const datos = await cargarRecomendacionesDisco();
  dataCache.set(RECO_CLAVE, datos, RECO_CACHE_MS, Buffer.byteLength(JSON.stringify(datos), 'utf8') + 64);
  return datos;
}

async function publicarRecomendaciones(clave, lista) {
  const esperada = process.env.CLAVE_ADMIN;
  if (!esperada) throw new Error('Falta CLAVE_ADMIN en las variables de entorno de Cloud Run.');

  const now = Date.now();
  if (now < adminBloqueoHasta) {
    throw new Error('Demasiados intentos. Prueba dentro de un rato.');
  }
  if (!igualSeguro(clave, esperada)) {
    adminFallos += 1;
    if (adminFallos >= ADMIN_MAX_FALLOS) {
      adminBloqueoHasta = now + ADMIN_BLOQUEO_MS;
      adminFallos = 0;
    }
    await sleep(1_500);
    throw new Error('Clave de admin incorrecta.');
  }
  adminFallos = 0;

  const datos = { items: limpiarRecomendaciones(lista), publicado: now };
  const texto = JSON.stringify(datos);
  if (texto.length > MAX_BODY_BYTES) throw new Error('Las recomendaciones ocupan demasiado.');
  await guardarRecomendacionesDisco(datos);
  dataCache.set(RECO_CLAVE, datos, RECO_CACHE_MS, Buffer.byteLength(texto, 'utf8') + 64);
  return { publicado: datos.publicado };
}

// ── Despachador y lote en paralelo ────────────────────────────────────────────

async function llamar(nombre, args) {
  switch (nombre) {
    case 'buscarReferencia':
      return buscarReferencia(...args);
    case 'recursoReferencia':
      return recursoReferencia(...args);
    case 'catalogoReferencia':
      return catalogoReferencia(...args);
    case 'imagenReferencia':
      return imagenReferencia(...args);
    case 'pdfReferencia':
      return pdfReferencia(...args);
    case 'leerRecomendaciones':
      return leerRecomendaciones();
    case 'publicarRecomendaciones':
      return publicarRecomendaciones(...args);
    default:
      throw new Error('Operación no admitida.');
  }
}

async function lote(llamadas) {
  if (!Array.isArray(llamadas) || !llamadas.length || llamadas.length > LOTE_MAX) {
    throw new Error('Petición no válida.');
  }
  for (const item of llamadas) {
    const nombre = item && item.name;
    if (
      !Array.isArray(item && item.args) ||
      !['catalogoReferencia', 'recursoReferencia', 'leerRecomendaciones'].includes(nombre) ||
      (nombre === 'recursoReferencia' && item.args[0] === 'jpeg')
    ) {
      throw new Error('Operación no admitida.');
    }
  }
  // Precarga/ejecución en paralelo acotado (sin necesidad de fetchAll de Apps Script)
  const resultados = new Array(llamadas.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(LOTE_CONCURRENCIA, llamadas.length) }, async () => {
    while (cursor < llamadas.length) {
      const i = cursor++;
      const item = llamadas[i];
      try {
        // Verificar allowlist también cuando entra por lote
        if (item.name === 'catalogoReferencia' && item.args[1] == null) {
          const url = item.args[0];
          if (typeof url !== 'string' || !PRECARGA_CATALOGO_RE.test(url) && !CATALOGO_URL_RE.test(url)) {
            throw new Error('Ruta de catálogo no admitida.');
          }
        }
        const value = await llamar(item.name, item.args);
        if (value && value.error) anotarFallo(item.name);
        resultados[i] = { ok: true, value };
      } catch (error) {
        anotarFallo(item.name);
        resultados[i] = { ok: false, error: error.message || 'Galiciana no está disponible.' };
      }
    }
  });
  await Promise.all(workers);
  return resultados;
}

// ── Servidor HTTP ─────────────────────────────────────────────────────────────

function corsHeaders(req) {
  const origin = req.headers.origin;
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Access-Control-Max-Age'] = '86400';
    headers['Access-Control-Expose-Headers'] = 'Retry-After';
  }
  return headers;
}

async function sendJson(req, res, status, payload) {
  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  const acceptGzip = /\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''));
  const useGzip = acceptGzip && raw.length > 4096;
  const body = useGzip ? await gzipAsync(raw) : raw;
  const cors = corsHeaders(req);
  const vary = [cors.Vary, 'Accept-Encoding'].filter(Boolean).join(', ');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    ...cors,
    Vary: vary,
    ...(useGzip ? { 'Content-Encoding': 'gzip' } : {}),
  });
  res.end(body);
}

async function fetchBinaryFromGaliciana(targetUrl, kind, maxBytes, timeoutMs) {
  const respuesta = await conReintento(() => fetchGaliciana(targetUrl, {}, timeoutMs));
  if (respuesta.status !== 200) {
    try { await respuesta.body?.cancel?.(); } catch {}
    return {
      status: respuesta.status === 404 ? 404 : 502,
      error: kind === 'pdf' ? 'Galiciana no devolvió el PDF.' : 'Galiciana no devolvió la imagen.',
    };
  }
  let buffer;
  try {
    buffer = await readResponseBuffer(respuesta, maxBytes);
  } catch (error) {
    if (error && error.code === 'TOO_LARGE') {
      return { status: 413, error: 'Archivo demasiado grande para la pasarela.' };
    }
    throw error;
  }
  let mime = '';
  if (kind === 'pdf') {
    if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') mime = 'application/pdf';
  } else {
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    if (isJpeg) mime = 'image/jpeg';
    else if (isPng && kind === 'media') mime = 'image/png';
  }
  if (!mime) {
    return {
      status: 502,
      error: kind === 'pdf' ? 'Formato o tamaño de PDF no admitido.' : 'Formato o tamaño de imagen no admitido.',
    };
  }
  const etag = '"' + crypto.createHash('sha256').update(buffer).digest('base64url').slice(0, 22) + '"';
  return { status: 200, buffer, mime, etag };
}

function sendBinaryHeaders(req, extra) {
  // Las rutas binarias llevan Cache-Control: public; Vary: Origin siempre para que ninguna caché compartida mezcle respuestas con y sin CORS.
  const cors = corsHeaders(req);
  return {
    ...cors,
    Vary: 'Origin',
    'Cache-Control': 'public, max-age=86400',
    ...extra,
  };
}

async function sendBinaryFromGaliciana(req, res, targetUrl, kind, maxBytes, timeoutMs) {
  const binKey = sha256Key(`gdp-bin-1:${kind}:`, targetUrl);
  const etagKey = sha256Key(`gdp-etag-1:${kind}:`, targetUrl);
  const ifNoneMatch = req.headers['if-none-match'];

  const cached = dataCache.get(binKey);
  if (cached) {
    if (etagMatches(ifNoneMatch, cached.etag)) {
      res.writeHead(304, sendBinaryHeaders(req, { ETag: cached.etag }));
      res.end();
      return;
    }
    res.writeHead(200, sendBinaryHeaders(req, {
      'Content-Type': cached.mime,
      'Content-Length': cached.buffer.length,
      ETag: cached.etag,
    }));
    res.end(cached.buffer);
    return;
  }

  const cachedEtag = dataCache.get(etagKey);
  if (cachedEtag && etagMatches(ifNoneMatch, cachedEtag)) {
    res.writeHead(304, sendBinaryHeaders(req, { ETag: cachedEtag }));
    res.end();
    return;
  }

  let pending = inFlightBinary.get(binKey);
  if (!pending) {
    pending = fetchBinaryFromGaliciana(targetUrl, kind, maxBytes, timeoutMs)
      .then(result => {
        if (result.status === 200) {
          dataCache.set(etagKey, result.etag, CACHE_MS, 128);
          const cacheLimit = kind === 'pdf' ? PDF_CACHE_MAX_BYTES : BINARY_CACHE_MAX_BYTES;
          if (result.buffer.length <= cacheLimit) {
            dataCache.set(binKey, result, CACHE_MS, result.buffer.length + 128);
          }
        }
        return result;
      })
      .finally(() => inFlightBinary.delete(binKey));
    inFlightBinary.set(binKey, pending);
  }

  const result = await pending;
  if (result.status !== 200) {
    await sendJson(req, res, result.status, { ok: false, error: result.error });
    return;
  }
  if (etagMatches(ifNoneMatch, result.etag)) {
    res.writeHead(304, sendBinaryHeaders(req, { ETag: result.etag }));
    res.end();
    return;
  }
  res.writeHead(200, sendBinaryHeaders(req, {
    'Content-Type': result.mime,
    'Content-Length': result.buffer.length,
    ETag: result.etag,
  }));
  res.end(result.buffer);
}

// Audio de las colecciones. Galiciana sirve los MP3 enteros y sin «Range», y sin eso el reproductor no puede avanzar ni
// retroceder: aquí se guarda el archivo un tiempo y se responde sólo el trozo pedido.
const AUDIO_MAX_BYTES = 24 * 1024 * 1024;
const audioEnCurso = new Map();

function esMp3(buffer) {
  return buffer.length > 3 && (buffer.subarray(0, 3).toString('latin1') === 'ID3' || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0));
}

/** Primer y último byte pedidos; null sin rango (o con varios), false si queda fuera del archivo. */
function rangoPedido(cabecera, total) {
  const partes = /^bytes=(\d*)-(\d*)$/.exec(String(cabecera || '').trim());
  if (!partes || (!partes[1] && !partes[2])) return null;
  const inicio = partes[1] ? Number(partes[1]) : Math.max(0, total - Number(partes[2]));
  const fin = partes[1] && partes[2] ? Math.min(Number(partes[2]), total - 1) : total - 1;
  return inicio < total && inicio <= fin ? { inicio, fin } : false;
}

async function audioDeGaliciana(id) {
  const clave = `gdp-audio-1:${id}`;
  const guardadoAudio = dataCache.get(clave);
  if (guardadoAudio) return guardadoAudio;
  if (audioEnCurso.has(id)) return audioEnCurso.get(id);
  const pedir = async () => {
    for (let intento = 1; intento <= 3; intento++) {
      const respuesta = await conReintento(() =>
        fetchGaliciana(`${GALICIANA_HOST}/es/catalogo_imagenes/imagen_id.do?idImagen=${id}`, {}, 45_000));
      const tipo = respuesta.headers.get('content-type') || '';
      if (respuesta.status !== 200 || Number(respuesta.headers.get('content-length') || 0) > AUDIO_MAX_BYTES ||
          !/^(?:audio\/|text\/html|application\/octet-stream)/i.test(tipo)) {
        try { await respuesta.body?.cancel(); } catch {}
        break;
      }
      let buffer;
      try {
        buffer = await readResponseBuffer(respuesta, AUDIO_MAX_BYTES);
      } catch (error) {
        if (error && error.code === 'TOO_LARGE') break;
        throw error;
      }
      if (esMp3(buffer)) {
        dataCache.set(clave, buffer, CACHE_MS, buffer.length + 128);
        return buffer;
      }
      if (intento < 3) await sleep(1_000 * intento);
    }
    throw new Error('Galiciana no devolvió el audio.');
  };
  const promesa = pedir().finally(() => audioEnCurso.delete(id));
  audioEnCurso.set(id, promesa);
  return promesa;
}

async function sendAudio(req, res, id) {
  const buffer = await audioDeGaliciana(id);
  const rango = rangoPedido(req.headers.range, buffer.length);
  const cabeceras = {
    ...corsHeaders(req),
    Vary: 'Origin',
    'Content-Type': 'audio/mpeg',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=86400',
  };
  if (rango === false) {
    res.writeHead(416, { ...cabeceras, 'Cache-Control': 'no-store', 'Content-Range': `bytes */${buffer.length}` });
    res.end();
    return;
  }
  const cuerpo = rango ? buffer.subarray(rango.inicio, rango.fin + 1) : buffer;
  res.writeHead(rango ? 206 : 200, {
    ...cabeceras,
    'Content-Length': cuerpo.length,
    ...(rango ? { 'Content-Range': `bytes ${rango.inicio}-${rango.fin}/${buffer.length}` } : {}),
  });
  res.end(cuerpo);
}

function readBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(new Error('Petición demasiado larga.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function clientIp(req, proxyHops = TRUST_PROXY_HOPS) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    // En Cloud Run, Google Frontend añade la IP real al final de X-Forwarded-For; leer el principio permite falsificarla.
    const parts = fwd.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length) return parts[Math.max(0, parts.length - proxyHops)];
  }
  return req.socket?.remoteAddress || 'unknown';
}

const EXEC_LANDING_HTML = `<!doctype html>
<html lang="gl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="dark light">
<title>Galiciana de Peto</title>
<style>
:root{--bg:#17191A;--ink:#F0F0EB;--muted:#BEC2C1;--primary:#8DCAE6;--on-primary:#212425}
@media (prefers-color-scheme:light){:root{--bg:#F3F3EF;--ink:#202323;--muted:#505658;--primary:#225F7C;--on-primary:#FCFCF9}}
html,body{height:100%;margin:0}
body{display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--ink);font:16px/1.5 Roboto,system-ui,-apple-system,sans-serif;text-align:center}
main{max-width:22rem;padding:0 20px}
h1{margin:0 0 8px;font-size:22px;font-weight:600}
p{margin:0 0 24px;color:var(--muted);text-wrap:pretty}
a{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 24px;border-radius:24px;background:var(--primary);color:var(--on-primary);font-weight:500;text-decoration:none;transition:transform .16s cubic-bezier(.23,1,.32,1)}
a:active{transform:scale(.97)}
a:focus-visible{outline:2px solid var(--primary);outline-offset:4px}
@media (prefers-reduced-motion:reduce){a{transition:none}a:active{transform:none}}
</style></head><body>
<main>
<h1>Galiciana de Peto</h1>
<p>Este é o enderezo interno da aplicación. Para ler, buscar e gardar, ábrea aquí:</p>
<a href="https://petoacg.github.io/galicianadepeto-web/">Abrir Galiciana de Peto</a>
</main>
</body></html>
`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders(req));
    res.end();
    return;
  }

  if (req.method === 'GET' && url.pathname === '/exec') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': Buffer.byteLength(EXEC_LANDING_HTML, 'utf8'),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    res.end(EXEC_LANDING_HTML);
    return;
  }

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/health' || url.pathname === '/api/health')) {
    await sendJson(req, res, 200, {
      ok: true,
      service: 'gdpeto-api',
      apiVersion: 1,
      cacheEntries: dataCache.map.size,
      cacheMB: Number((dataCache.bytes / (1024 * 1024)).toFixed(2)),
    });
    return;
  }

  // Rutas binarias directas (sin base64 ni el límite de 2,8 MB de la pasarela anterior)
  if (req.method === 'GET' && (url.pathname === '/media' || url.pathname === '/image' || url.pathname === '/pdf' || url.pathname === '/audio')) {
    const wait = rateWait(clientIp(req));
    if (wait) {
      res.setHeader('Retry-After', String(wait));
      await sendJson(req, res, 429, { ok: false, error: 'Demasiadas peticiones. Espera un momento.' });
      return;
    }
    try {
      if (url.pathname === '/media') {
        const target = url.searchParams.get('url') || '';
        if (target.length > 2_048 || !IMAGEN_URL_RE.test(target)) {
          await sendJson(req, res, 400, { ok: false, error: 'Ruta de imagen no admitida.' });
          return;
        }
        await sendBinaryFromGaliciana(req, res, target, 'media', 24 * 1024 * 1024, 45_000);
        return;
      }
      if (url.pathname === '/image') {
        const id = url.searchParams.get('idImagen') || '';
        if (!NUM_1_12_RE.test(id)) {
          await sendJson(req, res, 400, { ok: false, error: 'Identificador o página no válidos.' });
          return;
        }
        const ancho = anchoJpeg(url.searchParams.get('ancho'));
        const target = `${GALICIANA_HOST}/es/catalogo_imagenes/imagen_id.do?idImagen=${id}&formato=jpg&ancho=${ancho}`;
        await sendBinaryFromGaliciana(req, res, target, 'image', 24 * 1024 * 1024, 45_000);
        return;
      }
      if (url.pathname === '/audio') {
        const id = url.searchParams.get('id') || '';
        if (!NUM_1_12_RE.test(id)) {
          await sendJson(req, res, 400, { ok: false, error: 'Identificador de audio no válido.' });
          return;
        }
        await sendAudio(req, res, id);
        return;
      }
      if (url.pathname === '/pdf') {
        const id = url.searchParams.get('id') || '';
        if (!NUM_1_12_RE.test(id)) {
          await sendJson(req, res, 400, { ok: false, error: 'Identificador de PDF no válido.' });
          return;
        }
        const target = `${GALICIANA_HOST}/es/catalogo_imagenes/imagen_id.do?idImagen=${id}`;
        await sendBinaryFromGaliciana(req, res, target, 'pdf', 32 * 1024 * 1024, 60_000);
        return;
      }
    } catch (error) {
      anotarFallo(url.pathname === '/pdf' ? 'pdfReferencia' : url.pathname === '/audio' ? 'audio' : 'imagenReferencia');
      await sendJson(req, res, 502, {
        ok: false,
        error: error && error.message ? error.message : 'Galiciana no está disponible.',
      });
      return;
    }
  }

  if (req.method === 'POST' && (url.pathname === '/' || url.pathname === '/exec')) {
    const wait = rateWait(clientIp(req));
    if (wait) {
      res.setHeader('Retry-After', String(wait));
      await sendJson(req, res, 429, { ok: false, error: 'Demasiadas peticiones. Espera un momento.' });
      return;
    }
    let nombre;
    try {
      const raw = await readBody(req, MAX_BODY_BYTES);
      const request = JSON.parse(raw);
      if (!request || typeof request !== 'object') throw new Error('Petición no válida.');
      if (request.name !== 'publicarRecomendaciones' && Buffer.byteLength(raw, 'utf8') > MAX_BODY_NORMAL_BYTES) {
        throw new Error('Petición demasiado larga.');
      }
      if (!Array.isArray(request.args)) throw new Error('Petición no válida.');
      nombre = request.name;
      const value = nombre === 'lote' ? await lote(...request.args) : await llamar(nombre, request.args);
      if (value && value.error) anotarFallo(nombre);
      await sendJson(req, res, 200, { ok: true, value });
    } catch (error) {
      anotarFallo(nombre);
      await sendJson(req, res, 200, {
        ok: false,
        error: error && error.message ? error.message : 'Galiciana no está disponible.',
      });
    }
    return;
  }

  await sendJson(req, res, 404, { ok: false, error: 'Ruta no encontrada.' });
});

server.headersTimeout = 15_000;
server.requestTimeout = 90_000;
server.keepAliveTimeout = 65_000;

// Exportar solo para pruebas locales opcionales sin arrancar el socket
if (process.argv[1] && process.argv[1].endsWith('server.mjs')) {
  server.listen(PORT, HOST, () => {
    console.log(`gdpeto-api escuchando en http://${HOST}:${PORT}`);
  });
  let closing = false;
  const shutdown = signal => {
    if (closing) return;
    closing = true;
    console.log(`gdpeto-api recibiu ${signal}, pechando conexións…`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

export {
  server,
  rutaSiguiente,
  rutaOrdenada,
  anchoJpeg,
  limpiarRecomendaciones,
  igualSeguro,
  CATALOGO_URL_RE,
  IMAGEN_URL_RE,
  BoundedCache,
  rateWait,
  clientIp,
  etagMatches,
  readResponseBuffer,
  rangoPedido,
  esMp3,
  fichaUnica,
  RATE_LIMIT_PER_MIN,
  RATE_BUCKETS_MAX,
};
