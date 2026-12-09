/**
 * The one place a page's key is written: «path|image». Saved pages, notes, cartafoles, the stash, visited marks and
 * recommendations all meet on it, so two spellings of it would quietly split one page in two (critique 9 dec).
 */
export const hitKey=(h:{path:string;position:number})=>`${h.path}|${h.position}`
/** A stored row (fav_json, last_reading, a backup) names its image `pos`; rows older than the field count as image 1. */
export const rowKey=(r:Record<string,any>)=>`${r.path}|${r.pos??1}`
