// Retoque das portadas propias de «Tal día» (hoxe-miniaturas.mjs), feito en Chromium sobre un lenzo:
// - corta o marco escuro do microfilme: en cada lado, ata a última liña de marco dentro do 4 % de fóra,
//   e un 0,8 % máis. Liña de marco = ten un tramo escuro seguido de polo menos o 30 % do seu longo;
//   o texto e as cabeceiras dan tramos curtos, así que nunca se cortan;
// - nos escaneos de branco e negro puro (o papel sae a 255), leva o branco ao gris do papel das portadas
//   que Galiciana xa ten en grises (~228), para que as tarxetas casen e non deslumbren no tema escuro.
// Devolve o WebP. Úsano hoxe-miniaturas.mjs e, para as xa feitas, este ficheiro con --todas.
export const PAPER = 228, QUALITY = 0.55;
export async function retouch(page, image, mime) {
  const url = await page.evaluate(async ([data, mime, paper, quality]) => {
    const i = new Image(); i.src = `data:${mime};base64,` + data; await i.decode();
    const w = i.naturalWidth, h = i.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); const {data: px} = x.getImageData(0, 0, w, h);
    const run = (count, at) => { let best = 0, now = 0; for (let k = 0; k < count; k++) { if (px[at(k)] < 150) { now++; if (now > best) best = now; } else now = 0; } return best / count; };
    const col = xx => run(h, y => (y * w + xx) * 4), row = yy => run(w, xx => (yy * w + xx) * 4);
    const edge = (n, line, from) => { let cut = 0; for (let k = 0; k < Math.ceil(n * .04); k++) if (line(from(k)) >= .3) cut = k + 1; return cut; };
    const mx = Math.round(w * .008), my = Math.round(h * .008);
    const left = edge(w, col, k => k) + mx, right = edge(w, col, k => w - 1 - k) + mx, top = edge(h, row, k => k) + my, bottom = edge(h, row, k => h - 1 - k) + my;
    const cw = w - left - right, ch = h - top - bottom;
    const lum = []; for (let k = 0; k < px.length; k += 16) lum.push(px[k]); lum.sort((a, b) => a - b);
    const bitonal = lum[Math.floor(lum.length * .9)] >= 250;
    const out = document.createElement('canvas'); out.width = cw; out.height = ch; const o = out.getContext('2d');
    o.drawImage(c, left, top, cw, ch, 0, 0, cw, ch);
    if (bitonal) { o.globalCompositeOperation = 'multiply'; o.fillStyle = `rgb(${paper},${paper},${paper})`; o.fillRect(0, 0, cw, ch); }
    return out.toDataURL('image/webp', quality);
  }, [image.toString('base64'), mime, PAPER, QUALITY]);
  return Buffer.from(url.split(',')[1], 'base64');
}
if (process.argv.includes('--todas')) {
  const {chromium} = await import('../../probas/node_modules/playwright/index.mjs');
  const {readdir, readFile, writeFile} = await import('node:fs/promises');
  const dir = new URL('../public/hoxe/mini/', import.meta.url), only = process.argv.find(a => /^\d+$/.test(a));
  const browser = await chromium.launch(), page = await browser.newPage();
  for (const name of (await readdir(dir)).filter(n => /^\d+\.webp$/.test(n) && (!only || n === only + '.webp'))) {
    const out = process.argv.includes('--proba') ? new URL('file://' + process.env.PROBA + name) : new URL(name, dir);
    await writeFile(out, await retouch(page, await readFile(new URL(name, dir)), 'image/webp'));
  }
  await browser.close();
}
