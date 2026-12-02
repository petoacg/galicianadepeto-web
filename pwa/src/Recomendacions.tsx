import {useEffect, useRef, useState} from 'react';
import {tr, dateText} from './i18n';
import {errorText, thumb} from './api';
import {MaterialIcon, Thumbnail, useRowPlace} from './components';
import {publicationIdentity} from './publication';
import {store, hitKey} from './storage';
import type {Hit} from './types';
import {MAX_RECOS, MAX_ZONES, MAX_COMMENT, RECO_FOLDERS, adminKey, cachedRecos, cleanZone, draftFor, inRecoOrder, isRecoFolder, loadRecos, publishRecos, recoHit, recoKey, saveDraft, setAdminKey, setRecoOrder, type Reco, type Zone} from './recoData';

/* ───────────── Inicio ───────────── */

/**
 * Where the card's 4:3 window sits on the page so the first zone fills it with a little air round it.
 * A very small zone (one word) is widened to a fifth of the page, so the fragment is read in its place.
 * Fractions of the window: `width` is the page's width, `left`/`top` how far it moves.
 */
export function frameOf(z: Zone, W: number, H: number) {
  let w = Math.max(z.w * W * 1.3, W * .22), h = z.h * H * 1.3;
  if (w / h > 4 / 3) h = w * 3 / 4; else w = h * 4 / 3;
  const k = Math.min(1, W / w, H / h); w *= k; h *= k;
  const left = Math.max(0, Math.min(W - w, (z.x + z.w / 2) * W - w / 2)), top = Math.max(0, Math.min(H - h, (z.y + z.h / 2) * H - h / 2));
  return {width: W / w, left: left / w, top: top / h};
}
const pageImage = (id: string) => `https://biblioteca.galiciana.gal/es/catalogo_imagenes/imagen_id.do?idImagen=${encodeURIComponent(id)}`;

/**
 * Galiciana keeps one JPEG of the page. The published list (7 cards, 3 KB, no
 * pre-cut picture) does not carry a smaller one, so the card frames that file.
 * The one on screen asks first. The next, the one already peeking, asks too,
 * but behind it: waiting until the card is mostly in view left a blank box
 * after the swipe. The rest wait until the row brings them in.
 */
function FragmentImage({reco, zone, eager}: {reco: Reco; zone: Zone; eager?: boolean}) {
  const hold = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(!!eager), [size, setSize] = useState<[number, number]>(), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (on) return;
    const box = hold.current?.parentElement;
    if (!box) return;
    if (typeof IntersectionObserver !== 'function') { setOn(true); return; }
    const root = box.closest('.house-recs-row');
    const io = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setOn(true);
    }, {root: root instanceof Element ? root : null, rootMargin: '0px 200px'});
    io.observe(box);
    return () => io.disconnect();
  }, [on]);
  if (reco.crop) return <img src={reco.crop} alt="" draggable={false} decoding="async" fetchPriority={eager ? 'high' : 'low'}/>;
  if (failed || !reco.imageId) return <Thumbnail src={thumb(reco)} eager={eager}/>;
  const f = size && frameOf(zone, size[0], size[1]);
  return <>
    <span ref={hold} hidden/>
    {on && <img className={'house-rec-frame' + (f ? ' framed' : '')} src={pageImage(reco.imageId)} alt="" draggable={false} referrerPolicy="no-referrer" loading="eager" fetchPriority={eager ? 'high' : 'low'} decoding="async"
      style={f ? {width: `${f.width * 100}%`, left: `${-f.left * 100}%`, top: `${-f.top * 100}%`} : undefined}
      onLoad={e => {const img = e.currentTarget; if (img.naturalWidth) setSize([img.naturalWidth, img.naturalHeight]); else setFailed(true);}} onError={() => setFailed(true)}/>}
  </>;
}

const MONTH_NAMES = ['enero|xaneiro','febrero|febreiro','marzo','abril','mayo|maio','junio|xuño','julio|xullo','agosto','septiembre|setiembre|setembro','octubre|outubro','noviembre|novembro','diciembre|decembro'];
/** Galiciana writes the date its own way («1934 agosto 12», «12/08/1934»); the card says it as Tal día does. */
function cardDate(raw?: string) {
  if (!raw) return '';
  let y = 0, m = -1, d = 0, g: RegExpMatchArray | null;
  if ((g = raw.match(/^(\d{4})\s+(\p{L}+)\s+(\d{1,2})$/u))) {y = +g[1]; d = +g[3]; m = MONTH_NAMES.findIndex(n => new RegExp(`^(?:${n})$`, 'i').test(g![2]));}
  else if ((g = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/))) {y = +g[1]; m = +g[2] - 1; d = +g[3];}
  else if ((g = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/))) {d = +g[1]; m = +g[2] - 1; y = +g[3];}
  return m >= 0 && m < 12 && d > 0 && d < 32 ? dateText(new Date(Date.UTC(y, m, d, 12)), {year: true, utc: true}) : raw;
}

/** One recommendation as a card: the marked fragment itself when there is one, the page otherwise. */
export function RecoCard({reco, onOpen, eager}: {reco: Reco; onOpen?: () => void; eager?: boolean}) {
  const identity = publicationIdentity(reco.title, reco.parentTitle);
  const date = reco.whole ? '' : cardDate(identity.date);
  const zone = reco.whole ? undefined : reco.zones[0];
  const body = <>
    <span className={'house-rec-image' + (zone ? ' fragment' : '')}>
      {zone ? <FragmentImage key={recoKey(reco) + zone.x + zone.y} reco={reco} zone={zone} eager={eager}/> : <Thumbnail src={thumb(reco)} eager={eager}/>}
    </span>
    <span className="house-rec-source"><strong>{identity.shortTitle || reco.title}</strong>{date && <small>{date}</small>}{reco.whole && <small>{tr('Toda a publicación','Toda la publicación')}</small>}</span>
    {(zone?.text || reco.note) && <span className="house-rec-note">{zone?.text || reco.note}</span>}
  </>;
  return onOpen ? <button type="button" className="house-rec" onClick={onOpen}>{body}</button> : <div className="house-rec">{body}</div>;
}

export function HouseRecs({onOpen}: {onOpen: (hit: Hit, guide: string) => void}) {
  const [data, setData] = useState(() => cachedRecos());
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void loadRecos(controller.signal).then(setData).catch(() => {/* the copy on the phone stays */}).finally(() => {if (!controller.signal.aborted) setAsked(true);});
    const changed = () => setData(cachedRecos());
    window.addEventListener('gdpeto-recos', changed);
    return () => {controller.abort(); window.removeEventListener('gdpeto-recos', changed);};
  }, []);
  const items = data?.items ?? [];
  const row = useRowPlace('recos', items.length > 0);
  // Never an empty box: with nothing published the section is not there. Only the very first visit
  // (no copy on the phone yet) keeps its place while asking, so Tal día does not jump down later.
  if (!items.length && (data || asked)) return null;
  return <section className="house-recs" aria-labelledby="house-recs-title" aria-busy={!data}>
    <div className="house-recs-head">
      <h2 id="house-recs-title">{tr('Recomendacións da casa','Recomendaciones de la casa')}</h2>
      <p>{tr('O admin ensínache, ilusionado, a última parvada que atopou e insiste en que a vexas.','El admin te enseña ilusionado la última tontería que encontró e insiste en que la veas.')}</p>
    </div>
    <div ref={row} className={'house-recs-row' + (items.length === 1 ? ' single' : '')}>
      {items.length ? items.map((r, i) => <RecoCard key={recoKey(r)} reco={r} eager={i === 0} onOpen={() => onOpen(recoHit(r), recoKey(r))}/>)
        : <span className="house-rec house-rec-placeholder" aria-hidden="true"><span className="house-rec-image"/><span className="house-rec-source"><strong>&nbsp;</strong><small>&nbsp;</small></span><span className="house-rec-note">&nbsp;</span></span>}
    </div>
  </section>;
}

/* ───────────── Visor: lo que ve quien abre una recomendación ───────────── */

/**
 * A fine dashed line round the zone (Pedro, 30 nov, night: he likes it better than the continuous one),
 * a few pixels clear of the words, in the house ochre, over a soft paper-coloured halo that lifts it
 * off the print without a fill. Marking zones draws the very same line (one mark for the feature).
 * The zoom already brings the eye there, so the line only says «this bit» and leaves the rest of the
 * page as it is, to be read around (no mount nor dimming: it shut the eye in, Pedro, 30 nov).
 * Drawn in page units from the size on screen, so dashes and width look the same at any zoom and in
 * every browser. While marking: the zones, lightly filled and numbered.
 */
export function ZoneMarks({zones, active, size, screen, editing = false}: {zones: Zone[]; active: number; size: [number, number]; screen: number; editing?: boolean}) {
  const [w, h] = size;
  if (!w || !h || !screen) return null;
  const px = w / screen; // one screen pixel in page units
  const gap = editing ? 0 : 4 * px;
  return <svg className={'zone-marks' + (editing ? ' editing' : '')} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
    {zones.map((z, i) => {
      const x = z.x * w - gap, y = z.y * h - gap, zw = z.w * w + 2 * gap, zh = z.h * h + 2 * gap;
      const r = Math.min(zw / 3, zh / 3, 6 * px);
      return <g key={i} className={i === active ? 'zone active' : 'zone'}>
        {editing && <rect x={x} y={y} width={zw} height={zh} rx={r} className="zone-area"/>}
        <rect x={x} y={y} width={zw} height={zh} rx={r} className="zone-halo" strokeWidth={4 * px}/>
        <rect x={x} y={y} width={zw} height={zh} rx={r} className="zone-line" strokeWidth={1.5 * px} strokeDasharray={`${5 * px} ${4 * px}`}/>
        {editing && <text x={x} y={y - 6 * px} fontSize={12 * px} className="zone-number">{i + 1}</text>}
      </g>;
    })}
  </svg>;
}

/**
 * The admin's words for the zone on screen, at the foot of the viewer, and nothing else: no label,
 * no pager, no close mark (Pedro, 30 nov, night). A tap on the page, or on the card, takes the card,
 * the words and the line away and leaves the page clean to read; a screen reader still finds a close
 * button. The first zone is the one shown.
 */
export function GuideCard({reco, onClose}: {reco: Reco; onClose: () => void}) {
  const text = reco.zones[0]?.text || reco.note;
  // It does not go on a tap: it leaves and comes back with the bars (full screen), as the line does.
  return <div className="guide-card" role="note" aria-label={tr('Comentario do admin','Comentario del admin')}>
    {text && <p className="guide-card-text">{text}</p>}
    <button type="button" className="sr-only" onClick={e => {e.stopPropagation(); onClose();}}>{tr('Pechar o comentario','Cerrar el comentario')}</button>
  </div>;
}

/** Where to zoom so a zone fills about two thirds of the width and leaves room for the card. */
export function zoneTarget(z: Zone, area: {width: number; height: number}, natural: [number, number]) {
  const fit = Math.min(area.width / natural[0], area.height / natural[1]);
  const zw = z.w * natural[0] * fit, zh = z.h * natural[1] * fit;
  return Math.min(4, Math.max(1, Math.min(area.width * .66 / Math.max(1, zw), area.height * .42 / Math.max(1, zh))));
}

/* ───────────── Visor: el admin marca las zonas ───────────── */

/** The layer over the page while marking: a drag draws a zone, a tap on a zone chooses it. */
export function ZoneDrawLayer({zones, selected, onChange, onSelect}: {zones: Zone[]; selected: number; onChange: (zones: Zone[]) => void; onSelect: (i: number) => void}) {
  const start = useRef<{x: number; y: number; id: number} | null>(null), [draft, setDraft] = useState<Zone | null>(null);
  const at = (e: React.PointerEvent<HTMLDivElement>) => {const r = e.currentTarget.getBoundingClientRect(); return {x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))};};
  const box = (a: {x: number; y: number}, b: {x: number; y: number}): Zone => {const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y); return {x, y, w, h, ax: x + w / 2, ay: y + h / 2, text: ''};};
  return <div className="zone-draw" onPointerDown={e => {e.stopPropagation(); if (start.current) return; e.currentTarget.setPointerCapture(e.pointerId); start.current = {...at(e), id: e.pointerId};}}
    onPointerMove={e => {e.stopPropagation(); const s = start.current; if (!s || s.id !== e.pointerId) return; const b = box(s, at(e)); setDraft(b.w > .01 || b.h > .01 ? b : null);}}
    onPointerUp={e => {e.stopPropagation(); const s = start.current; if (!s || s.id !== e.pointerId) return; start.current = null; const p = at(e), b = box(s, p); setDraft(null);
      if (b.w >= .02 && b.h >= .01) {if (zones.length >= MAX_ZONES) return; onChange([...zones, b]); onSelect(zones.length); return;}
      // A tap inside a zone chooses it, to write its comment.
      const hit = zones.findIndex(z => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h);
      if (hit >= 0 && hit !== selected) onSelect(hit);}}
    onPointerCancel={e => {e.stopPropagation(); start.current = null; setDraft(null);}}>
    {draft && <span className="zone-draft" style={{left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, width: `${draft.w * 100}%`, height: `${draft.h * 100}%`}}>
      {/* The same dashed line as a drawn zone while it is being dragged. */}
      <svg aria-hidden="true"><rect x="0" y="0" width="100%" height="100%" rx="6" className="zone-halo"/><rect x="0" y="0" width="100%" height="100%" rx="6" className="zone-line"/></svg>
    </span>}
  </div>;
}

/** The panel at the foot of the viewer while marking: the zone's comment, the publication switch, save. */
export function ZonePanel({note, zones, selected, whole, onChange, onSelect, onWhole, onCancel, onSave, saving, error}: {zones: Zone[]; selected: number; whole: boolean; onChange: (z: Zone[]) => void; onSelect: (i: number) => void; onWhole: (v: boolean) => void; onCancel: () => void; onSave: () => void; saving: boolean; error: string; note: string}) {
  const zone = zones[selected];
  const setText = (text: string) => onChange(zones.map((z, i) => i === selected ? {...z, text} : z));
  const usesNote = !!note.trim() && zone?.text === note.slice(0, MAX_COMMENT);
  // Compact: the page above has to stay free to draw on.
  return <div className="zone-panel">
    <p className="zone-panel-hint">{whole ? tr('Toda a publicación: ábrese na primeira páxina, sen zonas.','Toda la publicación: se abre en la primera página, sin zonas.')
      : !zones.length ? tr('Arrastra sobre a páxina para marcar a zona. Achégate antes co zoom.','Arrastra sobre la página para marcar la zona. Acércate antes con el zoom.')
      : tr('Arrastra para marcar outra zona; toca unha para escribir o seu comentario.','Arrastra para marcar otra zona; toca una para escribir su comentario.')}</p>
    {!whole && zones.length > 0 && <div className="zone-panel-row">
      <div className="zone-chips" role="group" aria-label={tr('Zonas','Zonas')}>
        {zones.map((_, i) => <button key={i} type="button" className={'suggestion-chip' + (i === selected ? ' selected' : '')} aria-pressed={i === selected} onClick={() => onSelect(i)}>{tr(`Zona ${i + 1}`,`Zona ${i + 1}`)}</button>)}
      </div>
      {zone && <button type="button" className="text-button" onClick={() => {onChange(zones.filter((_, i) => i !== selected)); onSelect(Math.max(0, selected - 1));}}>{tr('Borrar','Borrar')}</button>}
    </div>}
    {!whole && zone && <label className="zone-comment"><span className="sr-only">{tr(`Comentario da zona ${selected + 1}`,`Comentario de la zona ${selected + 1}`)}</span>
      <textarea rows={2} maxLength={MAX_COMMENT} value={zone.text} placeholder={tr(`Comentario da zona ${selected + 1} (se o deixas baleiro, sae a Nota)`,`Comentario de la zona ${selected + 1} (si lo dejas vacío, sale la Nota)`)} onChange={e => setText(e.target.value)}/></label>}
    {!whole && zone && <label className="zone-whole zone-use-note"><input type="checkbox" checked={usesNote} disabled={!note.trim()} onChange={e => setText(e.target.checked ? note.slice(0, MAX_COMMENT) : '')}/>{note.trim() ? tr('Copiar a Nota de referencia','Copiar la Nota de referencia') : tr('Copiar a Nota de referencia (esta páxina non ten)','Copiar la Nota de referencia (esta página no tiene)')}</label>}
    {error && <p className="zone-panel-error" role="alert">{error}</p>}
    <div className="zone-panel-row">
      <label className="zone-whole"><input type="checkbox" checked={whole} onChange={e => onWhole(e.target.checked)}/>{tr('Toda a publicación','Toda la publicación')}</label>
      <div className="zone-panel-actions">
        <button type="button" className="text-button" onClick={onCancel}>{tr('Cancelar','Cancelar')}</button>
        <button type="button" className="m3-filled-button" disabled={saving} onClick={onSave}>{tr('Gardar','Guardar')}</button>
      </div>
    </div>
  </div>;
}

/** Puts the page in the recommendations folder (saving it first if needed), creating the folder if missing. */
export async function addToRecoFolder(hit: Hit) {
  const snap = await store.snapshot();
  let folder = snap.folders.find(isRecoFolder);
  if (!folder) {folder = RECO_FOLDERS[document.documentElement.lang === 'es' ? 1 : 0]; await store.createFolder(folder).catch(() => {});}
  if (!snap.hits.some(h => hitKey(h) === hitKey(hit))) await store.toggleSaved(hit);
  await store.addToFolder([hitKey(hit)], folder);
}
export const zonesOf = (key: string) => draftFor(key);
export async function saveZones(hit: Hit, zones: Zone[], whole: boolean, _img?: HTMLImageElement | null) {
  const clean = zones.map(cleanZone).filter((z): z is Zone => !!z);
  // No picture is cut any more: the card frames the page image itself (frameOf).
  saveDraft(hitKey(hit), {zones: whole ? [] : clean, whole});
}

/* ───────────── Axustes: modo admin y Publicar ───────────── */

/** The list as it will be published: the folder, in the order given with the arrows, with what was marked. */
export async function draftList(): Promise<{items: Reco[]; extra: Reco[]; keys: string[]}> {
  const snap = await store.snapshot();
  const inFolder = inRecoOrder(snap.hits.filter(h => (snap.folderMap[hitKey(h)] ?? []).some(isRecoFolder)), hitKey);
  const all = inFolder.map(h => {
    const d = draftFor(hitKey(h));
    return {path: h.path, position: h.position, imageId: h.imageId || undefined, title: h.title, parentTitle: h.parentTitle || undefined, note: (h.note || '').trim(), whole: d?.whole, zones: d?.whole ? [] : d?.zones ?? [], crop: d?.whole ? undefined : d?.crop} as Reco;
  });
  return {items: all.slice(0, MAX_RECOS), extra: all.slice(MAX_RECOS), keys: inFolder.map(hitKey)};
}

export function AdminSection() {
  const [on, setOn] = useState(() => !!adminKey());
  const [list, setList] = useState<{items: Reco[]; extra: Reco[]; keys: string[]}>();
  const preview = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'idle' | 'publishing' | 'done' | 'error'>('idle'), [error, setError] = useState('');
  useEffect(() => {
    const changed = () => setOn(!!adminKey());
    window.addEventListener('gdpeto-admin', changed);
    return () => window.removeEventListener('gdpeto-admin', changed);
  }, []);
  useEffect(() => {
    if (!on) return;
    const read = () => void draftList().then(setList).catch(e => setError(errorText(e)));
    read();
    const off = store.subscribe(read);
    window.addEventListener('gdpeto-recos', read);
    return () => {off(); window.removeEventListener('gdpeto-recos', read);};
  }, [on]);
  if (!on) return null;
  const items = list?.items ?? [], all = list ? [...list.items, ...list.extra] : [];
  /** One place earlier or later; the arrow keeps the focus, so it can be pressed again at once. */
  function move(i: number, by: -1 | 1) {
    if (!list) return;
    const keys = [...list.keys], j = i + by;
    if (j < 0 || j >= keys.length) return;
    [keys[i], keys[j]] = [keys[j], keys[i]];
    setRecoOrder(keys); setState('idle');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const card = preview.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(keys[j])}"]`);
      card?.scrollIntoView({block: 'nearest', inline: 'nearest'});
      const target = card?.querySelector<HTMLButtonElement>(`[data-move="${by}"]:not(:disabled)`) ?? card?.querySelector<HTMLButtonElement>('[data-move]:not(:disabled)');
      target?.focus({preventScroll: true});
    }));
  }
  async function publish() {
    setState('publishing'); setError('');
    try {await publishRecos(adminKey(), items); setState('done');}
    catch (e) {setError(errorText(e)); setState('error');}
  }
  return <section className="about-group admin-recos" aria-labelledby="admin-recos-title">
    <h2 id="admin-recos-title">{tr('Admin · Recomendacións da casa','Admin · Recomendaciones de la casa')}</h2>
    <p className="admin-recos-help">{tr(`Saen do cartafol «${RECO_FOLDERS[0]}» de Gardados (máximo ${MAX_RECOS}). Ordénaas coas frechas: así saen en Inicio. A Nota de referencia é o porqué e publícase tal cal. As zonas márcanse no visor, en ⋮ › Sinalar.`,`Salen de la carpeta «${RECO_FOLDERS[1]}» de Guardados (máximo ${MAX_RECOS}). La Nota de referencia es el porqué y se publica tal cual. Las zonas se marcan en el visor, en ⋮ › Señalar. Ordénalas con las flechas: así salen en Inicio.`)}</p>
    {list && !items.length && <p className="admin-recos-empty">{tr('O cartafol está baleiro. Ao publicar así, Inicio deixa de mostrar a sección.','La carpeta está vacía. Al publicar así, Inicio deja de mostrar la sección.')}</p>}
    {all.length > 0 && <div ref={preview} className="admin-recos-preview" role="list" aria-label={tr('Así se verá en Inicio','Así se verá en Inicio')}>
      {all.map((r, i) => {
        const out = i >= MAX_RECOS, place = String(i + 1);
        return <div key={recoKey(r)} data-key={recoKey(r)} role="listitem" className={'admin-reco' + (out ? ' out' : '')}>
          <RecoCard reco={r}/>
          <div className="admin-reco-foot">
            <button type="button" className="icon-button" data-move="-1" disabled={i === 0} onClick={() => move(i, -1)} aria-label={tr(`Mover antes (agora no posto ${place})`,`Mover antes (ahora en el puesto ${place})`)}><MaterialIcon name="chevron_left"/></button>
            <small className={out || !r.note || (!r.whole && !r.zones.length) ? 'warn' : ''}><strong>{place}</strong>{' · '}{out ? tr(`Non entra: máximo ${MAX_RECOS}`,`No entra: máximo ${MAX_RECOS}`) : [r.note ? '' : tr('Sen nota','Sin nota'), r.whole ? tr('Toda a publicación','Toda la publicación') : r.zones.length ? tr(`${r.zones.length} ${r.zones.length === 1 ? 'zona' : 'zonas'}`,`${r.zones.length} ${r.zones.length === 1 ? 'zona' : 'zonas'}`) : tr('Sen zonas','Sin zonas')].filter(Boolean).join(' · ')}</small>
            <button type="button" className="icon-button" data-move="1" disabled={i === all.length - 1} onClick={() => move(i, 1)} aria-label={tr(`Mover despois (agora no posto ${place})`,`Mover después (ahora en el puesto ${place})`)}><MaterialIcon name="chevron_right"/></button>
          </div>
        </div>;
      })}
    </div>}
    <p className="admin-recos-status" role="status">{state === 'publishing' ? tr('Publicando…','Publicando…') : state === 'done' ? tr('Publicado. Xa o ve todo o mundo en Inicio.','Publicado. Ya lo ve todo el mundo en Inicio.') : ''}</p>
    {error && <p className="admin-recos-error" role="alert">{error}</p>}
    <div className="admin-recos-actions">
      <button type="button" className="text-button" onClick={() => {if (confirm(tr('Saír do modo admin neste teléfono? A clave esquécese; as zonas marcadas consérvanse.','¿Salir del modo admin en este teléfono? La clave se olvida; las zonas marcadas se conservan.'))) setAdminKey('');}}>{tr('Saír do modo admin','Salir del modo admin')}</button>
      <button type="button" className="m3-filled-button" disabled={!list || state === 'publishing'} onClick={() => void publish()}>{tr('Publicar','Publicar')}</button>
    </div>
  </section>;
}

/** Seven taps on the version line ask for the admin key, as Android's developer options do. */
export function useAdminTaps() {
  const taps = useRef<number[]>([]);
  const [asking, setAsking] = useState(false);
  return {asking, close: () => setAsking(false), tap: () => {
    if (adminKey()) return;
    const now = Date.now();
    taps.current = [...taps.current.filter(t => now - t < 3000), now];
    if (taps.current.length >= 7) {taps.current = []; setAsking(true);}
  }};
}
export function AdminKeyForm({onDone}: {onDone: () => void}) {
  const [value, setValue] = useState('');
  return <form className="admin-key" onSubmit={e => {e.preventDefault(); if (value.trim()) {setAdminKey(value.trim()); void addToRecoFolderIfMissing(); onDone();}}}>
    <p>{tr('Escribe a clave de admin, a mesma que CLAVE_ADMIN no script. Gárdase só neste navegador.','Escribe la clave de admin, la misma que CLAVE_ADMIN en el script. Se guarda solo en este navegador.')}</p>
    <label className="zone-comment"><span>{tr('Clave de admin','Clave de admin')}</span><input type="password" autoComplete="off" value={value} onChange={e => setValue(e.target.value)} autoFocus/></label>
    <div className="zone-panel-actions"><button type="button" className="m3-outlined-button" onClick={onDone}>{tr('Cancelar','Cancelar')}</button><button type="submit" className="m3-filled-button" disabled={!value.trim()}>{tr('Activar','Activar')}</button></div>
  </form>;
}
async function addToRecoFolderIfMissing() {
  const snap = await store.snapshot().catch(() => undefined);
  if (snap && !snap.folders.some(isRecoFolder)) await store.createFolder(RECO_FOLDERS[document.documentElement.lang === 'es' ? 1 : 0]).catch(() => {});
}
