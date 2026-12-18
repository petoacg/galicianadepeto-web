import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => {site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url)));});
test.afterAll(async () => {await site?.close();});
test.beforeEach(async ({context}) => {await simulate(context, []);});

test('a cronoloxía volve ao ano escollido desde o seu día', async ({page}) => {
  await page.goto(site.url + '#screen=explore');
  await page.getByRole('button', {name:'Explorar por ano'}).click();
  const strip = page.getByRole('slider');
  const first = Number(await strip.getAttribute('aria-valuenow'));
  await strip.press('PageDown');
  await expect(strip).toHaveAttribute('aria-valuenow', String(first - 10));
  await page.locator('.timeline-go').click();
  await expect(page).toHaveURL(/screen=day/);
  await page.goBack();
  await expect(strip).toHaveAttribute('aria-valuenow', String(first - 10));
});

test('os temas adicionais conservan a selección e o foco ao pechar a lista', async ({page}) => {
  await page.goto(site.url);
  await page.getByRole('button',{name:'Buscar con filtros'}).click();
  await page.getByRole('button',{name:'Tema orientativo'}).click();
  const anuncios=page.locator('.search-theme-chips').getByRole('button',{name:'Anuncios'});
  await anuncios.click();
  await page.getByRole('button',{name:'Tema: Anuncios'}).click();
  await expect(anuncios).toBeHidden();
  await page.getByRole('button',{name:'Tema: Anuncios'}).click();
  await expect(anuncios).toBeVisible();
  await expect(anuncios).toHaveAttribute('aria-pressed','true');
  await anuncios.click();
  await expect(anuncios).toHaveAttribute('aria-pressed','false');
  await expect(anuncios).toBeFocused();
});

test('Gardados deixa ler a cita e a busca de orixe desde Detalles', async ({page}) => {
  await page.goto(site.url+'#screen=search&preset='+encodeURIComponent(JSON.stringify({query:'mestre canteiro',fullText:true})));
  await page.locator('.thumb-button').first().click();
  await page.getByRole('button',{name:/Gardar páxina/}).first().click();
  await page.goto(site.url+'#screen=saved&folder=Archivador%20general');
  const details=page.getByRole('button',{name:'Detalles'});
  await expect(details).toBeVisible();
  await expect(page.locator('.archive-found-with')).toHaveCount(0);
  await details.click();
  await expect(page.locator('.archive-found-with')).toContainText('mestre canteiro');
});

test('unha cita longa conserva o último carácter e o borrador ao recargar', async ({page}) => {
  await page.goto(site.url + '#screen=viewer&path=900001&page=3&imageId=7003&title=Boletin');
  const open = async () => {
    await page.getByRole('button', {name:'Accións desta páxina'}).click();
    await page.getByRole('button', {name:'Nota de referencia'}).click();
  };
  await open();
  const field = page.locator('#reference-note');
  const text = 'a'.repeat(3999) + 'ÉX';
  await field.fill(text);
  await expect(field).toHaveValue(text);
  await expect(field).toHaveAccessibleDescription(/1 carácter/);
  const buttons = page.getByRole('button', {name:'Gardar', exact:true});
  await expect(buttons).toHaveCount(2);
  for(const button of await buttons.all())await expect(button).toBeDisabled();
  await page.reload();
  await open();
  await expect(field).toHaveValue(text);
  await field.fill(text.slice(1));
  await buttons.first().click();
  await open();
  await expect(field).toHaveValue(text.slice(1));
});

test('erro de período e confirmación na busca avanzada', async ({page}) => {
  await page.goto(site.url);
  await page.getByRole('button',{name:'Buscar con filtros'}).click();
  await page.getByRole('button',{name:'Período de publicación'}).click();
  const from = page.getByRole('textbox',{name:'Ano desde'});
  const to = page.getByRole('textbox',{name:'Ano ata'});
  await from.fill('1920');
  await to.fill('1910');
  await expect(to).toHaveAttribute('aria-invalid','true');
  await expect(to).toHaveAccessibleDescription(/ano final/i);
  await expect(page.locator('.search-form-footer')).toHaveCSS('position','static');
  await page.getByRole('button',{name:'Ocultar período'}).click();
  await expect(page.locator('#year-range-error')).toBeVisible();
  await page.getByRole('button',{name:'Corrixir período'}).click();
  await expect(to).toBeFocused();
  await to.fill('1920');
  await page.getByRole('button',{name:'Gardar busca'}).press('Enter');
  await expect(page.getByRole('button',{name:'Busca gardada'})).toBeFocused();
  await expect(page.getByRole('button',{name:'Ver en Historial'})).toBeVisible();
  await to.fill('1930');
  await expect(page.getByRole('button',{name:'Gardar busca'})).toBeVisible();
});

test('as diferenzas de dúas notas identifican o PDF e a páxina ao combinar ou substituír', async ({page}) => {
  await page.goto(site.url+'#screen=backup');
  async function seed(note){
    await page.evaluate(note=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('galiciana-de-peto',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('state');
      open.onsuccess=()=>{
        const db=open.result, tx=db.transaction('state','readwrite');
        const json=value=>({type:'STRING',values:[JSON.stringify(value)]});
        tx.objectStore('state').put({
          fav_json:json([{path:'900002',pos:1,pdfPage:2,title:'Boletín de proba',note}]),
          notes_json:json({'900002|1|pdf:2':note})
        },'preferences');
        tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error);
      };
      open.onerror=()=>reject(open.error);
    }),note);
    await page.reload();
  }
  await seed('Texto da copia');
  const [zip]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Gardar o ZIP'}).click()]);
  await seed('Texto actual');
  await page.locator('input[type=file]').setInputFiles(await zip.path());
  await expect(page.locator('.backup-counts')).toContainText('1 páxina gardada');
  await expect(page.locator('.backup-counts')).toContainText('1 Nota de referencia');
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:/Revisar 1 diferenza/}).click();
  const compare=page.locator('.backup-comparison');
  await expect(compare.getByRole('heading')).toHaveText('Boletín de proba · Páxina 2 do PDF');
  await expect(compare).toContainText('Texto actual');
  await expect(compare).toContainText('Texto da copia');
  await expect(page.getByRole('radio')).toHaveCount(0);
  await page.getByRole('checkbox').uncheck();
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.getByRole('button',{name:'Combinar cos meus datos'}).click();
  await expect(page.locator('.backup-kept')).toContainText('Páxina 2 do PDF');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copiedVersion=text}},configurable:true}));
  await page.getByRole('button',{name:'Copiar versión conservada'}).click();
  await expect(page.getByRole('button',{name:'Versión copiada'})).toBeVisible();
  expect(await page.evaluate(()=>window.copiedVersion)).toBe('Texto da copia');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('denegado'))},configurable:true}));
  await page.getByRole('button',{name:'Versión copiada'}).click();
  await expect(page.getByRole('textbox',{name:'Copia o texto seleccionado'})).toHaveValue('Texto da copia');
});

test('un período baleiro ofrece editar as datas enviadas',async ({page,context})=>{
  await simulate(context,[],()=>0,{resultados:()=>'<html><body><div class="navegacion_resultados">0 al 0 de 0</div><div class="nav_registros"></div></body></html>'});
  const preset={query:'',advanced:true,fullText:true,yearFrom:'1920',author:'Rosalía'};
  await page.goto(site.url+'#screen=search&preset='+encodeURIComponent(JSON.stringify(preset)));
  const empty=page.locator('.result-empty');
  await expect(empty).toContainText('1920');
  await expect(empty).toContainText('Rosalía');
  await expect(empty).not.toContainText('grafía');
  await empty.getByRole('button',{name:'Ampliar o período'}).click();
  await expect(page.getByRole('textbox',{name:'Ano desde'})).toHaveValue('1920');
  await expect(page.getByRole('textbox',{name:'Autor'})).toHaveValue('Rosalía');
});

test('ampliar unha consulta de dúas palabras desde Opcións',async ({page})=>{
  await page.goto(site.url+'#screen=search&preset='+encodeURIComponent(JSON.stringify({query:'mestre canteiro',fullText:true})));
  const options=page.getByRole('button',{name:'Opcións'});
  await options.click();
  await expect(options).toHaveAttribute('aria-expanded','true');
  await expect(page.getByRole('button',{name:'Buscar tamén páxinas sen todas as palabras'})).toBeVisible();
});

test('o período distingue buscas gardadas co mesmo título longo', async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await page.goto(site.url);
  const button = name => page.getByRole('button',{name,exact:true});
  await button('Buscar con filtros').click();
  await page.locator('form input').first().fill('Pontevedra');
  await button('Publicación, autor e lugar').click();
  await page.locator('.search-form-fields input').first().fill('Boletín Oficial de la Provincia de Pontevedra');
  await button('Período de publicación').click();
  await page.getByRole('textbox',{name:'Ano desde'}).fill('1900');
  for (const end of ['1909','1929']) {
    await page.getByRole('textbox',{name:'Ano ata'}).fill(end);
    await button('Gardar busca').click();
    await expect(button('Ver en Historial')).toBeVisible();
  }
  await button('Ver en Historial').click();
  const summaries = page.locator('.history-kept small');
  await expect(summaries).toHaveCount(2);
  for (const end of ['1909','1929']) {
    const row = summaries.filter({hasText:'1900–'+end});
    await expect(row).toHaveText(new RegExp('^1900–'+end));
  }
});

test('o resumo de filtros non tapa o foco ao avanzar e retroceder', async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await page.goto(site.url);
  await page.addStyleTag({content:'html{font-size:115%!important}'});
  const button = name => page.getByRole('button',{name,exact:true});
  await button('Buscar con filtros').click();
  await button('Publicación, autor e lugar').click();
  await page.locator('.search-form-fields input').first().fill('Boletín Oficial de la Provincia de Pontevedra');
  await button('Ocultar publicación, autor e lugar').click();
  await button('Publicación, autor e lugar').focus();
  for (const [key, name] of [['Tab','Período de publicación'],['Tab','Tema orientativo'],['Shift+Tab','Período de publicación']]) {
    await page.keyboard.press(key);
    const control = button(name);
    await expect(control).toBeFocused();
    await expect.poll(() => control.evaluate(el => {
      const r = el.getBoundingClientRect();
      return [r.top+2,r.bottom-2].every(y => el.contains(document.elementFromPoint(r.left+r.width/2,y)));
    })).toBe(true);
  }
});

test('as buscas só por período amosan os anos unha soa vez', async ({page}) => {
  await page.goto(site.url);
  const button = name => page.getByRole('button',{name,exact:true});
  await button('Buscar con filtros').click();
  await button('Período de publicación').click();
  await page.getByRole('textbox',{name:'Ano desde'}).fill('1975');
  await page.getByRole('textbox',{name:'Ano ata'}).fill('1980');
  await button('Gardar busca').click();
  await button('Ver en Historial').click();
  await expect(page.locator('.history-kept strong')).toHaveText('Busca de 1975 a 1980');
  await expect(page.locator('.history-kept small')).toHaveText('Texto completo');
});
