// Reel "Guarapari vai virar Gothampari" (trailer, quinta 03/12). Funciona com a narração (episodios/ep36/audio/voz.*) ou sem (tempos estimados).
export const FPS = 30;
export const QUERY = 'video=manual&ep=ep36';

export const LINES = [
  'Hoje à noite… Guarapari vai virar outra cidade.',
  'Um vilão roubou a luz do farol da Escalvada.',
  'Cinco fases. Enigmas… briga no beco… os telhados do Centro… e ele: o Doutor Maré.',
  'O primeiro que zerar aparece no próximo episódio… e leva dez reais no Pix.',
  'Abre hoje, sete da noite. Segue a página pra não perder a largada.',
];

export function estimateSegments() {
  // sem voz: ritmo de trailer (cada bloco com o tempo certo pras cenas)
  const d = [2.6, 2.8, 5.0, 4.0, 3.6]; let t = 0.15; const seg = [];
  for (const x of d) { seg.push([t, t + x]); t += x + 0.12; }
  return seg;
}
export function beats(seg) {
  return { trilha: 'gotham', end: seg[4][1] + 0.5, drop: seg[0][0] + 0.75, calm: 1e9, loop: true, final: seg[4][1] - 0.1,
    apagao: seg[0][0] + 0.75, farol: seg[1][0], fases: seg[2][0], podio: seg[3][0], cta: seg[4][0] };
}
export function sfxEvents(seg) {
  const b = beats(seg), ev = [], add = (t, s, g = 1, p = 0) => ev.push({ t, s, g, p });
  add(0.02, 'whoosh', 0.35); add(b.apagao, 'impact', 0.9); add(b.apagao + 0.4, 'shimmer', 0.4);
  add(b.farol + (seg[1][1] - seg[1][0]) * 0.45, 'impact', 0.7);
  const df = (seg[2][1] - seg[2][0]) / 5; for (let i = 0; i < 5; i++) add(b.fases + i * df, i === 4 ? 'impact' : 'stamp', i === 4 ? 0.8 : 0.6, (i % 2 ? 0.3 : -0.3));
  add(b.podio, 'coins', 0.6); add(b.podio + 0.1, 'shimmer', 0.5); add(b.podio + (seg[3][1] - seg[3][0]) * 0.66, 'ding', 0.6);
  add(b.cta, 'tom', 0.7); add(b.cta + 1.2, 'plim', 0.5);
  return ev.sort((a, c) => a.t - c.t);
}
