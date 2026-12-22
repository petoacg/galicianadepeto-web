// O Atrás do teléfono. En Android, Chrome pide pechar primeiro o que está aberto por riba (CloseWatcher) e só despois volve no
// historial; `page.goBack()` só fai o segundo. Aquí gárdase o vixiante aberto para poder facer de sistema.
export const vixiar = destino => destino.addInitScript(() => {
  const Real = window.CloseWatcher; if (!Real || window.__abertos) return; window.__abertos = [];
  window.CloseWatcher = class extends Real { constructor() { super(); window.__abertos.push(this); } destroy() { super.destroy(); window.__abertos = window.__abertos.filter(w => w !== this); } };
  window.__atras = () => { const w = window.__abertos.pop(); if (!w) return false; w.close(); return true; };
});
export async function atras(page) { if (!await page.evaluate(() => window.__atras?.() ?? false)) await page.goBack(); }
