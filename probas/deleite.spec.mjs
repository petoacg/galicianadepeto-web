// Delight (14 dec, /impeccable delight): three small touches that come from the product itself.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';
const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('sen conexión, o erro leva a Gardados', async ({page, context}) => {
  await simulate(context, []);
  await page.route(url => url.hostname === 'script.google.com', route => route.abort('internetdisconnected'));
  await page.goto(site.url + resultados);
  const alert = page.getByRole('alert').filter({hasText: 'Non hai conexión'}).first();
  await expect(alert).toBeVisible();
  await alert.getByRole('button', {name: 'Abrir Gardados'}).click();
  await expect(page.getByRole('heading', {level: 1, name: 'Gardados'})).toBeVisible();
});

test('a liña do tempo vibra unha vez por década só baixo o dedo', async ({browser}) => {
  const ctx = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  await simulate(ctx, []);
  await ctx.addInitScript(() => { window.__pulsos = []; navigator.vibrate = ms => { window.__pulsos.push(ms); return true; }; });
  const page = await ctx.newPage();
  await page.goto(site.url + '#screen=explore');
  const strip = page.getByRole('slider', {name: 'Liña do tempo da Hemeroteca'});
  await strip.scrollIntoViewIfNeeded();
  // Keys move it without a pulse.
  await strip.focus(); await page.keyboard.press('PageUp'); await page.keyboard.press('PageUp');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.__pulsos.length)).toBe(0);
  // A finger dragging across about three decades: three pulses, each of 20 ms.
  await strip.evaluate(async el => {
    el.dispatchEvent(new TouchEvent('touchstart', {bubbles: true}));
    const step = parseFloat(getComputedStyle(el.querySelector('.timeline-year')).width) + parseFloat(getComputedStyle(el).columnGap || '0') || 10;
    for (let i = 0; i < 31; i++) { el.scrollLeft -= el.scrollWidth / ((2021 - 1800) + 1) ; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
    el.dispatchEvent(new TouchEvent('touchend', {bubbles: true}));
  });
  const pulsos = await page.evaluate(() => window.__pulsos);
  expect(pulsos.length).toBeGreaterThanOrEqual(3); expect(pulsos.length).toBeLessThanOrEqual(4);
  expect(pulsos.every(ms => ms === 20)).toBe(true);
  await ctx.close();
});

test('con «reducir movimiento», a liña do tempo tamén vibra (Pedro, 14 dec)', async ({browser}) => {
  const ctx = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'});
  await simulate(ctx, []);
  await ctx.addInitScript(() => { window.__pulsos = []; navigator.vibrate = ms => { window.__pulsos.push(ms); return true; }; });
  const page = await ctx.newPage();
  await page.goto(site.url + '#screen=explore');
  const strip = page.getByRole('slider', {name: 'Liña do tempo da Hemeroteca'});
  await strip.scrollIntoViewIfNeeded();
  await strip.evaluate(async el => {
    el.dispatchEvent(new TouchEvent('touchstart', {bubbles: true}));
    for (let i = 0; i < 31; i++) { el.scrollLeft -= el.scrollWidth / 222; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
  });
  expect(await page.evaluate(() => window.__pulsos.length)).toBeGreaterThanOrEqual(3);
  await ctx.close();
});

test('«Tal día como hoxe» marca o aniversario redondo, e só ese', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url);
  const cien = page.locator('.on-this-day-card:not(.on-this-day-placeholder) .on-this-day-year span', {hasText: 'hai 100 anos'});
  await expect(cien).toHaveClass(/round/);
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  expect(await cien.evaluate(e => getComputedStyle(e).color)).not.toBe(await page.locator('.on-this-day-card:not(.on-this-day-placeholder) .on-this-day-year span', {hasText: 'hai 60 anos'}).evaluate(e => getComputedStyle(e).color));
  await expect(page.locator('.on-this-day-card:not(.on-this-day-placeholder) .on-this-day-year span', {hasText: 'hai 60 anos'})).not.toHaveClass(/round/);
  expect(primary).not.toBe('');
});
