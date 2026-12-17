import type {PageImage} from './pageImages';
import {TOO_LARGE} from './pageImages';

/** Only the open viewer may request large originals. Galiciana can ignore ancho
 * and send the same scan for every width, above recursoReferencia's 2.8 MB limit. */
export async function gatewayPage(path: string, position: number, imageId: string | undefined,
  signal: AbortSignal | undefined, decode: (response: Response) => Promise<PageImage>): Promise<PageImage> {
  const options = {credentials: 'same-origin' as const, signal};
  const media = async (width: number) => {
    if (!signal || !imageId || !/^\d{1,12}$/.test(imageId)) return;
    signal.throwIfAborted();
    const url = `https://biblioteca.galiciana.gal/es/catalogo_imagenes/imagen_id.do?idImagen=${imageId}&formato=jpg&ancho=${width}`;
    try {
      const response = await fetch('/api/media?url=' + encodeURIComponent(url), options);
      if (response.ok) return await decode(response);
    } catch { signal.throwIfAborted(); }
  };

  const original = await media(7000);
  if (original) return original;

  // If the original is unavailable, keep support for smaller renditions.
  // A size refusal means the server did have a JPEG. Try the media route
  // once more with a smaller target before giving up on this page.
  const params = new URLSearchParams({path, position: String(position), imageId: imageId || ''});
  for (const width of [2400, 1600, 1200]) {
    params.set('width', String(width));
    const response = await fetch('/api/image?' + params, options);
    if (response.ok) return decode(response);
    const said = await response.json().then(body => String(body?.error || ''), () => '');
    if (response.status !== 413 && !/demasiado grande/i.test(said)) throw new Error(String(response.status));
    if (width === 2400) {
      const smaller = await media(1200);
      if (smaller) return smaller;
    }
  }
  throw new Error(TOO_LARGE);
}
