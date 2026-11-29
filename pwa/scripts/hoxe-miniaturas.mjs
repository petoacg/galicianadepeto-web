// «Tal día como hoxe»: miniaturas propias para as portadas que Galiciana só ten en miniatura pequena.
// Algúns números (sobre todo os escaneados en branco e negro puro, TIFF de 1 bit) teñen en Galiciana
// unha miniatura de ~140 px de ancho, que a tarxeta estira ata deixala queimada e pixelada. Para esas,
// baixa unha vez o escaneo enteiro, redúceo con sips (os pretos e brancos mestúranse en grises),
// pásao a WebP con Chromium (o AVIF de sips non o abre Chrome) e gárdao en public/hoxe/mini/<imageId>.webp;
// no JSON do mes a portada leva "mini": 1. Os anchos xa medidos quedan nunha caché en tmpdir.
// Pódese parar e volver lanzar: salta o que xa estea. Devagar: Galiciana é de todos.
// Uso (desde pwa/): node scripts/hoxe-miniaturas.mjs [--medir]
import {chromium} from '../../probas/node_modules/playwright/index.mjs';
import {readdir, readFile, writeFile, mkdir, stat, rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const run = promisify(execFile), measureOnly = process.argv.includes('--medir');
const BASE = 'https://biblioteca.galiciana.gal/es';
const headers = {'User-Agent': 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/142 Mobile Safari/537.36', Referer: BASE + '/'};
const SMALL = 300, WIDTH = 420, QUALITY = 0.5; // px de ancho por debaixo dos que se refai; ancho e calidade WebP
const dir = new URL('../public/hoxe/', import.meta.url), miniDir = new URL('mini/', dir);
await mkdir(miniDir, {recursive: true});
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(url) {
  for (let tries = 1; tries <= 3; tries++) {
    try { const r = await fetch(url, {headers}); if (r.ok && !/text\/html/.test(r.headers.get('content-type') || '')) return Buffer.from(await r.arrayBuffer()); } catch {}
    await wait(3000 * tries);
  }
  throw Error('non responde: ' + url);
}
/** Ancho dun JPEG, lendo o seu marcador SOF. */
function jpegWidth(b) {
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xFF) return 0;
    const marker = b[i + 1], length = b.readUInt16BE(i + 2);
    if (marker >= 0xC0 && marker <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(marker)) return b.readUInt16BE(i + 7);
    i += 2 + length;
  }
  return 0;
}
const exists = url => stat(url).then(() => true, () => false);
const months = (await readdir(dir)).filter(n => /^\d{4}-\d{2}\.json$/.test(n)).sort();
const cacheFile = join(tmpdir(), 'gdp-hoxe-anchos.json');
const widths = new Map(Object.entries(JSON.parse(await readFile(cacheFile, 'utf8').catch(() => '{}')))), made = new Set();
const browser = await chromium.launch(), page = await browser.newPage();
const webp = async png => Buffer.from((await page.evaluate(async ([data, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + data; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q); }, [png.toString('base64'), QUALITY])).split(',')[1], 'base64');
for (const name of months) {
  const data = JSON.parse(await readFile(new URL(name, dir), 'utf8'));
  let changed = false;
  for (const [day, issues] of Object.entries(data)) for (const issue of issues) {
    const id = issue.imageId; if (!id || !/^\d+$/.test(id)) continue;
    const file = new URL(id + '.webp', miniDir);
    await rm(new URL(id + '.avif', miniDir), {force: true});
    if (await exists(file)) { if (!issue.mini) { issue.mini = 1; changed = true; } continue; }
    if (!widths.has(id)) { widths.set(id, jpegWidth(await get(`${BASE}/media/object-miniature.do?id=${id}`))); await writeFile(cacheFile, JSON.stringify(Object.fromEntries(widths))); await wait(300); }
    const width = widths.get(id);
    if (measureOnly || !width || width >= SMALL) continue;
    const scan = join(tmpdir(), 'gdp-portada-' + id), png = scan + '.png';
    try {
      await writeFile(scan, await get(`${BASE}/catalogo_imagenes/imagen_id.do?idImagen=${id}`));
      await run('sips', ['-s', 'format', 'png', '--resampleWidth', String(WIDTH), scan, '--out', png]);
      await writeFile(file, await webp(await readFile(png)));
      issue.mini = 1; changed = true; made.add(id);
      console.log(day, issue.paper, issue.year, `${width} px → ${WIDTH} px, ${Math.round((await stat(file)).size / 1024)} KB`);
    } catch (error) { console.log(day, issue.paper, issue.year, 'erro', String(error).slice(0, 120)); }
    finally { await rm(scan, {force: true}); await rm(png, {force: true}); }
    await wait(600);
  }
  if (changed) await writeFile(new URL(name, dir), JSON.stringify(data));
}
await browser.close();
const all = [...widths.values()], buckets = {};
for (const w of all) { const k = w ? Math.floor(w / 50) * 50 : 0; buckets[k] = (buckets[k] || 0) + 1; }
console.log('miniaturas medidas:', all.length, 'por ancho:', JSON.stringify(buckets), 'feitas agora:', made.size);
