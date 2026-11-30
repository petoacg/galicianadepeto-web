import {useEffect, useLayoutEffect, useRef, useState, type RefObject} from 'react';
import {createPortal} from 'react-dom';
import {tr} from './i18n';
import {errorText, thumb} from './api';
import {MaterialIcon, Thumbnail} from './components';
import {publicationIdentity} from './publication';
import {store, hitKey} from './storage';
import type {Hit} from './types';
import {MAX_RECOS, MAX_ZONES, MAX_COMMENT, RECO_FOLDERS, adminKey, cachedRecos, cleanZone, cropZone, draftFor, isRecoFolder, loadRecos, publishRecos, recoHit, recoKey, saveDraft, setAdminKey, type Reco, type Zone} from './recoData';

/* ───────────── Inicio ───────────── */

/** One recommendation as a card: the marked fragment itself when there is one, the page otherwise. */
export function RecoCard({reco, onOpen}: {reco: Reco; onOpen?: () => void}) {
  const identity = publicationIdentity(reco.title, reco.parentTitle);
  const date = reco.whole ? '' : identity.date;
  const body = <>
    <span className={'house-rec-image' + (reco.crop ? ' fragment' : '')}>
      {reco.crop ? <img src={reco.crop} alt="" draggable={false}/> : <Thumbnail src={thumb(reco)}/>}
    </span>
    <span className="house-rec-source"><strong>{identity.shortTitle || reco.title}</strong>{date && <small>{date}</small>}{reco.whole && <small>{tr('Toda a publicación','Toda la publicación')}</small>}</span>
    {reco.note && <span className="house-rec-note">{reco.note}</span>}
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
  // Never an empty box: with nothing published the section is not there. Only the very first visit
  // (no copy on the phone yet) keeps its place while asking, so Tal día does not jump down later.
  if (!items.length && (data || asked)) return null;
  return <section className="house-recs" aria-labelledby="house-recs-title" aria-busy={!data}>
    <div className="house-recs-head">
      <h2 id="house-recs-title">{tr('Recomendacións da casa','Recomendaciones de la casa')}</h2>
      <p>{tr('O admin ensínache, ilusionado, a última parvada que atopou e insiste en que a vexas.','El admin te enseña ilusionado la última tontería que encontró e insiste en que la veas.')}</p>
    </div>
    <div className={'house-recs-row' + (items.length === 1 ? ' single' : '')}>
      {items.length ? items.map(r => <RecoCard key={recoKey(r)} reco={r} onOpen={() => onOpen(recoHit(r), recoKey(r))}/>)
        : <span className="house-rec house-rec-placeholder" aria-hidden="true"><span className="house-rec-image"/><span className="house-rec-source"><strong>&nbsp;</strong></span></span>}
    </div>
  </section>;
}

/* ───────────── Visor: lo que ve quien abre una recomendación ───────────── */

/** Crop marks at the four corners of each zone: they point without covering a word. */
export function ZoneMarks({zones, active, size, screen, editing = false}: {zones: Zone[]; active: number; size: [number, number]; screen: number; editing?: boolean}) {
  const [w, h] = size;
  if (!w || !h || !screen) return null;
  const px = w / screen; // one screen pixel in page units
  return <svg className={'zone-marks' + (editing ? ' editing' : '')} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
    {zones.map((z, i) => {
      const x = z.x * w, y = z.y * h, zw = z.w * w, zh = z.h * h;
      // 14 px on screen whatever the zoom, never more than a quarter of the side.
      const lx = Math.min(zw / 4, 14 * px), ly = Math.min(zh / 4, 14 * px);
      const d = `M${x},${y + ly}V${y}H${x + lx}M${x + zw - lx},${y}H${x + zw}V${y + ly}M${x + zw},${y + zh - ly}V${y + zh}H${x + zw - lx}M${x + lx},${y + zh}H${x}V${y + zh - ly}`;
      return <g key={i} className={i === active ? 'zone active' : 'zone'}>
        {editing && <rect x={x} y={y} width={zw} height={zh} className="zone-area"/>}
        <path d={d} className="zone-halo"/><path d={d} className="zone-ink"/>
        {(editing || i === active) && <circle cx={z.ax * w} cy={z.ay * h} r={4 * px} className="zone-point"/>}
        {editing && <text x={x} y={y - 6 * px} fontSize={12 * px} className="zone-number">{i + 1}</text>}
      </g>;
    })}
  </svg>;
}

/**
 * The comment of the zone on screen, at the foot of the viewer, never over the zone. A straight line
 * goes from the card to the chosen point and follows it while the page moves; when the point leaves
 * the screen the line goes and the card offers the way back.
 */
export function GuideCard({reco, active, onStep, onFocus, onClose, viewport}: {reco: Reco; active: number; onStep: (n: number) => void; onFocus: () => void; onClose: () => void; viewport: RefObject<HTMLDivElement | null>}) {
  const card = useRef<HTMLDivElement>(null), line = useRef<SVGSVGElement>(null);
  const [away, setAway] = useState(false), [host, setHost] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setHost(viewport.current?.closest<HTMLElement>('.native-viewer') ?? null), [viewport]);
  const zone = reco.zones[active];
  const text = zone?.text || (active === 0 || !zone ? reco.note : '');
  useLayoutEffect(() => {
    if (!zone) return;
    let frame = 0, last = false;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      // The picture, not its box: while a zoom settles the page's contents glide and the line goes with them.
      const area = viewport.current, page = area?.querySelector<HTMLElement>('.facsimile > img') ?? area?.querySelector<HTMLElement>('.facsimile'), c = card.current, svg = line.current;
      if (!area || !page || !c || !svg) return;
      const f = page.getBoundingClientRect(), a = area.getBoundingClientRect(), r = c.getBoundingClientRect();
      const px = f.left + zone.ax * f.width, py = f.top + zone.ay * f.height;
      const sx = Math.min(r.right - 20, Math.max(r.left + 20, px)), sy = py < r.top ? r.top : r.bottom;
      const top = Math.max(a.top, document.querySelector('.native-viewer .viewer-top')?.getBoundingClientRect().bottom ?? a.top);
      const out = px < a.left + 4 || px > a.right - 4 || py < top + 4 || py > r.top - 12;
      const [halo, ink, dot] = Array.from(svg.children);
      for (const el of [halo, ink]) {el.setAttribute('x1', String(sx)); el.setAttribute('y1', String(sy)); el.setAttribute('x2', String(px)); el.setAttribute('y2', String(py));}
      dot.setAttribute('cx', String(px)); dot.setAttribute('cy', String(py));
      if (out !== last) {last = out; svg.classList.toggle('hidden', out); setAway(out);}
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [zone, viewport, host]);
  const count = reco.zones.length;
  return <>
    {/* Outside the bottom bar, which clips what leaves it: the line crosses the page. */}
    {zone && host && createPortal(<svg ref={line} className="guide-line" aria-hidden="true"><line className="guide-halo"/><line className="guide-ink"/><circle r="3.5" className="guide-dot"/></svg>, host)}
    <div ref={card} className="guide-card" role="note" aria-label={tr('Comentario do admin','Comentario del admin')}>
      <div className="guide-card-head">
        <span className="guide-card-label">{tr('Recomendación da casa','Recomendación de la casa')}</span>
        {count > 1 && <><button type="button" className="icon-button" onClick={() => onStep(active - 1)} disabled={active === 0} aria-label={tr('Fragmento anterior','Fragmento anterior')}><MaterialIcon name="chevron_left"/></button>
          <span className="guide-card-count" aria-live="polite">{tr(`${active + 1} de ${count}`,`${active + 1} de ${count}`)}</span>
          <button type="button" className="icon-button" onClick={() => onStep(active + 1)} disabled={active >= count - 1} aria-label={tr('Seguinte fragmento','Siguiente fragmento')}><MaterialIcon name="chevron_right"/></button></>}
        <button type="button" className="icon-button" onClick={onClose} aria-label={tr('Pechar o comentario','Cerrar el comentario')}><MaterialIcon name="close"/></button>
      </div>
      {text && <p className="guide-card-text">{text}</p>}
      {zone && away && <button type="button" className="text-button guide-back" onClick={onFocus}>{tr('Volver ao fragmento','Volver al fragmento')}</button>}
    </div>
  </>;
}

/** Where to zoom so a zone fills about two thirds of the width and leaves room for the card. */
export function zoneTarget(z: Zone, area: {width: number; height: number}, natural: [number, number]) {
  const fit = Math.min(area.width / natural[0], area.height / natural[1]);
  const zw = z.w * natural[0] * fit, zh = z.h * natural[1] * fit;
  return Math.min(4, Math.max(1, Math.min(area.width * .66 / Math.max(1, zw), area.height * .42 / Math.max(1, zh))));
}

/* ───────────── Visor: el admin marca las zonas ───────────── */

/** The layer over the page while marking: a drag draws a zone, a tap inside the chosen zone moves its point. */
export function ZoneDrawLayer({zones, selected, onChange, onSelect}: {zones: Zone[]; selected: number; onChange: (zones: Zone[]) => void; onSelect: (i: number) => void}) {
  const start = useRef<{x: number; y: number; id: number} | null>(null), [draft, setDraft] = useState<Zone | null>(null);
  const at = (e: React.PointerEvent<HTMLDivElement>) => {const r = e.currentTarget.getBoundingClientRect(); return {x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))};};
  const box = (a: {x: number; y: number}, b: {x: number; y: number}): Zone => {const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y); return {x, y, w, h, ax: x + w / 2, ay: y + h / 2, text: ''};};
  return <div className="zone-draw" onPointerDown={e => {e.stopPropagation(); if (start.current) return; e.currentTarget.setPointerCapture(e.pointerId); start.current = {...at(e), id: e.pointerId};}}
    onPointerMove={e => {e.stopPropagation(); const s = start.current; if (!s || s.id !== e.pointerId) return; const b = box(s, at(e)); setDraft(b.w > .01 || b.h > .01 ? b : null);}}
    onPointerUp={e => {e.stopPropagation(); const s = start.current; if (!s || s.id !== e.pointerId) return; start.current = null; const p = at(e), b = box(s, p); setDraft(null);
      if (b.w >= .02 && b.h >= .01) {if (zones.length >= MAX_ZONES) return; onChange([...zones, b]); onSelect(zones.length); return;}
      // A tap: inside a zone chooses it, and inside the chosen one places the point of its line.
      const hit = zones.findIndex(z => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h);
      if (hit < 0) return;
      if (hit !== selected) {onSelect(hit); return;}
      onChange(zones.map((z, i) => i === hit ? {...z, ax: p.x, ay: p.y} : z));}}
    onPointerCancel={e => {e.stopPropagation(); start.current = null; setDraft(null);}}>
    {draft && <span className="zone-draft" style={{left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, width: `${draft.w * 100}%`, height: `${draft.h * 100}%`}}/>}
  </div>;
}

/** The panel at the foot of the viewer while marking: the zone's comment, the publication switch, save. */
export function ZonePanel({zones, selected, whole, onChange, onSelect, onWhole, onCancel, onSave, saving, error}: {zones: Zone[]; selected: number; whole: boolean; onChange: (z: Zone[]) => void; onSelect: (i: number) => void; onWhole: (v: boolean) => void; onCancel: () => void; onSave: () => void; saving: boolean; error: string}) {
  const zone = zones[selected];
  // Compact: the page above has to stay free to draw on.
  return <div className="zone-panel">
    <p className="zone-panel-hint">{whole ? tr('Toda a publicación: ábrese na primeira páxina, sen zonas.','Toda la publicación: se abre en la primera página, sin zonas.')
      : !zones.length ? tr('Arrastra sobre a páxina para marcar a zona. Achégate antes co zoom.','Arrastra sobre la página para marcar la zona. Acércate antes con el zoom.')
      : tr('Toca dentro da zona para levar alí a liña. Arrastra para marcar outra.','Toca dentro de la zona para llevar allí la línea. Arrastra para marcar otra.')}</p>
    {!whole && zones.length > 0 && <div className="zone-panel-row">
      <div className="zone-chips" role="group" aria-label={tr('Zonas','Zonas')}>
        {zones.map((_, i) => <button key={i} type="button" className={'suggestion-chip' + (i === selected ? ' selected' : '')} aria-pressed={i === selected} onClick={() => onSelect(i)}>{tr(`Zona ${i + 1}`,`Zona ${i + 1}`)}</button>)}
      </div>
      {zone && <button type="button" className="text-button" onClick={() => {onChange(zones.filter((_, i) => i !== selected)); onSelect(Math.max(0, selected - 1));}}>{tr('Borrar','Borrar')}</button>}
    </div>}
    {!whole && zone && <label className="zone-comment"><span className="sr-only">{tr(`Comentario da zona ${selected + 1}`,`Comentario de la zona ${selected + 1}`)}</span>
      <textarea rows={2} maxLength={MAX_COMMENT} value={zone.text} placeholder={tr(`Comentario da zona ${selected + 1} (se o deixas baleiro, sae a Nota)`,`Comentario de la zona ${selected + 1} (si lo dejas vacío, sale la Nota)`)} onChange={e => onChange(zones.map((z, i) => i === selected ? {...z, text: e.target.value} : z))}/></label>}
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
export async function saveZones(hit: Hit, zones: Zone[], whole: boolean, img: HTMLImageElement | null) {
  const clean = zones.map(cleanZone).filter((z): z is Zone => !!z);
  // Without its picture the card shows the page: a failed crop never stops the zones being kept.
  const crop = !whole && clean[0] && img ? await cropZone(img, clean[0]).catch(() => undefined) : undefined;
  saveDraft(hitKey(hit), {zones: whole ? [] : clean, crop, whole});
}

/* ───────────── Axustes: modo admin y Publicar ───────────── */

/** The list as it will be published: the folder, in the order of Gardados, with what was marked. */
export async function draftList(): Promise<{items: Reco[]; over: number}> {
  const snap = await store.snapshot();
  const inFolder = snap.hits.filter(h => (snap.folderMap[hitKey(h)] ?? []).some(isRecoFolder));
  const items = inFolder.slice(0, MAX_RECOS).map(h => {
    const d = draftFor(hitKey(h));
    return {path: h.path, position: h.position, imageId: h.imageId || undefined, title: h.title, parentTitle: h.parentTitle || undefined, note: (h.note || '').trim(), whole: d?.whole, zones: d?.whole ? [] : d?.zones ?? [], crop: d?.whole ? undefined : d?.crop} as Reco;
  });
  return {items, over: Math.max(0, inFolder.length - MAX_RECOS)};
}

export function AdminSection() {
  const [on, setOn] = useState(() => !!adminKey());
  const [list, setList] = useState<{items: Reco[]; over: number}>();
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
  const items = list?.items ?? [];
  async function publish() {
    setState('publishing'); setError('');
    try {await publishRecos(adminKey(), items); setState('done');}
    catch (e) {setError(errorText(e)); setState('error');}
  }
  return <section className="about-group admin-recos" aria-labelledby="admin-recos-title">
    <h2 id="admin-recos-title">{tr('Admin · Recomendacións da casa','Admin · Recomendaciones de la casa')}</h2>
    <p className="admin-recos-help">{tr(`Saen do cartafol «${RECO_FOLDERS[0]}» de Gardados, na súa orde (máximo ${MAX_RECOS}). A Nota de referencia é o porqué e publícase tal cal. As zonas márcanse no visor, en ⋮ › Sinalar.`,`Salen de la carpeta «${RECO_FOLDERS[1]}» de Guardados, en su orden (máximo ${MAX_RECOS}). La Nota de referencia es el porqué y se publica tal cual. Las zonas se marcan en el visor, en ⋮ › Señalar.`)}</p>
    {list && !items.length && <p className="admin-recos-empty">{tr('O cartafol está baleiro. Ao publicar así, Inicio deixa de mostrar a sección.','La carpeta está vacía. Al publicar así, Inicio deja de mostrar la sección.')}</p>}
    {items.length > 0 && <div className="admin-recos-preview" aria-label={tr('Así se verá en Inicio','Así se verá en Inicio')}>
      {items.map(r => <div key={recoKey(r)} className="admin-reco">
        <RecoCard reco={r}/>
        <small className={!r.note || (!r.whole && !r.zones.length) ? 'warn' : ''}>{[r.note ? '' : tr('Sen nota','Sin nota'), r.whole ? tr('Toda a publicación','Toda la publicación') : r.zones.length ? tr(`${r.zones.length} ${r.zones.length === 1 ? 'zona' : 'zonas'}`,`${r.zones.length} ${r.zones.length === 1 ? 'zona' : 'zonas'}`) : tr('Sen zonas','Sin zonas')].filter(Boolean).join(' · ')}</small>
      </div>)}
    </div>}
    {list && list.over > 0 && <p className="admin-recos-warn">{tr(`Hai ${list.over} máis no cartafol: só se publican as ${MAX_RECOS} primeiras.`,`Hay ${list.over} más en la carpeta: solo se publican las ${MAX_RECOS} primeras.`)}</p>}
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
