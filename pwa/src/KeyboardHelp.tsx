import {tr} from './i18n';
import {MaterialIcon} from './components';
import {BottomSheet} from './FolderSheet';

interface Shortcut {
  keys: string[];
  label: string;
}

export function KeyboardHelp({onClose}: {onClose: () => void}) {
  const globalShortcuts: Shortcut[] = [
    {keys: ['Alt+1', 'Alt+2', 'Alt+3'], label: tr('Ir a Buscar, Explorar ou Gardados', 'Ir a Buscar, Explorar o Guardados')},
    {keys: ['/'], label: tr('Ir ao cadro de busca', 'Ir al cuadro de búsqueda')},
    {keys: ['?'], label: tr('Mostrar esta axuda de atallos', 'Mostrar esta ayuda de atajos')},
    {keys: ['Esc'], label: tr('Pechar menús, diálogos ou pantalla completa', 'Cerrar menús, diálogos o pantalla completa')},
  ];
  const viewerShortcuts: Shortcut[] = [
    {keys: ['←', '→'], label: tr('Páxina anterior / seguinte (sen zoom)', 'Página anterior / siguiente (sin zoom)')},
    {keys: ['+', '−'], label: tr('Achegar / afastar a páxina', 'Acercar / alejar la página')},
    {keys: ['Intro'], label: tr('Ocultar ou mostrar as barras', 'Ocultar o mostrar las barras')},
    {keys: ['/'], label: tr('Buscar dentro do documento', 'Buscar dentro del documento')},
    {keys: ['n', 'p'], label: tr('Coincidencia seguinte / anterior', 'Coincidencia siguiente / anterior')},
    {keys: ['s'], label: tr('Gardar ou quitar de Gardados', 'Guardar o quitar de Guardados')},
    {keys: ['t'], label: tr('Abrir texto OCR da páxina', 'Abrir texto OCR de la página')},
    {keys: ['f'], label: tr('Activar ou saír de pantalla completa', 'Activar o salir de pantalla completa')},
  ];
  const renderGroup = (title: string, items: Shortcut[]) => (
    <div className="kbd-group">
      <h3>{title}</h3>
      <dl className="kbd-list">
        {items.map(item => (
          <div key={item.label} className="kbd-row">
            <dt>{item.keys.map(k => <kbd key={k}>{k}</kbd>)}</dt>
            <dd>{item.label}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
  return (
    <BottomSheet label={tr('Atallos de teclado', 'Atajos de teclado')} onClose={onClose}>
      {close => (
        <div className="kbd-sheet">
          <div className="kbd-head">
            <h2>{tr('Atallos de teclado', 'Atajos de teclado')}</h2>
            <button type="button" className="icon-button" aria-label={tr('Pechar', 'Cerrar')} onClick={close}>
              <MaterialIcon name="close" />
            </button>
          </div>
          {renderGroup(tr('Navegación xeral', 'Navegación general'), globalShortcuts)}
          {renderGroup(tr('No visor', 'En el visor'), viewerShortcuts)}
        </div>
      )}
    </BottomSheet>
  );
}
