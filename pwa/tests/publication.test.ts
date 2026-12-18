import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicationIdentity, publicationDetails} from '../src/publication';
test('Publication labels reproduce the Android reference cases without inventing metadata',()=>{
 const original='El pueblo gallego : rotativo de la mañana: Ano 51 Número 18760 - 1975 xullo 1';
 assert.deepEqual(publicationIdentity(original),{fullTitle:original,shortTitle:'El Pueblo Gallego',date:'1975 xullo 1',dateLabel:'1 de julio de 1975',issue:'Número 18760'});
 assert.equal(publicationIdentity('El Progreso: Año LXVIII Número 21127 - 1975 julio 13').shortTitle,'El Progreso');
 assert.equal(publicationIdentity('El correo de Galicia: Num. 4902 (20/03/1917)').date,'20/03/1917');
 // F11 (12 dec): a book keeps the catalogue's capitals; only newspaper issues are written as names.
 assert.equal(publicationIdentity('Galicia: mapas y territorios').shortTitle,'Galicia: mapas y territorios');
 assert.equal(publicationIdentity('Galicia: mapas y territorios').date,undefined);
 assert.equal(publicationIdentity('Número 42 - 1917-03-20','El correo de Galicia').shortTitle,'El correo de Galicia');
});
test('An unnumbered issue («Num. s.n.») is not shown as part of the title',()=>{
 const t=publicationIdentity('El Pueblo Gallego · Num. s.n. · 30/11/1966','El Pueblo Gallego');
 assert.equal(t.shortTitle,'El Pueblo Gallego');
 assert.equal(t.date,'30/11/1966');
 assert.equal(t.issue,undefined);
});
test('a dated issue retains its month and year without inventing a day',()=>{
 const issue=publicationIdentity('Cadernos de lingua: Número 8 - 1993 xullo');
 assert.equal(issue.dateLabel,'julio de 1993');
 assert.equal(issue.issue,'Número 8');
 assert.equal(publicationIdentity('Cadernos de lingua: Número 8 - 1993 xullo 1').dateLabel,'1 de julio de 1993');
 assert.equal(publicationIdentity('Cadernos de lingua: Número 8 - 1993').dateLabel,'1993');
});

test('a subtitle such as «órgano oficial…» is not part of the short title (9 dec)', () => {
  assert.equal(publicationIdentity('El agrario : órgano oficial del Centro Protección Agrícola de Salceda: Año I Número 3 - 1919 agosto 1').shortTitle, 'El Agrario');
  assert.ok(publicationDetails({title:'El agro : semanario independiente: Ano I Número 3 - 1930 xuño 15',position:3} as never).includes('\u00a0· '), 'the middle dot stays with the item before it');
});

test('an issue with no number and no date takes the paper name from «En:» (break-ui 9 dec)', () => {
  const id = publicationIdentity('Número s.n. - s.f.', 'A Nosa Terra : idearium da Irmandade da Fala de Ourense e da Coruña');
  assert.equal(id.shortTitle, 'A Nosa Terra');
  assert.equal(id.dateLabel, '');
});
