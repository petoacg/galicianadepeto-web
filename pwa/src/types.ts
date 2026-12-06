export interface Hit {offerQuery?:boolean; title:string; path:string; position:number; imageId?:string|null; parentTitle?:string|null; snippets:string[]; savedQuery?:string; note?:string; /** Last activity on a saved page (saved, noted, filed), ms; 0 when older than the field. */ savedAt?:number;
 /** Only the hit opened from «Tal día como hoxe». Not written to the archive: toRecord never copies it. */
 fromToday?:{path:string;imageId?:string|null;asked:string;issue:string;years:number;exact:boolean} }
export interface SearchPreset {query:string;title?:string;author?:string;place?:string;yearFrom?:string;yearTo?:string;section?:string;advanced?:boolean;fullText?:boolean;id?:string;createdAt?:number}
export type Route = {screen:string; [key:string]:unknown};
