/**
 * The last few page images of this visit, decoded and ready to draw (Android PageTurn).
 * Going back is instant and pages read ahead are ready when the reader gets there. Kept
 * in memory only, for the session: no document library is stored.
 */
export interface PageImage {url: string; width: number; height: number;
  /** The image that downloaded it, held while the page is kept. Optimize (13 dec): without it the browser
   * drops a large page from its memory as soon as nothing points to it, and a page read ahead was
   * downloaded a second time when the reader turned to it a few seconds later. */
  hold?: HTMLImageElement}

const keepLimit = () => (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData ? 5 : 9;
const images = new Map<string, PageImage>();
const reading = new Map<string, {image: HTMLImageElement; request: Promise<PageImage>}>();

// An image is the same page whatever number a source gave it, so the image id leads the key:
// correcting the number after the page index arrives must not download or redraw it again.
export const pageKey = (path: string, position: number, imageId?: string) => imageId ? `${path}|img:${imageId}` : `${path}|${position}|`;

// Proportions known before the page itself arrives: from its thumbnail in the results, or
// from the page of the same work seen last. The page is laid out at its final size from the
// first frame instead of settling a few pixels when the image lands.
const ratios = new Map<string, [number, number]>();
export function rememberRatio(key: string, width: number, height: number) {
  if (!(width > 1 && height > 1)) return;
  ratios.delete(key);
  ratios.set(key, [width, height]);
  if (ratios.size > 256) ratios.delete(ratios.keys().next().value!);
}
export const ratioHint = (path: string, imageId?: string) => (imageId && ratios.get('img:' + imageId)) || ratios.get('work:' + path);
export const imageIdOf = (src: string) => /(?:[?&]|%3F|%26)(?:id|idImagen)(?:=|%3D)(\d+)/.exec(src)?.[1];

// Keep a small raster of recently drawn miniatures. A swipe can draw it even with the HTTP cache disabled.
const thumbnails = new Map<string, HTMLCanvasElement>();
export function rememberThumbnail(image: HTMLImageElement) {
  const url = image.currentSrc, id = imageIdOf(url);
  if (!id || !/object-miniature\.do/i.test(url) || !image.naturalWidth || thumbnails.has(id)) return;
  const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight));
  const raster = document.createElement('canvas');
  raster.width = Math.max(1, Math.round(image.naturalWidth * scale));
  raster.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = raster.getContext('2d');
  if (!context) return;
  context.drawImage(image, 0, 0, raster.width, raster.height);
  thumbnails.set(id, raster);
  if (thumbnails.size > 16) thumbnails.delete(thumbnails.keys().next().value!);
}
export function cachedThumbnail(id?: string) { return id ? thumbnails.get(id) : undefined; }

export function cachedPage(key: string): PageImage | undefined {
  const image = images.get(key);
  if (image) { images.delete(key); images.set(key, image); }
  return image;
}

/** A page that could not be drawn is downloaded again, not taken from memory. */
export function forgetPage(key: string) {
  const image = images.get(key);
  images.delete(key);
  if (image?.url.startsWith('blob:')) URL.revokeObjectURL(image.url);
}

function keep(key: string, image: PageImage) {
  images.delete(key);
  images.set(key, image);
  const limit = keepLimit();
  while (images.size > limit) {
    const [oldest, old] = images.entries().next().value as [string, PageImage];
    images.delete(oldest);
    if (old.url.startsWith('blob:')) URL.revokeObjectURL(old.url);
  }
}

function loadImage(url: string, image = new Image()): Promise<PageImage> {
  return new Promise((resolve, reject) => {
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    image.onload = () => resolve({url, width: image.naturalWidth, height: image.naturalHeight, hold: image});
    image.onerror = () => reject(new Error('load'));
    image.src = url;
  });
}

const originalUrl = (id: string) =>
  `https://biblioteca.galiciana.gal/es/catalogo_imagenes/imagen_id.do?idImagen=${encodeURIComponent(id)}`;
export const jpegUrl = (id: string) => originalUrl(id) + '&formato=jpg&ancho=7000';

// Share only the direct request. Turning a page must never start a multi-megabyte
// Apps Script transfer for a neighbour the reader might never open.
export function preloadPage(path: string, position: number, imageId: string, intent: 'visible' | 'open' | 'ahead' | 'active' = 'active'): Promise<PageImage> {
  const key = pageKey(path, position, imageId);
  const ready = cachedPage(key);
  if (ready) return Promise.resolve(ready);
  const active = intent === 'open' || intent === 'active';
  const pending = reading.get(key);
  if (pending) {
    if (active) pending.image.fetchPriority = 'high';
    return pending.request;
  }
  const image = new Image();
  image.fetchPriority = active ? 'high' : 'low';
  const request = loadImage(intent === 'open' || intent === 'visible' ? jpegUrl(imageId) : originalUrl(imageId), image).then(async page => {
    // A page read ahead is decoded now, while the reader is still on the one before: decoding
    // ~11 megapixels at the moment of the turn cost the Pixel 80-100 ms and 8-11 frames in a row.
    if (intent === 'ahead') await image.decode?.().catch(() => {});
    keep(key, page);
    return page;
  }).finally(() => reading.delete(key));
  reading.set(key, {image, request});
  return request;
}

async function fromResponse(response: Response, key: string, signal?: AbortSignal): Promise<PageImage> {
  const url = URL.createObjectURL(await response.blob());
  try {
    const page = await loadImage(url);
    signal?.throwIfAborted();
    keep(key, page);
    return page;
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export const TOO_LARGE = 'too-large';

export async function loadPage(path: string, position: number, imageId?: string, viewerSignal?: AbortSignal): Promise<PageImage> {
  const key = pageKey(path, position, imageId);
  const ready = cachedPage(key);
  if (ready) return ready;
  if (imageId) {
    try { return await preloadPage(path, position, imageId); }
    catch { viewerSignal?.throwIfAborted(); }
  }

  // The fallback is only needed after a failed direct load, never during startup.
  const {gatewayPage} = await import('./pageGateway');
  return gatewayPage(path, position, imageId, viewerSignal,
    response => fromResponse(response, key, viewerSignal));
}

/** Direction of the last page turn, so reading ahead starts on the side the reader is going. */
export let readingDirection = 1;
export const setReadingDirection = (direction: number) => { readingDirection = direction < 0 ? -1 : 1; };
