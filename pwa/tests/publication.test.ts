import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicationIdentity} from '../src/publication';
test('Publication labels reproduce the Android reference cases without inventing metadata',()=>{
 const original='El pueblo gallego : rotativo de la mañana: Ano 51 Número 18760 - 1975 xullo 1';
 assert.deepEqual(publicationIdentity(original),{fullTitle:original,shortTitle:'El Pueblo Gallego',date:'1975 xullo 1',dateLabel:'1 de julio de 1975',issue:'Número 18760'});
 assert.equal(publicationIdentity('El Progreso: Año LXVIII Número 21127 - 1975 julio 13').shortTitle,'El Progreso');
 assert.equal(publicationIdentity('El correo de Galicia: Num. 4902 (20/03/1917)').date,'20/03/1917');
 assert.equal(publicationIdentity('Galicia: mapas y territorios').shortTitle,'Galicia: Mapas y Territorios');
 assert.equal(publicationIdentity('Galicia: mapas y territorios').date,undefined);
 assert.equal(publicationIdentity('Número 42 - 1917-03-20','El correo de Galicia').shortTitle,'El correo de Galicia');
});
test('An unnumbered issue («Num. s.n.») is not shown as part of the title',()=>{
 const t=publicationIdentity('El Pueblo Gallego · Num. s.n. · 30/11/1966','El Pueblo Gallego');
 assert.equal(t.shortTitle,'El Pueblo Gallego');
 assert.equal(t.date,'30/11/1966');
 assert.equal(t.issue,undefined);
});
