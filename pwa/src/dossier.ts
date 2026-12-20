import {hitKey} from './keys';
import {pageName} from './works';
import {tr} from './i18n';
import {original} from './api';
import type {Hit} from './types'
export function dossierMarkdown(hits:Hit[],folderMap:Record<string,string[]>):string {
 let out='# Galiciana de Peto · Dossier de investigación\n\n'+tr('Referencias e Notas de referencia exportadas. Os documentos consúltanse en Galiciana; este ficheiro non inclúe imaxes.','Referencias y Notas de referencia exportadas. Los documentos se consultan en Galiciana; este archivo no incluye imágenes.')+'\n\n'
 hits.forEach((hit,index)=>{if(!/^\d+$/.test(hit.path)||!Number.isInteger(hit.position)||hit.position<1)throw Error(tr('Referencia de páxina non válida','Referencia de página no válida'));out+=`## ${index+1}. ${hit.title.replaceAll('\n',' ')}\n\n${pageName(hit)}\n\n${tr('Fonte','Fuente')}: ${original(hit)}\n\n`;const folders=folderMap[hitKey(hit)]??[];if(folders.length)out+=`${tr('Cartafoles','Carpetas')}: ${folders.join(', ')}\n\n`;if(hit.savedQuery?.trim())out+=`Consulta: ${hit.savedQuery}\n\n`;if(hit.note?.trim())out+=`### Nota de referencia\n\n${hit.note}\n\n`})
 return out+tr('---\n\nAntes de reutilizar imaxes ou documentos, consulta as condicións de dereitos indicadas en cada ficha orixinal.\n','---\n\nAntes de reutilizar imágenes o documentos, consulta las condiciones de derechos indicadas en cada ficha original.\n')
}

export function extractYear(text?: string | null): number | null {
  if (!text) return null;
  const match = text.match(/\b(1[5-9]\d{2}|20\d{2})\b/);
  if (!match) return null;
  const year = Number(match[1]);
  const maxYear = new Date().getFullYear() + 1;
  return year >= 1500 && year <= maxYear ? year : null;
}
