import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  server,
  clientIp,
  rateWait,
  etagMatches,
  readResponseBuffer,
  rangoPedido,
  esMp3,
  fichaUnica,
  RATE_LIMIT_PER_MIN,
  RATE_BUCKETS_MAX,
} from './server.mjs';

function invoke(method, url, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = {
      method,
      url,
      headers: { host: 'gdpeto-api.test', ...headers },
      socket: { remoteAddress: '127.0.0.1' },
    };
    const outHeaders = new Map();
    let statusCode = 200;
    const chunks = [];
    const res = {
      setHeader(k, v) { outHeaders.set(k.toLowerCase(), String(v)); },
      writeHead(code, hdrs = {}) {
        statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) outHeaders.set(k.toLowerCase(), String(v));
      },
      end(chunk) {
        if (chunk !== undefined) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        resolve({ status: statusCode, headers: outHeaders, body: Buffer.concat(chunks) });
      },
    };
    try {
      server.emit('request', req, res);
    } catch (err) {
      reject(err);
    }
  });
}

test('clientIp toma a IP engadida polo balanceador de Cloud Run e ignora cabeceiras falsificadas', () => {
  assert.equal(
    clientIp({ headers: { 'x-forwarded-for': '198.51.100.1, 203.0.113.42' }, socket: { remoteAddress: '10.0.0.1' } }),
    '203.0.113.42',
  );
  assert.equal(
    clientIp({ headers: { 'x-forwarded-for': '198.51.100.1, 203.0.113.42, 10.1.2.3' }, socket: {} }, 2),
    '203.0.113.42',
  );
  assert.equal(
    clientIp({ headers: {}, socket: { remoteAddress: '127.0.0.1' } }),
    '127.0.0.1',
  );
});

test('rateWait mantén o cupo das IPs activas mesmo cando entran milleiros de IPs novas', () => {
  const t0 = 1_000_000;
  for (let i = 0; i < RATE_LIMIT_PER_MIN; i++) assert.equal(rateWait('abuso-ip', t0), 0);
  assert.equal(rateWait('abuso-ip', t0), 1);

  // Encher por riba de RATE_BUCKETS_MAX con IPs distintas non pode borrar o estado dunha IP activa
  for (let i = 0; i < RATE_BUCKETS_MAX + 50; i++) {
    rateWait(`ruido-${i}`, t0 + 1);
    if (i % 1000 === 0) rateWait('abuso-ip', t0 + 1);
  }
  assert.ok(rateWait('abuso-ip', t0 + 1) >= 1, 'a IP limitada segue limitada tras encher o mapa');
  // Pasado un segundo, repón parte do cupo
  assert.equal(rateWait('abuso-ip', t0 + 1001), 0);
});

test('etagMatches admite ETag exacto, débil (W/) e lista separada por comas', () => {
  assert.equal(etagMatches('"abc123"', '"abc123"'), true);
  assert.equal(etagMatches('W/"abc123"', '"abc123"'), true);
  assert.equal(etagMatches('"outro", W/"abc123"', '"abc123"'), true);
  assert.equal(etagMatches('*', '"abc123"'), true);
  assert.equal(etagMatches('"distinto"', '"abc123"'), false);
  assert.equal(etagMatches(undefined, '"abc123"'), false);
});

test('readResponseBuffer corta descargas por riba do tope tanto con Content-Length coma en streaming chunked', async () => {
  // 1) Rexeita por Content-Length sen ler o corpo
  let cancelledHeader = false;
  await assert.rejects(
    () => readResponseBuffer({
      headers: new Headers({ 'content-length': '500' }),
      body: {
        cancel: async () => { cancelledHeader = true; },
        [Symbol.asyncIterator]: async function* () {},
      },
    }, 100),
    err => err && err.code === 'TOO_LARGE',
  );
  assert.equal(cancelledHeader, true);

  // 2) Corta no medio dun stream sen Content-Length
  let cancelledStream = false;
  let pulled = 0;
  const stream = new ReadableStream({
    pull(controller) {
      pulled++;
      controller.enqueue(new Uint8Array(60));
    },
    cancel() {
      cancelledStream = true;
    },
  });
  await assert.rejects(
    () => readResponseBuffer({ headers: new Headers(), body: stream }, 100),
    err => err && err.code === 'TOO_LARGE',
  );
  assert.equal(cancelledStream, true);
  assert.equal(pulled, 2);

  // 3) Permite respostas dentro do límite
  const okStream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3]));
      controller.enqueue(new Uint8Array([4, 5]));
      controller.close();
    },
  });
  const buf = await readResponseBuffer({ headers: new Headers(), body: okStream }, 10);
  assert.deepEqual([...buf], [1, 2, 3, 4, 5]);
});

test('rutas binarias (/image) cachean no servidor, devolven 304 sen repetir descarga e emiten Vary: Origin', async () => {
  const originalFetch = globalThis.fetch;
  let upstreamCalls = 0;
  const fakeJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);

  globalThis.fetch = async url => {
    upstreamCalls++;
    assert.match(String(url), /idImagen=999888777/);
    return new Response(fakeJpeg, { status: 200, headers: { 'content-type': 'image/jpeg' } });
  };

  try {
    // Primeira petición sen Origin: 200, baixa de Galiciana e inclúe Vary: Origin
    const r1 = await invoke('GET', '/image?idImagen=999888777&ancho=1000');
    assert.equal(r1.status, 200);
    assert.equal(upstreamCalls, 1);
    assert.equal(r1.headers.get('vary'), 'Origin');
    assert.equal(r1.headers.get('cache-control'), 'public, max-age=86400');
    const etag = r1.headers.get('etag');
    assert.ok(etag);
    assert.deepEqual(r1.body, fakeJpeg);

    // Segunda petición con Origin permitido: servida desde caché local (upstreamCalls segue en 1) e con ACAO
    const r2 = await invoke('GET', '/image?idImagen=999888777&ancho=1000', {
      origin: 'https://petoacg.github.io',
    });
    assert.equal(r2.status, 200);
    assert.equal(upstreamCalls, 1);
    assert.equal(r2.headers.get('access-control-allow-origin'), 'https://petoacg.github.io');
    assert.equal(r2.headers.get('vary'), 'Origin');

    // Terceira petición con If-None-Match: 304 inmediato sen chamar a Galiciana
    const r3 = await invoke('GET', '/image?idImagen=999888777&ancho=1000', {
      'if-none-match': `W/${etag}`,
      origin: 'https://petoacg.github.io',
    });
    assert.equal(r3.status, 304);
    assert.equal(upstreamCalls, 1);
    assert.equal(r3.headers.get('etag'), etag);
    assert.equal(r3.headers.get('vary'), 'Origin');
    assert.equal(r3.body.length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('un PDF grande que non se garda enteiro en caché aínda resolve 304 polo seu ETag sen descargar de novo', async () => {
  const originalFetch = globalThis.fetch;
  let upstreamCalls = 0;
  // 2,5 MB: por riba de PDF_CACHE_MAX_BYTES (2 MB), así que só se garda o ETag
  const bigPdf = Buffer.alloc(2_500_000, 0x20);
  Buffer.from('%PDF-1.7\n').copy(bigPdf, 0);

  globalThis.fetch = async url => {
    upstreamCalls++;
    assert.match(String(url), /idImagen=123456789/);
    return new Response(bigPdf, { status: 200, headers: { 'content-type': 'application/pdf' } });
  };

  try {
    const r1 = await invoke('GET', '/pdf?id=123456789');
    assert.equal(r1.status, 200);
    assert.equal(upstreamCalls, 1);
    const etag = r1.headers.get('etag');
    assert.ok(etag);

    // Revalidación con If-None-Match: 304 directo desde etagCache sen volver pedir 2,5 MB a Galiciana
    const r2 = await invoke('GET', '/pdf?id=123456789', { 'if-none-match': etag });
    assert.equal(r2.status, 304);
    assert.equal(upstreamCalls, 1);
    assert.equal(r2.headers.get('vary'), 'Origin');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('utilidades existentes da pasarela manteñen o contrato (rangoPedido, esMp3, fichaUnica)', () => {
  assert.deepEqual(rangoPedido('bytes=0-99', 1000), { inicio: 0, fin: 99 });
  assert.deepEqual(rangoPedido('bytes=-100', 1000), { inicio: 900, fin: 999 });
  assert.equal(rangoPedido('bytes=1000-', 1000), false);
  assert.equal(rangoPedido(undefined, 1000), null);
  assert.equal(esMp3(Buffer.from('ID3\x03\x00')), true);
  assert.equal(esMp3(Buffer.from('<html>')), false);
  const base = 'https://biblioteca.galiciana.gal/es/consulta/';
  assert.equal(
    fichaUnica('../consulta/registro.do?control=BDG123456', base + 'resultados_ocr.do'),
    base + 'registro.do?control=BDG123456',
  );
  assert.equal(fichaUnica('https://outra.example/es/consulta/registro.do?id=1', base + 'resultados_ocr.do'), null);
});
