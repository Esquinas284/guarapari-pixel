// Ep. 19 (Parte 2): "Um Godzilla quase virou prefeito". Atemporal: sem datas nem prazos.
// Tempos-chave vêm do alinhamento real do ElevenLabs (episodios/ep19/audio/elevenlabs-alignment.json).
export const FPS = 30;
export const QUERY = 'video=manual&dados=ep19&ep=ep19';
export const LINES = [
  'Um Godzilla quase virou prefeito da minha cidade.',
  'Essa cidade é uma Guarapari em pixel, e quem constrói são os seguidores.',
  'Cinco moradores disputaram o cargo. O Godzilla prometeu um aeroporto internacional.',
  'E ele foi pra cima: oito votos!',
  'Mas o Paulo prometeu um VLT ligando as praias... e treze moradores acreditaram.',
  'Treze a oito. O Paulo virou prefeito.',
  'Na posse, o primeiro canteiro do VLT já apareceu na cidade.',
  'Só que o Paulo também prometeu tirar a cadeia da ilha.',
  'Agora a cidade precisa escolher o que sai primeiro.',
  'VLT ou cadeia? Comenta, a maioria decide a Parte 3. Segue pra ver!',
];
export function estimateSegments() {
  let t = 0.05; const seg = [];
  for (const l of LINES) { const d = Math.max(1.0, l.split(/\s+/).length / 2.8 + 0.1); seg.push([t, t + d]); t += d + 0.2; }
  return seg;
}
// palavras-chave (s) medidas no áudio final
export const WT = {
  godz: 0.15, cidade: 2.21, pixel: 4.05, seguidores: 6.80, cinco: 7.92, cargo: 9.59, godz2: 10.55, aero: 11.80,
  ele: 13.43, oito: 14.78, paulo: 16.43, vlt: 17.36, praias: 18.37, treze: 19.53, trezeA: 21.54, virou: 23.66,
  posse: 25.04, canteiro: 26.30, cadeia: 31.20, ilha: 31.75, agora: 32.61, escolher: 34.02, vlt2: 35.76, cadeia2: 36.57,
  comenta: 37.49, parte: 39.48, segue: 40.47,
};
export function beats(seg) {
  return { end: 41.55, loop: true, drop: 0.02, calm: 1e9, final: seg[9][1] - 0.05 };
}
export function sfxEvents() {
  const ev = []; const add = (t, s, g = 1, p = 0) => ev.push({ t, s, g, p });
  add(0.0, 'impact', 0.7); add(0.9, 'whoosh', 0.5); add(WT.godz + 0.05, 'thud', 0.6);
  add(3.0, 'whoosh', 0.4); for (let i = 0; i < 6; i++) add(WT.pixel + i * 0.18, 'pop', 0.3, (i % 3 - 1) * 0.4); add(6.8, 'plim', 0.55);
  add(WT.cinco, 'impact', 0.45); for (let i = 0; i < 5; i++) add(WT.cinco + 0.2 + i * 0.16, 'pop', 0.45, (i - 2) * 0.3);
  add(9.6, 'whoosh', 0.4); add(WT.aero, 'plane', 0.6);
  add(13.4, 'whoosh', 0.4); for (let i = 0; i < 8; i++) add(WT.oito + i * 0.07, 'tic', 0.5, (i % 2 ? .3 : -.3)); add(15.3, 'stamp', 0.6);
  add(16.1, 'whoosh', 0.4); add(WT.vlt, 'boop', 0.5); add(18.2, 'whoosh', 0.35);
  for (let i = 0; i < 13; i++) add(WT.treze + i * 0.075, 'tic', 0.5, (i % 2 ? .3 : -.3)); add(20.55, 'cash', 0.55);
  add(WT.trezeA - 0.05, 'whoosh', 0.4); add(22.4, 'stamp', 0.6); add(WT.virou, 'impact', 0.55); add(23.7, 'shimmer', 0.5);
  add(WT.posse - 0.05, 'whoosh', 0.4); add(WT.canteiro, 'hammer', 0.7); add(WT.canteiro + 0.3, 'hammer', 0.6); add(27.6, 'build', 0.5); add(28.4, 'hammer', 0.6);
  add(29.1, 'whoosh', 0.4); add(WT.cadeia, 'lock', 0.8); add(WT.ilha, 'clang', 0.6);
  add(WT.agora, 'tom', 0.6); add(34.0, 'tic', 0.5); add(34.55, 'tic', 0.5);
  add(WT.vlt2 - 0.05, 'impact', 0.55); add(WT.vlt2 + 0.05, 'boop', 0.4); add(WT.cadeia2, 'lock', 0.7);
  add(WT.comenta, 'plim', 0.55); add(WT.segue, 'whoosh', 0.45); add(WT.segue + 0.2, 'plim', 0.5);
  return ev.sort((a, c) => a.t - c.t);
}
