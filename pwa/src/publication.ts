import {pageName} from './works';
import { dateText} from './i18n';
import type {Hit} from './types';

const MONTHS = ['enero|xaneiro','febrero|febreiro','marzo','abril','mayo|maio','junio|xuño','julio|xullo','agosto','septiembre|setiembre|setembro','octubre|outubro','noviembre|novembro','diciembre|decembro'];
/** Same presentation rules as Android PublicationIdentity.kt; original text stays intact. */
export function publicationIdentity(title: string, parentTitle?: string | null) {
  const fullTitle = title.trim();
  const months = MONTHS.join('|');
  const date = fullTitle.match(new RegExp(`\\b\\d{4}\\s+(?:${months})\\s+\\d{1,2}\\b`, 'i'))?.[0]
    ?? fullTitle.match(/\b\d{1,2}[/-]\d{1,2}[/-]\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  const issue = fullTitle.match(/(?:Número|N[uú]m\.?|N[º°])\s*\d+(?:[-/]\d+)?/i)?.[0];
  const partialDate = issue && !date
    ? fullTitle.match(new RegExp(`\\b\\d{4}\\s+(?:${months})\\b`, 'i'))?.[0]
      ?? fullTitle.match(/(?:[-·]|\()\s*((?:1[5-9]|20)\d{2})\s*\)?\s*$/)?.[1]
    : undefined;
  const shorten = (value: string) => value
    .replace(/\s*:\s*(?:rotativo|diario|semanario|periódico|revista|boletín|órgano|órgao|portavoz|voceiro|idearium|quincenario|quincenal|mensual|mensuario)\b.*/i, '')
    .replace(/\s*[:·-]?\s*(?:A[nñ]o\s+[IVXLCDM\d]+|N[uú]mero\s+\d|N[uú]m\.?\s+\d|N[uú](?:mero|m\.?)\s*s\.?\s*n\.?(?![\p{L}])).*$/iu, '')
    .trim().replace(/[:·-]+$/, '').trim();
  const short = shorten(fullTitle);
  const shortTitle = short && !/^(?:p[áa]gina|documento)\s*\d*$/i.test(short)
    ? short : (parentTitle && shorten(parentTitle)) || fullTitle;
  // F11 (12 dec): only a newspaper issue is written as a name («El Pueblo Gallego»); a book or a work
  // without date or number keeps the catalogue's own capitals, the same on every screen.
  const periodical = !!(date || issue || (parentTitle && /^\s*(?:N[uú]mero|N[uú]m\.?|N[º°])/i.test(fullTitle)));
  return {fullTitle, shortTitle: periodical ? paperName(shortTitle) : shortTitle, date: date ?? partialDate, dateLabel: longDate(date ?? partialDate), issue: issueText(issue)};
}

/** Galiciana writes dates three ways («1974 abril 2», «06/12/1926», ISO): the app shows one, «6 de decembro de 1926». */
export function longDate(raw?: string) {
  const partial = raw?.match(/^(\d{4})\s+(\p{L}+)$/u);
  if (partial) {
    const month = MONTHS.findIndex(n => n.split('|').includes(partial[2].toLowerCase()));
    if (month >= 0) return dateText(new Date(Date.UTC(+partial[1], month, 1, 12)), {year: true, utc: true}).replace(/^\d+\s+de\s+/i, '');
  }
  const g = raw?.match(/^(\d{4})\s+(\p{L}+)\s+(\d{1,2})$|^(\d{4})-(\d\d)-(\d\d)$|^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/u);
  if (!g) return raw || '';
  const m = g[2] ? MONTHS.findIndex(n => n.split('|').includes(g[2].toLowerCase())) : +(g[5] || g[8]) - 1;
  return m >= 0 && m < 12 ? dateText(new Date(Date.UTC(+(g[1] || g[4] || g[9]), m, +(g[3] || g[6] || g[7]), 12)), {year: true, utc: true}) : raw!;
}
/** «Num. 14909», «Nº 7» and «Número 7» are the same thing: always «Número» in full. */
function issueText(raw?: string) {
  const n = raw?.match(/\d+(?:[-/]\d+)?/)?.[0];
  return n ? `Número ${n}` : undefined;
}
const SMALL = /^(?:de|del|da|do|das|dos|la|las|lo|los|el|e|y|o|a|en|para|por|con|sen|sin)$/i;
/** The catalogue writes some titles in sentence case («El pueblo gallego») and others as names («El Pueblo Gallego»):
 *  a title with no capitals after its first letter is written as a name. Titles that already carry capitals are left alone. */
export function paperName(title: string) {
  if (!title || /\p{Lu}/u.test(title.slice(1))) return title;
  return title.split(/(\s+)/).map((w, i) => /^\s+$/.test(w) || (i > 0 && SMALL.test(w)) ? w : w.charAt(0).toLocaleUpperCase() + w.slice(1)).join('');
}
export function publicationDetails(hit: Hit) {
  const identity = publicationIdentity(hit.title, hit.parentTitle);
  return [identity.dateLabel, identity.issue, pageName(hit,'\u00a0')].filter(Boolean).join('\u00a0· ');
}
