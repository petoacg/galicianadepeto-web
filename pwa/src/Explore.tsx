import {tr,dateText} from './i18n';
import {Suspense,lazy,useEffect,useRef,useState} from 'react';
import type {Route} from './types';
import {api,identity,localized,thumb} from './api';
import {MaterialIcon,TabRootBar,NearbyThumbnail} from './components';
import {loadPage,type PageImage} from './pageImages';
import {uniqueCovers} from './covers';
import {useOnline} from './network';
import bundled from './hoxe-mes.json';
import range from './hemeroteca-rango.json';
import yearIndex from './hemeroteca-anos.json';

/**
 * Explorar as a shelf (frontend-design, 6 dec 2026): the archive's own material is the decoration.
 * A day picked at random from the Hemeroteca's indexed years shows its paper's masthead; Hemeroteca says what it
 * holds; Coleccións shows its real sections; the catalogue indexes are three doors.
 */
interface Issue {path:string;label:string;day:string;paper:string;imageId:string|null;year:number}
interface Section {title:string;imageId:string;code:string;children?:Section[]}

/** Overdrive B: the timeline and its year table come in their own small file, after Explorar has drawn. */
const Timeline=lazy(()=>import('./Timeline').then(m=>({default:m.Timeline})));
const today=new Date().toISOString().slice(0,10);
/** Every issue of the bundled month that has a cover, except today's (Inicio already shows today). */
const pool:Issue[]=Object.entries((bundled as {days:Record<string,Issue[]>}).days).filter(([asked])=>asked!==today).flatMap(([,list])=>list).filter(i=>i.imageId);
const pick=(not?:Issue)=>{const from=pool.filter(i=>i!==not);return from[Math.floor(Math.random()*from.length)]};
/** The day stays until midnight or «Outro día» (optimize, 6 dec 2026): coming back to Explorar asks for nothing,
 * and reopening the app finds the plate in the browser's cache. A plate is ~2.3 MB; the strip shows only its top. */
const KEPT='gdpeto-explorar-dia';
const kept=():Issue|undefined=>{try{const raw=localStorage.getItem(KEPT)||'',v=JSON.parse(raw);return v.on===today&&v.issue?.imageId&&v.issue?.path&&v.issue?.day?v.issue:undefined}catch{return undefined}};
const keep=(i:Issue)=>{try{localStorage.setItem(KEPT,JSON.stringify({on:today,issue:i}))}catch{/* only the memory is lost */}};
/** Pick a year, an actual publication date and an issue from the local day index. */
async function randomIssue(except?:Issue,signal?:AbortSignal):Promise<Issue>{
 const choose=<T,>(v:T[])=>v[Math.floor(Math.random()*v.length)];
 const pubs=await fetch('./dias/publicacions.json',{signal}).then(r=>{if(!r.ok)throw Error('publicacions');return r.json()}) as [string,string,number][];
 const remaining=[...yearIndex];
 let attempts=0;
 while(remaining.length&&attempts<6){
  const y=choose(remaining);remaining.splice(remaining.indexOf(y),1);
  const response=await fetch(`./dias/${y}.json`,{signal});if(!response.ok)continue;
  const file=await response.json() as Record<string,[number,string,string,1?][]>;
  const entries=Object.entries(file).flatMap(([md,items])=>items.filter(e=>!e[3]&&e[1]!==except?.path&&pubs[e[0]]).map(e=>({md,e})));
  while(entries.length&&attempts<6){
   const chosen=choose(entries);entries.splice(entries.indexOf(chosen),1);
   attempts++;
   try{const [p,path,number]=chosen.e,pub=pubs[p];const work=await api<{pages?:{imageId?:string}[]}>(`work?path=${encodeURIComponent(path)}`,undefined,signal);const imageId=work.pages?.[0]?.imageId;
    if(imageId)return {path,imageId,paper:identity(pub[1]),label:number?`Número ${number}`:'',day:`${y}-${chosen.md}`,year:y};
   }catch{signal?.throwIfAborted();/* A missing cover does not prevent another issue being chosen. */}
  }
 }
 throw Error('random issue unavailable');
}
const numberOf=(label:string)=>/N[uú]m(?:ero|\.)\s*([0-9][^·]*)/i.exec(label)?.[1]?.trim();
/** 390.899: the dot every 3 digits, as Galician and Spanish write it (no locale needed). */
const fmt=(n:number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
let timelineExpanded=false;
/** Pixel 10, 21 dec: the viewer keeps only its last pages, and the day's plate (~2.6 MB, sent uncacheable) was
 * downloaded again on every return to Explorar once they pushed it out. Explorar holds its own plate for the visit. */
let plate:{imageId:string;page:PageImage}|undefined;

function OneDay({navigate}:{navigate:(r:Route)=>void}){
 const [issue,setIssue]=useState<Issue|undefined>(()=>kept()??pick());
 const [choosing,setChoosing]=useState(false),[chooseError,setChooseError]=useState(false);
 const request=useRef<AbortController|null>(null);
 /* Back in Explorar, the plate of this visit is drawn as it was left: it does not breathe or fade in again. */const held=plate&&plate.imageId===issue?.imageId?plate.page.url:undefined;
 const [src,setSrc]=useState<string|undefined>(held),[loaded,setLoaded]=useState(!!held),[dateFallback,setDateFallback]=useState(false),[coverError,setCoverError]=useState(false),[coverAttempt,setCoverAttempt]=useState(0),field=useRef<HTMLInputElement>(null);
 const online=useOnline();
 // The same plate the viewer reads (direct, or through the gateway), so opening that number finds it ready.
 useEffect(()=>{if(!issue?.imageId)return;let live=true;setCoverError(false);if(plate?.imageId===issue.imageId){setSrc(plate.page.url);return}setSrc(undefined);setLoaded(false);void loadPage(issue.path,1,issue.imageId).then(p=>{if(!p.url.startsWith('blob:'))plate={imageId:issue.imageId!,page:p};if(live)setSrc(p.url)}).catch(()=>{if(live)setCoverError(true)});return()=>{live=false}},[issue,coverAttempt]);
 const change=(i:Issue|undefined)=>{if(i)keep(i);setIssue(i)};
 const another=()=>{if(!navigator.onLine){const n=pick(issue);change(n);return}request.current?.abort();const controller=new AbortController();request.current=controller;setChoosing(true);setChooseError(false);const timer=window.setTimeout(()=>controller.abort(new DOMException('Timed out','TimeoutError')),8000);void randomIssue(issue,controller.signal).then(i=>{if(!controller.signal.aborted)change(i)}).catch(()=>{if(!controller.signal.aborted||controller.signal.reason?.name==='TimeoutError'){if(!issue)change(pick());setChooseError(true)}}).finally(()=>{clearTimeout(timer);if(!controller.signal.aborted||controller.signal.reason?.name==='TimeoutError')setChoosing(false)})};
 useEffect(()=>{if(issue&&!kept())keep(issue);return()=>request.current?.abort()},[]);
 // Where the picker cannot open, Tal día has a visible date field: never focus the hidden one.
 const choose=()=>{if(!field.current?.showPicker){setDateFallback(true);return}try{field.current.showPicker()}catch{setDateFallback(true)}};
 const go=(date:string)=>{if(date>=range.from&&date<=range.to)navigate({screen:'day',date})};
 if(!issue)return <section className="explore-day" aria-busy="true"><div className="explore-masthead waiting"/><p className="explore-day-note" role="status">{tr('Escollendo un número da Hemeroteca…','Eligiendo un número de la Hemeroteca…')}</p></section>;
 const when=dateText(new Date(issue.day+'T12:00:00Z'),{year:true,utc:true}),num=numberOf(issue.label);
 return <section className="explore-day" aria-labelledby="explore-day-title">
  <button type="button" className={'explore-masthead'+(loaded?' loaded':'')+(!loaded&&!coverError?' waiting':'')} disabled={!online} onClick={()=>go(issue.day)} aria-label={tr(`Ver o que saíu o ${when}`,`Ver lo que salió el ${when}`)}>
   {src&&!coverError&&<img src={src} alt="" draggable={false} decoding="async" onLoad={()=>setLoaded(true)} onError={()=>setCoverError(true)}/>}
  </button>
  <div className="explore-day-head"><h2 id="explore-day-title" className="explore-day-date">{when}</h2><button type="button" className="icon-button" onClick={choose} aria-label={tr('Escoller outra data','Elegir otra fecha')} title={tr('Escoller outra data','Elegir otra fecha')}><MaterialIcon name="calendar_month"/></button><input ref={field} className={dateFallback?"explore-day-field visible":"explore-day-field"} type="date" min={range.from} max={range.to} tabIndex={dateFallback?0:-1} aria-label={tr("Escoller outra data","Elegir otra fecha")} aria-hidden={dateFallback?undefined:true} onChange={e=>{if(e.target.value){go(e.target.value);setDateFallback(false)}}}/>{dateFallback&&<button type="button" className="text-button" onClick={()=>setDateFallback(false)}>{tr("Cancelar","Cancelar")}</button>}</div>
  <p className="explore-day-paper">{num?tr(`${issue.paper}, número ${num}`,`${issue.paper}, número ${num}`):issue.paper}</p>
  <p className="explore-day-note">{/* 13 dec F16: the block said a date without saying why that one. 17 dec (critique F13): offline, why the day cannot open. */online?tr('Un número ao chou da Hemeroteca.','Un número al azar de la Hemeroteca.'):tr('Sen conexión: este día ábrese cando volva a rede.','Sin conexión: este día se abre cuando vuelva la red.')}</p>
  <div className="explore-day-actions">
   <button type="button" className="m3-filled-button inline" disabled={!online} onClick={()=>go(issue.day)}>{tr('Ver ese día','Ver ese día')}</button>
   <button type="button" className="text-button" disabled={choosing} onClick={another}><MaterialIcon name="refresh" size={18}/>{choosing?tr('Escollendo…','Eligiendo…'):tr('Outro día','Otro día')}</button>
  </div>
  {coverError&&<p role="status">{tr('Non se puido cargar a portada.','No se pudo cargar la portada.')} <button type="button" className="text-button" onClick={()=>setCoverAttempt(n=>n+1)}>{'Reintentar'}</button></p>}
  {chooseError&&<p role="status">{tr('Non se atopou outro número. Téntao de novo.','No se encontró otro número. Inténtalo de nuevo.')}</p>}
 </section>;
}


/** A part's row: the heading holds the button, whose ::after covers the row; the line under it describes it. */
function PartHead({id,title,note,onOpen}:{id:string;title:string;note:string;onOpen:()=>void}){
 return <div className="explore-part-head"><span><h2 id={id}><button type="button" className="explore-part-link" onClick={onOpen} aria-describedby={id+'-note'}>{title}</button></h2><small id={id+'-note'}>{note}</small></span><MaterialIcon name="chevron_right"/></div>;
}

/** The shelf of this visit: coming back to Explorar draws it at once instead of waiting for it. */
let shelf:Section[]|null=null;
function Collections({navigate}:{navigate:(r:Route)=>void}){
 const [sections,setSections]=useState<Section[]|null>(shelf);
 const [failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const abort=new AbortController();setFailed(false);setSections(shelf);void api<Section[]|{sections:Section[]}>('collections/sections',undefined,abort.signal).then(d=>{shelf=uniqueCovers(Array.isArray(d)?d:d?.sections??[]);setSections(shelf)}).catch(()=>{if(!abort.signal.aborted&&!shelf){setSections([]);setFailed(true)}});return()=>abort.abort()},[attempt]);
 const open=(s:Section)=>navigate(s.children?.length?{screen:'collections',parentCode:s.code,title:localized(s.title)}:{screen:'collections',code:s.code,title:localized(s.title)});
 return <section className="explore-part" aria-labelledby="explore-collections">
  <PartHead id="explore-collections" title={tr('Coleccións','Colecciones')} note={tr('Libros, mapas, fotos e son.','Libros, mapas, fotos y sonido.')} onOpen={()=>navigate({screen:'collections'})}/>
  {failed?<p role="status">{tr('Non se puideron cargar as coleccións.','No se pudieron cargar las colecciones.')} <button type="button" className="text-button" onClick={e=>{if(document.activeElement===e.currentTarget)e.currentTarget.closest('section')?.querySelector<HTMLButtonElement>('.explore-part-link')?.focus({preventScroll:true});setAttempt(n=>n+1)}}>{'Reintentar'}</button></p>:sections!==null&&!sections.length?null:<ul className="explore-shelf" role="list">{(sections??Array.from({length:4},()=>null)).map((s,i)=>s?<li key={s.code}><button type="button" className="explore-shelf-item" onClick={()=>open(s)}><NearbyThumbnail src={thumb({imageId:s.imageId})} empty={<CollectionCover title={localized(s.title)}/>}/><span>{localized(s.title)}</span></button></li>:<li key={i} aria-hidden="true"><span className="explore-shelf-item waiting"><span className="thumb"/></span></li>)}</ul>}
 </section>;
}

function CollectionCover({title}:{title:string}){
 const name=title.toLocaleLowerCase();
 const [icon,label]=/mapa|cartograf|plano/.test(name)?['map',tr('Mapa','Mapa')]:/fot|imaxe|imagen|postal|gravado|grabado/.test(name)?['photo_library',tr('Imaxe','Imagen')]:/partitura/.test(name)?['menu_book',tr('Partitura','Partitura')]:/v[ií]deo|film|cine/.test(name)?['movie',tr('Vídeo','Vídeo')]:/son|audio|m[uú]sic|disco/.test(name)?['music_note',tr('Son','Sonido')]:/xornal|peri[oó]dic|revista|prensa/.test(name)?['receipt',tr('Prensa','Prensa')]:/libr|manuscrit|c[oó]dice/.test(name)?['menu_book',tr('Libro','Libro')]:['inventory_2',tr('Colección','Colección')];
 return <span className="explore-cover-kind"><MaterialIcon name={icon} size={28}/><small>{label}</small></span>;
}

export function Explore({navigate}:{navigate:(r:Route)=>void}){
 const [timelineOpen,setTimelineOpen]=useState(()=>timelineExpanded);
 return <><TabRootBar title={tr('Explorar','Explorar')}/><div className="content explore explore-shelf-page">
  <OneDay navigate={navigate}/>
  <section className="explore-part" aria-labelledby="explore-hemeroteca">
   <PartHead id="explore-hemeroteca" title={tr('Hemeroteca','Hemeroteca')} onOpen={()=>navigate({screen:'hemeroteca'})} note={tr(`${fmt(range.publications)} xornais e revistas · ${range.from.slice(0,4)}–${range.to.slice(0,4)}`,`${fmt(range.publications)} periódicos y revistas · ${range.from.slice(0,4)}–${range.to.slice(0,4)}`)}/>
   <button type="button" className="text-button explore-timeline-toggle" aria-expanded={timelineOpen} onClick={()=>{timelineExpanded=!timelineOpen;setTimelineOpen(timelineExpanded)}}>{timelineOpen?tr('Ocultar liña do tempo','Ocultar línea del tiempo'):tr('Explorar por ano','Explorar por año')}<MaterialIcon name={timelineOpen?'expand_less':'expand_more'} size={18}/></button>
  {timelineOpen&&<Suspense fallback={<div className="timeline timeline-wait" aria-hidden="true"/>}><Timeline navigate={navigate}/></Suspense>}
  </section>
  <Collections navigate={navigate}/>
  <section className="explore-part" aria-labelledby="explore-indices">
   <PartHead id="explore-indices" title={tr('Índices do catálogo','Índices del catálogo')} note={tr('Materias, persoas e lugares.','Materias, personas y lugares.')} onOpen={()=>navigate({screen:'data'})}/>
   <div className="explore-doors">{([['materias',tr('Materias','Materias')],['personas',tr('Persoas','Personas')],['lugares',tr('Lugares','Lugares')]] as const).map(([category,label])=><button type="button" key={category} className="select-chip" onClick={()=>navigate({screen:'data',mode:'indices',category})}>{label}</button>)}</div>
  </section>
 </div></>;
}
