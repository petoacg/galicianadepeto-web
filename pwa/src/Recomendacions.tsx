import {useLayoutEffect, useEffect, useRef, useState} from 'react';
import {CloudOff, LoaderCircle} from 'lucide-react';
import {tr} from './i18n';
import {errorText, thumb} from './api';
import {MaterialIcon, RowArrows, Thumbnail, useRowPlace} from './components';
import {publicationIdentity} from './publication';
import {store, hitKey} from './storage';
import type {Hit} from './types';
import {MAX_RECOS, MAX_ZONES, MAX_COMMENT, RECO_FOLDERS, adminKey, cachedRecos, cleanZone, draftFor, inRecoOrder, isRecoFolder, loadRecos, publishRecos, recoHit, recosFresh, recoKey, saveDraft, setAdminKey, setRecoOrder, type Reco, type Zone} from './recoData';

import {frameKey, frameOf, staticCrop} from './recoFrame';
import {jpegUrl, preloadPage} from './pageImages';
import {holdBackground} from './network';

/* ───────────── Inicio ───────────── */

// Keep the next preview ready as it peeks in. Only a settled card warms the viewer.
function FragmentImage({reco, zone, eager}: {reco: Reco; zone?: Zone; eager?: boolean}) {
  const [broken, setBroken] = useState<string>();
  const crop = reco.crop || staticCrop(reco);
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
  if (!on) return <span ref={hold} hidden/>;
  if (crop && broken !== crop) return <img src={crop} alt="" draggable={false} decoding="async" fetchPriority={eager ? 'high' : 'low'} onError={() => setBroken(crop)}/>;
  if (failed || !reco.imageId) return <Thumbnail src={thumb(reco)} eager={eager}/>;
  const f = size && frameOf(zone, size[0], size[1]);
  return <img className={'house-rec-frame' + (f ? ' framed' : '')} src={jpegUrl(reco.imageId)} alt="" draggable={false} referrerPolicy="no-referrer" loading="eager" fetchPriority={eager ? 'high' : 'low'} decoding="async"
      style={f && size ? {width: `${size[0] / f.w * 100}%`, left: `${-f.left / f.w * 100}%`, top: `${-f.top / f.h * 100}%`} : undefined}
      onLoad={e => {const img = e.currentTarget; if (img.naturalWidth) setSize([img.naturalWidth, img.naturalHeight]); else setFailed(true);}} onError={() => setFailed(true)}/>;
}

/** One recommendation as a card: the marked fragment itself when there is one, the page otherwise. */
function RecoCard({reco, onOpen, eager, place}: {reco: Reco; onOpen?: () => void; eager?: boolean; place?: string}) {
  const identity = publicationIdentity(reco.title, reco.parentTitle);
  const date = reco.whole ? '' : identity.dateLabel;
  const zone = reco.whole ? undefined : reco.zones[0];
  const button = useRef<HTMLButtonElement>(null);
  const {path, position, imageId} = recoHit(reco);
  useEffect(() => {
    const target = button.current;
    if (!target || !imageId || typeof IntersectionObserver !== 'function' || holdBackground()) return;
    const connection = (navigator as Navigator & {connection?: {effectiveType?: string}}).connection;
    if (connection?.effectiveType !== '4g') return;
    let timer: number | undefined;
    let idle: number | undefined;
    let waiting:HTMLImageElement|undefined;
    const schedule = () => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(warm);
      else warm();
    };
    const cancel = () => {
      waiting?.removeEventListener('load',schedule);
      waiting=undefined;
      clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
    const warm = () => {
      if (!document.hidden && !holdBackground() && connection.effectiveType === '4g')
        void preloadPage(path, position, imageId, 'visible').catch(() => {});
    };
    const io = new IntersectionObserver(entries => {
      cancel();
      if (entries[entries.length - 1].intersectionRatio < .75) return;
      timer = window.setTimeout(() => {
        // A slow cover has priority over speculative work. A tap always opens immediately.
        const preview = target.querySelector('img');
        if (!preview) return;
        if (preview.complete) {
          if (preview.naturalWidth) schedule();
        } else {
          waiting=preview;
          preview.addEventListener('load',schedule,{once:true});
        }
      }, eager ? 650 : 450);
    }, {threshold: .75});
    io.observe(target);
    return () => {cancel(); io.disconnect();};
  }, [path, position, imageId, eager]);
  const title = identity.shortTitle || reco.title;
  const publication = reco.whole ? tr('Toda a publicación','Toda la publicación') : date;
  const accessibleName = place ? [reco.note, title, publication, place].filter(Boolean).join('. ') : undefined;
  const body = <>
    <span className={'house-rec-image' + (zone ? ' fragment' : '')}>
      {zone || reco.crop ? <span className="house-rec-crop"><FragmentImage key={frameKey(reco)} reco={reco} zone={zone} eager={eager}/></span> : <Thumbnail src={thumb(reco)} eager={eager}/>}
    </span>
    {reco.note && <span className="house-rec-note">{reco.note}</span>}
    <span className="house-rec-source"><strong>{title}</strong>{publication && <small>{publication}</small>}</span>
  </>;
  return onOpen ? <button ref={button} type="button" className="house-rec" data-cover={'reco:' + frameKey(reco)} aria-label={accessibleName} onClick={() => {
    if (imageId) void preloadPage(path, position, imageId, 'open').catch(() => {});
    onOpen();
  }}>{body}</button> : <div className="house-rec">{body}</div>;
}

export function HouseRecs({onOpen}: {onOpen: (hit: Hit, guide: string) => void}) {
  const [data, setData] = useState(() => cachedRecos());
  const [loadError, setLoadError] = useState('');
  const [retrying, setRetrying] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const changed = () => setData(cachedRecos());
    window.addEventListener('gdpeto-recos', changed);
    const stop = () => {controller.abort(); window.removeEventListener('gdpeto-recos', changed);};
    if (!attempt && recosFresh()) return stop;
    void loadRecos(controller.signal).then(value => {
      setData(value);
      setLoadError('');
    }).catch(error => {
      if (!controller.signal.aborted && !cachedRecos()?.items.length) setLoadError(errorText(error));
    }).finally(() => {if (!controller.signal.aborted) setRetrying(false);});
    return stop;
  }, [attempt]);
  const items = data?.items ?? [];
  const row = useRowPlace('recos', items.length > 0);
  const [place, setPlace] = useState('');
  useLayoutEffect(() => {
    const el = row.current;
    const total = items.length;
    if (!el || total < 2) return;
    const cards = [...el.querySelectorAll<HTMLElement>('.house-rec')];
    const update = () => {
      if (el.scrollWidth <= el.clientWidth + 1) return setPlace('');
      const bounds = el.getBoundingClientRect();
      const visible: number[] = [];
      let best = 0, nearest = 1;
      cards.forEach((card, i) => {
        const rect = card.getBoundingClientRect();
        const width = Math.min(bounds.right, rect.right) - Math.max(bounds.left, rect.left);
        if (width > best) { best = width; nearest = i + 1; }
        if (width >= rect.width - 1) visible.push(i + 1);
      });
      setPlace(visible.length > 1
        ? `${visible[0]}–${visible[visible.length - 1]} de ${total}`
        : `${nearest}/${total}`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(cards[0]);
    // One measurement per frame, as Timeline does.
    let frame = 0;
    const onScroll = () => { if (frame) return; frame = requestAnimationFrame(() => { frame = 0; update(); }); };
    el.addEventListener('scroll', onScroll, {passive: true});
    return () => { cancelAnimationFrame(frame); observer.disconnect(); el.removeEventListener('scroll', onScroll); };
  }, [items.length]);
  // An empty successful publication stays hidden. A failed first request keeps its reserved place
  // and a compact retry, so Inicio does not jump when Tal día moves up into the skeleton's space.
  if (!items.length && data) return null;
  return <section className="house-recs" data-place="recos" aria-labelledby="house-recs-title" aria-busy={!data && (!loadError || retrying)}>
    <div className="house-recs-head">
      <div className="house-recs-heading"><h2 id="house-recs-title">{tr('Recomendacións da casa','Recomendaciones de la casa')}</h2>{items.length>1&&place&&<span className="house-recs-position" role="status" aria-live="polite">{place}</span>}</div>
      <p>{tr('O admin ensínache, ilusionado, a última parvada que atopou e insiste en que a vexas.','El admin te enseña ilusionado la última tontería que encontró e insiste en que la veas.')}</p>
    </div>
    <div ref={row} className={'house-recs-row' + (items.length === 1 ? ' single' : '')} role="group" aria-label={tr('Recomendacións da casa','Recomendaciones de la casa')}>
      {items.length ? items.map((r, i) => <RecoCard key={recoKey(r)} reco={r} eager={i === 0} place={tr(`Recomendación ${i+1} de ${items.length}`,`Recomendación ${i+1} de ${items.length}`)} onOpen={() => onOpen(recoHit(r), recoKey(r))}/>)
        : loadError
          ? <div className="house-rec house-rec-placeholder house-rec-unavailable" role="status"><span className="house-rec-image"><CloudOff size={24} aria-hidden="true"/><button type="button" className="text-button" disabled={retrying} onClick={() => {setRetrying(true); setAttempt(value => value + 1);}}>{retrying && <LoaderCircle size={18} className="spin" aria-hidden="true"/>}{tr('Tentar de novo','Reintentar')}</button></span><span className="house-rec-note">{loadError}</span><span className="house-rec-source" aria-hidden="true"><strong>&nbsp;</strong><small>&nbsp;</small></span></div>
          : <span className="house-rec house-rec-placeholder" aria-hidden="true"><span className="house-rec-image"/><span className="house-rec-note">&nbsp;</span><span className="house-rec-source"><strong>&nbsp;</strong><small>&nbsp;</small></span></span>}
    </div>
    <RowArrows row={row} label={tr('Recomendacións','Recomendaciones')}/>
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
export function GuideCard({reco, zone = 0, onClose}: {reco: Reco; zone?: number; onClose: () => void}) {
  const text = reco.zones[zone]?.text ?? '';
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
      <textarea rows={2} maxLength={MAX_COMMENT} value={zone.text} placeholder={tr(`Comentario da zona ${selected + 1}`,`Comentario de la zona ${selected + 1}`)} onChange={e => setText(e.target.value)}/></label>}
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
export async function saveZones(hit: Hit, zones: Zone[], whole: boolean, img?: HTMLImageElement | null) {
  const clean = zones.map(cleanZone).filter((z): z is Zone => !!z);
  // Save the card-sized derivative beside the zones, so visitors need not fetch the full page image.
  let crop: string | undefined;
  if (!whole && clean[0] && img) crop = await import('./recoCrop').then(({cropZone}) => cropZone(img, clean[0]!)).catch(() => undefined);
  saveDraft(hitKey(hit), {zones: whole ? [] : clean, crop, whole});
}

/* ───────────── Axustes: modo admin y Publicar ───────────── */

/** The list as it will be published: the folder, in the order given with the arrows, with what was marked. */
async function draftList(): Promise<{items: Reco[]; extra: Reco[]; keys: string[]}> {
  const snap = await store.snapshot();
  const inFolder = inRecoOrder(snap.hits.filter(h => (snap.folderMap[hitKey(h)] ?? []).some(isRecoFolder)), hitKey);
  const published = cachedRecos()?.items ?? [];
  const all = inFolder.map(h => {
    const d = draftFor(hitKey(h));
    const r: Reco = {path: h.path, position: h.position, imageId: h.imageId || undefined, title: h.title, parentTitle: h.parentTitle || undefined, note: (h.note || '').trim(), whole: d?.whole, zones: d?.whole ? [] : d?.zones ?? [], crop: d?.crop};
    const previous = published.find(p => recoKey(p) === recoKey(r) && !!p.whole === !!r.whole);
    if (previous) {
      r.imageId ||= previous.imageId;
      if (frameKey(previous) === frameKey(r)) r.crop ||= previous.crop;
    }
    return r;
  });
  return {items: all.slice(0, MAX_RECOS), extra: all.slice(MAX_RECOS), keys: inFolder.map(hitKey)};
}

export function AdminSection() {
  const [on, setOn] = useState(() => !!adminKey());
  const [list, setList] = useState<{items: Reco[]; extra: Reco[]; keys: string[]}>();
  const preview = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'idle' | 'publishing' | 'done' | 'error'>('idle'), [error, setError] = useState(''), [progress, setProgress] = useState('');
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
  const pendingMove = useRef<{key:string; j:number; by:-1|1} | null>(null);
  useLayoutEffect(() => {
    const move = pendingMove.current;
    if (!move || !on) {pendingMove.current = null; return;}
    const {key, j, by} = move;
    if (list?.keys[j] !== key) return;
    pendingMove.current = null;
    const card = preview.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);
    card?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    const target = card?.querySelector<HTMLButtonElement>(`[data-move="${by}"]:not(:disabled)`) ?? card?.querySelector<HTMLButtonElement>('[data-move]:not(:disabled)');
    target?.focus({preventScroll: true});
  }, [list, on]);
  if (!on) return null;
  const items = list?.items ?? [], all = list ? [...list.items, ...list.extra] : [];
  /** One place earlier or later; the arrow keeps the focus, so it can be pressed again at once. */
  function move(i: number, by: -1 | 1) {
    if (!list) return;
    const keys = [...list.keys], j = i + by;
    if (j < 0 || j >= keys.length) return;
    [keys[i], keys[j]] = [keys[j], keys[i]];
    pendingMove.current = {key: keys[j], j, by};
    setRecoOrder(keys); setState('idle');
  }
  async function publish() {
    setState('publishing'); setError(''); setProgress('');
    try {
      const key = adminKey();
      const {prepareCards} = await import('./recoCrop');
      const ready = await prepareCards(items, (place, total) => setProgress(tr(`Preparando miniatura ${place} de ${total}…`,`Preparando miniatura ${place} de ${total}…`)));
      setProgress(tr('Enviando recomendacións…','Enviando recomendaciones…'));
      if (!key || key !== adminKey()) {setState('idle'); return;}
      await publishRecos(key, ready);
      setState('done');
    }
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
            <button type="button" className="icon-button" data-move="-1" disabled={state === 'publishing' || i === 0} onClick={() => move(i, -1)} aria-label={tr(`Mover antes (agora no posto ${place})`,`Mover antes (ahora en el puesto ${place})`)}><MaterialIcon name="chevron_left"/></button>
            <small className={out || !r.note || (!r.whole && !r.zones.length) ? 'warn' : ''}><strong>{place}</strong>{' · '}{out ? tr(`Non entra: máximo ${MAX_RECOS}`,`No entra: máximo ${MAX_RECOS}`) : [r.note ? '' : tr('Sen nota','Sin nota'), r.whole ? tr('Toda a publicación','Toda la publicación') : r.zones.length ? tr(`${r.zones.length} ${r.zones.length === 1 ? 'zona' : 'zonas'}`,`${r.zones.length} ${r.zones.length === 1 ? 'zona' : 'zonas'}`) : tr('Sen zonas','Sin zonas')].filter(Boolean).join(' · ')}</small>
            <button type="button" className="icon-button" data-move="1" disabled={state === 'publishing' || i === all.length - 1} onClick={() => move(i, 1)} aria-label={tr(`Mover despois (agora no posto ${place})`,`Mover después (ahora en el puesto ${place})`)}><MaterialIcon name="chevron_right"/></button>
          </div>
        </div>;
      })}
    </div>}
    <p className="admin-recos-status" role="status">{state === 'publishing' ? progress || tr('Preparando recomendacións…','Preparando recomendaciones…') : state === 'done' ? tr('Publicado. Xa o ve todo o mundo en Inicio.','Publicado. Ya lo ve todo el mundo en Inicio.') : ''}</p>
    {error && <p className="admin-recos-error" role="alert">{error}</p>}
    <div className="admin-recos-actions">
      <button type="button" className="text-button" disabled={state === 'publishing'} onClick={() => {if (confirm(tr('Saír do modo admin neste teléfono? A clave esquécese; as zonas marcadas consérvanse.','¿Salir del modo admin en este teléfono? La clave se olvida; las zonas marcadas se conservan.'))) setAdminKey('');}}>{tr('Saír do modo admin','Salir del modo admin')}</button>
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
