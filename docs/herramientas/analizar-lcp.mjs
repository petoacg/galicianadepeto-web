// Resume o JSON de medir-lcp.mjs: medianas, peor, desglose do LCP e cascada. Uso: node docs/herramientas/analizar-lcp.mjs /tmp/resultados.json
import { readFileSync } from 'node:fs';
const d = JSON.parse(readFileSync(process.argv[2]));
const base = d.url;
const med = a => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const worst = a => Math.max(...a);
const f = v => v == null || Number.isNaN(v) ? '—' : Math.round(v).toString();
const short = u => u.replace(base, '').replace(/^https:\/\/[^/]+\.run\.app\/exec.*/, 'gdpeto-api (Cloud Run)').replace(/^https:\/\/script\.google\.com\/macros\/s\/[^?]+.*/, 'script.google.com (Apps Script)').replace(/^https:\/\/([^/]+)\/.*/, '$1/…');

for (const [id, p] of Object.entries(d.profiles)) {
  const rows = p.runs.map(r => {
    const l = r.lcp.at(-1) || {};
    const img = r.res.find(x => l.url && x.name === l.url) || r.res.find(x => /reco-[0-9a-f]+\.webp/.test(x.name));
    const gas = r.res.filter(x => /\.run\.app|script\.google\.com/.test(x.name)).sort((a, b) => a.start - b.start)[0];
    const app = r.res.find(x => /app-[A-Z0-9]+\.js/.test(x.name));
    const css = r.res.find(x => /app-[A-Z0-9]+\.css/.test(x.name));
    const cs = r.res.filter(x => /\/assets\/c-/.test(x.name) && x.type === 'other');
    const lcpT = l.renderTime || l.startTime;
    return {
      ttfb: r.ttfb, fcp: r.fcp, lcp: l.startTime, lcpLoad: l.loadTime, lcpRender: l.renderTime, cls: r.cls,
      el: l.el, url: l.url ? short(l.url) : '(texto)', size: l.size,
      imgStart: img?.start, imgEnd: img?.end, imgBytes: img?.transfer, gasStart: gas?.start, gasEnd: gas?.end,
      appStart: app?.start, appEnd: app?.end, cssEnd: css?.end, csEnd: cs.length ? Math.max(...cs.map(c => c.end)) : null, csCount: cs.length,
      csBytes: cs.reduce((s, c) => s + (c.transfer || 0), 0),
      loadDelay: img ? img.start - r.ttfb : null, loadDur: img ? img.end - img.start : null, renderDelay: img ? lcpT - img.end : null,
      dcl: r.domContentLoaded, errors: r.errors.length, aborted: r.aborted,
    };
  });
  console.log(`\n### ${id} — ${p.name} (n=${rows.length})`);
  console.log('| Métrica | Mediana | Peor |\n|---|---:|---:|');
  const keys = [['ttfb', 'TTFB'], ['fcp', 'FCP'], ['lcp', 'LCP'], ['lcpLoad', 'LCP loadTime'], ['lcpRender', 'LCP renderTime'], ['dcl', 'DOMContentLoaded'],
    ['imgStart', 'reco-*.webp: inicio'], ['imgEnd', 'reco-*.webp: fin'], ['gasStart', 'Pasarela (1ª): inicio'], ['gasEnd', 'Pasarela (1ª): fin'],
    ['cssEnd', 'app-*.css: fin'], ['csEnd', 'modulepreload c-*.js: último fin'], ['appEnd', 'app-*.js: fin']];
  for (const [k, n] of keys) { const v = rows.map(r => r[k]).filter(x => x != null); if (v.length) console.log(`| ${n} | ${f(med(v))} | ${f(worst(v))} |`); }
  const cl = rows.map(r => r.cls); console.log(`| CLS | ${med(cl).toFixed(3)} | ${worst(cl).toFixed(3)} |`);
  console.log('elementos LCP:', [...new Set(rows.map(r => `${r.el} ${r.url} size=${r.size}`))].join(' / '), 'errores:', rows.map(r => r.errors).join(','), 'abortadas:', rows.map(r => r.aborted).join(','));
  console.log('modulepreload: n=', rows[0].csCount, 'bytes=', rows[0].csBytes, 'reco bytes=', rows[0].imgBytes);
  if (rows.every(r => r.loadDelay != null && /reco/.test(r.url))) {
    console.log('| Parte | Mediana | Peor |\n|---|---:|---:|');
    for (const [k, n] of [['ttfb', 'TTFB'], ['loadDelay', 'Retraso de carga'], ['loadDur', 'Duración de descarga'], ['renderDelay', 'Retraso de pintado']]) console.log(`| ${n} | ${f(med(rows.map(r => r[k])))} | ${f(worst(rows.map(r => r[k])))} |`);
    console.log('render vs gasEnd (lcpRender - gasEnd):', rows.map(r => f(r.lcpRender - r.gasEnd)).join(', '));
  }
  // cascada da execución mediana por LCP
  const order = rows.map((r, i) => [r.lcp, i]).sort((a, b) => a[0] - b[0]);
  const ri = order[Math.floor(order.length / 2)][1];
  const run = p.runs[ri];
  console.log(`\nCascada (execución ${ri + 1}, LCP ${f(rows[ri].lcp)} ms)\n| Inicio | Fin | Bytes | Prioridade | Tipo | Recurso |\n|---:|---:|---:|---|---|---|`);
  for (const x of [...run.res].sort((a, b) => a.start - b.start).filter(x => x.start < (rows[ri].lcp + 800)))
    console.log(`| ${f(x.start)} | ${f(x.end)} | ${x.transfer || 0} | ${x.prio || '—'} | ${x.type} | ${short(x.name)} |`);
}
