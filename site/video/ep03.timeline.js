// Ep. 03: "Essa cidade não tem prefeito." Crescimento: feito para quem nunca viu. Fim emenda no começo (loop).
export const FPS = 30;
export const QUERY = 'video=manual&dados=ep03&ep=ep03';

export const LINES = [
  'Essa cidade tem quase quinhentos moradores... e cada um é uma pessoa de verdade.',
  'Comentou o nome, ganhou casa, bonequinho e o próprio arroba.',
  'Teve gente que pediu pra ser bandido. Foi preso na hora.',
  'E não é só pra olhar: você entra e joga. Tem até um tesouro escondido numa ilha.',
  'Os moradores pediram um posto de saúde. A gente construiu.',
  'Mas essa cidade tem um problema... ela não tem prefeito.',
  'Cinco moradores querem o cargo. Um prometeu um aeroporto internacional. Outro, um shopping pra quem votar nele.',
  'No próximo episódio, a gente elege o prefeito. E só morador vota.',
  'Comenta seu nome e sua profissão. Em poucos minutos, você mora aqui. Se não comentar, vai ficar de fora de...',
];
export const KEYWORDS = ['quinhentos', 'verdade', 'nome', 'casa', 'bonequinho', 'arroba', 'bandido', 'preso', 'joga', 'tesouro', 'ilha',
  'posto', 'saude', 'construiu', 'problema', 'prefeito', 'cinco', 'aeroporto', 'shopping', 'elege', 'morador', 'vota', 'profissao', 'fora'];

export function estimateSegments() {
  let t = 0.05; const seg = [];
  for (const l of LINES) { const d = Math.max(1.0, l.split(/\s+/).length / 3.2 + 0.1); seg.push([t, t + d]); t += d + 0.2; }
  return seg;
}

const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** posição (0..1) de uma palavra dentro da frase, pelo nº de letras */
export function wordFrac(line, word, nth = 0) {
  const ws = line.split(/\s+/), wt = ws.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1);
  const tot = wt.reduce((a, b) => a + b, 0); let acc = 0, k = 0;
  for (let i = 0; i < ws.length; i++) { if (norm(ws[i]).startsWith(word) && k++ === nth) return acc / tot; acc += wt[i]; }
  return 0;
}

export function beats(seg) {
  const at = (i, f) => seg[i][0] + (seg[i][1] - seg[i][0]) * f;
  const w = (i, word, n) => at(i, wordFrac(LINES[i], word, n));
  return {
    end: seg[8][1] + 0.02,            // corta logo depois do "de…": o loop completa a frase
    loop: true,
    drop: 0.02, calm: 1e9,
    verdade: w(0, 'cada'),
    casa: w(1, 'ganhou'), boneco: w(1, 'bonequinho'), arroba: w(1, 'proprio'),
    preso: w(2, 'foi'),
    joga: w(3, 'voce'), tesouro: w(3, 'tesouro'), bau: w(3, 'ilha'),
    construiu: w(4, 'gente'),
    vago: w(5, 'ela'), hush: w(5, 'ela') - 0.42,
    cinco: seg[6][0], aero: w(6, 'um', 0), shop: w(6, 'outro'),
    elege: w(7, 'elege'), cadeado: w(7, 'so'),
    cta: seg[8][0], mora: w(8, 'em'), fora: w(8, 'comentar'),
    final: seg[8][1] - 0.05,
  };
}

export function sfxEvents(seg) {
  const b = beats(seg); b.clips = [0, 1, 2, 3].map(j => b.joga + (b.tesouro - 0.05 - b.joga) * j / 4); const ev = []; const add = (t, s, g = 1, p = 0) => ev.push({ t, s, g, p });
  add(0.0, 'whoosh', 0.55);
  for (let i = 0; i < 12; i++) add(b.verdade + i * 0.11, 'pop', 0.3, (i % 3 - 1) * 0.4);
  add(seg[1][0] - 0.1, 'whoosh', 0.4);
  add(b.casa, 'build', 0.6); add(b.boneco, 'pop', 0.6); add(b.arroba, 'plim', 0.55);
  add(seg[2][0] - 0.05, 'whoosh', 0.35); add(b.preso - 0.08, 'siren', 0.5); add(b.preso + 0.12, 'clang', 0.8);
  b.clips.forEach((t, i) => add(t, 'tic', 0.55, (i % 2 ? 0.3 : -0.3)));
  add(b.clips[2] + 0.2, 'splash', 0.5); add(b.clips[3] + 0.1, 'splash', 0.35);
  add(b.tesouro, 'whoosh', 0.35); add(b.bau, 'coins', 0.6); add(b.bau + 0.1, 'shimmer', 0.4);
  add(seg[4][0], 'whoosh', 0.35); add(b.construiu, 'stamp', 0.7); add(b.construiu + 0.15, 'ding', 0.5);
  add(b.vago, 'thud', 0.7);
  add(b.cinco, 'impact', 0.45); for (let i = 0; i < 5; i++) add(b.cinco + 0.25 + i * 0.16, 'pop', 0.45, (i - 2) * 0.3);
  add(b.aero, 'plane', 0.55); add(b.shop + 0.1, 'cash', 0.6);
  add(b.elege, 'tom', 0.6); add(b.cadeado + 0.1, 'lock', 0.75);
  add(b.cta, 'plim', 0.55); add(b.mora, 'build', 0.45);
  add(b.fora + 0.2, 'whoosh', 0.5);
  return ev.sort((a, c) => a.t - c.t);
}
