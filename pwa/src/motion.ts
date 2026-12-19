/** A duration from the stylesheet in milliseconds. The build writes «220ms» as «.22s», so both units count. */
export const msOf=(raw:string)=>{const text=raw.trim(),value=parseFloat(text);return Number.isFinite(value)?(/[\d.]s$/i.test(text)&&!/ms$/i.test(text)?value*1000:value):undefined};
/** The motion token as the page has it now, or the fallback when it is missing. */
export const motionDuration=(token:string,fallback:number)=>msOf(getComputedStyle(document.documentElement).getPropertyValue(token))??fallback;
