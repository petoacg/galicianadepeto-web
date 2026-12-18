export interface Hit {offerQuery?:boolean; title:string; path:string; position:number; imageId?:string|null;
 /** Normalised region for a private fragment reference on this page. */
 anchor?:{x:number;y:number;w:number;h:number};
 /** The number printed on the page («9»), when known: what the app shows and a researcher cites. `position` is the image (11). */
 label?:string|null;
 /** Internal PDF page, independent of the catalogue image position (which remains 1). */
 pdfPage?:number;
 /** A result whose `position` is still Galiciana's printed number, until the work's index gives the image. Never saved. */
 provisional?:boolean; parentTitle?:string|null; snippets:string[]; savedQuery?:string; note?:string; /** Last activity on a saved page (saved, noted, filed), ms; 0 when older than the field. */ savedAt?:number;
 /** Only the hit opened from «Tal día como hoxe». Not written to the archive: toRecord never copies it. */
 fromToday?:{path:string;imageId?:string|null;asked:string;issue:string;years:number;exact:boolean} }
export interface SearchPreset {query:string;title?:string;author?:string;place?:string;yearFrom?:string;yearTo?:string;section?:string;advanced?:boolean;fullText?:boolean;id?:string;createdAt?:number}
export type Route = {screen:string; [key:string]:unknown};
