// GOTHAMPARI: o jogo agora é o HD (gotham-hd.js). Aqui fica só a arte em pixel usada nos vídeos (site/video/ep36.js, ep04.js).
export { gothampari, GOTHAM, estadoGotham, gothamAberto, heroiHD, capangaHD, drMareHD } from './gotham-hd.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const embaralha = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dentro = (p, r) => p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
// desenha um sprite ampliado k vezes a partir do pé (ox, oy)
const amplia = (P, ox, oy, k) => (x, y, w, h, c) => P(ox + (x - ox) * k, oy + (y - oy) * k, w * k, h * k, c);
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

const ENIGMAS = [
  ['Sou praia de areia escura e dizem que até curo. Quem sou?', 'Areia Preta', 'Praia do Morro', 'Meaípe', 'Setiba'],
  ['Quanto mais eu seco, mais molhada eu fico.', 'Toalha', 'Esponja', 'Chuva', 'Areia'],
  ['Hotel famoso do Centro com nome de elemento radioativo.', 'Radium', 'Urânio', 'Netuno', 'Plutão'],
  ['Tenho dentes, mas não mordo ninguém.', 'Pente', 'Tubarão', 'Serrote', 'Siri'],
  ['Na moqueca capixaba de verdade NÃO vai…', 'Leite de coco', 'Peixe', 'Tomate', 'Coentro'],
  ['Sobe e desce a ladeira e não sai do lugar.', 'A rua', 'O ônibus', 'A maré', 'O sol'],
  ['Na Ilha Escalvada, o que pisca a noite inteira?', 'O farol', 'A lua', 'Um barco', 'Vaga-lume'],
  ['O que fica MAIOR quanto mais você tira?', 'O buraco', 'O mar', 'A fila', 'O cabelo'],
  ['Pedra que deixa a areia de Guarapari preta e brilhante:', 'Monazita', 'Diamante', 'Carvão', 'Granito'],
];
const FASES = ['Os enigmas do Dr. Maré', 'Briga no beco', 'Os telhados do Centro', 'O cofre do farol', 'Dr. Maré'];

// ---------- desenho ----------
function ceu(P, t, chuva = true) {
  const bandas = ['#05070F', '#080C1A', '#0B1226', '#101A33', '#16223F'];
  bandas.forEach((c, i) => P(0, i * 24, 300, 24, c)); P(0, 120, 300, 70, '#16223F');
  if (chuva) { P(238, 18, 18, 18, '#E8E4C9'); P(242, 16, 10, 2, '#E8E4C9'); P(236, 22, 2, 10, '#E8E4C9'); P(244, 22, 4, 4, '#CFCBB0'); }
  for (let i = 0; i < 26; i++) { const x = (i * 53) % 300, y = (i * 29) % 70; if ((i + Math.floor(t * 2)) % 7) P(x, y, 1, 1, '#9AA8C7'); }
  if (chuva) { for (let i = 0; i < 40; i++) { const x = (i * 37 + t * 60) % 320 - 10, y = (i * 61 + t * 260) % 200; P(x, y, 1, 4, 'rgba(150,170,210,.35)'); } }
}
function skyline(P, t, off = 0, base = 150) {
  const W = [[0, 40, 22], [24, 60, 18], [44, 34, 26], [72, 72, 20], [94, 46, 30], [126, 84, 16], [144, 52, 24], [170, 64, 20], [192, 38, 28], [222, 76, 18], [242, 48, 26], [270, 58, 30]];
  for (const [x0, h, w] of W) {
    const x = ((x0 - off) % 300 + 300) % 300 - 10;
    P(x, base - h, w, h, '#0A0F1F'); P(x, base - h, w, 2, '#141C33');
    for (let yy = base - h + 6; yy < base - 4; yy += 7) for (let xx = x + 3; xx < x + w - 3; xx += 5) if ((xx * 7 + yy * 3 + Math.floor(t / 3)) % 5 === 0) P(xx, yy, 2, 3, '#F2C14E');
  }
}
function heroi(P, x, y, { soco = 0, lado = 1, pulo = false, dano = false, t = 0 } = {}) {
  if (dano && Math.floor(t * 20) % 2) return;
  const capa = '#1A2140', roupa = '#2B3150', pele = '#E8B48F', em = '#2EC4B6';
  const balanço = Math.sin(t * 8) * 1.5;
  P(x - 6 - lado * 2, y - 13, 12, 13 + balanço, capa); // capa
  P(x - 4, y - 12, 8, 8, roupa); P(x - 3, y - 4, 2, 4, '#11162B'); P(x + 1, y - 4, 2, pulo ? 2 : 4, '#11162B');
  P(x - 1, y - 10, 2, 2, em); P(x - 2, y - 9, 4, 1, em); // emblema de onda
  P(x - 4, y - 5, 8, 1, '#3A4170'); // cinto
  P(x - 3, y - 19, 6, 7, roupa); P(x - 3, y - 21, 2, 3, roupa); P(x + 1, y - 21, 2, 3, roupa); // capuz com orelhas
  P(x - 2, y - 14, 4, 2, pele); P(x - 2 + (lado > 0 ? 2 : 0), y - 17, 2, 1, '#FFFFFF');
  if (soco) { const sx = lado > 0 ? x + 4 : x - 4 - 8 * soco; P(sx, y - 11, 8 * soco, 3, roupa); P(lado > 0 ? sx + 8 * soco - 2 : sx, y - 12, 3, 4, '#3A4170'); }
  else { P(x - 6, y - 11, 2, 5, roupa); P(x + 4, y - 11, 2, 5, roupa); }
}
function capanga(P, x, y, { lado = 1, brutao = false, prepara = 0, cai = 0, t = 0, preso = false } = {}) {
  const s = brutao ? 1.25 : 1, camisa = preso ? '#E8772E' : brutao ? '#7A1F2B' : '#3E5C76';
  const yy = y - cai * 6, xx = x + cai * 30 * -lado;
  P(xx - 5 * s, yy - 4, 4, 4, '#1B1B1B'); P(xx + 1 * s, yy - 4, 4, 4, '#1B1B1B');
  P(xx - 5 * s, yy - 13 * s, 10 * s, 9 * s, camisa); if (preso) { P(xx - 5 * s, yy - 4, 10 * s, 1, '#B85A1E'); P(xx - 1, yy - 12 * s, 2, 3, '#FFFFFF'); } else for (let i = 0; i < 3; i++) P(xx - 5 * s, yy - 12 * s + i * 3, 10 * s, 1, '#C9D1D9');
  P(xx - 3 * s, yy - 19 * s, 7 * s, 6 * s, '#C48A63'); P(xx - 4 * s, yy - 20 * s, 9 * s, 2, '#111');
  P(xx + (lado < 0 ? 1 : -2) * s, yy - 17 * s, 1, 1, '#111');
  const braço = prepara ? -lado * 4 : lado * 2;
  P(xx + (lado < 0 ? -9 : 5) * s + braço * (prepara ? -1 : 0), yy - 12 * s, 4 * s, 3, '#C48A63');
}
function drMare(P, x, y, t, dano = 0) {
  const tremor = dano > 0 ? Math.sin(t * 60) * 2 : 0; x += tremor;
  P(x - 9, y - 22, 18, 22, '#2D6A4F'); P(x - 9, y - 22, 18, 2, '#40916C'); P(x - 2, y - 20, 4, 18, '#D8F3DC');
  P(x - 7, y - 34, 14, 13, '#B7C9C9'); P(x - 5, y - 32, 10, 9, '#0F3D3E'); P(x - 3, y - 30, 6, 5, dano > 0 ? '#E63946' : '#52B788');
  P(x - 8, y - 35, 16, 2, '#8D99AE'); P(x + 8, y - 30, 3, 6, '#8D99AE');
  P(x - 12, y - 18, 4, 10, '#2D6A4F'); P(x + 9, y - 18, 4, 10, '#2D6A4F'); P(x + 12, y - 22, 2, 14, '#ADB5BD'); P(x + 10, y - 24, 6, 3, '#2EC4B6');
  P(x - 6, y, 5, 3, '#1B1B1B'); P(x + 1, y, 5, 3, '#1B1B1B');
}
function coracoes(ui, n) { for (let i = 0; i < 3; i++) ui.txt(i < n ? '♥' : '♡', 294 - i * 12, 14, i < n ? '#E63946' : '#5C677D', 8, 'right'); }
function painel(ui, linhas, y0 = 40, cor = '#FFFFFF', tam = 6, max = 270) {
  const { c, txt } = ui; c.font = `${tam}px "Press Start 2P", monospace`; let y = y0;
  for (const l of linhas) { const ws = String(l).split(' '), ls = ['']; for (const w of ws) { const tt = (ls[ls.length - 1] + ' ' + w).trim(); if (c.measureText(tt).width > max) ls.push(w); else ls[ls.length - 1] = tt; } for (const x of ls) { txt(x, 150, y, cor, tam); y += tam + 6; } y += 4; }
  return y;
}

// pro trailer (site/video/ep36.js)
export { ceu, skyline, heroi, capanga, drMare, ENIGMAS, FASES };
