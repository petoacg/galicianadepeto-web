import {MAX_CROP, type Reco, type Zone} from './recoData';
import {frameOf, staticCrop} from './recoFrame';
import {jpegUrl} from './pageImages';
import {workForSearch} from './works';
import {tr} from './i18n';

/** Keep the 4:3 crop within the gateway's per-card allowance, including base64. */
function fromImage(source: CanvasImageSource, W: number, H: number, zone?: Zone) {
  if (!W || !H) return;
  const {left, top, w, h} = frameOf(zone, W, H);
  const out = document.createElement('canvas');
  for (let width = Math.min(600, w); width >= 8; width = Math.round(width * .8)) {
    out.width = Math.round(width); out.height = Math.round(width * .75);
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#E8E2D4'; ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(source, left, top, w, h, 0, 0, out.width, out.height);
    for (const quality of [.84, .74, .64, .54]) {
      const url = out.toDataURL('image/jpeg', quality);
      if (url.length <= MAX_CROP) return url;
    }
  }
}

async function fromGateway(src: string, zone?: Zone) {
  const response = await fetch('/api/media?url=' + encodeURIComponent(src));
  if (!response.ok) return;
  const bitmap = await createImageBitmap(await response.blob());
  try { return fromImage(bitmap, bitmap.width, bitmap.height, zone); }
  finally { bitmap.close(); }
}

export async function cropZone(img: HTMLImageElement, zone: Zone) {
  try { return fromImage(img, img.naturalWidth, img.naturalHeight, zone); }
  catch { /* Direct originals may taint the canvas. */ }
  const src = img.currentSrc || img.src;
  const id = /[?&]idImagen=(\d{1,12})(?:&|$)/.exec(src)?.[1];
  if (id) return fromGateway(jpegUrl(id), zone);
  if (/^https:\/\//.test(src)) return fromGateway(src, zone);
}

// Only the selected cards. Decode one scan at a time, never in the reader's Inicio.
// Nothing is sent to publish until all previews are ready.
export async function prepareCards(items: Reco[], onProgress?: (place: number, total: number) => void) {
  const ready: Reco[] = [];
  for (const item of items) {
    onProgress?.(ready.length + 1, items.length);
    const r = {...item};
    ready.push(r);
    if (r.crop || staticCrop(r)) continue;
    try {
      const position = r.whole ? 1 : r.position;
      const id = (!r.whole && r.imageId) || (await workForSearch(r.path)).pages.find(p => p.position === position)?.imageId;
      if (id) {
        if (!r.whole) r.imageId = id;
        r.crop = await fromGateway(jpegUrl(id), r.zones[0]);
      }
    } catch { /* Identify the card below, keeping the previous publication intact. */ }
    if (!r.crop) throw Error(tr(
      `Non se puido preparar a miniatura do posto ${ready.length}. Non se publicou nada. Volve tentalo.`,
      `No se pudo preparar la miniatura del puesto ${ready.length}. No se ha publicado nada. Vuelve a intentarlo.`));
  }
  return ready;
}
