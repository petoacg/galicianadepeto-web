// Medición LCP da web publicada (Playwright + Chrome do sistema, contexto limpo por execución).
// Uso no Mac: node docs/herramientas/medir-lcp.mjs /tmp/resultados.json   (RUNS=5, ONLY=a,b,b-abort,b-sinpreload)
// Informe de referencia: docs/auditorias/2026-12-20-lcp-recomendacions.md
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(new URL('../../probas/package.json', import.meta.url));
const { chromium } = require('playwright');

const URL = 'https://petoacg.github.io/galicianadepeto-web/';
const RUNS = Number(process.env.RUNS || 5);
const OUT = process.argv[2] || 'resultados.json';

const PROFILES = [
  { id: 'a', name: 'Sin limitar', throttle: false, mode: 'normal' },
  { id: 'b', name: 'Fast 3G + CPU 4x', throttle: true, mode: 'normal' },
  { id: 'b-abort', name: 'Fast 3G + CPU 4x, abort c-*.js', throttle: true, mode: 'abort' },
  { id: 'b-sinpreload', name: 'Fast 3G + CPU 4x, HTML sin modulepreload', throttle: true, mode: 'strip' },
];

const INIT = () => {
  window.__lcp = []; window.__cls = 0; window.__shifts = [];
  new PerformanceObserver(l => {
    for (const e of l.getEntries()) window.__lcp.push({
      startTime: e.startTime, renderTime: e.renderTime, loadTime: e.loadTime, size: e.size, url: e.url,
      el: e.element ? (e.element.tagName.toLowerCase() + (e.element.id ? '#' + e.element.id : '') + (e.element.className && typeof e.element.className === 'string' ? '.' + e.element.className.trim().split(/\s+/).join('.') : '')) : null,
    });
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(l => {
    for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push({ t: e.startTime, v: e.value }); }
  }).observe({ type: 'layout-shift', buffered: true });
};

async function run(_b, p) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    serviceWorkers: 'block', locale: 'gl-ES',
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (p.throttle) {
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150,
      downloadThroughput: 1.6 * 1000 * 1000 / 8, uploadThroughput: 750 * 1000 / 8,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  let aborted = 0;
  if (p.mode === 'abort') {
    await page.route(/\/assets\/c-[A-Z0-9]+\.js$/, r => { aborted++; return r.abort(); });
  }
  if (p.mode === 'strip') {
    await page.route(u => u.href === URL, async r => {
      const resp = await r.fetch();
      const body = (await resp.text()).replace(/<link rel="modulepreload"[^>]*>/g, '');
      await r.fulfill({ response: resp, body });
    });
  }
  // CDP: prioridade e tamaño codificado por petición
  const net = new Map();
  cdp.on('Network.requestWillBeSent', e => net.set(e.requestId, { url: e.request.url, prio: e.request.initialPriority, type: e.type, wall: e.timestamp }));
  cdp.on('Network.responseReceived', e => { const n = net.get(e.requestId); if (n) { n.status = e.response.status; n.prio2 = n.prio; } });
  cdp.on('Network.loadingFinished', e => { const n = net.get(e.requestId); if (n) n.encoded = e.encodedDataLength; });
  cdp.on('Network.loadingFailed', e => { const n = net.get(e.requestId); if (n) n.failed = e.errorText; });

  await page.addInitScript(INIT);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message).slice(0, 160)));
  await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await page.waitForLoadState('networkidle', { timeout: p.throttle ? 45000 : 20000 }).catch(() => {});
  await page.waitForTimeout(p.throttle ? 3000 : 1500);

  const data = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    const res = performance.getEntriesByType('resource').map(r => ({
      name: r.name, type: r.initiatorType, start: r.startTime, reqStart: r.requestStart,
      respStart: r.responseStart, end: r.responseEnd, transfer: r.transferSize, encoded: r.encodedBodySize,
      renderBlocking: r.renderBlockingStatus,
    }));
    return {
      ttfb: nav.responseStart, domContentLoaded: nav.domContentLoadedEventEnd, load: nav.loadEventEnd,
      htmlEnd: nav.responseEnd, fcp: fcp ? fcp.startTime : null,
      lcp: window.__lcp, cls: window.__cls, shifts: window.__shifts, res,
    };
  });
  // engade prioridade de Chrome por URL
  const prioByUrl = {};
  for (const n of net.values()) prioByUrl[n.url] = { prio: n.prio, encoded: n.encoded, failed: n.failed };
  for (const r of data.res) Object.assign(r, prioByUrl[r.name] ? { prio: prioByUrl[r.name].prio, cdpEncoded: prioByUrl[r.name].encoded, failed: prioByUrl[r.name].failed } : {});
  data.errors = errors; data.aborted = aborted;
  data.failedReqs = [...net.values()].filter(n => n.failed).map(n => ({ url: n.url, err: n.failed }));
  await context.close();
  return data;
  } finally { await browser.close(); }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
console.log('Chrome', browser.version());
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const out = { chrome: browser.version(), date: new Date().toISOString(), url: URL, profiles: {} };
for (const p of PROFILES) {
  if (only && !only.includes(p.id)) continue;
  out.profiles[p.id] = { name: p.name, runs: [] };
  for (let i = 0; i < RUNS; i++) {
    let d; for (let t = 0; t < 3; t++) { try { d = await run(browser, p); break; } catch (e) { console.log('reintento', p.id, i + 1, e.message.split('\n')[0]); } }
    if (!d) continue;
    const last = d.lcp.at(-1);
    console.log(p.id, i + 1, 'ttfb', d.ttfb.toFixed(0), 'fcp', d.fcp?.toFixed(0), 'lcp', last?.startTime.toFixed(0), last?.el, (last?.url || '').split('/').pop(), 'cls', d.cls.toFixed(3), 'err', d.errors.length);
    out.profiles[p.id].runs.push(d);
    writeFileSync(OUT, JSON.stringify(out, null, 1));
  }
}
await browser.close();
