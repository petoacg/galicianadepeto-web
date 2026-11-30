import {tr} from './i18n';
import {useEffect, useRef, useState} from 'react';
import type {Hit, Route, SearchPreset} from './types';
import {BASE, emptyPreset, thumb, warmUp} from './api';
import {MaterialIcon, ShellIcon, Status, Thumbnail, TabRootBar} from './components';
import {InstallCard} from './InstallGate';
import {enterFullscreen, exitFullscreen, fullscreenSupported} from './Fullscreen';
import {TodayInHistory} from './OnThisDay';
import {store, type ArchiveSnapshot} from './storage';
import {publicationIdentity, publicationDetails} from './publication';

const featured = [
  ['Grandes fiestas en Porriño', '1960', '13124554', '577655'],
  ['Puebla del Caramiñal: fiestas de septiembre', '1960', '13787413', '583444'],
  ['II Certamen Internacional de Cine de Humor', '1974', '14185891', '615091'],
  ['Fiestas del Berbés', '1963', '13872855', '586681'],
  ['Programa de las fiestas del Patrón', '1888', '13948376', '417147'],
  ['Grandes fiestas tradicionales del Apóstol', '1939', '14098722', '601479'],
  ['La voz del Centro', '1917-1918', '14175789', '615025'],
  ['El agrario', '1918-1926', '14153014', '615029'],
];


interface Props {
  onOpen: (hit: Hit) => void;
  onSearch: (preset: SearchPreset) => void;
  navigate: (route: Route) => void;
}
export default function Home({onOpen, onSearch, navigate}: Props) {
  const [data, setData] = useState<ArchiveSnapshot>();
  const [query, setQuery] = useState(() => {try{return sessionStorage.getItem('gdpeto-home-query') || '';}catch{return '';}});
  const [error, setError] = useState('');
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
  useEffect(() => {try{sessionStorage.setItem('gdpeto-home-query', query);}catch{/* The query remains usable in this view. */}}, [query]);
  const field = useRef<HTMLInputElement>(null);
  // Never a dead button: with nothing written, Buscar takes you to the field and opens the keyboard.
  function search() {
    if (query.trim()) onSearch({...emptyPreset, query: query.trim()});
    else field.current?.focus();
  }
  const reading = data?.reading;
  const saved = data?.hits || [];
  return <div className="native-home">
    {/* Axustes (language, theme, install, full screen, about) from the gear; install and «As túas buscas» are also here, where a first visit looks. */}
    <TabRootBar title="Galiciana de Peto">
      {fullscreenSupported() && <button className="icon-button" aria-label={fullscreen ? tr('Saír da pantalla completa','Salir de pantalla completa') : tr('Pantalla completa','Pantalla completa')} onClick={() => void toggleFullscreen()}><MaterialIcon name={fullscreen ? 'fullscreen_exit' : 'fullscreen'}/></button>}
      <button className="icon-button" aria-label={tr('Axustes','Ajustes')} onClick={() => navigate({screen: 'about'})}><MaterialIcon name="settings"/></button>
    </TabRootBar>
    <div className="native-home-content">
      <section className="native-home-search">
        <form onSubmit={e => {e.preventDefault(); search();}}>
          <label className={'native-search-field ' + (query ? 'has-value' : '')}>
            <span>{tr('A túa busca','Tu búsqueda')}</span>
            <input ref={field} aria-label={tr('A túa busca','Tu búsqueda')} value={query} onFocus={warmUp} autoComplete="off" autoCorrect="off" spellCheck={false} placeholder={tr('Un nome, un lugar, unha frase…','Un nombre, un lugar, una frase…')} enterKeyHint="search"
              onChange={e => setQuery(e.target.value)}/>
            {/* One fixed slot at the end of the field: how to search while it is empty, clear once there is text. */}
            {query ? <button type="button" className="icon-button" aria-label={tr('Borrar a túa busca','Borrar tu búsqueda')} onClick={() => {setQuery(''); field.current?.focus();}}>
              <MaterialIcon name="close"/>
            </button> : <button type="button" className="icon-button" aria-label={tr('Como buscar','Cómo buscar')} title={tr('Como buscar','Cómo buscar')} onClick={() => navigate({screen: 'searchhelp'})}>
              <MaterialIcon name="help_outline"/>
            </button>}
          </label>
          {/* One way in: the field searches with the keyboard's search key (audit 29 nov, night). */}
        </form>
        <div className="native-search-links">
          <button className="text-button" onClick={() => navigate({screen: 'history'})}>{tr('Historial','Historial')}</button>
          <button className="text-button" onClick={() => navigate({screen: 'search', preset: {...emptyPreset, query: query.trim(), advanced: true}, form: true})}>{tr('Buscar con filtros','Buscar con filtros')}</button>
        </div>
        {/* First use: a real search one tap away, until the first search of one's own. It stays while typing, so nothing below jumps. */}
        {data && !data.recent.length && <div className="home-examples">
          <span>{tr('Proba con','Prueba con')}</span>
          {['Castelao', 'Rosalía de Castro'].map(x => <button type="button" key={x} className="suggestion-chip" onClick={() => onSearch({...emptyPreset, query: x})}>{x}</button>)}
        </div>}
      </section>
      <TodayInHistory onOpen={onOpen}/>
      <InstallCard/>
      <Status error={error}/>
      <Status error={dataError ? tr('Non se puideron ler as túas lecturas e páxinas gardadas neste navegador.','No se pudieron leer tus lecturas y páginas guardadas en este navegador.') : ''} retry={() => void refresh()}/>
      {/* Before anything is read or saved, each section already shows its shape: the same box, the
       * same size, an icon and one line on what will appear there. Not buttons: nothing to press yet. */}
      {data && <section className="native-reading">
        <h2>{tr('Continuar lendo','Continuar leyendo')}</h2>
        {!reading ? <div className="native-continue native-empty">
          <span className="native-empty-icon"><MaterialIcon name="menu_book" size={26}/></span>
          <span className="native-continue-copy"><strong>{tr('Aínda non abriches nada','Aún no has abierto nada')}</strong>
            <small>{tr('Aquí estará a última páxina.','Aquí estará la última página.')}</small></span>
        </div> : <button className="native-continue" onClick={() => onOpen(reading)}>
          {reading.imageId && <Thumbnail src={thumb(reading)}/>}
          <span className="native-continue-copy"><strong>{publicationIdentity(reading.title, reading.parentTitle).shortTitle || 'Documento'}</strong>
            <small>{publicationDetails(reading)}</small></span>
          <MaterialIcon name="arrow_forward"/>
        </button>}
      </section>}
      {data && <section className="native-saved">
        <div className="native-saved-heading">
          <h2>{tr('Gardado hai pouco','Guardado hace poco')}</h2>
          {saved.length > 0 && <button className="text-button" onClick={() => navigate({screen: 'saved'})}>{tr('Ver todos','Ver todos')}</button>}
        </div>
        <div className="native-saved-gallery">
          {!saved.length && <div className="native-saved-item native-empty">
            <span className="thumbnail native-empty-thumb"><span className="native-empty-icon"><ShellIcon size={24}/></span></span>
            <strong>{tr('Garda coa vieira','Guarda con la vieira')}</strong>
            <small>{tr('As páxinas que gardes aparecen aquí.','Las páginas que guardes aparecen aquí.')}</small>
          </div>}
          {saved.slice(0, 6).map(hit => {
            const identity = publicationIdentity(hit.title, hit.parentTitle);
            return <button className="native-saved-item" key={`${hit.path}|${hit.position}`} onClick={() => onOpen(hit)}>
              <Thumbnail src={thumb(hit)}/>
              <strong>{identity.shortTitle || 'Documento'}</strong>
              {identity.date && <small>{identity.date}</small>}
              <small>{[identity.issue, tr(`Páxina ${hit.position}`,`Página ${hit.position}`)].filter(Boolean).join(' · ')}</small>
            </button>;
          })}
        </div>
      </section>}
      <section className="native-featured">
        <h2>{tr('Obras destacadas','Obras destacadas')}</h2>
        <div className="native-featured-gallery">
          {featured.map(([title, year, imageId, record]) => <button className="native-featured-item" key={record}
            onClick={() => navigate({screen: 'record', url: `${BASE}/es/consulta/registro.do?id=${record}`, title, featured: true})}>
            <Thumbnail src={`${BASE}/es/media/object-miniature.do?id=${imageId}`}/><strong>{title}</strong><small>{year}</small>
          </button>)}
        </div>
      </section>
    </div>
  </div>;
}
