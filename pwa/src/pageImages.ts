/**
 * The last few page images of this visit, decoded and ready to draw (Android PageTurn).
 * Going back is instant and pages read ahead are ready when the reader gets there. Kept
 * in memory only, for the session: no document library is stored.
 */
export interface PageImage {url: string; width: number; height: number; full?: boolean;
  /** The image that downloaded it, held while the page is kept. Optimize (13 dec): without it the browser
   * drops a large page from its memory as soon as nothing points to it, and a page read ahead was
   * downloaded a second time when the reader turned to it a few seconds later. */
  hold?: HTMLImageElement}

const KEEP = 5;
const images = new Map<string, PageImage>();
const reading = new Map<string, Promise<PageImage>>();

// An image is the same page whatever number a source gave it, so the image id leads the key:
// correcting the number after the page index arrives must not download or redraw it again.
export const pageKey = (path: string, position: number, imageId?: string) => imageId ? `${path}|img:${imageId}` : `${path}|${position}|`;

// Proportions known before the page itself arrives: from its thumbnail in the results, or
// from the page of the same work seen last. The page is laid out at its final size from the
// first frame instead of settling a few pixels when the image lands.
const ratios = new Map<string, [number, number]>();
export function rememberRatio(key: string, width: number, height: number) {
  if (width > 1 && height > 1) ratios.set(key, [width, height]);
}
export const ratioHint = (path: string, imageId?: string) => (imageId && ratios.get('img:' + imageId)) || ratios.get('work:' + path);
export const imageIdOf = (src: string) => /(?:[?&]|%3F|%26)(?:id|idImagen)(?:=|%3D)(\d+)/.exec(src)?.[1];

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
  while (images.size > KEEP) {
    const [oldest, old] = images.entries().next().value as [string, PageImage];
    images.delete(oldest);
    if (old.url.startsWith('blob:')) URL.revokeObjectURL(old.url);
  }
}

function loadImage(url: string, signal?: AbortSignal): Promise<{url: string; width: number; height: number; hold: HTMLImageElement}> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new Error('load')); return; }
    const image = new Image();
    image.referrerPolicy = 'no-referrer';
    const fail = () => reject(new Error('load'));
    const stop = () => { image.onload = null; image.onerror = null; image.src = ''; fail(); };
    signal?.addEventListener('abort', stop, {once: true});
    // onload is enough to draw. decode() waits again on the main thread and, in a
    // background tab, rejects for a reason that is not a failed download.
    image.onload = () => resolve({url, width: image.naturalWidth, height: image.naturalHeight, hold: image});
    image.onerror = fail;
    image.src = url;
  });
}

/** The gateway does not forward a page this large (C3): opening it in Galiciana is the way out. */
export const TOO_LARGE = 'too-large';

/** The page image, from memory, from a download already on its way, or downloaded now. */
export function loadPage(path: string, position: number, imageId?: string, full = false): Promise<PageImage> {
  const key = pageKey(path, position, imageId);
  const ready = cachedPage(key);
  if (ready && (!full || ready.full)) return Promise.resolve(ready);
  const pending = reading.get(key);
  if (pending) return pending;
  const decode = (url: string, signal?: AbortSignal) => loadImage(url, signal);
  const params = new URLSearchParams({path, position: String(position), imageId: imageId || ''});
  // Keep the original URL as the first choice; the gateway fallback below can request a smaller rendition.
  const viaScript = async (signal?: AbortSignal) => {
    let lastError: Error | undefined;
    // Galiciana sometimes ignores the requested width. Try smaller full-page renditions until one
    // fits through Apps Script's response limit; the original direct image remains the first choice.
    for (const width of [2400, 1600, 1200]) {
      const request = new URLSearchParams(params);
      request.set('width', String(width));
      try {
        const response = await fetch('/api/image?' + request, {credentials: 'same-origin', signal});
        let blob: Blob;
        if (response.ok) blob = await response.blob();
        else {
          const said = await response.json().then(body => String(body?.error || ''), () => '');
          throw new Error(/demasiado grande/i.test(said) ? TOO_LARGE : String(response.status));
        }
        const url = URL.createObjectURL(blob);
        try { return {...await decode(url), full: true}; } catch { URL.revokeObjectURL(url); throw new Error('decode'); }
      } catch (error) {
        if ((error as Error)?.message !== TOO_LARGE) throw error;
        lastError = error as Error;
      }
    }
    throw lastError || new Error(TOO_LARGE);
  };
  const request = (imageId
    ? decode(`https://biblioteca.galiciana.gal/es/catalogo_imagenes/imagen_id.do?idImagen=${encodeURIComponent(imageId)}`).then(image => ({...image, full: true})).catch(() => viaScript())
    : viaScript())
    .then(page => {
      const current = images.get(key);
      if (current?.full && !page.full) return current;
      keep(key, page);
      return page;
    })
    .finally(() => reading.delete(key));
  reading.set(key, request);
  return request;
}

/** Direction of the last page turn, so reading ahead starts on the side the reader is going. */
export let readingDirection = 1;
export const setReadingDirection = (direction: number) => { readingDirection = direction < 0 ? -1 : 1; };
