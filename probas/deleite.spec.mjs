// (14 dec): small touches that come from the product itself.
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

test('«Tal día como hoxe» presenta os tres aniversarios coa mesma xerarquía', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url);
  const labels = page.locator('.on-this-day-card:not(.on-this-day-placeholder) .on-this-day-year span');
  await expect(labels).toHaveCount(3);
  const styles = await labels.evaluateAll(els => els.map(e=>({color:getComputedStyle(e).color,weight:getComputedStyle(e).fontWeight,below:e.getBoundingClientRect().top>=e.previousElementSibling.getBoundingClientRect().bottom-1})));
  expect(new Set(styles.map(s=>s.color)).size).toBe(1);
  expect(styles.every(s=>s.weight==='600'&&s.below)).toBe(true);
});

test('as efemérides elixen outros diarios que saíron na data e conservan a selección', async ({page, context}) => {
  await simulate(context, []);
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00Z'));
  await page.goto(site.url);
  const cards = page.locator('.on-this-day-card:not(.on-this-day-placeholder)');
  await expect(cards).toHaveCount(3);
  await expect.poll(async()=>page.evaluate(()=>localStorage.getItem('gdpeto-hoxe-variedade-2026-12-17')),{timeout:15000}).not.toBeNull();
  const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem('gdpeto-hoxe-variedade-2026-12-17')));
  expect(saved.items).toHaveLength(3);
  expect(saved.items.every(i=>i.day.slice(5)==='12-17'&&i.exact&&i.imageId)).toBe(true);
  expect(new Set(saved.items.map(i=>i.paper)).size).toBeGreaterThan(1);
  const names = await cards.allTextContents();
  await page.reload();
  await expect.poll(()=>cards.allTextContents()).toEqual(names);
});
