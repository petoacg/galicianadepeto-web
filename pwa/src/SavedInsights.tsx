import {useMemo} from 'react';
import {tr} from './i18n';
import {hitKey} from './keys';
import {pageName} from './works';
import {thumb} from './api';
import type {Hit} from './types';
import {ClearableField, MaterialIcon, Thumbnail, useStepState} from './components';
import {Reveal} from './Moves';
import {groupHitsByDecade, collectGalleryEntries} from './savedInsightsData';
import './SavedInsights.css';

export {groupHitsByDecade, collectGalleryEntries} from './savedInsightsData';

export function SavedInsightsView({
  view,
  onChangeView,
  hits,
  folderMap,
  onOpen,
}: {
  view: 'timeline' | 'gallery';
  onChangeView: (view: 'list' | 'timeline' | 'gallery') => void;
  hits: Hit[];
  folderMap: Record<string, string[]>;
  onOpen: (hit: Hit) => void;
}) {
  return (
    <div>
      <div className="archive-segments saved-view-switch" role="tablist" aria-label={tr('Vistas de Gardados', 'Vistas de Guardados')}>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'timeline'}
          className="archive-segment"
          onClick={() => onChangeView('timeline')}
        >
          {tr('Cronoloxía', 'Cronología')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'gallery'}
          className="archive-segment"
          onClick={() => onChangeView('gallery')}
        >
          {tr('Recortes e notas', 'Recortes y notas')}
        </button>
      </div>
      {view === 'timeline' ? (
        <SavedTimeline hits={hits} onOpen={onOpen} />
      ) : (
        <SavedGallery hits={hits} folderMap={folderMap} onOpen={onOpen} />
      )}
    </div>
  );
}

function DecadePages({hits, onOpen}: {hits: Hit[]; onOpen: (hit: Hit) => void}) {
  return (
    <div className="saved-decade-hits">
      {hits.map(hit => (
        <button key={hitKey(hit)} data-place={hitKey(hit)} data-cover={`saved:${hitKey(hit)}`} type="button" className="saved-gallery-card" onClick={() => onOpen(hit)}>
          <span className="saved-gallery-thumb">
            <Thumbnail src={thumb(hit)} title={hit.title} />
          </span>
          <span className="saved-gallery-body">
            <strong>{hit.title}</strong>
            <span className="saved-gallery-meta">{pageName(hit)}</span>
            {hit.note?.trim() && <p className="saved-gallery-text">{hit.note.trim()}</p>}
          </span>
        </button>
      ))}
    </div>
  );
}

export function SavedTimeline({hits, onOpen}: {hits: Hit[]; onOpen: (hit: Hit) => void}) {
  const {buckets, undated} = useMemo(() => groupHitsByDecade(hits), [hits]);
  const [selected, setSelected] = useStepState<number | 'undated' | null>('savedDecade', null);
  const max = Math.max(1, ...buckets.map(b => b.hits.length));

  return (
    <div className="saved-insights">
      <p className="small muted">
        {tr(
          'Distribución dos teus achados por década (segundo a data do título). Toca unha barra para ver as páxinas.',
          'Distribución de tus hallazgos por década (según la fecha del título). Toca una barra para ver las páginas.'
        )}
      </p>
      <div className="saved-insights-bars">
        {buckets.map(bucket => {
          const open = selected === bucket.decade;
          return (
            <div key={bucket.decade} className="saved-decade-group">
              <button
                type="button"
                className="saved-decade-row"
                aria-expanded={open}
                aria-pressed={open}
                onClick={() => setSelected(open ? null : bucket.decade)}
              >
                <strong>{bucket.label}</strong>
                <span className="saved-decade-track" aria-hidden="true">
                  <span
                    className="saved-decade-fill"
                    style={{display: 'block', width: `${Math.max(4, Math.round((bucket.hits.length / max) * 100))}%`}}
                  />
                </span>
                <span className="saved-decade-count">{bucket.hits.length}</span>
              </button>
              <Reveal open={open}>{() => <DecadePages hits={bucket.hits} onOpen={onOpen} />}</Reveal>
            </div>
          );
        })}
        {undated.length > 0 && (() => {
          const open = selected === 'undated';
          return (
            <div className="saved-decade-group">
              <button
                type="button"
                className="saved-decade-row"
                aria-expanded={open}
                aria-pressed={open}
                onClick={() => setSelected(open ? null : 'undated')}
              >
                <strong>{tr('S/D', 'S/F')}</strong>
                <span className="saved-decade-track" aria-hidden="true">
                  <span
                    className="saved-decade-fill"
                    style={{display: 'block', width: `${Math.max(4, Math.round((undated.length / max) * 100))}%`}}
                  />
                </span>
                <span className="saved-decade-count">{undated.length}</span>
              </button>
              <Reveal open={open}>{() => <DecadePages hits={undated} onOpen={onOpen} />}</Reveal>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

export function SavedGallery({
  hits,
  folderMap,
  onOpen,
}: {
  hits: Hit[];
  folderMap: Record<string, string[]>;
  onOpen: (hit: Hit) => void;
}) {
  const [term, setTerm] = useStepState('savedGalleryTerm', '');
  const all = useMemo(() => collectGalleryEntries(hits, folderMap), [hits, folderMap]);
  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return all;
    return all.filter(entry =>
      `${entry.text} ${entry.hit.title} ${entry.folders.join(' ')}`.toLowerCase().includes(q)
    );
  }, [all, term]);

  return (
    <div className="saved-insights">
      <ClearableField
        className="archive-search"
        value={term}
        onChange={setTerm}
        label={tr('Buscar en recortes e notas', 'Buscar en recortes y notas')}
        clearLabel={tr('Borrar a busca', 'Borrar la búsqueda')}
      />
      {!filtered.length ? (
        <p className="muted">
          {all.length
            ? tr('Non hai recortes nin notas que coincidan.', 'No hay recortes ni notas que coincidan.')
            : tr('Aínda non tes notas nin recortes gardados.', 'Aún no tienes notas ni recortes guardados.')}
        </p>
      ) : (
        <div className="saved-gallery-list">
          {filtered.map(entry => (
            <button key={entry.id} data-place={entry.id} data-cover={`saved:${entry.id}`} type="button" className="saved-gallery-card" onClick={() => onOpen(entry.hit)}>
              <span className="saved-gallery-thumb">
                <Thumbnail src={thumb(entry.hit)} title={entry.hit.title} />
              </span>
              <span className="saved-gallery-body">
                <span className="saved-gallery-meta">
                  <MaterialIcon name={entry.kind === 'note' ? 'notes' : 'crop'} size={16} />
                  <span>
                    {[entry.kind === 'note' ? tr('Nota de referencia', 'Nota de referencia') : tr('Recorte', 'Recorte'), pageName(entry.hit), entry.folders.join(', ')]
                      .filter(Boolean)
                      .join('\u00a0· ')}
                  </span>
                </span>
                <strong>{entry.hit.title}</strong>
                <p className="saved-gallery-text">{entry.text}</p>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
