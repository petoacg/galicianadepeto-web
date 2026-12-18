/**
 * The one place a page's key is written: «path|image». Saved pages, notes, cartafoles, the stash, visited marks and
 * recommendations all meet on it, so two spellings of it would quietly split one page in two (9 dec).
 */
export function pdfPageNumber(value:unknown):number|undefined{
 const n=Number(value);return Number.isSafeInteger(n)&&n>=1?n:undefined;
}
const pdfSuffix=(value:unknown)=>{const page=pdfPageNumber(value);return page&&page>1?`|pdf:${page}`:''};
// Page one retains the previous key so existing PDF notes and folder membership remain readable.
export const hitKey=(h:{path:string;position:number;pdfPage?:number})=>`${h.path}|${h.position}${pdfSuffix(h.pdfPage)}`
/** A stored row (fav_json, last_reading, a backup) names its image `pos`; rows older than the field count as image 1. */
export const rowKey=(r:Record<string,any>)=>`${r.path}|${r.pos??1}${pdfSuffix(r.pdfPage)}`

export function parsePageKey(key:string){
 const match=/^(\d+)\|(\d+)(?:\|pdf:(\d+))?$/.exec(key);
 if(!match)return undefined;
 const pdfPage=pdfPageNumber(match[3]);
 return {path:match[1],pos:Number(match[2]),...(pdfPage?{pdfPage}:{})};
}
