import {Component,createRef,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {MaterialIcon,type IconSize} from './components';
import {EASE,WAVE,motionDuration,stillMotion} from './motion';

/**
 * What unfolds under its control. It opens like a drawer and pushes what is below; closing folds it back the
 * same way, a little faster. Turned round halfway it goes back from where it is (a transition, not keyframes).
 * Open from the start, it is simply there. A function as children is only called while there is something to show.
 */
export function Reveal({open,id,className='',children}:{open:boolean;id?:string;className?:string;children:ReactNode|(()=>ReactNode)}){
 const [kept,setKept]=useState(open),born=useRef(open);
 if(open&&!kept)setKept(true);
 useLayoutEffect(()=>{
  if(open||!kept)return;
  born.current=false;
  if(stillMotion()){setKept(false);return}
  const timer=setTimeout(()=>setKept(false),motionDuration('--motion-reveal-exit',240));
  return()=>clearTimeout(timer);
 },[open,kept]);
 if(!open&&!kept)return null;
 return <div id={id} className={'reveal'+(className&&' '+className)} data-open={open||undefined} data-moves={!born.current||undefined} inert={!open}><div>{typeof children==='function'?children():children}</div></div>;
}

/** The arrow of what unfolds in place: one icon that turns with it. */
export function Chevron({open,size=18}:{open:boolean;size?:IconSize}){return <span className="chevron" data-open={open||undefined} aria-hidden="true"><MaterialIcon name="expand_more" size={size}/></span>}

type Spot={node:HTMLElement;rect:DOMRect};
const gliding=new WeakMap<HTMLElement,Animation>();
const keyOf=(el:HTMLElement)=>el.dataset.place??el.dataset.glide??el.tagName+el.textContent;
const seen=(r:DOMRect)=>r.height>0&&r.bottom>0&&r.top<innerHeight;
/** A row that was far off screen comes in from near, not from there. */
const NEAR=240;

/**
 * A list whose rows move like pieces on a table: when one goes, is put back or changes place, the others slide
 * from where they are to where they belong, the one that goes fades where it was, and new ones arrive together.
 * `order` says which rows there are; `scope` is another list altogether (another folder, other words): nothing slides.
 * It only reads and moves what is on screen, and never holds a tap.
 */
export class Glide extends Component<{order:string;scope?:string;rows:string;className?:string;role?:string;/** Also when the list was empty before (no other arrival looks after it). */first?:boolean;children:ReactNode}>{
 private root=createRef<HTMLDivElement>();
 private items(){return Array.from(this.root.current?.querySelectorAll<HTMLElement>(this.props.rows)??[])}
 getSnapshotBeforeUpdate(before:Glide['props']):Map<string,Spot>|null{
  const {order,scope,first}=this.props;
  if(before.order===order||before.scope!==scope||!before.order&&!first||stillMotion())return null;
  return new Map(this.items().map(node=>[keyOf(node),{node,rect:node.getBoundingClientRect()}]));
 }
 componentDidUpdate(_before:unknown,_state:unknown,was:Map<string,Spot>|null){
  if(!was)return;
  const now=this.items(),kept=new Set<HTMLElement>(),moved=new Map<HTMLElement,number>(),duration=motionDuration('--motion-glide',320);
  for(const el of now)gliding.get(el)?.cancel();
  const spots=now.map(el=>({el,rect:el.getBoundingClientRect(),old:was.get(keyOf(el))}));
  let arriving=0;
  for(const {el,rect,old} of spots){
   if(old)kept.add(old.node);
   const holder=el.parentElement?.closest<HTMLElement>(this.props.rows),carried=holder?moved.get(holder)??0:0;
   if(!seen(rect)&&!(old&&seen(old.rect)))continue;
   if(!old){
    // Inside a block that is arriving too, the block brings it.
    if(holder&&!was.has(keyOf(holder)))continue;
    if(arriving<WAVE.length)el.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration,delay:WAVE[arriving++],easing:EASE.move,fill:'backwards'});
    continue;
   }
   const cap=(d:number)=>seen(old.rect)?d:Math.max(-NEAR,Math.min(NEAR,d));
   const dy=cap(old.rect.top-rect.top),dx=old.rect.left-rect.left;
   moved.set(el,dy);
   if(Math.abs(dy-carried)<1&&Math.abs(dx)<1)continue;
   gliding.set(el,el.animate([{transform:`translate(${holder?0:dx}px,${dy-carried}px)`},{transform:'none'}],{duration,easing:EASE.move}));
  }
  for(const [,{node,rect}] of was)if(!kept.has(node)&&seen(rect)&&![...was.values()].some(o=>o.node!==node&&!kept.has(o.node)&&o.node.contains(node)))this.fade(node,rect);
 }
 /** A still copy of the row that went, out of reach, fades where it was while the others close the gap. */
 private fade(node:HTMLElement,rect:DOMRect){
  const copy=node.cloneNode(true) as HTMLElement;
  for(const el of [copy,...copy.querySelectorAll<HTMLElement>('[id],[data-place],[data-cover],[data-page-key]')])for(const name of ['id','data-place','data-cover','data-page-key','data-glide'])el.removeAttribute(name);
  copy.inert=true;copy.setAttribute('aria-hidden','true');copy.classList.add('leaving-row');
  Object.assign(copy.style,{left:'0',top:'0',width:`${rect.width}px`,height:`${rect.height}px`});
  this.root.current?.append(copy);
  // A block that paints on its own (content-visibility) is also what «fixed» is measured from.
  const at=copy.getBoundingClientRect(),place=`translate(${rect.left-at.left}px,${rect.top-at.top}px)`;
  copy.animate([{opacity:1,transform:place},{opacity:0,transform:place+' scale(.98)'}],{duration:motionDuration('--motion-leave',160),easing:EASE.out,fill:'forwards'}).finished.finally(()=>copy.remove()).catch(()=>{});
 }
 render(){const {className='',role,children}=this.props;return <div ref={this.root} role={role} className={className||'glide'}>{children}</div>}
}
