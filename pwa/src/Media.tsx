import './Media.css';
import {tr} from './i18n';
import {useEffect,useRef,useState} from 'react';
import {api,BASE,friendlyError} from './api';
import {External,MaterialIcon} from './components';
import {holdBackground} from './network';

/** One recording of a catalogue record: a side of a disc, or a film. */
export interface MediaCopy {path:string;label:string;kind:string}
interface Playable {media?:string;sources?:string[]}

/* The address of each file costs one small request; it is kept for the visit, never a failure. */
const known=new Map<string,Promise<string[]>>();
const sourcesOf=(path:string)=>{
 let asked=known.get(path);
 if(!asked){
  // Galiciana sometimes fails the first request of a session: it is asked again twice before the reader is told, as the viewer does.
  const ask=(attempt:number):Promise<string[]>=>api<Playable>('work?path='+encodeURIComponent(path)).then(w=>{if(!w.sources?.length)throw Error('Galiciana no devolvió la grabación.');return w.sources}).catch(e=>{if(attempt>=2)throw e;return new Promise(r=>setTimeout(r,700*(attempt+1))).then(()=>ask(attempt+1))});
  asked=ask(0);
  known.set(path,asked);asked.catch(()=>known.delete(path));
 }
 return asked;
};
const clock=(s:number)=>{const t=Math.max(0,Math.floor(s)),h=Math.floor(t/3600),m=Math.floor(t/60)%60;return (h?`${h}:${String(m).padStart(2,'0')}`:m)+':'+String(t%60).padStart(2,'0')};
/** «Pista 2 - Canto d'arrieiro» → the name; Galiciana's generic words («Audio», «Obxecto dixital») say nothing and give way. */
export function trackName(label:string,index:number,total:number,title:string):string{
 const own=label.replace(/^\s*pista\s*\d+\s*[-–:.]?\s*/i,'').trim();
 if(own&&!/^(?:audio|v[ií]deo|obxecto di[xg]ital|objeto digital|gravaci[oó]ns? sonora|grabaci[oó]n sonora|copia di[xg]ital)$/i.test(own))return own;
 return total>1?tr(`Gravación ${index+1}`,`Grabación ${index+1}`):title;
}
const original=(path:string)=>`${BASE}/es/catalogo_imagenes/grupo.do?path=${encodeURIComponent(path)}`;

function Failed({path,kind,retry}:{path:string;kind:'audio'|'video';retry:()=>void}){
 return <div className="media-failed" role="alert"><p>{kind==='audio'?tr('Non se puido reproducir a gravación. Comproba a conexión e téntao de novo.','No se pudo reproducir la grabación. Comprueba la conexión y vuelve a intentarlo.'):tr('Non se puido reproducir o vídeo. Comproba a conexión e téntao de novo.','No se pudo reproducir el vídeo. Comprueba la conexión y vuelve a intentarlo.')}</p><div><button type="button" className="button secondary" onClick={retry}>{'Reintentar'}</button><External href={original(path)}>{'Abrir en Galiciana'}</External></div></div>;
}

/** The file of one recording: its addresses in order (the second is the spare), and a way to ask again. */
function useSource(path:string){
 const [found,setFound]=useState<{path:string;list:string[]}>(),[at,setAt]=useState(0),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let live=true;setAt(0);setFailed(false);sourcesOf(path).then(list=>{if(live)setFound({path,list})}).catch(e=>{friendlyError(String(e));if(live)setFailed(true)});return()=>{live=false}},[path,attempt]);
 const list=found?.path===path?found.list:undefined;
 return {src:failed?undefined:list?.[at],failed,retry:()=>setAttempt(n=>n+1),next:()=>{if(list&&at<list.length-1)setAt(at+1);else setFailed(true)}};
}

/** Discs: one player for all the sides, with the phone's own lock-screen controls. */
export function SoundPlayer({copies,title,creator}:{copies:MediaCopy[];title:string;creator?:string}){
 const audio=useRef<HTMLAudioElement>(null);
 const [current,setCurrent]=useState(0),[wanted,setWanted]=useState(false),[waiting,setWaiting]=useState(false),[time,setTime]=useState(0),[length,setLength]=useState(0),[canSeek,setCanSeek]=useState(false);
 const copy=copies[current],{src,failed,retry,next}=useSource(copy.path);
 const names=copies.map((c,i)=>trackName(c.label,i,copies.length,title)),name=names[current];
 const resumeAt=useRef(0);
 const play=()=>{const el=audio.current;setWanted(true);if(!el?.src)return;setWaiting(el.readyState<3);void el.play().catch(e=>{/* A refusal by the browser is not a broken file: the button waits for another tap. */if(e?.name==='NotAllowedError'){setWanted(false);setWaiting(false)}})};
 const pause=()=>{setWanted(false);setWaiting(false);audio.current?.pause()};
 const choose=(i:number)=>{if(i===current){if(wanted)pause();else play();return}audio.current?.pause();resumeAt.current=0;setTime(0);setLength(0);setCanSeek(false);setCurrent(i);setWanted(true);setWaiting(true)};
 // A new side, or the spare address of the same one, starts by itself only if the reader had asked to listen.
 useEffect(()=>{if(src&&wanted)play()},[src]);
 useEffect(()=>{if(failed){setWanted(false);setWaiting(false)}},[failed]);
 useEffect(()=>()=>{audio.current?.pause()},[]);
 const step=useRef({play,pause,choose,current});step.current={play,pause,choose,current};
 useEffect(()=>{
  const session=navigator.mediaSession;if(!session||!wanted||typeof MediaMetadata==='undefined')return;
  session.metadata=new MediaMetadata({title:name,artist:creator||'Galiciana',album:title});
  const set=(action:MediaSessionAction,run:(()=>void)|null)=>{try{session.setActionHandler(action,run)}catch{/* not every browser knows every action */}};
  set('play',()=>step.current.play());set('pause',()=>step.current.pause());
  set('previoustrack',current>0?()=>step.current.choose(step.current.current-1):null);
  set('nexttrack',current<copies.length-1?()=>step.current.choose(step.current.current+1):null);
 },[wanted,current,name]);
 useEffect(()=>()=>{const session=navigator.mediaSession;if(!session)return;session.metadata=null;for(const action of ['play','pause','previoustrack','nexttrack'] as const)try{session.setActionHandler(action,null)}catch{/* as above */}},[]);
 const seek=(to:number)=>{const el=audio.current;setTime(to);if(el)el.currentTime=to};
 const measure=(el:HTMLAudioElement)=>{setLength(Number.isFinite(el.duration)?el.duration:0);setCanSeek(el.seekable.length>0&&el.seekable.end(el.seekable.length-1)>0)};
 return <section className="sound-player" aria-label={tr('Escoitar a gravación','Escuchar la grabación')}>
  <audio ref={audio} src={src} preload={holdBackground()?'none':'metadata'}
   onLoadedMetadata={e=>{measure(e.currentTarget);if(resumeAt.current)e.currentTarget.currentTime=resumeAt.current}} onDurationChange={e=>measure(e.currentTarget)}
   onTimeUpdate={e=>{setTime(e.currentTarget.currentTime);if(e.currentTarget.currentTime)resumeAt.current=e.currentTarget.currentTime}} onPlaying={()=>setWaiting(false)} onWaiting={()=>setWaiting(true)}
   onPlay={()=>setWanted(true)} onPause={e=>{/* Headphones out, a call: the button tells the truth. */if(!e.currentTarget.ended&&e.currentTarget.readyState>2)setWanted(false)}}
   onEnded={()=>{resumeAt.current=0;if(current<copies.length-1)choose(current+1);else{setWanted(false);setTime(0)}}} onError={next}/>
  <div className="sound-now">
   <button type="button" className="sound-play" onClick={wanted?pause:play} disabled={failed} aria-label={wanted?tr(`Pausar ${name}`,`Pausar ${name}`):tr(`Escoitar ${name}`,`Escuchar ${name}`)}><MaterialIcon name={wanted?'pause':'play_arrow'} size={28}/></button>
   <div><strong>{name}</strong><small role="status">{waiting&&wanted?tr('Cargando o son…','Cargando el sonido…'):copies.length>1?tr(`Pista ${current+1} de ${copies.length}`,`Pista ${current+1} de ${copies.length}`):tr('Gravación sonora','Grabación sonora')}</small></div>
  </div>
  {failed?<Failed path={copy.path} kind="audio" retry={retry}/>:<div className="sound-line">
   <input type="range" min={0} max={Math.max(1,Math.floor(length))} step={1} value={Math.min(time,length||0)} disabled={!canSeek||!length} onChange={e=>seek(Number(e.target.value))} aria-label={tr('Momento da gravación','Momento de la grabación')} aria-valuetext={tr(`${clock(time)} de ${clock(length)}`,`${clock(time)} de ${clock(length)}`)}/>
   <div aria-hidden="true"><span>{clock(time)}</span><span>{length?clock(length):'–:––'}</span></div>
  </div>}
  {copies.length>1&&<ol className="sound-tracks">{names.map((n,i)=><li key={copies[i].path}><button type="button" aria-current={i===current?'true':undefined} onClick={()=>choose(i)}><MaterialIcon name={i===current?'graphic_eq':'play_arrow'}/><span>{n}</span></button></li>)}</ol>}
 </section>;
}

/** A film keeps the phone's own controls: full screen, casting and speed are where the hand expects them. */
export function VideoPlayer({copy,name,poster}:{copy:MediaCopy;name:string;poster?:string}){
 const {src,failed,retry,next}=useSource(copy.path),video=useRef<HTMLVideoElement>(null);
 useEffect(()=>()=>{video.current?.pause()},[]);
 return <section className="video-player record-cover film" aria-label={name}>
  {failed?<Failed path={copy.path} kind="video" retry={retry}/>:<video ref={video} src={src} poster={poster} controls playsInline preload={poster||holdBackground()?'none':'metadata'} aria-label={name} onError={()=>{if(src)next()}} onPlay={e=>{for(const other of document.querySelectorAll<HTMLMediaElement>('audio,video'))if(other!==e.currentTarget)other.pause()}}/>}
 </section>;
}

/** Everything a record has to listen to or watch. */
export default function MediaCopies({copies,title,creator,poster}:{copies:MediaCopy[];title:string;creator?:string;poster?:string}){
 const sound=copies.filter(c=>c.kind==='audio'),films=copies.filter(c=>c.kind==='video');
 return <div className="media-copies">{!!sound.length&&<SoundPlayer copies={sound} title={title} creator={creator}/>}{films.map((c,i)=>{const name=trackName(c.label,i,films.length,title);return <div key={c.path}>{films.length>1&&<h3>{name}</h3>}<VideoPlayer copy={c} name={name} poster={i?undefined:poster}/></div>})}</div>;
}
