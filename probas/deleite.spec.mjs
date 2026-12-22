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
  await page.route(url => url.hostname === 'script.google.com' || url.hostname.endsWith('.run.app'), route => route.abort('internetdisconnected'));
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

test('Inicio e visor abren as mesmas portadas e só ofrecen o enlace cando hai varias',async({page,context})=>{
  await simulate(context,[]);
  await page.clock.setFixedTime(new Date('2026-12-18T12:00:00Z'));
  await page.addInitScript(()=>{
    const issue={path:'900001',day:'1966-12-18',exact:true,paper:'Xornal',imageId:'7001',year:1966,years:60,covers:2,publicationId:'1',label:'18/12/1966'};
    localStorage.setItem('gdpeto-hoxe-variedade-2026-12-18',JSON.stringify({date:'2026-12-18',items:[issue,{...issue,year:1946,day:'1946-12-18',years:80,path:'902',covers:1}]}));
  });
  await page.route('**/dias/publicacions.json',r=>r.fulfill({json:[['1','Xornal',4],['2','Outro',4]]}));
  await page.route('**/dias/1966.json',r=>r.fulfill({json:{'12-18':[[0,'900001','1'],[1,'903','2']]}}));
  await page.goto(site.url);
  const links=page.locator('.today-covers');
  await expect(links).toHaveCount(1);
  await links.click();
  await expect(page.locator('.day-page-issue')).toHaveCount(2);
  await page.goBack();
  await page.locator('button.on-this-day-card').first().click();
  await expect(page.locator('.viewer-covers')).toContainText('2 portadas');
  // 44 px para o dedo co debuxo igual, sen quitarlle sitio ao título de enriba.
  await expect.poll(() => page.locator('.viewer-covers').evaluate(b => {
    const r = b.getBoundingClientRect(), x = r.left + 20, own = y => document.elementFromPoint(x, y) === b;
    const title = document.querySelector('.source-title').getBoundingClientRect();
    return {alto: Math.round(r.height), arriba: own(r.top - 3), abaixo: own(r.bottom + 3), titulo: document.elementFromPoint(x, title.top + title.height / 2)?.closest('.source-title') !== null};
  })).toEqual({alto: 36, arriba: true, abaixo: true, titulo: true});
  await page.locator('.viewer-covers').click();
  await expect(page.locator('.day-page-issue')).toHaveCount(2);
  await page.goBack();
  await expect(page.locator('.viewer-covers')).toBeVisible();
});
