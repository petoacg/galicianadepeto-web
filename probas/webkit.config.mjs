// Las mismas pruebas en WebKit (el motor de Safari en iPhone). En WebKit, Playwright no intercepta lo que
// pide el service worker, así que sólo las pruebas del service worker lo llevan activo.
import {defineConfig, devices} from '@playwright/test';
// Estas probas esperan navigator.serviceWorker.ready ou inspeccionan actualizacións reais.
const conSW = /primera carga no trae|abre sin conexión|abre aunque la red|versión nueva|no está guardada entera|actualización repara a folla|aviso de actualización terminada|versión pendiente no interrumpe|outra xanela aberta conserva|actualización espera mentres|se abren sin conexión|página guardada sin conexión|en Axustes se busca a man/;
const use = {...devices['iPhone 15'], locale: 'gl-ES'};
export default defineConfig({testDir: '.', fullyParallel: true, timeout: 30000, reporter: 'list', workers: 4,
  projects: [
    {name: 'webkit', use: {...use, serviceWorkers: 'block'}, grepInvert: conSW},
    {name: 'webkit-sw', use, grep: conSW},
  ]});
