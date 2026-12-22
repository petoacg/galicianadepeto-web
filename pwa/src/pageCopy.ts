/**
 * A still copy of the screen that is being left, exactly as it is seen: only what is in sight is copied, and what is
 * out of sight keeps its size, so a list of a thousand rows costs the same as a short one. It takes no taps and no focus.
 */
const NEAR=8;
/** These leave by themselves (useExit) or are not part of the page. */
const OWN='.m3-snackbar,.m3-menu,.m3-menu-scrim,.m3-sheet-scrim,.m3-dialog-scrim,.modal-backdrop,.clip-scrim,.pick-bar,.kept-search.away,dialog,script';
/** Would load, play or be found again; the same goes for a picture still on its way. */
const EMPTY='video,audio,iframe';
const NAMES=['id','name','data-place','data-cover','data-page-key','data-glide','data-hit-key','autofocus'];
const scrolled=new WeakMap<HTMLElement,[Element,number,number][]>(),sources=new WeakMap<HTMLElement,HTMLElement>();

/** What a picture takes from rules written for `img`, which its drawing would not match. */
const LOOK=['display','position','top','right','bottom','left','margin','flex','gridArea','width','height','objectFit','objectPosition','borderRadius','background','filter','opacity','transform','mixBlendMode'] as const;
/** The same picture, drawn: another `img` could ask for it again. A whole page is too big to draw in the frame of a tap, and it is held in memory already. */
function picture(of:HTMLImageElement){
 const w=of.naturalWidth,h=of.naturalHeight;
 if(!w||w*h>2e6)return of.cloneNode() as HTMLElement;
 const at=getComputedStyle(of),el=document.createElement('canvas'),scale=Math.min(1,Math.max(of.offsetWidth/w,of.offsetHeight/h)*devicePixelRatio);
 el.className=of.className;el.width=Math.max(1,Math.round(w*scale));el.height=Math.max(1,Math.round(h*scale));
 for(const name of LOOK)el.style[name]=at[name];
 try{el.getContext('2d')?.drawImage(of,0,0,el.width,el.height)}catch{/* a picture less in the copy */}
 return el;
}

export function pageCopy(main:HTMLElement,{bar=false,without}:{bar?:boolean;without?:HTMLElement}={}):HTMLElement{
 const holder=document.createElement('div'),table=document.createElement('div'),scrolls:[Element,number,number][]=[];
 holder.className='page-copy';holder.inert=true;holder.setAttribute('aria-hidden','true');table.className='page-copy-view';
 const moved=new DOMMatrixReadOnly(getComputedStyle(main).transform),right=innerWidth+NEAR,bottom=innerHeight+NEAR;
 const copyOf=(node:Node):Node|null=>{
  if(!(node instanceof Element))return node.nodeType===Node.TEXT_NODE?node.cloneNode():null;
  if(node.matches(OWN))return null;
  if(node instanceof SVGElement)return node.cloneNode(true);
  const r=node.getBoundingClientRect(),out=r.width>0&&r.height>0&&(r.bottom<-NEAR||r.top>bottom||r.right-moved.m41<-NEAR||r.left-moved.m41>right),empty=out||node.matches(EMPTY)||node instanceof HTMLImageElement&&!node.complete;
  const el=(empty&&node.matches('img,'+EMPTY)?document.createElement('span'):node instanceof HTMLImageElement?picture(node):node.cloneNode(false)) as HTMLElement;
  if(empty&&el.tagName==='SPAN')el.className=node.className;
  for(const name of NAMES)el.removeAttribute(name);
  // Inside the copy nothing enters again: it is a picture of what was there.
  el.style.animation='none';el.style.transition='none';
  if(empty){Object.assign(el.style,{boxSizing:'border-box',width:`${r.width}px`,height:`${r.height}px`,minHeight:'0',flex:'none',contentVisibility:'visible',visibility:'hidden'});return el}
  // The bars of the viewer may be on their way out already.
  if(node.matches('.viewer-top,.viewer-bottom'))el.style.opacity=getComputedStyle(node).opacity;
  if(node===without){el.style.visibility='hidden';sources.set(holder,el)}
  if(node instanceof HTMLCanvasElement){if(node.width&&node.height)try{(el as HTMLCanvasElement).getContext('2d')?.drawImage(node,0,0)}catch{/* a picture less in the copy */}}
  else if(node instanceof HTMLInputElement||node instanceof HTMLTextAreaElement)(el as HTMLInputElement).value=node.value;
  if(node!==main&&(node.scrollTop||node.scrollLeft))scrolls.push([el,node.scrollLeft,node.scrollTop]);
  for(const child of node.childNodes){const c=copyOf(child);if(c)el.append(c)}
  return el;
 };
 const app=main.parentElement!,shell=app.cloneNode(false) as HTMLElement;shell.removeAttribute('id');
 for(const child of app.children)if(child===main||child.matches('.connection,.update-banner')||bar&&child.matches('.bottom-nav')){
  const c=copyOf(child) as HTMLElement|null;if(!c)continue;
  if(child===main){c.classList.remove('arriving');c.style.removeProperty('pointer-events');c.removeAttribute('tabindex')}
  shell.append(c);
 }
 table.append(shell);holder.append(table);
 scrolls.push([table,0,scrollY]);scrolled.set(holder,scrolls);
 return holder;
}
/** Once it is in the page, its lists and the page itself are where they were. */
pageCopy.settle=(copy:HTMLElement)=>{for(const [el,left,top] of scrolled.get(copy)??[]){el.scrollTop=top;if(left)el.scrollLeft=left}};
/** The cover left out of the copy because it is the one flying. */
pageCopy.source=(copy:HTMLElement)=>sources.get(copy);
