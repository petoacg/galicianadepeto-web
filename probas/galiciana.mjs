import {vixiar} from './telefono.mjs';
// Galiciana y el script de Google, simulados con textos inventados: las pruebas no llaman a nadie.
export const obra = {path: '900001', title: 'Boletín de proba', pages: 6};
const b64 = text => Buffer.from(text).toString('base64');
const unit = (page, snippet) => `<div class="unidad_textual"><a href="grupo.do?path=${obra.path}&posicion=${page}&idImagen=${7000 + page}" data-analytics-recordtitle="${obra.title}">Páxina ${page}</a><ul class="texto_ocurrencias"><li>${snippet}</li></ul></div>`;
// Como Galiciana desde nov. 2026: las páginas sin número impreso dicen «Página -» y el enlace sólo lleva la imagen.
const sinNumero = (page, snippet) => `<li class="unidad_textual"><a href="../catalogo_imagenes/grupo.do?path=${obra.path}&amp;idImagen=${7000 + page}&amp;texto_busqueda=x" data-analytics-recordtitle="${obra.title}">Página -</a><ul class="texto_ocurrencias"><li>${snippet}</li></ul></li>`;
// Una busca sin resultados (14 dic, auditoría UX R2): cualquier consulta que contenga «sen resultados», también las variantes de OCR que la app pregunta después.
export const consultaBaleira = 'nada sen resultados';
const baleira = '<html><body><div class="navegacion_resultados">0 al 0 de 0</div><div class="nav_registros"></div></body></html>';
const resultsFor = query => /sen resultados|sen resultad|n[ao]da s/i.test(query) ? baleira : `<html><body><div class="navegacion_resultados">1 al 1 de 1</div><div class="nav_registros"><div class="nav_registro"><span class="titulo">${obra.title}</span>${unit(2, 'O mestre canteiro traballou na ponte')}${unit(5, 'Outro mestre canteiro de Muros')}${query === 'canteiro portada' ? sinNumero(3, 'O mestre canteiro da portada') + sinNumero(4, 'Canteiro da portada sen número') : ''}</div></div></body></html>`;
const pages = Array.from({length: obra.pages}, (_, i) => i + 1);
const mets = `<mets xmlns="http://www.loc.gov/METS/" xmlns:xlink="http://www.w3.org/1999/xlink"><dmdSec><title>${obra.title}</title></dmdSec><fileSec><fileGrp>${pages.map(n => `<file ID="F${n}"><FLocat xlink:href="https://biblioteca.galiciana.gal/gl/catalogo_imagenes/imagen_id.cmd?idImagen=${7000 + n}"/></file><file ID="A${n}"><FLocat xlink:href="https://biblioteca.galiciana.gal/es/catalogo_imagenes/descargarAlto.cmd?path=${obra.path}&amp;posicion=${n}"/></file>`).join('')}</fileGrp></fileSec><structMap>${pages.map(n => `<div ORDER="${n}"><fptr FILEID="F${n}"/><fptr FILEID="A${n}"/></div>`).join('')}</structMap></mets>`;
const metsPdf = `<mets xmlns="http://www.loc.gov/METS/" xmlns:xlink="http://www.w3.org/1999/xlink"><fileSec><fileGrp><file ID="FID0" MIMETYPE="application/pdf"><FLocat xlink:href="https://biblioteca.galiciana.gal/gl/catalogo_imagenes/imagen_id.do?idImagen=8001"/></file></fileGrp></fileSec><structMap><div LABEL="Fichero PDF"><div ORDER="1"><fptr FILEID="FID0"/></div></div></structMap></mets>`;
const metsSenTexto = mets.replaceAll('descargarAlto', 'outro');
export const obraPdf = '900002', obraSenTexto = '900003';
const copia = (path, kind, id) => `<a id="${id}${path}" href="../catalogo_imagenes/grupo.do?path=${path}" data-analytics-grouptitle="${kind}"><i class="media-application__${kind === 'Versión PDF' ? 'pdf' : 'mets'}"></i></a>`;
/** A ficha de Galiciana, co PDF enlazado antes ca copia con páxinas, como a de verdade. */
export const ficha = only => `<html><body><div class="ficha">${copia(obraPdf, 'Versión PDF', 'fav')}${only ? copia(only, 'Versión PDF', 'gr') : copia(obra.path, 'Copia dixital', 'gr') + copia(obraPdf, 'Versión PDF', 'gr')}<p class="ficha_valor"><span class="etiqueta">Título: </span><span class="valor"><span class="field_value"><bdi>${obra.title}</bdi></span></span></p><p class="ficha_valor"><span class="etiqueta">Materia: </span><span class="valor"><span class="field_value"><bdi>Canteiros</bdi></span><span class="field_value"><bdi>Pontes</bdi></span></span></p></div></body></html>`;
const alto = `<alto><Layout><Page WIDTH="1000" HEIGHT="1400"><String CONTENT="mestre" HPOS="200" VPOS="300" WIDTH="120" HEIGHT="30"/><String CONTENT="canteiro" HPOS="330" VPOS="300" WIDTH="150" HEIGHT="30"/></Page></Layout></alto>`;
// A page as the gateway returns it: a small real JPEG (the crop of «Recomendacións» reads it).
export const paxinaJpeg = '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';
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400"><rect width="1000" height="1400" fill="#eee"/></svg>';

/** Responde a todo lo que no sea la propia web. `log` recoge lo que se pidió; `slow(query)`, cuánto tarda cada búsqueda. */
export async function simulate(context, log, slow = () => 0, options = {}) {
  await vixiar(context); // para que `atras(page)` poida facer de teléfono
  // WebKit tamén ofrece blob: ao interceptor; non é unha petición externa.
  await context.route(url => /^https?:$/.test(url.protocol) && url.hostname !== '127.0.0.1', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.hostname === 'script.google.com' || url.hostname.endsWith('.run.app')) {
      const cors = {'access-control-allow-origin': '*'};
      if (request.method() === 'GET') {
        if (url.pathname === '/health' || url.pathname === '/api/health') {
          return route.fulfill({json: {ok: true, service: 'gdpeto-api', apiVersion: 1}, headers: cors});
        }
        if (url.pathname === '/media' && /imagen_id/.test(url.searchParams.get('url') || '')) {
          return route.fulfill({contentType: 'image/jpeg', body: Buffer.from(paxinaJpeg, 'base64'), headers: cors});
        }
        if (url.pathname === '/image') {
          return route.fulfill({contentType: 'image/jpeg', body: Buffer.from(paxinaJpeg, 'base64'), headers: cors});
        }
        if (url.pathname === '/pdf' && url.searchParams.get('id') === '8001' && options.pdf) {
          return route.fulfill({contentType: 'application/pdf', body: Buffer.from(options.pdf, 'base64'), headers: cors});
        }
        return route.fulfill({status: 404, json: {ok: false, error: 'Non atopado.'}, headers: cors});
      }
      const {name, args} = JSON.parse(request.postData());
      // What the gateway answers to one call; «lote» (several quick reads in one request) answers each the same way.
      let logged = false;
      const reply = async (name, args) => {
        // The warm-up when the search field gets focus (api.ts warmUp): answered like the gateway, not logged.
        if (name === 'calentar') return {ok: false, error: 'Operación no admitida.'};
        // «Tal día como hoxe» on Inicio asks for the year lists of the dailies: an empty year, not logged, unless a test gives one.
        if (name === 'catalogoReferencia' && /numeros_por_mes/.test(args[0])) return {ok: true, value: options.ano?.(args[0]) ?? '<html><body><p>Sen números</p></body></html>'};
        if (name === 'catalogoReferencia' && /listar_cabeceras/.test(args[0]) && options.indice) { log.push('indice:' + args[0]); return {ok: true, value: options.indice(args[0])}; }
        // «Recomendacións da casa»: what the test publishes, or nothing; publishing needs the test key.
        if (name === 'leerRecomendaciones') { if (options.recosDelay) await new Promise(resolve => setTimeout(resolve, options.recosDelay)); return options.recosError ? {ok: false, error: options.recosError} : {ok: true, value: options.recos ?? {items: [], publicado: 0}}; }
        if (name === 'publicarRecomendaciones') { log.push('publicar:' + args[0]); const ok = args[0] === 'clave-de-proba'; if (ok) options.recos = {items: args[1], publicado: 2};
          return ok ? {ok: true, value: {publicado: 2}} : {ok: false, error: 'Clave de admin incorrecta.'}; }
        if (name === 'imagenReferencia' && /imagen_id/.test(args[0])) return {ok: true, value: {mime: 'image/jpeg', base64: paxinaJpeg}};
        if (name === 'pdfReferencia' && args[0] === '8001' && options.pdf) return {ok: true, value: {base64: options.pdf}};
        log.push(name + (name === 'recursoReferencia' ? ':' + args[0] + ':' + args[2] : name === 'buscarReferencia' ? ':' + args[0].query : ''));
        logged = true;
        if (name === 'buscarReferencia') { await new Promise(done => setTimeout(done, slow(args[0].query))); log.push('resposta:' + args[0].query); }
        if (name === 'recursoReferencia' && args[0] === 'mets' && options.waitMets) await options.waitMets();
        const value = name === 'buscarReferencia' ? {estado: 200, html: options.resultados?.(args[0]) ?? resultsFor(args[0].query), cursor: null}
          : name === 'recursoReferencia' ? (options.fallos?.(args) ? undefined : args[0] === 'mets' ? {mets: b64(args[1] === obraPdf ? metsPdf : args[1] === obraSenTexto ? metsSenTexto : mets)} : args[0] === 'alto' ? {alto: b64(alto)} : args[0] === 'ocr' ? {ocr: b64('O mestre canteiro')} : undefined) : name === 'catalogoReferencia' && options.ficha ? options.ficha : undefined;
        return value ? {ok: true, value} : {ok: false, error: 'simulado'};
      };
      const json = name === 'lote' ? {ok: true, value: await Promise.all(args[0].map(call => reply(call.name, call.args)))} : await reply(name, args);
      return route.fulfill({json, headers: cors}).catch(() => { if (logged) log.push('cancelada'); });
    }
    if (url.pathname.endsWith('imagen_id.do') && url.searchParams.get('idImagen') !== '8001') {
      log.push('imaxe:' + url.searchParams.get('idImagen'));
      return route.fulfill({contentType: 'image/svg+xml', body: svg});
    }
    return route.abort();
  });
}
