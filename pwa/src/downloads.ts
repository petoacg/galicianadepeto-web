import {tr} from './i18n';
import type {Hit} from './types';
import {api,original} from './api';
export function downloadBytes(bytes:Uint8Array|Blob,name:string,type='application/octet-stream'){const blob=bytes instanceof Blob?bytes:new Blob([bytes as BlobPart],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}
const pageFile=(hit:Hit)=>hit.pdfPage?`galiciana-${hit.path}-pdf-${hit.pdfPage}`:`galiciana-${hit.path}-${hit.position}`;
async function pdfBytes(hit:Hit):Promise<Uint8Array>{
 if(!hit.imageId)throw Error(tr('Non se puido identificar o PDF.','No se pudo identificar el PDF.'));
 const read=async(url:string)=>{const response=await fetch(url);if(!response.ok)throw Error('PDF unavailable');const bytes=new Uint8Array(await response.arrayBuffer());if(!new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-'))throw Error('PDF unavailable');return bytes};
 try{return await read(original(hit))}catch{return read('/api/pdf?imageId='+encodeURIComponent(hit.imageId))}
}
export async function imageBytes(hit:Hit){if(hit.pdfPage){const [{renderPdfJpeg},bytes]=await Promise.all([import('./PdfReader'),pdfBytes(hit)]);return renderPdfJpeg(bytes,hit.pdfPage)}const params=new URLSearchParams({path:hit.path,position:String(hit.position)});if(hit.imageId)params.set('imageId',hit.imageId);const r=await fetch('/api/image?'+params);if(!r.ok){const data=await r.json().catch(()=>({}));throw Error(data.error||tr('Non se puido descargar a imaxe orixinal.','No se pudo descargar la imagen original.'))}return new Uint8Array(await r.arrayBuffer())}
export async function jpegDownload(hit:Hit){const bytes=await imageBytes(hit);if(bytes[0]===255&&bytes[1]===216){downloadBytes(bytes,`${pageFile(hit)}.jpg`,'image/jpeg');return;}const blob=new Blob([bytes as BlobPart]);const bitmap=await createImageBitmap(blob);const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d')!.drawImage(bitmap,0,0);bitmap.close();const jpeg=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error(tr('Non se puido converter a JPEG.','No se pudo convertir a JPEG.'))),'image/jpeg',0.95));downloadBytes(jpeg,`${pageFile(hit)}.jpg`)}
export async function pdfDownload(hits:Hit[],progress?:(n:number)=>void,source?:{
 font:()=>Promise<ArrayBuffer>; image:(hit:Hit)=>Promise<Uint8Array>; ocr:(hit:Hit)=>Promise<string>
}){const hasImagePages=hits.some(hit=>!hit.pdfPage);const [{PDFDocument,rgb},fontkitModule]=await Promise.all([import('pdf-lib'),hasImagePages?import('@pdf-lib/fontkit'):Promise.resolve(undefined)]);const pdf=await PDFDocument.create();if(fontkitModule)pdf.registerFontkit(fontkitModule.default);const fontBytes=hasImagePages?source?await source.font():await fetch('/fonts/NotoSans-Regular.ttf').then(response=>{if(!response.ok)throw Error(tr('Non se puido cargar a fonte do PDF.','No se pudo cargar la fuente del PDF.'));return response.arrayBuffer()}):undefined;const font=fontBytes?await pdf.embedFont(fontBytes,{subset:true}):undefined;const documents=new Map<string,Awaited<ReturnType<typeof PDFDocument.load>>>();let withoutOcr=0;for(const [index,hit] of hits.entries()){if(hit.pdfPage){let document=documents.get(hit.path);if(!document){document=await PDFDocument.load(await pdfBytes(hit));documents.set(hit.path,document)}const [page]=await pdf.copyPages(document,[hit.pdfPage-1]);pdf.addPage(page);progress?.(index+1);continue}const bytes=await (source?.image??imageBytes)(hit);const image=bytes[0]===255?await pdf.embedJpg(bytes):await pdf.embedPng(bytes);const page=pdf.addPage([image.width,image.height]);page.drawImage(image,{x:0,y:0,width:image.width,height:image.height});let text='';try{text=source?await source.ocr(hit):(await api<{ocrText?:string}>('page?'+new URLSearchParams({path:hit.path,position:String(hit.position),imageId:hit.imageId||'',query:''}))).ocrText||''}catch{/* counted below when no OCR */}if(text&&font){if(text.length>2*1024*1024)throw Error(tr('O OCR é demasiado extenso para incluílo completo neste PDF.','El OCR es demasiado extenso para incluirlo completo en este PDF.'));const lines=text.replaceAll('\0',' ').split(/\r?\n/).flatMap((s:string)=>s.match(/.{1,120}/gu)||[]).filter(Boolean);if(lines.length>20000)throw Error('El OCR contiene demasiadas líneas para incluirlo completo.');if(lines.length){const padding=Math.min(24,image.width*.02,image.height*.02);const maxWidth=Math.max(...lines.map(l=>font.widthOfTextAtSize(l,1)),1);const size=Math.min(10,(image.width-padding*2)/maxWidth,(image.height-padding*2)/(lines.length*1.4+.25));lines.forEach((line,i)=>page.drawText(line,{x:padding,y:image.height-padding-size-i*size*1.4,size,font,opacity:0,color:rgb(0,0,0)}))}}else withoutOcr++;progress?.(index+1)}downloadBytes(await pdf.save(),hits.length===1?`${pageFile(hits[0])}.pdf`:`galiciana-seleccion-${Date.now()}.pdf`,'application/pdf');return withoutOcr}

const clampNum=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));

/** Sizes of the caption added under a crop. The crop width is the only input; nothing else picks these numbers. */
export function fragmentStripLayout(cropWidth:number){
 const scale=cropWidth/390;
 const titleSize=clampNum(Math.round(16*scale),22,72);
 const metaSize=clampNum(Math.round(13*scale),18,56);
 const padX=Math.round(16*scale),padY=Math.round(16*scale),gap=Math.round(4*scale);
 const rule=clampNum(Math.round(2*scale),2,8);
 const titleLine=Math.round(titleSize*1.25),metaLine=Math.round(metaSize*1.3);
 const stripHeight=padY+titleLine+gap+metaLine+padY;
 return {scale,padX,padY,gap,titleSize,metaSize,titleLine,metaLine,rule,stripHeight};
}

function clipLine(ctx:CanvasRenderingContext2D,text:string,max:number){
 if(max<=0)return '';
 if(ctx.measureText(text).width<=max)return text;
 const ellipsis='…';
 let low=0,high=text.length;
 while(low<high){
  const mid=(low+high+1)>>1;
  if(ctx.measureText(text.slice(0,mid)+ellipsis).width<=max)low=mid;else high=mid-1;
 }
 return (low?text.slice(0,low):'')+ellipsis;
}

/** The publication name is never cut. Words move to the next line; a word wider than the strip shrinks the type until it fits. */
function titleLines(ctx:CanvasRenderingContext2D,text:string,max:number,size:number,face:string){
 const words=text.trim().split(/\s+/).filter(Boolean);
 let next=size;
 if(max>0&&words.length){
  while(next>16){
   ctx.font=`600 ${next}px ${face}`;
   if(words.every(word=>ctx.measureText(word).width<=max))break;
   next-=1;
  }
 }
 ctx.font=`600 ${next}px ${face}`;
 if(!words.length||max<=0)return {size:next,lines:words.length?[text.trim()]:['']};
 const lines:string[]=[];
 let line='';
 for(const word of words){
  const candidate=line?`${line} ${word}`:word;
  if(ctx.measureText(candidate).width<=max){line=candidate;continue}
  if(line)lines.push(line);
  line=word;
 }
 if(line)lines.push(line);
 return {size:next,lines};
}

export const fragmentName=(hit:Hit)=>`galiciana-${hit.path}-${hit.position}-fragmento.jpg`;
/** The clipping as a JPEG blob (Overdrive A shows it before it is kept or shared). */
export async function fragmentJpeg(source:CanvasImageSource,image:{width:number;height:number},crop:{x:number;y:number;width:number;height:number},title:string,meta:string,caption=true,link=""):Promise<Blob>{
 const x=Math.max(0,Math.min(image.width-1,Math.round(crop.x)));
 const y=Math.max(0,Math.min(image.height-1,Math.round(crop.y)));
 const width=Math.max(1,Math.min(image.width-x,Math.round(crop.width)));
 const height=Math.max(1,Math.min(image.height-y,Math.round(crop.height)));
 const strip=caption?fragmentStripLayout(width):undefined;
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error(tr('Non se puido preparar o fragmento.','No se pudo preparar el fragmento.'));
 const face='Roboto, system-ui, sans-serif';
 const max=strip?Math.max(0,width-strip.padX*2):0;
 const titleBlock=strip?titleLines(ctx,title,max,strip.titleSize,face):undefined;
 const titleLine=titleBlock?Math.round(titleBlock.size*1.25):0;
 const urls:string[]=[]
 if(strip&&link){
  ctx.font='400 '+strip.metaSize+'px '+face
  let row=''
  for(const char of link){
   if(row&&ctx.measureText(row+char).width>max){urls.push(row);row=''}
   row+=char
  }
  if(row)urls.push(row)
 }
 const linkStep=strip?Math.ceil(strip.metaSize*1.35):0
 const extra=urls.length*linkStep+(titleBlock?Math.max(0,titleBlock.lines.length-1)*titleLine:0);
 canvas.width=width;canvas.height=height+(strip?.stripHeight??0)+extra;
 ctx.drawImage(source,x,y,width,height,0,0,width,height);
 if(strip&&titleBlock){
  ctx.fillStyle='#F7F4EE';
  ctx.fillRect(0,height,width,strip.stripHeight+extra);
  ctx.fillStyle='#E0D8CC';
  ctx.fillRect(0,height,width,strip.rule);
  ctx.textBaseline='top';
  ctx.font=`600 ${titleBlock.size}px ${face}`;
  ctx.fillStyle='#1C1915';
  titleBlock.lines.forEach((line,i)=>ctx.fillText(line,strip.padX,height+strip.padY+i*titleLine));
  ctx.font=`500 ${strip.metaSize}px ${face}`;
  ctx.fillStyle='#4A453E';
  urls.forEach((url,i)=>ctx.fillText(url,strip.padX,height+strip.padY+titleBlock.lines.length*titleLine+strip.gap+(i+1)*linkStep,max))
  ctx.fillText(clipLine(ctx,meta,max),strip.padX,height+strip.padY+titleBlock.lines.length*titleLine+strip.gap);
 }
 return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error(tr('Non se puido converter a JPEG.','No se pudo convertir a JPEG.'))),'image/jpeg',0.95));
}
