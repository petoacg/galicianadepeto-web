import {tr,dateText} from './i18n';
import {paperName} from './publication';
import {useEffect,useRef,useState} from 'react';
import type {Hit} from './types';
import {api,errorText,identity,thumb} from './api';
import {holdBackground} from './network';
import {inBackground} from './updates';
import {MaterialIcon,PageTitle,RowArrows,Status,Thumbnail,useContentArrival,useRowPlace} from './components';
import {store} from './storage';
import {indexesAhead} from './works';
import bundled from './hoxe-mes.json';
import range from './hemeroteca-rango.json';

/** One issue of a daily, as the gateway's /api/day answers it. */
export interface DayIssue {covers?:number;path:string;label:string;day:string;exact:boolean;paper:string;publicationId:string;years:number;year:number;imageId:string|null;
 /** 1 when hoxe/mini/<imageId>.webp exists: Galiciana's own miniature of this cover is too small (scripts/hoxe-miniaturas.mjs). */
 mini?:1}
interface DayAnswer {date:string;items:DayIssue[];covered?:number}

/** The years «Tal día como hoxe» looks back. Galiciana has no daily paper for 1986, so not 40. */
const YEARS_AGO=[60,80,100];
/** Bump when scripts/hoxe-retoque.mjs changes the covers: the service worker keeps each one forever by its URL. */
const MINI_VERSION=2;

const isoToday=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map((v,i)=>String(v).padStart(i?2:4,'0')).join('-')};
const dayName=(iso:string,withYear=false)=>dateText(new Date(iso+'T12:00:00Z'),{year:withYear,utc:true});
/** The viewer's secondary line while a «Tal día» cover is still arriving. */
export function todayLine(door:{asked:string;issue:string;years:number;exact:boolean}):string{
 if(door.exact)return `${dayName(door.issue,true)} · ${tr(`hai ${door.years} anos`,`hace ${door.years} años`)}`;
 return tr(`O ${dayName(door.asked)} non saíu; este é o do ${dayName(door.issue)}.`,`El ${dayName(door.asked)} no salió; este es el del ${dayName(door.issue)}.`);
}
/** (0.6.70): the two days Galicia keeps in its calendar are named beside the date. */
export function markedDay(iso:string):string{const md=iso.slice(5);return md==='05-17'?tr('Día das Letras Galegas','Día de las Letras Gallegas'):md==='07-25'?tr('Día de Galicia','Día de Galicia'):''}
/** Shown only for a wait the eye can see: this cover, not yet sharp, not failed, and at least 120 ms in. */
export function todayLineVisible(state:{door:boolean;ready:boolean;elapsed:number;told:boolean;failed:boolean}):boolean{
 return state.door&&!state.told&&!state.failed&&!state.ready&&state.elapsed>=120;
}
const hitOf=(issue:DayIssue):Hit=>({path:issue.path,position:1,imageId:issue.imageId,title:`${issue.paper} · ${issue.label}`,parentTitle:issue.paper,snippets:[]});
function openIssue(issue:DayIssue,asked:string,onOpen:(hit:Hit)=>void){
 const hit:Hit={...hitOf(issue),fromToday:{covers:issue.covers,path:issue.path,imageId:issue.imageId,asked,issue:issue.day,years:issue.years,exact:issue.exact}};
 // The page opens at once; noting it in the reading history does not hold the tap (as in a day's list).
 void store.rememberReading(hit).catch(()=>{/* reading on is what matters */});
 onOpen(hit);
}

/** Precomputed months (scripts/hoxe-precalcular.mjs): the build month comes inside the app; the
 * others are small files under hoxe/, kept in the phone once fetched. A missing day asks Galiciana. */
type Month={month:string;days:Record<string,DayIssue[]>};
const MONTH='gdpeto-hoxe-mes-v2-';
function monthOf(month:string):Month|undefined{
 if((bundled as Month).month===month)return bundled as Month;
 try{const raw=localStorage.getItem(MONTH+month);return raw?{month,days:JSON.parse(raw)}:undefined}catch{return undefined}
}
async function fetchMonth(month:string,signal:AbortSignal){
 if(monthOf(month))return;
 const answer=await fetch(`./hoxe/${month}.json`,{signal});
 if(!answer.ok)return;
 const days=await answer.json();
 try{
  // Only this month and the next stay: the rest is yesterday's paper.
  for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith(MONTH)&&k<MONTH+isoToday().slice(0,7))localStorage.removeItem(k)}
  localStorage.setItem(MONTH+month,JSON.stringify(days));
 }catch{/* the live answer still works */}
}
const nextMonth=(iso:string)=>{const [y,m]=iso.slice(0,7).split('-').map(Number);return m===12?`${y+1}-01`:`${y}-${String(m+1).padStart(2,'0')}`};
const precomputed=(day:string):DayAnswer|undefined=>{const items=monthOf(day.slice(0,7))?.days[day];return items?{date:day,items}:undefined};

/** The day's answer is kept for that day: coming back to Inicio does not ask Galiciana again. */
function cached(key:string):DayAnswer|undefined{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):undefined}catch{return undefined}}
function keep(key:string,value:DayAnswer){try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith('gdpeto-hoxe-')&&k!==key)localStorage.removeItem(k)}localStorage.setItem(key,JSON.stringify(value))}catch{/* only the cache is lost */}}

/** Inicio: the front page of a Galician daily of this same day, 60, 80 and 100 years ago. */
export function TodayInHistory({onDay,onOpen}:{onDay:(date:string)=>void;onOpen:(hit:Hit)=>void}){
 const today=isoToday(),key=`gdpeto-hoxe-${today}`;
 const varietyKey=`gdpeto-hoxe-variedade-${today}`;
 const [data,setData]=useState<DayAnswer|undefined>(()=>cached(varietyKey)??precomputed(today)??cached(key)),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{const controller=new AbortController();setError('');
  // After Inicio has drawn: it never holds up the search field. This month's file if it is not in
  // the phone yet, and from the 20th the next one too, so the 1st already opens with it.
  const start=setTimeout(()=>void (async()=>{
   if(!data){
    await fetchMonth(today.slice(0,7),controller.signal).catch(()=>{});
    const ready=precomputed(today);
    if(ready){setData(ready);return}
    try{const answer=await api<DayAnswer>(`day?date=${today}&years=${YEARS_AGO.join(',')}`,undefined,controller.signal);keep(key,answer);setData(answer)}
    catch(e){if(!controller.signal.aborted)setError(errorText(e))}
   }
   if(+today.slice(8)>=20)await fetchMonth(nextMonth(today),controller.signal).catch(()=>{});
  })(),300);
  return()=>{clearTimeout(start);controller.abort()}},[retry]);
 useEffect(()=>{if(!data?.items.length||cached(varietyKey)||holdBackground())return;
  const controller=new AbortController();let live=true,expiry=0;
  // Keep the already visible cards while each alternate cover is resolved; cache only complete results.
  const timer=setTimeout(()=>void inBackground(async()=>{if(!live)return;expiry=window.setTimeout(()=>controller.abort(),8000);await varietyForDay(today,data.items,controller.signal).then(items=>{if(live&&items.some((item,i)=>item.path!==data.items[i]?.path)){const answer={date:today,items};keep(varietyKey,answer);setData(answer)}}).catch(()=>{/* the existing editions remain */}).finally(()=>clearTimeout(expiry))}),3000);
  return()=>{live=false;clearTimeout(timer);clearTimeout(expiry);controller.abort()};
 },[today,!!data?.items.length]);
 const original=data?.items.some(i=>i.exact&&i.covers===undefined)?precomputed(today)?.items:undefined;
 const items=(data?.items??[]).map(issue=>({...issue,covers:issue.covers??original?.find(i=>i.day===issue.day)?.covers})).sort((a,b)=>a.years-b.years);
 const row=useRowPlace('hoxe',items.length>0);
 // 15 dec: the front pages of «Tal día como hoxe» are the first thing Inicio offers to open: their page index comes ready, in one batch.
 useEffect(()=>{if(data?.items?.length)indexesAhead(data.items.map(i=>i.path))},[data]);
 if(data&&!items.length)return null;
 return <section className="on-this-day" data-place="hoxe" aria-labelledby="on-this-day-title">
  <div className="on-this-day-head"><h2 id="on-this-day-title">{tr('Tal día como hoxe','Tal día como hoy')}</h2><span>{dayName(today)}{markedDay(today)&&` · ${markedDay(today)}`}</span></div>
  {error?<div className="on-this-day-error"><Status error={error} retry={()=>setRetry(n=>n+1)} remote/></div>
  :<div ref={row} className="on-this-day-row" aria-busy={!data}>{data?items.map((issue,index)=><div key={issue.path} className="today-edition"><button data-cover={issue.path} className="on-this-day-card" onClick={()=>void openIssue(issue,today,onOpen)}>
    <Thumbnail eager={index===0} src={issue.mini&&issue.imageId?`./hoxe/mini/${issue.imageId}.webp?${MINI_VERSION}`:thumb(issue)} fallback={thumb(issue)} title={tr(`Portada de ${issue.paper} do ${dayName(issue.day,true)}`,`Portada de ${issue.paper} del ${dayName(issue.day,true)}`)}/>
    <span className="on-this-day-year"><strong>{issue.year}</strong><span>{tr(`hai ${issue.years} anos`,`hace ${issue.years} años`)}</span></span>
    <small>{issue.exact?issue.paper:tr(`${issue.paper} · ${dayName(issue.day)}; o ${dayName(today)} non saíu`,`${issue.paper} · ${dayName(issue.day)}; el ${dayName(today)} no salió`)}</small>
   </button>
   {issue.exact&&issue.covers&&issue.covers>1?<button className="today-covers" aria-label={`${issue.covers} portadas · ${dayName(issue.day,true)}`} onClick={()=>onDay(issue.day)}>{issue.covers} portadas<MaterialIcon name="chevron_right" size={18}/></button>:null}
   </div>):YEARS_AGO.map(years=><span key={years} className="on-this-day-card on-this-day-placeholder" aria-hidden="true"><span className="thumbnail"/><span className="on-this-day-year"><strong>{new Date().getFullYear()-years}</strong><span>{tr(`hai ${years} anos`,`hace ${years} años`)}</span></span><small>&nbsp;</small></span>)}</div>}
 {!error&&<RowArrows row={row} label={tr('Tal día como hoxe','Tal día como hoy')}/>}
 </section>;
}

/** The Hemeroteca's whole span, from the day index (scripts/hemeroteca/dias.mjs). */
const RANGE=range as {from:string;to:string;publications:number;issues:number};
const yearOf=(iso:string)=>+iso.slice(0,4);

/** Explorar: a field for any date, which opens everything the Hemeroteca has from that day. */
function DayPicker({onPick,titled=true}:{onPick:(date:string)=>void;titled?:boolean}){
 const [value,setValue]=useState(''),field=useRef<HTMLInputElement>(null);
 const complete=/^\d{4}-\d{2}-\d{2}$/.test(value),valid=complete&&value>=RANGE.from&&value<=RANGE.to;
 const from=yearOf(RANGE.from),to=yearOf(RANGE.to);
 return <form className="day-picker" onSubmit={e=>{e.preventDefault();if(valid)onPick(value);else if(!complete){/* «Ver» with no date yet opens the calendar instead of sitting grey */try{field.current?.showPicker()}catch{field.current?.focus()}}}}>
  {titled&&<strong>{tr('Un día na hemeroteca','Un día en la hemeroteca')}</strong>}
  {/* Out of range, the description itself says why Ver stays off: no empty line kept in reserve, and about as long so the field does not move. */}
  <span id="day-picker-range" className={'day-picker-desc'+(complete&&!valid?' invalid':'')} role="status">{complete&&!valid?tr(`Esa data non está na hemeroteca: escolle unha entre ${from} e ${to} para ver o que saíu.`,`Esa fecha no está en la hemeroteca: elige una entre ${from} y ${to} para ver qué salió.`):tr(`Escolle unha data entre ${from} e ${to} e mira que xornais e revistas saíron ese día.`,`Elige una fecha entre ${from} y ${to} y mira qué periódicos y revistas salieron ese día.`)}</span>
  <div className="day-picker-row"><label className={'day-picker-field'+(value?' filled':'')}><input ref={field} type="date" min={RANGE.from} max={RANGE.to} value={value} onChange={e=>setValue(e.target.value)} aria-label={tr('Data','Fecha')} aria-describedby={complete&&!valid?'day-picker-range':undefined}/>{/* Android shows an empty date field as a bare arrow */}{!value&&<span aria-hidden="true">{tr('Escoller data','Elegir fecha')}</span>}<MaterialIcon name="calendar_month" size={24}/></label><button className="m3-filled-button inline" disabled={complete&&!valid}>{tr('Ver','Ver')}</button></div>
 </form>;
}

/** One number of one publication: [publication index, Galiciana path, number]. */
type Entry=[number,string,string,1?];
type Publication=[string,string,number];
const years=new Map<number,Promise<Record<string,Entry[]>>>();
let publications:Promise<Publication[]>|undefined;
const loadJson=(path:string)=>fetch(path).then(r=>{if(!r.ok)throw Object.assign(Error(tr('Non se puido cargar a lista dese día. Téntao de novo.','No se pudo cargar la lista de ese día. Vuelve a intentarlo.')),{status:r.status});return r.json()});
const yearFile=(y:number)=>{if(!years.has(y)){const p=loadJson(`./dias/${y}.json`).catch(e=>{years.delete(y);if(e.status===404)return {};throw e});years.set(y,p)}return years.get(y)!};
const shift=(iso:string,days:number)=>new Date(Date.parse(iso+'T12:00:00Z')+days*864e5).toISOString().slice(0,10);
interface Found {path:string;paper:string;publicationId:string;number:string;day:string;exact:boolean;order:number;monthOnly:boolean}
/** What came out that day and, for each paper that did not, the number still in circulation: a
 * daily's of up to three days before, a weekly's of the week, a monthly's of the month. */
async function dayContents(date:string,coversOnly=false):Promise<Found[]>{
 publications??=loadJson('./dias/publicacions.json').catch(e=>{publications=undefined;throw e});
 const earliest=coversOnly?date:shift(date,-91);
 const [list,...files]=await Promise.all([publications,...[...new Set([yearOf(earliest),yearOf(date)])].map(yearFile)]);
 const all:Record<string,Entry[]>={};for(const [i,file] of files.entries()){const y=i===0?yearOf(earliest):yearOf(date);for(const [md,entries] of Object.entries(file))all[`${y}-${md}`]=entries}
 const found=new Map<number,Found>();
 for(let back=0;back<=(coversOnly?0:91);back++){
  const day=shift(date,-back);
  for(const [p,path,number,monthOnly] of all[day]??[]){
   const pub=list[p];if(!pub||(coversOnly&&monthOnly)||found.has(p)||back>=pub[2])continue;
   // A magazine that gives only the month never «came out that day»: it is the month's number.
   found.set(p,{path,paper:identity(pub[1]),publicationId:pub[0],number,day,exact:back===0&&!monthOnly,order:p,monthOnly:!!monthOnly});
  }
 }
 if(coversOnly){
  const official=(i:Found)=>Number(/bolet[ií]n oficial/i.test(i.paper));
  return [...found.values()].sort((a,b)=>official(a)-official(b)||a.order-b.order);
 }
 return [...found.values()].sort((a,b)=>Number(b.exact)-Number(a.exact)||a.order-b.order);
}

/** Rotate among digitised daily newspapers that actually appeared on that date. */
async function varietyForDay(today:string,items:DayIssue[],signal:AbortSignal):Promise<DayIssue[]>{
 const daily=new Set(['2342','215','128','10043','157','3762','3144','172','147','182','74','922','200','146','170','120','71','1862','108','155','187','2883','4323','103','254','6863','99','3162','7962']);
 publications??=loadJson('./dias/publicacions.json').catch(e=>{publications=undefined;throw e});
 const pubs=await publications;
 return Promise.all(items.map(async issue=>{
  try{
   const y=issue.year,md=today.slice(5),file=await yearFile(y),entries=(file[md]??[]).filter(([p,path,,monthOnly])=>!monthOnly&&path!==issue.path&&daily.has(pubs[p]?.[0]));
   if(!entries.length)return issue;
   const [p,path,number]=entries[(Number(today.slice(8))+issue.years)%entries.length],pub=pubs[p];
   const work=await api<{pages?:{imageId?:string}[]}>(`work?path=${encodeURIComponent(path)}`,undefined,signal),imageId=work.pages?.[0]?.imageId;
   if(!imageId)return issue;
   return {...issue,path,imageId,mini:undefined,paper:identity(pub[1]),publicationId:pub[0],label:number?`Número ${number}`:'',day:`${y}-${md}`,exact:true};
  }catch{signal.throwIfAborted();return issue}
 }));
}

/** A front page asked for only when its card is on screen, three at a time, and kept for good. */
const COVER='gdpeto-portada-';
const coverQueue:(()=>Promise<void>)[]=[];let coverBusy=0;
function nextCover(){while(coverBusy<3&&coverQueue.length){coverBusy++;void coverQueue.shift()!().finally(()=>{coverBusy--;nextCover()})}}
/** Asks for an issue's cover only while its card is near: a card passed at speed gives its turn to the ones on screen. */
export function useCover(path:string){
 const ref=useRef<HTMLButtonElement>(null);
 const [imageId,setImageId]=useState<string|null>(()=>{try{return localStorage.getItem(COVER+path)}catch{return null}});
 // 17 dec (critique F4): until the cover is asked and answered the card waits; only a cover that cannot come says «Sen miniatura».
 const [settled,setSettled]=useState(()=>!!imageId||holdBackground());
 useEffect(()=>{if(imageId||!ref.current)return;let live=true,near=false,queued=false;const io=new IntersectionObserver(entries=>{near=entries[entries.length-1].isIntersecting;if(!near||queued)return;queued=true;
  // 19 dec (critique F1): one failed answer from Galiciana no longer leaves «Sen miniatura» for good; the card keeps waiting and asks again twice (2.5 s, 6 s) before it settles.
  const ask=async(attempt:number)=>{if(!live)return;if(!near&&!attempt){queued=false;return}try{const w=await api<{pages?:{imageId?:string}[]}>('work?path='+encodeURIComponent(path));const id=w?.pages?.[0]?.imageId;if(id){try{localStorage.setItem(COVER+path,id)}catch{/* only the cache is lost */}if(live)setImageId(id)}if(live)setSettled(true)}catch{if(attempt<2&&live)setTimeout(()=>{if(!live)return;coverQueue.push(()=>ask(attempt+1));nextCover()},attempt?6000:2500);else if(live)setSettled(true)}};
  coverQueue.push(()=>ask(0));nextCover()},{rootMargin:'200px'});
  io.observe(ref.current);return()=>{live=false;io.disconnect()}},[path,imageId]);
 return [ref,imageId,settled] as const;
}
const monthName=(iso:string)=>dayName(iso,true).replace(/^\d+ de /,'');
/** Dates as the rest of the app writes them: «2 de decembro». The year only when it is not the asked day's (the title says it). */
function IssueCard({issue,year,onOpen}:{issue:Found;year:string;onOpen:(hit:Hit)=>void}){
 const [ref,imageId,settled]=useCover(issue.path);
 const number=issue.number&&tr(`Número ${issue.number}`,`Número ${issue.number}`),full=issue.monthOnly?monthName(issue.day):dayName(issue.day,true);
 const label=issue.exact?number:[number,issue.monthOnly||!issue.day.startsWith(year)?full:dayName(issue.day)].filter(Boolean).join(', ');
 // The viewer's title keeps its old form: saved pages and the viewer read the date back from it.
 const hit:Hit={path:issue.path,position:1,imageId,title:`${issue.paper} · ${[number,issue.monthOnly?full:issue.day.split('-').reverse().join('/')].filter(Boolean).join(' · ')}`,parentTitle:issue.paper,snippets:[]};
 return <button ref={ref} className="day-page-issue" data-place={issue.path} onClick={()=>{void store.rememberReading(hit).catch(()=>{});onOpen(hit)}}>
  <Thumbnail src={thumb({imageId})} waiting={!settled||!!imageId} title={tr(`Portada de ${issue.paper}`,`Portada de ${issue.paper}`)}/>
  <strong title={issue.paper}>{paperName(issue.paper)}</strong>
  {label&&<small>{label}</small>}
 </button>;
}

/** The days read in this visit: coming back to one draws it whole at once, so it keeps its place. */
const daysRead=new Map<string,Found[]>(),dayKey=(date:string,coversOnly:boolean)=>date+(coversOnly?'|portadas':'');
/** Everything the Hemeroteca has from one day: what came out, then what was still in circulation. */
export function DayPage({date,coversOnly=false,onBack,onOpen,onPick}:{coversOnly?:boolean;date:string;onBack:()=>void;onOpen:(hit:Hit)=>void;onPick:(date:string)=>void}){
 const kept=daysRead.get(dayKey(date,coversOnly)),[data,setData]=useState<Found[]|undefined>(kept),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const valid=/^\d{4}-\d{2}-\d{2}$/.test(date);
 useEffect(()=>{if(!valid)return;let live=true;setData(daysRead.get(dayKey(date,coversOnly)));setError('');void dayContents(date,coversOnly).then(d=>{daysRead.set(dayKey(date,coversOnly),d);if(live){setData(d);/* 15 dec: the day the reader chose: the issues that came out that day get their page index ready, in one batch */indexesAhead(d.filter(i=>i.exact).map(i=>i.path))}}).catch(e=>{if(live)setError(errorText(e))});return()=>{live=false}},[date,coversOnly,retry]);
 useContentArrival(!!data,'.day-page :is(.day-page-heading,.day-page-issue)');
 const title=valid?dayName(date,true):tr('Un día na hemeroteca','Un día en la hemeroteca');
 const exact=data?.filter(i=>i.exact)??[],before=data?.filter(i=>!i.exact)??[];
 const grid=(items:Found[])=><div className="day-page-grid">{items.map(issue=><IssueCard key={issue.path} issue={issue} year={date.slice(0,4)} onOpen={onOpen}/>)}</div>;
 return <><PageTitle title={title} onBack={onBack}/><div className="content day-page">
  {!valid?<DayPicker onPick={onPick} titled={false}/>
  :error?<Status error={error} retry={()=>setRetry(n=>n+1)} remote/>
  :!data?<p className="muted" role="status">{tr('Buscando o que saíu ese día…','Buscando lo que salió ese día…')}</p>
  :!data.length&&coversOnly?<p>{tr('Non hai portadas dese día.','No hay portadas de ese día.')}</p>
  :!data.length?<p>{tr('A hemeroteca de Galiciana non ten ningún número dese día nin dos anteriores.','La hemeroteca de Galiciana no tiene ningún número de ese día ni de los anteriores.')}</p>
  :<>
   {exact.length>0&&<section aria-labelledby="day-exact"><h2 id="day-exact" className="day-page-heading">{coversOnly?`Portadas · ${exact.length}`:tr(`Saíron ese día · ${exact.length}`,`Salieron ese día · ${exact.length}`)}</h2>{grid(exact)}</section>}
   {before.length>0&&<section aria-labelledby="day-before"><h2 id="day-before" className="day-page-heading">{tr(`Aínda circulaban · ${before.length}`,`Aún circulaban · ${before.length}`)}</h2><p className="day-page-note">{tr('Exemplares anteriores que seguían en circulación.','Ejemplares anteriores que seguían en circulación.')}</p><details className="day-criteria folds"><summary>{tr('Como se escolle?','¿Cómo se elige?')}</summary><div className="fold"><div><p>{tr('O último número de antes: do diario, de ata tres días; do semanario, da semana; da revista, do seu mes ou trimestre.','El último número de antes: del diario, de hasta tres días; del semanario, de la semana; de la revista, de su mes o trimestre.')}</p></div></div></details>{grid(before)}</section>}
  </>}
 </div></>;
}
