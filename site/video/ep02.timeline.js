// Ep. 02 (vídeo extra do Dia 1): "Em três horas, mais de cem pessoas se mudaram."
export const FPS = 30;
export const QUERY = 'video=manual&dados=ep02&ep=ep02'; // como o pipeline abre a página

export const LINES = [
  'Em três horas, mais de cento e trinta pessoas se mudaram pra Guarapari Pixel.',
  'E cada uma ganhou um bonequinho… com o seu arroba em cima.',
  'Pausa e procura o seu.',
  'Já tem policial, médica, pedreiro… um Batman… e até uma tartaruga ninja.',
  'Três pediram pra ser bandido. Foram direto pra cadeia.',
  'Os vinte primeiros viraram fundadores, com o nome cravado na placa.',
  'E um morador já lançou campanha pra prefeito… com aeroporto internacional e tudo.',
  'Comenta seu nome e sua profissão. Amanhã começa a eleição.',
];
export const KEYWORDS = ['guarapari', 'cem', 'pixel', 'bonequinho', 'arroba', 'pausa', 'policial', 'médica', 'pedreiro', 'batman',
  'tartaruga', 'ninja', 'boca', 'cadeia', 'bandido', 'fundadores', 'placa', 'prefeito', 'aeroporto', 'nome', 'profissão', 'eleição'];

export function estimateSegments() {
  let t = 0.1; const seg = [];
  for (const l of LINES) { const d = Math.max(1.0, l.split(/\s+/).length / 3.3 + 0.15); seg.push([t, t + d]); t += d + 0.06; }
  return seg;
}

/** posição (0..1) de uma palavra dentro da frase, pelo nº de letras (refinada no diretor pelas pausas reais) */
export function wordFrac(line, word) {
  const ws = line.split(/\s+/), wt = ws.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1);
  const tot = wt.reduce((a, b) => a + b, 0); let acc = 0;
  const n = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  for (let i = 0; i < ws.length; i++) { if (n(ws[i]).startsWith(word)) return acc / tot; acc += wt[i]; }
  return 0;
}

export function beats(seg) {
  const at = (i, f) => seg[i][0] + (seg[i][1] - seg[i][0]) * f;
  const w = (i, word) => at(i, wordFrac(LINES[i], word));
  return {
    end: seg[7][1] + 0.8,
    drop: w(0, 'tres'), popStart: w(0, 'mais'), popEnd: seg[0][1] - 0.1,   // casas brotando
    wall: seg[2][0],
    census: [w(3, 'policial'), w(3, 'medica'), w(3, 'pedreiro'), w(3, 'batman'), w(3, 'tartaruga')],
    jail: w(4, 'foram'), placaFill: seg[5][0] + 0.1, aero: w(6, 'aeroporto'),
    calm: seg[6][0], cta: seg[7][0], final: seg[7][1] - 0.05,
  };
}

export function sfxEvents(seg) {
  const b = beats(seg); const ev = []; const add = (t, s, g = 1, p = 0) => ev.push({ t, s, g, p });
  add(0.02, 'impact', 0.5);
  for (let i = 0; i < 14; i++) add(b.popStart + i * (b.popEnd - b.popStart) / 14, 'pop', 0.38, (i % 3 - 1) * 0.4);
  add(b.popEnd, 'build', 0.7);
  add(seg[1][0] - 0.15, 'whoosh', 0.5);
  add(b.wall - 0.05, 'stamp', 0.7); add(b.wall + 0.1, 'shimmer', 0.4);
  b.census.forEach((t, i) => add(t - 0.03, i >= 3 ? 'boop' : 'pop', i >= 3 ? 0.55 : 0.5));
  add(b.jail - 0.05, 'thud', 0.8); add(b.jail + 0.05, 'hammer', 0.6);
  for (let i = 0; i < 20; i++) add(b.placaFill + i * 0.07, 'hammer', 0.22, (i % 2 ? 0.25 : -0.25));
  add(b.placaFill + 1.45, 'ding', 0.5);
  add(b.calm - 0.1, 'whoosh', 0.4); add(b.aero, 'ding', 0.5); add(b.aero + 0.25, 'boop', 0.45);
  add(b.cta + 0.2, 'plim', 0.6);
  add(b.final, 'final', 0.7);
  return ev.sort((a, c) => a.t - c.t);
}
