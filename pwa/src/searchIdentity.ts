import type {SearchPreset} from './types';

// A draft ID, field order and the state of an empty filter panel do not change a search.
export function searchKey(s: SearchPreset): string {
  const {title='', author='', place='', yearFrom='', yearTo='', section='', fullText=true} = s;
  const query = (s.query ?? '').replace(/[“”«»„‟]/g, '"').replace(/[\s\u200B\u2060]+/gu, ' ').trim();
  return JSON.stringify({query,title,author,place,yearFrom,yearTo,section,
    advanced: Boolean(s.advanced && (title || author || place || yearFrom || yearTo || section)),fullText});
}

// Stable until the next write, so even a legacy row can be removed or restored independently.
export function distinctSearchIds<T extends {id?:string}>(rows:T[]):T[] {
  const reserved = new Set(rows.map(r=>r.id));
  const seen = new Set<string>();
  return rows.map((r,i)=>{
    if (r.id && !seen.has(r.id)) {seen.add(r.id);return r}
    let id = (r.id || 'legacy') + '-' + i;
    while (reserved.has(id)) id += '-';
    reserved.add(id);
    return {...r,id};
  });
}
