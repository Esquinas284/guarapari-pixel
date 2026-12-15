import { initialize } from './online.js';

const params = new URLSearchParams(location.search);
if (!params.has('video')) void initialize();
if (params.has('pizzaria') && !params.has('video')) {
  try { window.mozerChegada = await (await import('./mozer-chegada.js')).chegadaMozer(); }
  catch (e) { console.warn('Entrada rápida indisponível', e); }
}
await import('./app.js');
