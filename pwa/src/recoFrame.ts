import type {Reco, Zone} from './recoData';

/** The same 4:3 window for the published card, admin preview and uncropped legacy scans. */
export function frameOf(z: Zone | undefined, W: number, H: number) {
  if (!z) return {left: Math.max(0, (W - H * 4 / 3) / 2), top: 0, w: Math.min(W, H * 4 / 3), h: Math.min(H, W * .75)};
  let w = Math.max(z.w * W * 1.3, W * .22), h = z.h * H * 1.3;
  if (w / h > 4 / 3) h = w * 3 / 4; else w = h * 4 / 3;
  const k = Math.min(1, W / w, H / h); w *= k; h *= k;
  const left = Math.max(0, Math.min(W - w, (z.x + z.w / 2) * W - w / 2));
  const top = Math.max(0, Math.min(H - h, (z.y + z.h / 2) * H - h / 2));
  return {w, h, left, top};
}

// A static preview belongs only to that scan and framing, regardless of order or caption.
export function frameKey(r: Reco) {
  const z = r.zones[0];
  return [r.imageId, ...(z ? [z.x,z.y,z.w,z.h].map(v => Math.round(v * 1e6)) : [])].join('-');
}
export function staticCrop(r: Reco) {
  const files = (globalThis as {gdpCrops?: Record<string, string>}).gdpCrops;
  return !r.whole && r.imageId && r.zones.length ? files?.[frameKey(r)] : undefined;
}
