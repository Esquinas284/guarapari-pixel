// Ep. 03½ ("A cidade virou jogo"): vídeo da atualização. Funciona com a narração (audio/voz.*) ou sem (tempos estimados).
export const FPS = 30;
export const QUERY = 'video=manual&ep=ep35';

export const LINES = [
  'Isso aqui é um jogo de Guarapari… e todo mundo que tá jogando é seguidor de verdade.',
  'Hoje ele ganhou a maior atualização da história.',
  'Agora você entra com o seu arroba… e joga com o seu próprio bonequinho.',
  'Escolhe uma profissão: médico atende no posto, policial caça suspeito na orla, bombeiro apaga incêndio.',
  'Quem tem exclamação na cabeça te dá uma missão… e tem um tesouro de mil seiscentos e setenta e sete esperando alguém achar.',
  'E dá pra conversar com quem tá jogando do seu lado.',
  'Os três primeiros do ranking dessa semana… e quem achar o tesouro primeiro… vão aparecer no próximo episódio.',
  'Link na bio. E se você ainda não mora na cidade… comenta seu nome e sua profissão.',
];
export const KEYWORDS = ['jogo', 'guarapari', 'seguidor', 'verdade', 'maior', 'atualizacao', 'arroba', 'bonequinho', 'profissao', 'medico', 'policial', 'bombeiro',
  'exclamacao', 'missao', 'tesouro', 'conversar', 'tres', 'ranking', 'primeiro', 'aparecer', 'episodio', 'link', 'bio', 'nome'];

export function estimateSegments() {
  let t = 0.1; const seg = [];
  for (const l of LINES) { const d = Math.max(1.4, l.split(/\s+/).length / 3.6 + 0.2); seg.push([t, t + d]); t += d + 0.15; }
  return seg;
}
export function beats(seg) {
  return {
    end: seg[7][1] + 0.6, drop: 0.05, calm: 1e9, loop: false,
    flash: seg[1][0], login: seg[2][0], profs: seg[3][0], quest: seg[4][0], chat: seg[5][0], rank: seg[6][0], cta: seg[7][0],
    final: seg[7][1] - 0.1,
  };
}
export function sfxEvents(seg) {
  const b = beats(seg), ev = [], add = (t, s, g = 1, p = 0) => ev.push({ t, s, g, p });
  add(0.02, 'impact', 0.55);
  for (let i = 0; i < 6; i++) add(0.6 + i * 0.25, 'pop', 0.32, (i % 3 - 1) * 0.4);
  add(b.flash - 0.05, 'impact', 0.7); add(b.flash + 0.05, 'shimmer', 0.5);
  add(b.login, 'whoosh', 0.45); add(b.login + 1.0, 'build', 0.6); add(b.login + 1.4, 'plim', 0.5);
  const dp = seg[3][1] - seg[3][0];
  for (let i = 0; i < 3; i++) add(b.profs + dp * (0.22 + i * 0.26), 'tic', 0.55, (i - 1) * 0.4);
  add(b.quest, 'whoosh', 0.4); add(b.quest + 0.3, 'ding', 0.55); { const dq = seg[4][1] - seg[4][0]; add(b.quest + dq * 0.75, 'coins', 0.6); add(b.quest + dq * 0.78, 'shimmer', 0.45); }
  add(b.chat + 0.2, 'pop', 0.5); add(b.chat + 0.9, 'pop', 0.5, 0.3);
  add(b.rank, 'tom', 0.6); for (let i = 0; i < 3; i++) add(b.rank + 0.35 + i * 0.3, 'stamp', 0.5);
  add(b.cta, 'plim', 0.55); add(b.cta + 1.2, 'build', 0.5);
  add(b.final, 'final', 0.6);
  return ev.sort((a, c) => a.t - c.t);
}
