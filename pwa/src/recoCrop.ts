import {MAX_CROP, type Zone} from './recoData';

/** A small JPEG of the same 4:3 window shown in the recommendation card. */
export async function cropZone(img: HTMLImageElement, zone: Zone): Promise<string | undefined> {
  const fromImage = (source: CanvasImageSource, W: number, H: number) => {
    if (!W || !H) return;
    let w = Math.max(zone.w * W * 1.3, W * .22), h = zone.h * H * 1.3;
    if (w / h > 4 / 3) h = w * 3 / 4; else w = h * 4 / 3;
    const k = Math.min(1, W / w, H / h); w *= k; h *= k;
    const left = Math.max(0, Math.min(W - w, (zone.x + zone.w / 2) * W - w / 2));
    const top = Math.max(0, Math.min(H - h, (zone.y + zone.h / 2) * H - h / 2));
    const width = w, height = width * 3 / 4;
    for (let outWidth = Math.min(600, width); outWidth >= 8; outWidth = Math.round(outWidth * .8)) {
      const out = document.createElement('canvas');
      out.width = Math.round(outWidth); out.height = Math.round(outWidth * 3 / 4);
      const ctx = out.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#E8E2D4'; ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(source, left, top, width, height, 0, 0, out.width, out.height);
      for (const quality of [.8, .68, .56, .44]) {
        const url = out.toDataURL('image/jpeg', quality);
        if (url.length <= MAX_CROP) return url;
      }
    }
  };
  try { return fromImage(img, img.naturalWidth, img.naturalHeight); }
  catch { /* A direct Galiciana image taints the canvas; ask the same page through the gateway. */ }
  const src = img.currentSrc || img.src;
  if (!/^https:\/\//.test(src)) return;
  const response = await fetch('/api/media?url=' + encodeURIComponent(src));
  if (!response.ok) return;
  const bitmap = await createImageBitmap(await response.blob());
  try { return fromImage(bitmap, bitmap.width, bitmap.height); }
  finally { bitmap.close(); }
}
