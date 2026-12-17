import { initialize } from './online.js';

const params = new URLSearchParams(location.search);
if (!params.has('video')) void initialize();
if (params.has('pizzaria') && !params.has('video')) {
  try { window.mozerChegada = await (await import('./mozer-chegada.js')).chegadaMozer(); }
  catch (e) { console.warn('Entrada rápida indisponível', e); }
}
// Chegada comum (ou ?praca): a praça abre na hora e a cidade só é montada depois. Links diretos seguem como antes.
const DIRETO = ['video', 'pizzaria', 'jogar', 'encontro', 'cidade', 'hora', 'dados', 'vazia', 'ep', 'leve', 'gotham'];
if (params.has('praca') || (!location.hash && !DIRETO.some(k => params.has(k)))) {
  try { window.pracaChegada = await (await import('./praca-entrada.js')).chegadaPraca(); }
  catch (e) { console.warn('Praça indisponível', e); }
}
await import('./app.js');
