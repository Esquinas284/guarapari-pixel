// Ep. 01 — linha do tempo compartilhada entre a imagem (navegador) e o som (Node).
// Os tempos de cada frase vêm do áudio real (ep01.segments.json, gerado por tools/align.mjs).
// Todos os acontecimentos são calculados a partir desses tempos => imagem e som sempre sincronizados.

export const FPS = 30;
export const QUERY = 'video=manual&vazia&crowd=600&ep=ep01';

export const LINES = [
  'Eu tirei todo mundo de Guarapari.',
  'Sério. Praia do Morro, pleno verão… e nem fila no quiosque.',
  'Essa é a Guarapari Pixel: a nossa cidade, do zero. E quem constrói são vocês.',
  'Seguiu, virou morador.',
  'Comentou seu nome e sua profissão? Ganha personagem, casa e trabalho.',
  'O pedreiro levanta a casa. O salva-vidas… fica de olho no mar.',
  'Quem chegar primeiro vira fundador, com o nome cravado na placa da entrada.',
  'Depois vem Câmara, eleição, prefeito… tudo de mentirinha. Mas quem escolhe são vocês.',
  'Por enquanto, ela tá assim.',
  'Quem vai ser o primeiro morador?',
];

// Palavras destacadas na legenda
export const KEYWORDS = ['guarapari', 'zero', 'vocês', 'morador', 'nome', 'profissão', 'casa', 'trabalho',
  'fundador', 'placa', 'prefeito', 'eleição', 'câmara', 'primeiro', 'quiosque', 'pixel'];

// Estimativa provisória (antes do áudio): ~3 palavras/s
export function estimateSegments() {
  let t = 0.15; const seg = [];
  for (const l of LINES) { const d = Math.max(1.3, l.split(/\s+/).length / 3.0 + 0.25); seg.push([t, t + d]); t += d + 0.08; }
  return seg;
}

/** Momentos-chave de cada plano, em segundos absolutos */
export function beats(seg) {
  const at = (i, f) => seg[i][0] + (seg[i][1] - seg[i][0]) * f;
  const end = seg[9][1] + 0.9;
  return {
    end,
    vanishAt: at(0, 0.28), vanishDur: 0.75, impact: at(0, 0.28) + 0.8,
    gull: at(1, 0.55),
    logo: seg[2][0] + 0.12, drop: seg[2][0],
    bus: seg[3][0] + 0.05, arrive: at(3, 0.55),
    outfits: [0.05, 0.17, 0.29, 0.41].map(f => at(4, f)),
    tapume: at(4, 0.58), hammers: [0.66, 0.74, 0.82].map(f => at(4, f)), house: at(4, 0.9),
    split: at(5, 0.47), hammers2: [0.08, 0.2, 0.32].map(f => at(5, f)), wave: at(5, 0.8),
    shimmer: at(6, 0.35), cursor: at(6, 0.55),
    words: [0.02, 0.15, 0.29].map(f => at(7, f)), mentirinha: at(7, 0.42), voces: at(7, 0.78),
    calm: seg[8][0], flicker: at(8, 0.55),
    final: seg[9][1] - 0.05,
  };
}

/** Efeitos sonoros: { t, s (nome), g (ganho), p (pan -1..1) } */
export function sfxEvents(seg) {
  const b = beats(seg); const ev = [];
  const add = (t, s, g = 1, p = 0) => ev.push({ t, s, g, p });
  add(0, 'crowd', 0.55); add(0, 'waves', 0.5);
  for (let i = 0; i < 9; i++) add(b.vanishAt + i * b.vanishDur / 9, 'puf', 0.45, (i % 3 - 1) * 0.4);
  add(b.vanishAt + 0.1, 'countdown', 0.35);
  add(b.impact - 0.08, 'impact', 0.9);
  add(seg[1][0], 'waves', 0.45); add(b.gull - 0.25, 'gull', 0.5, 0.3);
  add(b.drop - 0.25, 'whoosh', 0.6); add(b.logo, 'stamp', 0.8);
  add(b.bus, 'brake', 0.5, -0.2); add(b.arrive, 'plim', 0.7);
  b.outfits.forEach((t, i) => add(t, 'pop', 0.45, (i % 2 ? 0.2 : -0.2)));
  add(b.tapume, 'thud', 0.6);
  b.hammers.forEach(t => add(t, 'hammer', 0.7)); add(b.house, 'build', 0.85);
  b.hammers2.forEach(t => add(t, 'hammer', 0.55, -0.15));
  add(b.split - 0.12, 'whoosh', 0.5); add(b.wave, 'wave1', 0.6, 0.3); add(b.split + 0.3, 'gull', 0.35, 0.4);
  add(b.shimmer, 'shimmer', 0.6);
  b.words.forEach(t => add(t, 'ding', 0.5)); add(b.mentirinha, 'boop', 0.4); add(b.voces, 'tom', 0.7);
  add(b.calm, 'waves', 0.55);
  add(b.final, 'final', 0.8);
  return ev.sort((a, c) => a.t - c.t);
}
