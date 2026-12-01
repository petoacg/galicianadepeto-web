/**
 * The last few page images of this visit, decoded and ready to draw (Android PageTurn).
 * Going back is instant and pages read ahead are ready when the reader gets there. Kept
 * in memory only, for the session: no document library is stored.
 */
export interface PageImage {url: string; width: number; height: number; full?: boolean}

/** Width asked of the script for the first view; the full-size page is asked for only on zoom. */
export const FIRST_WIDTH = 2000;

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

function firstReady(racers: Promise<PageImage>[]): Promise<PageImage> {
  return new Promise((resolve, reject) => {
    let left = racers.length, done = false, reason: unknown = new Error('load');
    if (!left) { reject(reason); return; }
    const win = (page: PageImage) => { if (!done) { done = true; resolve(page); } };
    const lose = (error: unknown) => { reason = error; if (--left === 0 && !done) reject(reason); };
    for (const race of racers) race.then(win, lose);
  });
}

/** The page image, from memory, from a download already on its way, or downloaded now. */
export function loadPage(path: string, position: number, imageId?: string, full = false): Promise<PageImage> {
  const key = pageKey(path, position, imageId);
  const ready = cachedPage(key);
  if (ready && (!full || ready.full)) return Promise.resolve(ready);
  const slot = full ? key + '|full' : key;
  const pending = reading.get(slot);
  if (pending) return pending;
  const decode = async (url: string) => {
    const image = new Image();
    image.referrerPolicy = 'no-referrer';
    // Loaded is enough: decode() also refuses in a background tab, which is not a failure.
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('load')); image.src = url; });
    try { await image.decode(); } catch { /* drawn on first paint instead */ }
    return {url, width: image.naturalWidth, height: image.naturalHeight, full: true};
  };
  // Straight from Galiciana, as Android does: 70–170 ms instead of more than 2 s through the
  // Google script. On the first view both run together; the script alone is the fallback for the full plate.
  const direct = imageId ? decode(`https://biblioteca.galiciana.gal/es/catalogo_imagenes/imagen_id.do?idImagen=${encodeURIComponent(imageId)}`) : Promise.reject(new Error('no id'));
  const params = new URLSearchParams({path, position: String(position), imageId: imageId || ''});
  if (!full) params.set('width', String(FIRST_WIDTH));
  const viaScript = (signal?: AbortSignal) => fetch('/api/image?' + params, {credentials: 'same-origin', signal})
    .then(response => { if (!response.ok) throw new Error(String(response.status)); return response.blob(); })
    .then(async blob => {
      const url = URL.createObjectURL(blob);
      try { return {...await decode(url), full}; } catch { URL.revokeObjectURL(url); throw new Error('decode'); }
    });
  // The first view asks Galiciana directly and, at the same time, the script for 2000 px.
  // A newspaper plate can take tens of seconds; the reader should see the 2000 px copy
  // as soon as it arrives. A direct image that wins (a book, usually) is the one kept,
  // and the 2000 px download is dropped. The full plate is still asked for only on zoom.
  const sized = new AbortController();
  const script = viaScript(full || !imageId ? undefined : sized.signal);
  const raced = !full && imageId
    ? firstReady([direct, script]).then(page => {
        if (page.full) sized.abort();
        else direct.then(plate => { const current = images.get(key); if (!current?.full) keep(key, plate); }).catch(() => {});
        return page;
      })
    : direct.catch(() => script);
  const request = raced
    .then(page => {
      // A full-size copy already in memory is never replaced by a smaller one.
      const current = images.get(key);
      if (current?.full && !page.full) return current;
      keep(key, page);
      return page;
    })
    .finally(() => reading.delete(slot));
  reading.set(slot, request);
  return request;
}

/** Direction of the last page turn, so reading ahead starts on the side the reader is going. */
export let readingDirection = 1;
export const setReadingDirection = (direction: number) => { readingDirection = direction < 0 ? -1 : 1; };
