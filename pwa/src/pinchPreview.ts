import {clampZoom} from './viewerGeometry';

type Point={x:number;y:number};
export type PinchPreview={element:HTMLElement;layer:HTMLElement|null;base:number;anchor:Point;start:Point;zoom:number;point:Point};

export function begin(area:HTMLElement,midpoint:Point,anchor:Point,zoom:number,layer:HTMLElement|null):PinchPreview|undefined{
 const element=area.querySelector<HTMLElement>('.facsimile');if(!element)return;
 const image=element.getBoundingClientRect(),view=area.getBoundingClientRect(),start={x:midpoint.x-view.left,y:midpoint.y-view.top};
 element.style.transformOrigin=`${anchor.x*image.width}px ${anchor.y*image.height}px`;
 if(layer){const rect=layer.getBoundingClientRect();layer.style.transformOrigin=`${image.left+anchor.x*image.width-rect.left}px ${image.top+anchor.y*image.height-rect.top}px`}
 return {element,layer,base:zoom,anchor,start,zoom,point:start};
}
export function update(p:PinchPreview,value:number,point:Point){
 const zoom=clampZoom(value),transform=`translate(${point.x-p.start.x}px,${point.y-p.start.y}px) scale(${zoom/p.base})`;
 p.element.style.transform=transform;if(p.layer)p.layer.style.transform=transform;p.zoom=zoom;p.point=point;
}
export function finish(p:PinchPreview,apply:(zoom:number,anchor:Point,point:Point)=>void){
 p.element.style.removeProperty('transform');p.element.style.removeProperty('transform-origin');
 if(p.layer){p.layer.style.removeProperty('transform');p.layer.style.removeProperty('transform-origin')}
 apply(p.zoom,p.anchor,p.point);
}
