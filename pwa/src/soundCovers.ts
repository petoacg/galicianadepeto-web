import {tr} from './i18n';
import {thumb} from './api';

/**
 * Galiciana gives most recordings the logo of an institution instead of a picture. They borrow one from the musical
 * publications of Galiciana itself, always in this order (DESIGN.md › Colecciones, son y vídeo):
 * the recording's own picture; one about who performs it; one about its kind of song; a score. The drawn «Son» is only for a failure.
 * The list is fixed: choosing asks the server for nothing.
 */
export interface SoundCover {imageId:string;about:string}
interface Recording {recordUrl?:string;path?:string;title:string;creator?:string;kind?:string;thumbnailUrl?:string;related?:string}

const score=(imageId:string,name:string,composer:string):SoundCover=>({imageId,about:`«${name}», partitura de ${composer}`});
const performers:[RegExp,SoundCover][]=[
 [/cantigas da terra/,{imageId:'11267645',about:tr('programa do coro Cántigas da Terra no Teatro Apolo, 1920','programa del coro Cántigas da Terra en el Teatro Apolo, 1920')}],
 [/\bruada\b/,{imageId:'11487423',about:tr('álbum da Coral de Ruada','álbum de la Coral de Ruada')}],
 [/artistica de vigo/,{imageId:'13702644',about:'«Vigo. Baile del país», postal de 1905'}],
];
const songs:[RegExp,SoundCover][]=[
 [/\balalas?\b|a-la-la/,{imageId:'12857758',about:tr('«Alalá», revista da coral Os Rumorosos','«Alalá», revista de la coral Os Rumorosos')}],
 [/\bfoliadas?\b/,score('13688096','A foliada','Chané')],
 [/\bmuineiras?\b/,score('13688231','Muiñeira','Juan Montes')],
 [/\balboradas?\b/,score('13688259','Alborada gallega','Pascual Veiga')],
];
const scores:SoundCover[]=[
 score('13688058','Unha festa n’os muíños do Peirayo','José Santos'),
 score('13688076','La Alfonsina','Canuto Berea'),
 score('13688050','Melodía gallega','Torres Creo'),
 score('13688084','Un sospiro','Canuto Berea'),
 score('13688114','Un adiós a Mariquiña','Chané'),
 score('13688088','Como foy','Baldomir'),
];
const plain=(s='')=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const keyOf=(r:Recording)=>r.recordUrl||r.path||r.title;
/** What each recording got in this visit: its record shows the same picture as its card. */
const given=new Map<string,SoundCover>();

/** The picture a recording borrows. `taken` are the ones already on that screen: two recordings never share one while others are free. */
export function soundCover(work:Recording,taken?:ReadonlySet<string>):SoundCover{
 const key=keyOf(work),before=given.get(key);
 if(before&&!taken?.has(before.imageId))return before;
 const who=plain(work.creator),what=plain(work.title);
 const start=[...key].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0)%scores.length;
 const options=[...performers.filter(([r])=>r.test(who)),...songs.filter(([r])=>r.test(what))].map(([,c])=>c).concat(scores.slice(start),scores.slice(0,start));
 const chosen=options.find(c=>!taken?.has(c.imageId))??options[0];
 given.set(key,chosen);
 return chosen;
}
/** A list ready to draw: every recording with a picture, its own or a borrowed one (`related` says what it is). */
export function withSoundCovers<T extends Recording>(works:T[]):T[]{
 const taken=new Set<string>();
 return works.map(w=>{
  if(w.kind!=='audio'||w.thumbnailUrl)return w;
  const cover=soundCover(w,taken);taken.add(cover.imageId);
  return {...w,thumbnailUrl:thumb({imageId:cover.imageId}),related:cover.about};
 });
}
