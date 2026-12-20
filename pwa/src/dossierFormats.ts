import {hitKey} from './keys';
import {original} from './api';
import {tr} from './i18n';
import {pageName} from './works';
import {extractYear} from './dossier';
import type {Hit} from './types';

function validateHit(hit: Hit): void {
  if (!/^\d{1,12}$/.test(String(hit.path)) || !Number.isInteger(hit.position) || hit.position < 1) {
    throw new Error(tr('Referencia non válida para exportar.', 'Referencia no válida para exportar.'));
  }
}
function cleanLine(text?: string): string {
  return (text ?? '').replace(/\s+/g, ' ').trim();
}
function escapeBibTeX(value: string): string {
  return value.replace(/[&%$#_{}]/g, ch => '\\' + ch);
}
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function dossierBibTeX(hits: Hit[], folderMap: Record<string, string[]>): string {
  const entries = hits.map((hit, index) => {
    validateHit(hit);
    const key = `gdp_${hit.path}_p${hit.position}_${index + 1}`;
    const title = cleanLine(hit.title) || `Documento ${hit.path}`;
    const year = extractYear(title) ?? extractYear(hit.parentTitle);
    const folders = folderMap[hitKey(hit)] ?? [];
    const fields: Array<[string, string]> = [
      ['title', title],
      ['howpublished', 'Galiciana · Biblioteca Dixital de Galicia'],
      ['pages', pageName(hit)],
      ['url', original(hit)],
    ];
    if (year) fields.push(['year', String(year)]);
    if (folders.length) fields.push(['keywords', folders.join(', ')]);
    const noteParts: string[] = [];
    if (hit.savedQuery?.trim()) noteParts.push(`Consulta: ${cleanLine(hit.savedQuery)}`);
    if (hit.note?.trim()) noteParts.push(cleanLine(hit.note));
    if (noteParts.length) fields.push(['note', noteParts.join(' — ')]);
    const body = fields.map(([k, v]) => `  ${k} = {${escapeBibTeX(v)}}`).join(',\n');
    return `@misc{${key},\n${body}\n}`;
  });
  return entries.join('\n\n') + (entries.length ? '\n' : '');
}

export function dossierRIS(hits: Hit[], folderMap: Record<string, string[]>): string {
  const records = hits.map(hit => {
    validateHit(hit);
    const title = cleanLine(hit.title) || `Documento ${hit.path}`;
    const year = extractYear(title) ?? extractYear(hit.parentTitle);
    const folders = folderMap[hitKey(hit)] ?? [];
    const lines = [
      'TY  - NEWS',
      `TI  - ${title}`,
      `PB  - Galiciana · Biblioteca Dixital de Galicia`,
      `SP  - ${pageName(hit)}`,
      `UR  - ${original(hit)}`,
    ];
    if (year) lines.push(`PY  - ${year}`);
    for (const folder of folders) lines.push(`KW  - ${cleanLine(folder)}`);
    if (hit.savedQuery?.trim()) lines.push(`N1  - Consulta: ${cleanLine(hit.savedQuery)}`);
    if (hit.note?.trim()) lines.push(`N1  - ${cleanLine(hit.note)}`);
    lines.push('ER  - ');
    return lines.join('\r\n');
  });
  return records.join('\r\n\r\n') + (records.length ? '\r\n' : '');
}

export function dossierCSV(hits: Hit[], folderMap: Record<string, string[]>): string {
  const header = ['Título', 'Páxina', 'Ano', 'Cartafoles', 'Consulta', 'Nota', 'URL'].map(csvCell).join(',');
  const rows = hits.map(hit => {
    validateHit(hit);
    const title = cleanLine(hit.title) || `Documento ${hit.path}`;
    const year = extractYear(title) ?? extractYear(hit.parentTitle);
    const folders = (folderMap[hitKey(hit)] ?? []).join(' | ');
    return [
      title,
      pageName(hit),
      year ? String(year) : '',
      folders,
      cleanLine(hit.savedQuery),
      cleanLine(hit.note),
      original(hit),
    ]
      .map(csvCell)
      .join(',');
  });
  return '\uFEFF' + [header, ...rows].join('\r\n') + '\r\n';
}

export function dossierPrintHtml(hits: Hit[], folderMap: Record<string, string[]>): string {
  const items = hits
    .map((hit, index) => {
      validateHit(hit);
      const title = escapeHtml(cleanLine(hit.title) || `Documento ${hit.path}`);
      const url = escapeHtml(original(hit));
      const folders = (folderMap[hitKey(hit)] ?? []).map(escapeHtml).join(', ');
      const note = hit.note?.trim() ? `<p class="note"><strong>Nota de referencia:</strong> ${escapeHtml(hit.note)}</p>` : '';
      const q = hit.savedQuery?.trim() ? `<p class="meta">Consulta: ${escapeHtml(hit.savedQuery)}</p>` : '';
      return `<article class="entry"><h2>${index + 1}. ${title}</h2><p class="meta">${escapeHtml(pageName(hit))}${folders ? ` · ${folders}` : ''}</p>${q}${note}<p class="url">${url}</p></article>`;
    })
    .join('\n');
  const subtitle = escapeHtml(
    tr(
      'Referencias e notas exportadas desde Galiciana de Peto.',
      'Referencias y notas exportadas desde Galiciana de Peto.'
    )
  );
  const foot = escapeHtml(
    tr(
      'Antes de reutilizar imaxes ou documentos, consulta as condicións de dereitos indicadas en cada ficha orixinal.',
      'Antes de reutilizar imágenes o documentos, consulta las condiciones de derechos indicadas en cada ficha original.'
    )
  );
  return `<!doctype html><html lang="gl"><head><meta charset="utf-8"><title>Galiciana de Peto · Dossier</title><style>body{font:12pt/1.45 Georgia,serif;color:#111;max-width:740px;margin:24px auto;padding:0 16px}h1{font-size:18pt;margin:0 0 4px}h2{font-size:13pt;margin:0 0 4px}.sub,.meta,.url,footer{font-family:system-ui,sans-serif;font-size:9.5pt;color:#444;margin:2px 0}.entry{border-top:1px solid #ddd;padding:12px 0;page-break-inside:avoid;break-inside:avoid}h2{page-break-after:avoid;break-after:avoid}@page{margin:14mm}.note{margin:8px 0;white-space:pre-wrap}.url{word-break:break-all;font-size:8.5pt}footer{margin-top:20px;border-top:1px solid #bbb;padding-top:10px}@media print{body{margin:0}}</style></head><body><h1>Galiciana de Peto · Dossier</h1><p class="sub">${subtitle}</p>${items}<footer>${foot}</footer></body></html>`;
}

export function printDossier(hits: Hit[], folderMap: Record<string, string[]>): void {
  const html = dossierPrintHtml(hits, folderMap);
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.position = 'fixed';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  frame.srcdoc = html;
  const cleanup = () => {
    frame.remove();
  };
  frame.onload = () => {
    let cleaned = false;
    const done = () => {
      if (cleaned) return;
      cleaned = true;
      cleanup();
    };
    frame.contentWindow?.addEventListener('afterprint', done, {once: true});
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } finally {
      setTimeout(done, 15000);
    }
  };
  document.body.append(frame);
}
