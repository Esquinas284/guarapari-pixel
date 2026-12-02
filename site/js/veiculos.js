// Veículos, montarias, cachorros e os "pontos" novos da cidade (bicicletários, quiosques, haras, carros estacionados).
// Física arcade: velocidade com inércia (acelera e freia aos poucos), atrito por terreno e quique ao bater.
import { TS, MAP_H } from './config.js';
import { T, isRocky, rodoviaX } from './world.js';
import { hash2, rng, pick } from './util.js';

// k = quão rápido a velocidade chega no alvo (maior = mais "grudado" no controle)
export const MODOS = {
  pe: { nome: 'a pé', max: 24, run: 50, k: 14 },
  bike: { nome: 'bike', max: 78, k: 3.0 },
  carro: { nome: 'carro', max: 150, k: 1.6 },
  cavalo: { nome: 'cavalo', max: 100, k: 3.4 },
};
const AGUA = new Set([T.DEEP, T.WATER, T.LAGOON, T.RIVER, T.ROCK]);
// multiplicador de velocidade por terreno (0 = não passa)
export function terreno(modo, v) {
  if (AGUA.has(v)) return 0;
  if (v === T.SHALLOW) return modo === 'pe' ? 0.55 : modo === 'cavalo' ? 0.6 : 0;
  if (modo === 'carro') return v === T.ROAD ? 1 : v === T.STREET || v === T.ORLA || v === T.PLAZA ? 0.75 : v === T.GRASS ? 0.35 : 0;
  if (modo === 'bike') return v === T.ROAD || v === T.STREET || v === T.ORLA || v === T.PLAZA ? 1 : v === T.SAND || v === T.BLACK ? 0.45 : v === T.FOREST ? 0.35 : 0.7;
  if (modo === 'cavalo') return v === T.SAND || v === T.BLACK ? 1.05 : v === T.FOREST ? 0.7 : 1;
  return v === T.FOREST ? 0.7 : 1;
}

const CORES_CARRO = ['#C8553D', '#F2F2F2', '#2E86C1', '#3B3A40', '#FFD166', '#27AE60', '#8E6CCF', '#E63946'];
const CORES_CAVALO = ['#8A5A35', '#3B2A1E', '#E8E0D0', '#B5651D'];
const NOMES_DOG = ['Caramelo', 'Paçoca', 'Pipoca', 'Farofa', 'Amendoim', 'Biscoito', 'Torresmo', 'Canjica', 'Bolacha', 'Quindim'];

export function gerarPontos(world) {
  const r = rng(4242), orla = y => ({ x: (world.coast[y] - 1) * TS + 4, y: y * TS + 4 });
  const okY = y => world.sandW[y] > 0 && !isRocky(y) && !isRocky(y - 1) && !isRocky(y + 1);
  const bikes = [34, 106, 126, 151, 176, 204, 222].filter(okY).map(y => ({ ...orla(y), y0: y }));
  const quiosques = [];
  for (let y = 30; y < MAP_H - 8; y += 9) if (okY(y) && hash2(y, 7, 3) < 0.8 && !bikes.some(b => Math.abs(b.y0 - y) < 3) && !(y >= 118 && y <= 125))
    quiosques.push({ x: (world.coast[y] + 1.2) * TS, y: y * TS + 1, c: pick(r, ['#FF8C42', '#2EC4B6', '#FFD166', '#E63946']) });
  // carros estacionados em ruas de bairros com casa
  const carros = [];
  for (let y = 0; y < MAP_H && carros.length < 14; y += 1) for (let x = 0; x < 96 && carros.length < 14; x++) {
    if (world.get(x, y) !== T.STREET || hash2(x, y, 55) > 0.025) continue;
    const blk = world.streetBlock[y * 96 + x]; if (blk < 0) continue;
    const vert = world.get(x, y - 1) === T.STREET && world.get(x, y + 1) === T.STREET;
    carros.push({ x: x * TS + 4, y: y * TS + 4, ang: vert ? Math.PI / 2 : 0, cor: pick(r, CORES_CARRO) });
  }
  // locadora na entrada da cidade (perto da Rodovia do Sol)
  for (const [i, y] of [100, 103, 150, 153].entries()) carros.push({ x: (rodoviaX(y) + 3) * TS + 2, y: y * TS + 2, ang: 0, cor: CORES_CARRO[i + 2] });
  // haras entre Setiba e Santa Mônica
  const haras = { x: 34 * TS, y: 42 * TS, w: 8 * TS, h: 5 * TS };
  const cavalos = [0, 1, 2].map(i => ({ x: haras.x + 12 + i * 18, y: haras.y + 18 + (i % 2) * 8, cor: CORES_CAVALO[i], ph: i * 2 }));
  // cachorros caramelo soltos pela orla e ruas
  const dogs = [];
  for (let i = 0; i < 10; i++) { let y; do { y = 30 + Math.floor(r() * 190); } while (!okY(y)); dogs.push({ id: i, x0: (world.coast[y] - 1) * TS + 4, y0: y * TS + 4, nome: NOMES_DOG[i], cor: pick(r, ['#D9A05B', '#D9A05B', '#C68642', '#F2E2C4', '#3B2A1E']), ph: r() * 6 }); }
  return { bikes, quiosques, carros, haras, cavalos, dogs };
}

// ---------- desenho ----------
export function desenharCarro(P, x, y, ang, cor, t, comMotorista = null) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const horiz = Math.abs(c) >= Math.abs(s);
  P(x - 6, y + 3, 12, 2, 'rgba(0,0,0,.25)');
  if (horiz) {
    const f = c >= 0 ? 1 : -1; // frente
    P(x - 6, y - 3, 12, 6, cor); P(x - 5, y - 4, 10, 1, cor);
    P(x + (f > 0 ? 1 : -4), y - 3, 3, 6, '#8ECAE6'); P(x + (f > 0 ? -3 : 1), y - 3, 2, 6, '#5DA9C9');
    P(x - 5, y + 3, 2, 1, '#111'); P(x + 3, y + 3, 2, 1, '#111'); P(x - 5, y - 4, 2, 0, '#111');
    P(x + (f > 0 ? 5 : -6), y - 2, 1, 1, '#FFF3C4'); P(x + (f > 0 ? 5 : -6), y + 1, 1, 1, '#FFF3C4');
    if (comMotorista) P(x + (f > 0 ? -1 : 0), y - 2, 2, 2, comMotorista);
  } else {
    const f = s >= 0 ? 1 : -1;
    P(x - 3, y - 6, 6, 12, cor);
    P(x - 3, y + (f > 0 ? 1 : -4), 6, 3, '#8ECAE6'); P(x - 3, y + (f > 0 ? -3 : 1), 6, 2, '#5DA9C9');
    P(x - 4, y - 5, 1, 2, '#111'); P(x + 3, y - 5, 1, 2, '#111'); P(x - 4, y + 3, 1, 2, '#111'); P(x + 3, y + 3, 1, 2, '#111');
    P(x - 2, y + (f > 0 ? 5 : -6), 1, 1, '#FFF3C4'); P(x + 1, y + (f > 0 ? 5 : -6), 1, 1, '#FFF3C4');
    if (comMotorista) P(x - 1, y + (f > 0 ? -1 : 0), 2, 2, comMotorista);
  }
}
export function desenharBike(P, x, y, ang, t, moving) {
  const f = Math.cos(ang) >= 0 ? 1 : -1, sp = moving && Math.sin(t * 20) > 0;
  P(x - 4, y + 2, 9, 1, 'rgba(0,0,0,.2)');
  P(x - 4, y, 3, 2, '#1B1B1B'); P(x + 2, y, 3, 2, '#1B1B1B'); P(x - 3, y + (sp ? 0 : 1), 1, 1, '#9AA3AD'); P(x + 3, y + (sp ? 1 : 0), 1, 1, '#9AA3AD');
  P(x - 2, y - 1, 5, 1, '#E63946'); P(x + (f > 0 ? 2 : -2), y - 3, 1, 2, '#9AA3AD');
}
export function desenharCavalo(P, x, y, ang, cor, t, moving) {
  const f = Math.cos(ang) >= 0 ? 1 : -1, g = moving ? Math.sin(t * 16) : 0;
  P(x - 6, y + 4, 12, 1, 'rgba(0,0,0,.22)');
  // pernas
  P(x - 4, y + 1, 1, 3 + (g > 0 ? 0 : -1), cor); P(x - 2, y + 1, 1, 3 + (g > 0 ? -1 : 0), cor);
  P(x + 2, y + 1, 1, 3 + (g > 0 ? -1 : 0), cor); P(x + 4, y + 1, 1, 3 + (g > 0 ? 0 : -1), cor);
  P(x - 5, y - 3, 11, 4, cor); // corpo
  P(x + f * 5 + (f > 0 ? 0 : -2), y - 6, 3, 4, cor); P(x + f * 7 + (f > 0 ? 0 : -1), y - 5, 2, 2, cor); // pescoço e cabeça
  P(x + f * 5 + (f > 0 ? 0 : -2), y - 7, 1, 2, '#1B1B1B'); // crina
  P(x - f * 6 + (f > 0 ? 0 : -1), y - 3 + Math.round(g), 1, 4, '#1B1B1B'); // rabo
  P(x + f * 8 + (f > 0 ? 0 : -1), y - 5, 1, 1, '#111'); // olho
}
// cachorro em "pixel fino" (meio pixel do mapa), com contorno: do mesmo tamanho e estilo dos bonecos HD
const DOG = {
  corpo: ['...........dd...', '..........dccd..', '..........cckcl.', '..........ccclkk', '..........cccll.',
          '..ddddddddccc...', '..cccccccccc....', '..cclllllllc....'],
  pernasA: ['..c.c.....c.c...', '.c...c...c...c..', '.k...k...k...k..'],
  pernasB: ['..c.c.....c.c...', '..c.c.....c.c...', '..k.k.....k.k...'],
};
const SCD = 4, dogCache = new Map();
const tom = (hex, f) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
  return `rgb(${m(r)},${m(g)},${m(b)})`; };
function quadroDog(cor, passo, rabo) {
  const k = cor + passo + rabo; if (dogCache.has(k)) return dogCache.get(k);
  const rows = [...DOG.corpo, ...(passo ? DOG.pernasA : DOG.pernasB)].map(r => r.split(''));
  if (rabo) { rows[3][0] = 't'; rows[4][1] = 't'; } else { rows[5][0] = 't'; rows[5][1] = 't'; }
  const W = 16, H = rows.length, c = document.createElement('canvas'); c.width = (W + 2) * SCD; c.height = (H + 2) * SCD;
  const g = c.getContext('2d'), pal = { c: cor, d: tom(cor, -0.3), l: tom(cor, 0.45), k: '#1B1B1B', t: tom(cor, -0.15) };
  g.fillStyle = '#2B1B12';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rows[y][x] !== '.') g.fillRect(x * SCD, y * SCD, 3 * SCD, 3 * SCD); // contorno
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = rows[y][x]; if (ch === '.') continue; g.fillStyle = pal[ch]; g.fillRect((x + 1) * SCD, (y + 1) * SCD, SCD, SCD); }
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(13 * SCD, 3 * SCD, SCD, SCD); // brilho no olho
  dogCache.set(k, c); return c;
}
export function desenharDog(P, x, y, cor, t, moving, dir = 1) {
  const ctx = P.ctx;
  if (!ctx || typeof document === 'undefined') { P(x - 2, y - 1, 5, 2, cor); return; }
  const passo = moving && Math.sin(t * 16) > 0 ? 1 : 0, rabo = Math.sin(t * (moving ? 12 : 7)) > 0 ? 1 : 0, bob = moving && passo ? 0.5 : 0;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x - 3.5, y + 1.5, 8, 1);
  const q = quadroDog(cor, passo, rabo), w = 18 * 0.5, h = 13 * 0.5, X = x - 4.5, Y = y + 2.5 - h - bob;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  if (dir < 0) { ctx.save(); ctx.translate(x * 2, 0); ctx.scale(-1, 1); ctx.drawImage(q, X, Y, w, h); ctx.restore(); }
  else ctx.drawImage(q, X, Y, w, h);
  ctx.imageSmoothingEnabled = sm;
}

// pontos fixos (sempre visíveis no mapa)
export function desenharPontos(P, pt, t, view, pixelText, ctx) {
  const vis = (x, y) => x > view.x - 30 && x < view.x + view.w + 30 && y > view.y - 30 && y < view.y + view.h + 30;
  for (const q of pt.quiosques) {
    if (!vis(q.x, q.y)) continue;
    P(q.x - 1, q.y + 8, 12, 1, 'rgba(0,0,0,.2)');
    P(q.x, q.y + 3, 10, 5, '#B5651D'); P(q.x + 1, q.y + 4, 8, 1, '#8A5A35');
    P(q.x - 1, q.y, 12, 3, q.c); P(q.x + 1, q.y - 1, 8, 1, q.c); P(q.x + 4, q.y - 2, 2, 1, '#2F8F3A');
    P(q.x + 2, q.y + 5, 2, 2, '#F2F2F2'); P(q.x + 6, q.y + 5, 2, 2, '#9CF6C8');
  }
  for (const b of pt.bikes) {
    if (!vis(b.x, b.y)) continue;
    P(b.x - 7, b.y - 6, 14, 1, '#2E86C1'); P(b.x - 7, b.y - 6, 1, 8, '#555'); P(b.x + 6, b.y - 6, 1, 8, '#555');
    for (let i = 0; i < 3; i++) desenharBike(P, b.x - 4 + i * 4, b.y, 0, t, false);
  }
  const h = pt.haras;
  if (vis(h.x + 30, h.y + 20)) {
    P(h.x + 2, h.y + 2, h.w - 4, h.h - 4, '#B89B5E');
    for (let x = h.x; x <= h.x + h.w; x += 4) { P(x, h.y, 1, 3, '#8A5A35'); P(x, h.y + h.h - 3, 1, 3, '#8A5A35'); }
    P(h.x, h.y + 1, h.w, 1, '#A0703F'); P(h.x, h.y + h.h - 2, h.w, 1, '#A0703F');
    for (let y = h.y; y <= h.y + h.h; y += 4) { P(h.x, y, 1, 2, '#8A5A35'); P(h.x + h.w, y, 1, 2, '#8A5A35'); }
    P(h.x + h.w - 14, h.y - 8, 14, 7, '#F2E2C4'); pixelText(ctx, 'HARAS', h.x + h.w - 13, h.y - 7, '#8E3B46');
  }
}

export { CORES_CARRO };
