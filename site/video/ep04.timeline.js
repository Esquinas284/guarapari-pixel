// Ep. 04 (quinta 03/12, 17h40): "Chamada geral". O QG da Polícia abriu, mural dos policiais, pedido atendido, o ranking virou,
// eleição fecha amanhã, o Dr. Maré solta os presos da Ilha Rasa e Gothampari abre 19h. Funciona com a narração (episodios/ep04/audio/voz.*) ou sem (tempos estimados).
export const FPS = 30;
export const QUERY = 'video=manual&ep=ep04';

export const LINES = [
  'Atenção, Guarapari. Chamada geral.',
  'Trinta e cinco de vocês escolheram ser policial… então o QG abriu.',
  'E o nome de cada um tá no mural.',
  'Perseguição. Abordagem. Treze patentes, de Recruta a Coronel.',
  'O Heitor pediu dois dias seguidos pra ser general… pedido atendido.',
  'E o ranking virou: o novo número um da cidade… é policial.',
  'A eleição pra prefeito fecha amanhã, dez da noite.',
  'E hoje, às sete, o Doutor Maré solta os cinco presos da Ilha Rasa… e Gothampari abre.',
  'Quem vai ser o primeiro Coronel? Comenta seu nome e policial.',
];

export function estimateSegments() {
  // ritmo de corte rápido: cada bloco com o tempo certo pras cenas
  const d = [2.0, 3.9, 2.4, 3.9, 3.9, 3.8, 2.7, 4.4, 3.3]; let t = 0.1; const seg = [];
  for (const x of d) { seg.push([t, t + x]); t += x + 0.1; }
  return seg;
}
const at = (seg, i, f) => seg[i][0] + (seg[i][1] - seg[i][0]) * f;
export function beats(seg) {
  return { end: seg[8][1] + 0.45, drop: seg[1][0], calm: 1e9, loop: true, final: seg[8][1] - 0.1,
    abriu: at(seg, 1, 0.56), chase: seg[3][0], aborda: at(seg, 3, 0.3), patentes: at(seg, 3, 0.56),
    atendido: at(seg, 4, 0.55), virou: at(seg, 5, 0.12), numero1: at(seg, 5, 0.42), policial: at(seg, 5, 0.78),
    eleicao: seg[6][0], fuga: at(seg, 7, 0.2), gotham: at(seg, 7, 0.58), cta: seg[8][0] };
}
export function sfxEvents(seg) {
  const b = beats(seg), ev = [], add = (t, s, g = 1, p = 0) => ev.push({ t, s, g, p });
  add(0.0, 'siren', 0.55); add(0.0, 'impact', 0.8); add(0.5, 'siren', 0.45, -0.3); add(1.0, 'siren', 0.4, 0.3);
  for (let i = 0; i < 14; i++) add(seg[1][0] + 0.1 + i * 0.12, 'pop', 0.28, (i % 3 - 1) * 0.5);
  add(b.abriu - 0.05, 'whoosh', 0.5); add(b.abriu, 'clang', 0.7); add(b.abriu + 0.1, 'shimmer', 0.45);
  add(seg[2][0], 'whoosh', 0.4); add(seg[2][0] + 0.9, 'tic', 0.5); add(seg[2][0] + 1.6, 'ding', 0.5);
  add(b.chase - 0.05, 'siren', 0.6); add(b.chase + 0.1, 'whoosh', 0.5); add(b.aborda, 'brake', 0.7); add(b.aborda + 0.45, 'stamp', 0.8);
  for (let i = 0; i < 13; i++) add(b.patentes + i * 0.11, 'tic', 0.35 + i * 0.02, (i % 2 ? 0.3 : -0.3));
  add(b.patentes + 13 * 0.11, 'clang', 0.7);
  add(seg[4][0], 'pop', 0.5); add(seg[4][0] + 0.55, 'pop', 0.5); add(b.atendido, 'stamp', 0.9); add(b.atendido + 0.1, 'coins', 0.5); add(b.atendido + 0.15, 'shimmer', 0.4);
  add(b.virou - 0.05, 'whoosh', 0.6); add(b.virou + 0.2, 'impact', 0.7); add(b.numero1, 'ding', 0.6); add(b.policial, 'siren', 0.4); add(b.policial, 'stamp', 0.6);
  add(b.eleicao, 'lock', 0.6); add(b.eleicao + 0.5, 'tic', 0.4); add(b.eleicao + 1.4, 'tom', 0.6);
  add(seg[7][0], 'thud', 0.6); add(b.fuga, 'impact', 0.8); add(b.fuga + 0.05, 'clang', 0.6); add(b.fuga + 0.4, 'whoosh', 0.4); add(b.gotham, 'impact', 0.9); add(b.gotham + 0.3, 'shimmer', 0.4);
  add(b.cta, 'tom', 0.7); add(b.cta + 1.4, 'plim', 0.5); add(b.end - 0.15, 'whoosh', 0.4);
  return ev.sort((a, c) => a.t - c.t);
}
