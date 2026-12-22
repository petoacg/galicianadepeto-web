import {keyboardInput} from './layers';

/** A duration from the stylesheet in milliseconds. The build writes «220ms» as «.22s», so both units count. */
export const msOf=(raw:string)=>{const text=raw.trim(),value=parseFloat(text);return Number.isFinite(value)?(/[\d.]s$/i.test(text)&&!/ms$/i.test(text)?value*1000:value):undefined};
/** The motion token as the page has it now, or the fallback when it is missing. */
export const motionDuration=(token:string,fallback:number)=>msOf(getComputedStyle(document.documentElement).getPropertyValue(token))??fallback;

/**
 * The two curves of the app, the same as --ease-out and --ease-drawer: `out` for what appears or answers, `move` for
 * what travels or unfolds. `hold` is only for the screen that is being left while the next one is built: it keeps its
 * light at first, so a quick phone never shows an empty frame.
 */
export const EASE={out:'cubic-bezier(.22,1,.36,1)',move:'cubic-bezier(.33,.86,.45,1)',hold:'cubic-bezier(.4,0,1,1)'};
export const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Nothing travels: the system asks for less motion, or the keyboard moved the interface. */
export const stillMotion=()=>keyboardInput()||reducedMotion();
/** Delays of a group that arrives together: each gap is shorter than the one before, so it reads as one wave. */
export const WAVE=[0,42,78,108,132,150];
