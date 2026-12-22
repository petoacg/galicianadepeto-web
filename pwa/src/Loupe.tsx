import {useLayoutEffect,useRef,useState} from 'react';
import type {MutableRefObject} from 'react';
import {EASE} from './motion';

/**
 * Overdrive C (12 dec): the reading loupe. While a finger rests on the page, a round lens
 * above it shows the print 2.2 times larger, the search marks included, so old small type can be
 * read without zooming the whole page. It follows the finger frame by frame and goes the moment the
 * finger lifts. It is drawn from the page already on screen: nothing is fetched, nothing waits.
 * It appears with a short grow from the fingertip; with reduced motion it is simply there.
 */
const SIZE=136,ZOOM=2.2,LIFT=96;
export function Loupe({x:x0,y:y0,src,marks,box,move}:{x:number;y:number;src:string;marks:string;box:DOMRect;move:MutableRefObject<((x:number,y:number)=>void)|null>}){
 const lens=useRef<HTMLDivElement>(null),[{x,y},setAt]=useState({x:x0,y:y0});
 // The viewer hands the finger's position straight to the lens, so only the lens is drawn again as it moves.
 useLayoutEffect(()=>{move.current=(nx,ny)=>setAt({x:nx,y:ny});return()=>{move.current=null}},[move]);
 useLayoutEffect(()=>{const el=lens.current;if(!el||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  el.animate([{transform:'scale(.9)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:140,easing:EASE.out})},[]);
 const r=SIZE/2,below=y-LIFT-r<8;
 const cx=Math.max(r+4,Math.min(innerWidth-r-4,x)),cy=below?y+LIFT:y-LIFT;
 // The point under the finger, in the page as shown, sits in the middle of the lens.
 const px=Math.max(0,Math.min(box.width,x-box.left)),py=Math.max(0,Math.min(box.height,y-box.top));
 return <div ref={lens} className="loupe" aria-hidden="true" style={{left:cx-r,top:cy-r,width:SIZE,height:SIZE,transformOrigin:`${x-(cx-r)}px ${y-(cy-r)}px`}}>
  <div className="loupe-page" style={{width:box.width*ZOOM,height:box.height*ZOOM,transform:`translate(${r-px*ZOOM}px,${r-py*ZOOM}px)`}}>
   <img src={src} alt="" draggable={false}/>
   {marks&&<div className="loupe-marks" dangerouslySetInnerHTML={{__html:marks}}/>}
  </div>
 </div>;
}
