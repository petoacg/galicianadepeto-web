import {tr} from './i18n';
import {useEffect, useRef, useState} from 'react';
import type {Hit, Route, SearchPreset} from './types';
import {emptyPreset, thumb, warmUp} from './api';
import {HouseRecs} from './Recomendacions';
import {ClearableField, MaterialIcon, ShellIcon, Status, Thumbnail, TabRootBar} from './components';
import {enterFullscreen, exitFullscreen, fullscreenSupported} from './Fullscreen';
import {TodayInHistory} from './OnThisDay';
import {store, hitKey, type ArchiveSnapshot} from './storage';
import {publicationIdentity, publicationDetails} from './publication';
import {indexesAhead,pageName} from './works';
import {ARCHIVADOR} from './folders';
import {pendingSearch, subscribePendingSearch} from './searches';


interface Props {
  onOpen: (hit: Hit) => void;
  onOpenReco: (hit: Hit, guide: string) => void;
  onSearch: (preset: SearchPreset) => void;
  navigate: (route: Route) => void;
}
export default function Home({onOpen, onOpenReco, onSearch, navigate}: Props) {
  const [data, setData] = useState<ArchiveSnapshot>();
  const [query, setQuery] = useState(() => {try{return sessionStorage.getItem('gdpeto-home-query') || '';}catch{return '';}});
  const [error, setError] = useState('');
  const [pending, setPending] = useState(() => pendingSearch());
  // In a browser tab (not installed) full screen is one tap away from Inicio, not only in Axustes.
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  async function toggleFullscreen() {
    setError('');
    try {
      if (document.fullscreenElement) await exitFullscreen();
      else if (!await enterFullscreen()) throw new Error('Fullscreen unavailable');
    } catch {setError(tr('O navegador non permitiu activar a pantalla completa.','El navegador no permitió activar la pantalla completa.'));}
  }
  // Reading the phone's own data can fail (private mode, storage full): say which data and let it retry.
  const [dataError, setDataError] = useState(false);
  const refresh = () => store.snapshot().then(d => {setData(d); setDataError(false);}).catch(() => setDataError(true));
  useEffect(() => {
    void refresh();
    return store.subscribe(() => void refresh());
  }, []);
  useEffect(() => subscribePendingSearch(() => setPending(pendingSearch())), []);
  useEffect(() => {try{sessionStorage.setItem('gdpeto-home-query', query);}catch{/* The query remains usable in this view. */}}, [query]);
  const field = useRef<HTMLInputElement>(null);
  // Never a dead button: with nothing written, Buscar takes you to the field and opens the keyboard.
  function search() {
    if (query.trim()) onSearch({...emptyPreset, query: query.trim()});
    else field.current?.focus();
  }
  const reading = data?.reading;
  const saved = data?.hits || [];
  // 15 dec: what Inicio offers to open next («Continuar lendo», «Gardado hai pouco») has its page index ready, so the page can be turned at once.
  useEffect(() => { if (data) indexesAhead([data.reading?.path, ...(data.hits || []).slice(0, 6).map(h => h.path)]); }, [data]);
  return <div className="native-home">
    {/* Axustes (language, theme, install, full screen, about) from the gear; install and «As túas buscas» are also here, where a first visit looks. */}
    <TabRootBar title="Galiciana de Peto">
      {fullscreenSupported() && <button className="icon-button" aria-label={fullscreen ? tr('Saír da pantalla completa','Salir de pantalla completa') : 'Pantalla completa'} onClick={() => void toggleFullscreen()}><MaterialIcon name={fullscreen ? 'fullscreen_exit' : 'fullscreen'}/></button>}
      <button className="icon-button" aria-label={tr('Axustes','Ajustes')} onClick={() => navigate({screen: 'about'})}><MaterialIcon name="settings"/></button>
    </TabRootBar>
    <div className="native-home-content">
      <section className="native-home-search">
        {/* The main action is visible, not only the keyboard key (Pedro, 6 dec): the tonal square with the magnifier. Since 13 dec night (F6) this is the one search field of the app. */}
        <ClearableField value={query} onChange={setQuery} label={tr('A túa busca','Tu búsqueda')} placeholder={tr('Un nome, un lugar, unha frase…','Un nombre, un lugar, una frase…')} clearLabel={tr('Borrar a túa busca','Borrar tu búsqueda')} inputRef={field} onFocus={warmUp} onSearch={search} onHelp={() => navigate({screen: 'searchhelp'})} go/>
        <div className="native-search-links">
          <button className="text-button" onClick={() => navigate({screen: 'history'})}><MaterialIcon name="history" size={18}/>{'Historial'}</button>
          <button className="text-button" onClick={() => navigate({screen: 'search', preset: {...emptyPreset, query: query.trim(), advanced: true}, form: true})}><MaterialIcon name="tune" size={18}/>{'Buscar con filtros'}</button>
        </div>
      </section>
      {pending && <section className="native-reading" aria-label={tr('Busca en curso','Búsqueda en curso')}>
        <h2>{tr('Busca en curso','Búsqueda en curso')}</h2>
        <button className="native-continue" onClick={() => onSearch(pending)}>
          <span className="native-continue-copy"><strong>{pending.query || pending.title || tr('Busca con filtros','Búsqueda con filtros')}</strong>
            <small>{tr('Retomar a consulta que xa está en marcha','Retomar la consulta que ya está en curso')}</small></span>
          <MaterialIcon name="arrow_forward"/>
        </button>
      </section>}
      {/* What the house recommends comes first, after the search: chosen by hand, Tal día follows. */}
      <HouseRecs onOpen={onOpenReco}/>
      <TodayInHistory onOpen={onOpen}/>
      <Status error={error}/>
      <Status error={dataError ? tr('Non se puideron ler as túas lecturas e páxinas gardadas neste navegador.','No se pudieron leer tus lecturas y páginas guardadas en este navegador.') : ''} retry={() => void refresh()}/>
      {/* Before anything is saved, Gardados already shows its shape: the same box, the same size, an icon
       * and one line on what will appear there. Not a button: nothing to press yet. */}
      {/* 13 dec night F12 (Pedro: decisions included): with nothing read yet the section waits; Gardados keeps the one teaching card. */}
      {data && reading && <section className="native-reading">
        <h2>{tr('Continuar lendo','Continuar leyendo')}</h2>
        <button className="native-continue" onClick={() => onOpen(reading)}>
          {/* DESIGN.md › Contenido (14 dec): the page's picture always, or its «Sen miniatura» frame, never a card without one */}<Thumbnail src={thumb(reading)}/>
          <span className="native-continue-copy"><strong>{publicationIdentity(reading.title, reading.parentTitle).shortTitle || 'Documento'}</strong>
            <small>{publicationDetails(reading)}</small></span>
          <MaterialIcon name="arrow_forward"/>
        </button>
      </section>}
      {data && <section className="native-saved">
        <div className="native-saved-heading">
          <h2>{tr('Gardado hai pouco','Guardado hace poco')}</h2>
          {saved.length > 0 && <button className="text-button" onClick={() => navigate({screen: 'saved', folder: ARCHIVADOR, recent: true})}>{'Ver todos'}</button>}
        </div>
        <div className="native-saved-gallery">
          {!saved.length && <div className="native-saved-item native-empty">
            <span className="thumbnail native-empty-thumb"><span className="native-empty-icon"><ShellIcon size={24}/></span></span>
            <strong>{tr('Garda coa vieira','Guarda con la vieira')}</strong>
            <small>{tr('As páxinas que gardes aparecen aquí.','Las páginas que guardes aparecen aquí.')}</small>
          </div>}
          {saved.slice(0, 6).map(hit => {
            const identity = publicationIdentity(hit.title, hit.parentTitle);
            return <button className="native-saved-item" key={hitKey(hit)} onClick={() => onOpen(hit)}>
              <Thumbnail src={thumb(hit)}/>
              <strong>{identity.shortTitle || 'Documento'}</strong>
              {identity.dateLabel && <small>{identity.dateLabel}</small>}
              <small>{[identity.issue, pageName(hit,'\u00a0')].filter(Boolean).join('\u00a0· ')}</small>
            </button>;
          })}
        </div>
      </section>}
    </div>
  </div>;
}
