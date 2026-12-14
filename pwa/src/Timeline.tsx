import {tr} from './i18n';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type React from 'react';
import type {Route} from './types';
import {MaterialIcon} from './components';
import range from './hemeroteca-rango.json';
import years from './anos.json';

const fmt=(n:number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');

/**
 * Overdrive B (12 dec, Pedro): «Liña do tempo». Every year of the Hemeroteca as a bar as tall as what
 * it holds (square root, so the thin early years still show). The strip scrolls under the finger with
 * the phone's own momentum and snaps year by year; whatever year sits on the centre line is read out
 * above, and «Ver o día máis cheo» opens that year's fullest day. From the keyboard it is one slider:
 * arrows a year, Page keys a decade. Nothing animates that the finger is not already moving.
 */
const YEARS=years as unknown as Record<string,[number,string]>;
const FIRST=+range.from.slice(0,4),LAST=+range.to.slice(0,4),MAX=Math.max(...Object.values(YEARS).map(v=>v[0]));
const STEP=10;/* px per year: bar 6 + gap 4 */
export function Timeline({navigate}:{navigate:(r:Route)=>void}){
 const all=Array.from({length:LAST-FIRST+1},(_,i)=>FIRST+i);
 const start=YEARS[String(new Date().getFullYear()-100)]?new Date().getFullYear()-100:1913;
 const [year,setYear]=useState(start),strip=useRef<HTMLDivElement>(null),frame=useRef(0);
 const [moved,setMoved]=useState(()=>{try{return localStorage.getItem('gdp-timeline-moved')==='1'}catch{return true}});
 const touched=()=>{if(moved)return;setMoved(true);try{localStorage.setItem('gdp-timeline-moved','1')}catch{/* shows again next visit */}};
 const place=(y:number,smooth=false)=>{const el=strip.current;if(!el)return;el.scrollTo({left:(y-FIRST)*STEP,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant' as ScrollBehavior})};
 useLayoutEffect(()=>place(start),[]);
 // Delight (14 dec): under the finger the strip ticks like a microfilm dial, one short pulse per decade crossed. Only while a finger
 // drives it (drag or its fling), never from keys or taps on a bar; phones without vibrate ignore it. 20 ms, not 8: Pedro felt nothing
 // on the Pixel 10 at 8. Not tied to reduced motion, which is about what moves on screen (Pedro, 14 dec: «20 ms y sin límite»).
 const finger=useRef(false),held=useRef(false),decade=useRef(Math.floor(start/10));
 const tick=(y:number)=>{const d=Math.floor(y/10);if(d===decade.current)return;decade.current=d;if(finger.current&&navigator.vibrate)navigator.vibrate(20)};
 const onScroll=()=>{if(frame.current)return;frame.current=requestAnimationFrame(()=>{frame.current=0;const el=strip.current;if(!el)return;const y=Math.max(FIRST,Math.min(LAST,FIRST+Math.round(el.scrollLeft/STEP)));tick(y);setYear(v=>v===y?v:y)})};
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
 const data=YEARS[String(year)],count=data?.[0]??0;
 const key=(e:React.KeyboardEvent)=>{const by:{[k:string]:number}={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageDown:-10,PageUp:10};let next=year;
  if(e.key in by)next=year+by[e.key];else if(e.key==='Home')next=FIRST;else if(e.key==='End')next=LAST;else return;
  e.preventDefault();next=Math.max(FIRST,Math.min(LAST,next));setYear(next);place(next)};
 const text=count?tr(`${year}: ${fmt(count)} ${count===1?'número':'números'}`,`${year}: ${fmt(count)} ${count===1?'número':'números'}`):tr(`${year}: sen números`,`${year}: sin números`);
 return <div className="timeline">
  <div className="timeline-readout" aria-hidden="true"><strong>{year}</strong><span>{count?`${fmt(count)} ${count===1?tr('número','número'):tr('números','números')}`:tr('Sen números','Sin números')}</span>{/* Critique 13 dec F16: until the line is first moved, it says that it moves. */!moved&&<em className="timeline-hint">{tr('Arrastra para cambiar de ano','Arrastra para cambiar de año')}</em>}</div>
  <div className="timeline-track">
   <div ref={strip} className="timeline-strip" onScroll={onScroll} tabIndex={0} role="slider" aria-label={tr('Liña do tempo da Hemeroteca','Línea del tiempo de la Hemeroteca')} aria-valuemin={FIRST} aria-valuemax={LAST} aria-valuenow={year} aria-valuetext={text} onKeyDown={e=>{touched();key(e)}} onPointerDown={touched} onTouchStart={()=>{finger.current=held.current=true}} onTouchEnd={()=>{held.current=false}} onScrollEnd={()=>{if(!held.current)finger.current=false}} onKeyDownCapture={()=>{finger.current=false}} onWheel={touched}>
    {all.map(y=>{const n=YEARS[String(y)]?.[0]??0,h=n?Math.max(3,Math.round(Math.sqrt(n/MAX)*72)):1;
     return <span key={y} className={'timeline-year'+(y===year?' on':Math.abs(y-year)<=2?' near':'')+(y%10===0?' decade':'')} style={{'--h':`${h}px`} as React.CSSProperties} onClick={()=>{setYear(y);place(y,true)}}>{y%10===0&&<small>{y}</small>}</span>})}
   </div>
   <span className="timeline-centre" aria-hidden="true"/>
  </div>
  <button type="button" className="text-button timeline-go" disabled={!data} onClick={()=>{const d=`${year}-${data![1]}`;if(d>=range.from&&d<=range.to)navigate({screen:'day',date:d})}}>{/* Critique 13 dec F16: «máis cheo» said nothing on its own. */tr(`Ver o día con máis números de ${year}`,`Ver el día con más números de ${year}`)}<MaterialIcon name="chevron_right" size={20}/></button>
 </div>;
}

