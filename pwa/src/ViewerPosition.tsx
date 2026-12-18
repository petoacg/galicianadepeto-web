import {useEffect, useRef} from 'react';

/** Position indicators for touch readers; the document remains the gesture surface. */
export function ViewerPosition({viewport}:{viewport:React.RefObject<HTMLDivElement|null>}) {
  const horizontal=useRef<HTMLSpanElement>(null), vertical=useRef<HTMLSpanElement>(null), container=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const area=viewport.current, layer=container.current;
    if(!area||!layer)return;
    const fingers=new Set<number>();
    let timer=0, frame=0, active=false;
    const measure=()=>{
      frame=0;
      for(const [bar,visible,total,offset,axis] of [[horizontal.current,area.clientWidth,area.scrollWidth,area.scrollLeft,'x'],[vertical.current,area.clientHeight,area.scrollHeight,area.scrollTop,'y']] as const){
        if(!bar)continue;
        if(total<=visible+1){bar.hidden=true;continue}
        bar.hidden=false;
        const length=Math.max(24,visible*visible/total), travel=visible-length;
        const position=Math.max(0,Math.min(travel,offset/(total-visible)*travel));
        if(axis==='x'){bar.style.width=`${length}px`;bar.style.transform=`translateX(${position}px)`}
        else{bar.style.height=`${length}px`;bar.style.transform=`translateY(${position}px)`}
      }
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure)};
    const move=()=>{if(!fingers.size)return;clearTimeout(timer);active=true;layer.dataset.active='';schedule()};
    const down=(e:PointerEvent)=>{if(e.pointerType==='touch')fingers.add(e.pointerId)};
    const end=(e:PointerEvent)=>{fingers.delete(e.pointerId);if(!fingers.size&&active){clearTimeout(timer);timer=window.setTimeout(()=>{delete layer.dataset.active;active=false},200)}};
    const cancel=()=>{fingers.clear();clearTimeout(timer);delete layer.dataset.active;active=false};
    area.addEventListener('pointerdown',down);area.addEventListener('pointermove',move);area.addEventListener('pointerup',end);area.addEventListener('pointercancel',end);area.addEventListener('lostpointercapture',end);area.addEventListener('scroll',schedule,{passive:true});window.addEventListener('blur',cancel);
    const observer=new ResizeObserver(schedule);observer.observe(area);const page=area.querySelector('.facsimile');if(page)observer.observe(page);schedule();
    return()=>{clearTimeout(timer);cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('blur',cancel);area.removeEventListener('pointerdown',down);area.removeEventListener('pointermove',move);area.removeEventListener('pointerup',end);area.removeEventListener('pointercancel',end);area.removeEventListener('lostpointercapture',end);area.removeEventListener('scroll',schedule)};
  },[viewport]);
  return <div ref={container} className="viewer-position" aria-hidden="true"><span ref={horizontal} className="viewer-position-horizontal"/><span ref={vertical} className="viewer-position-vertical"/></div>;
}
