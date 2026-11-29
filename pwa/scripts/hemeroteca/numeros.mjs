// A mesma lectura dunha lista de números que a pasarela da app (transport.js, issuesOf): manter iguais.
export const issuesSrc = (doc, url) => {
  const fold = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const issues = new Map();
  const kind = link => (link.getAttribute('data-analytics-grouptitle') || link.textContent).trim();
  const isIssue = link => /^(copia di[xg]ital|.*edici[oó]n)/i.test(kind(link)) && !/pdf/i.test(kind(link)) && !link.querySelector('[class*=__pdf]');
  for (const link of doc.querySelectorAll('a[href*="grupo.do"][href*="path="]')) {
    if (!isIssue(link)) continue;
    const path = new URL(link.getAttribute('href'), url).searchParams.get('path');
    const edition = /edici[oó]n/i.test(kind(link)) ? kind(link) : '';
    const record = (link.getAttribute('data-analytics-recordtitle') || '').replace(/\s+/g, ' ').trim();
    let context = record.includes(': ') ? record.slice(record.indexOf(': ') + 2) : '';
    const fromRecord = !!context;
    for (let node = link.parentElement, depth = 0; !fromRecord && node && depth < 7; node = node.parentElement, depth++) {
      if ([...node.querySelectorAll('a[href*="grupo.do"]')].filter(isIssue).length > 1) break;
      const value = node.textContent.trim().replace(/\s+/g, ' ');
      if (value.length > context.length) context = value;
    }
    const number = context.match(/\b(?:n[uú]mero|n[uú]m\.)\s*(?:s\.n\.|\d+[A-Za-z0-9./-]*)/i)?.[0];
    const months = ['xaneiro enero jan','febreiro febrero feb','marzo mar','abril abr','maio mayo may','xuno junio jun','xullo julio jul','agosto ago','setembro septiembre setiembre sep','outubro octubre oct','novembro noviembre nov','decembro diciembre dic'];
    const normalized = fold(context);
    const month = months.findIndex(names => names.split(' ').some(name => new RegExp('\\b'+name+'\\b').test(normalized))) + 1;
    const numeric = context.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
    const written = normalized.match(/\b(\d{4})\s+([a-z]+)\s+(\d{1,2})\b/);
    const reversed = normalized.match(/\b(\d{1,2})\s+(?:de\s+)?([a-z]+)\s+(?:de\s+)?(\d{4})\b/);
    const named = written || reversed;
    const namedMonth = named ? months.findIndex(names => names.split(' ').includes(named[2])) + 1 : 0;
    const date = numeric ? [numeric[3],numeric[2],numeric[1]] : namedMonth ? [written ? written[1] : reversed[3],namedMonth,written ? written[3] : reversed[1]] : null;
    const year = context.match(/\b(1[6-9]\d\d|20[0-2]\d)\b/)?.[1];
    // Galiciana garda cada número baixo o seu mes («<summary>Enero (1)</summary>»), aínda que non leve data.
    const section = fold(link.closest('details.publication-issues')?.querySelector('.publication-issues__month')?.textContent || '').trim();
    const sectionMonth = section ? months.findIndex(names => names.split(' ').includes(section)) + 1 : 0;
    if (path) issues.set(path,{path,number:number||'',edition,day:date ? [date[0],date[1],date[2]].map((v,i)=>String(v).padStart(i?2:4,'0')).join('-') : null,month:date?Number(date[1]):sectionMonth||month||null,context:context.slice(0,120)});
  }
  // O ano que se mostra non leva ligazón, só «<strong>Año 1910</strong>».
  const years=[...new Set([...Array.from(doc.querySelectorAll('a[href*="anyo="]'), a => new URL(a.getAttribute('href'), url).searchParams.get('anyo')),...Array.from(doc.querySelectorAll('.caja_serie_anio strong'), b => b.textContent.match(/\b\d{4}\b/)?.[0])].filter(y => /^\d{4}$/.test(y || '')))].sort();
  return {issues:[...issues.values()],years};
};
