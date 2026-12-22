export interface Point {x:number;y:number}
export interface Size {width:number;height:number}
export const clampZoom=(value:number)=>Math.max(1,Math.min(8,value));
/** Coordinates within the image, independent of its scale and centering margins. */
export function imageAnchor(point:Point,image:Size&{left:number;top:number}):Point {
 return {x:(point.x-image.left)/Math.max(1,image.width),y:(point.y-image.top)/Math.max(1,image.height)};
}
/** Keep the chosen image point under the moving pinch midpoint, including any reading clearance around the page. */
export function anchoredScroll(anchor:Point,point:Point,viewport:Size,image:Size,origin:Point={x:0,y:0},extent:Size=image):Point {
 return {
  x:Math.max(0,Math.min(Math.max(0,extent.width-viewport.width),origin.x+anchor.x*image.width-point.x)),
  y:Math.max(0,Math.min(Math.max(0,extent.height-viewport.height),origin.y+anchor.y*image.height-point.y)),
 };
}

/** Android and iOS take a swipe that starts this close to a side of the screen as «back»: the frame keeps its edges and handles out of it (14 dec), and in the viewer it does not turn the page (22 dec). */
export const CROP_GUTTER=28;
