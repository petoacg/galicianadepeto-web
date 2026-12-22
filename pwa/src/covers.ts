import {tr} from './i18n';

/** A cover already used by an earlier fund is shown once; the rest keep their drawn symbol. */
export function uniqueCovers<T extends {imageId:string}>(list:T[]):T[]{const seen=new Set<string>();return list.map(s=>{if(!s.imageId)return s;if(seen.has(s.imageId))return {...s,imageId:''};seen.add(s.imageId);return s})}

/** One drawn symbol and one word per kind of document: the same on the Explorar shelf, the tiles and the works without a picture. */
const kinds:Record<string,[string,string]>={
 MONOGRAFIA:['menu_book',tr('Libro','Libro')],CARTOGRAF:['map',tr('Mapa','Mapa')],MANUSCRITO:['history_edu',tr('Manuscrito','Manuscrito')],
 ILUSFOT:['photo_library',tr('Imaxe','Imagen')],FOTOS:['photo_library',tr('Imaxe','Imagen')],CARTEIS:['campaign',tr('Cartel','Cartel')],POSTAIS:['mail',tr('Postal','Postal')],EPHEMERA:['receipt',tr('Impreso','Impreso')],
 ARQUIVOS:['inventory_2',tr('Arquivo','Archivo')],ARQCDB:['person',tr('Arquivo','Archivo')],ARQCCM:['person',tr('Arquivo','Archivo')],
 SONS:['graphic_eq',tr('Son','Sonido')],AUDIOVISUA:['movie',tr('Vídeo','Vídeo')],MUSICA:['music_note',tr('Partitura','Partitura')],
};
export const kindOf=(code?:string):[string,string]=>kinds[code??'']??['folder',tr('Colección','Colección')];
/** A disc or a film says so whatever the collection it is kept in. */
export const workKind=(kind:string|undefined,code?:string)=>kindOf(kind==='audio'?'SONS':kind==='video'?'AUDIOVISUA':code);
