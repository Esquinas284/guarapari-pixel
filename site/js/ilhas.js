import { barcoPraia } from './praia-art.js';
// Ilhas de Guarapari Pixel: cenários próprios, visitados de barco a partir do Píer de Perocão.
// Cada ilha é um mapinha de tiles gerado de forma fixa, pintado uma vez em alta (leve pro celular).
import { hash2, rng, pixelText } from './util.js';

export const IT = { DEEP: 0, WATER: 1, SHALLOW: 2, SAND: 3, GRASS: 4, ROCK: 5, FOREST: 6, CAIS: 7 };
const TS = 8;
const COR = {
  [IT.DEEP]: ['#0B4F6C', '#0D5876'], [IT.WATER]: ['#1A8FA0', '#1F9AAA'], [IT.SHALLOW]: ['#2EC4B6', '#5DD6C9'], [IT.SAND]: ['#F4E3B5', '#EBD39C'],
  [IT.GRASS]: ['#5AA832', '#64B53A'], [IT.ROCK]: ['#6E6A74', '#8F8A96'], [IT.FOREST]: ['#2F6B1F', '#3E8424'], [IT.CAIS]: ['#A0703F', '#8A5A35'],
};
export const ILHAS = {
  escalvada: { nome: 'Ilha Escalvada', W: 50, H: 38, seed: 11, blobs: [[27, 19, 15, 11], [17, 23, 7, 5], [36, 12, 6, 5]], cais: 'oeste',
    desc: 'A ilha do farol, a mais afastada da costa. Dizem que um tesouro de 1677 foi enterrado aqui.',
    obj: [['farol', 35, 10], ['tesouro', 20, 25], ['mirante', 40, 18]] },
  tresilhas: { nome: 'Três Ilhas', W: 46, H: 36, seed: 22, blobs: [[13, 15, 7, 5], [29, 11, 8, 6], [24, 25, 7, 5]], cais: 'oeste', ponte: true,
    desc: 'Três ilhotas ligadas por bancos de areia, com águas rasas e um barco naufragado.',
    obj: [['naufragio', 27, 28], ['mirante', 31, 8]] },
};
export const BICHOS = [
  { id: 'caranguejo', n: 'Caranguejo-maria-farinha', e: '🦀', p: 30 }, { id: 'estrela', n: 'Estrela-do-mar', e: '⭐', p: 22 },
  { id: 'ourico', n: 'Ouriço-do-mar', e: '🟣', p: 18 }, { id: 'polvo', n: 'Polvo', e: '🐙', p: 12 },
  { id: 'cavalo', n: 'Cavalo-marinho', e: '🐴', p: 7 }, { id: 'tartaruga', n: 'Tartaruga-verde', e: '🐢', p: 3 },
];

export function gerarIlha(id) {
  const d = ILHAS[id], { W, H } = d, g = new Uint8Array(W * H).fill(IT.DEEP), dist = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let m = 9;
    for (const [cx, cy, rx, ry] of d.blobs) m = Math.min(m, Math.hypot((x - cx) / rx, (y - cy) / ry));
    m += (hash2(x, y, d.seed) - 0.5) * 0.12;
    dist[y * W + x] = m;
    let v = m < 0.55 ? (hash2(x >> 1, y >> 1, d.seed + 1) < 0.35 ? IT.FOREST : IT.GRASS) : m < 0.82 ? IT.SAND : m < 0.92 ? IT.SAND : m < 1.25 ? IT.SHALLOW : m < 1.9 ? IT.WATER : IT.DEEP;
    if (m >= 0.6 && m < 0.95 && hash2(x >> 1, y >> 1, d.seed + 2) < 0.14) v = IT.ROCK;
    g[y * W + x] = v;
  }
  if (d.ponte) { // bancos de areia entre as ilhotas (dá pra atravessar no raso)
    const liga = (a, b) => { const [x0, y0] = a, [x1, y1] = b, n = Math.hypot(x1 - x0, y1 - y0) | 0;
      for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
        for (let k = -1; k <= 1; k++) for (const [xx, yy] of [[x, y + k], [x + k, y]]) if (g[yy * W + xx] <= IT.SHALLOW) g[yy * W + xx] = k === 0 ? IT.SAND : IT.SHALLOW; } };
    liga(d.blobs[0], d.blobs[1]); liga(d.blobs[1], d.blobs[2]); liga(d.blobs[0], d.blobs[2]);
  }
  // cais de madeira do lado oeste, saindo da praia da primeira ilhota
  const [cx, cy] = d.blobs[0]; let xa = cx; while (xa > 0 && g[cy * W + xa] !== IT.SHALLOW) xa--;
  const cais = { x0: Math.max(1, xa - 7), x1: xa + 1, y: cy };
  for (let x = cais.x0; x <= cais.x1; x++) g[cy * W + x] = IT.CAIS;
  // poças de maré: areia encostada em pedra ou no raso
  const pocas = [];
  for (let y = 1; y < H - 1 && pocas.length < 7; y++) for (let x = 1; x < W - 1 && pocas.length < 7; x++) {
    if (g[y * W + x] !== IT.SAND || hash2(x, y, d.seed + 9) > 0.08) continue;
    const viz = [g[y * W + x + 1], g[y * W + x - 1], g[(y + 1) * W + x], g[(y - 1) * W + x]];
    if (viz.includes(IT.SHALLOW) || viz.includes(IT.ROCK)) if (!pocas.some(p => Math.hypot(p.tx - x, p.ty - y) < 5)) pocas.push({ id: pocas.length, tx: x, ty: y, x: x * TS + 4, y: y * TS + 4 });
  }
  const coqueiros = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (g[y * W + x] === IT.SAND && dist[y * W + x] < 0.75 && hash2(x, y, d.seed + 5) < 0.06) coqueiros.push({ x: x * TS + 2, y: y * TS });
  const obj = d.obj.map(([tipo, x, y]) => ({ tipo, x: x * TS + 4, y: y * TS + 4 }));
  for (const o of obj) { const tx = o.x >> 3, ty = o.y >> 3; for (let yy = ty - 1; yy <= ty + 1; yy++) for (let xx = tx - 1; xx <= tx + 1; xx++) if (g[yy * W + xx] !== IT.CAIS) g[yy * W + xx] = o.tipo === 'farol' || o.tipo === 'mirante' ? IT.ROCK : IT.SAND; }
  for(const o of obj)if(o.tipo==='farol'||o.tipo==='mirante'){const tx=o.x>>3,ty=o.y>>3;for(let k=1;k<=2;k++)g[(ty+k)*W+tx]=IT.SAND;}
  const ilha = { id, def: d, W, H, g, cais, pocas, coqueiros, obj, spawn: { x: (cais.x0 + 1) * TS + 4, y: cais.y * TS + 4 } };
  ilha.canvas = pintar(ilha);
  return ilha;
}
export const tileIlha = (il, x, y) => { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); return tx < 0 || ty < 0 || tx >= il.W || ty >= il.H ? IT.DEEP : il.g[ty * il.W + tx]; };
export function livreIlha(il, x, y) {
  const v = tileIlha(il, x, y);
  if (v === IT.DEEP || v === IT.WATER || v === IT.ROCK) return false;
  for (const o of il.obj) if (o.tipo === 'farol' && x > o.x - 7 && x < o.x + 7 && y > o.y - 14 && y < o.y + 3) return false;
  return true;
}

function pintar(il) {
  const R = 2, c = document.createElement('canvas'); c.width = il.W * TS * R; c.height = il.H * TS * R;
  const x2 = c.getContext('2d'); x2.scale(R, R);
  const P = (x, y, w, h, col) => { x2.fillStyle = col; x2.fillRect(x, y, w, h); };
  for (let y = 0; y < il.H; y++) for (let x = 0; x < il.W; x++) {
    const v = il.g[y * il.W + x], [a, b] = COR[v], px = x * TS, py = y * TS;
    P(px, py, TS, TS, a);
    for (let i = 0; i < 6; i++) { const h = hash2(x * 7 + i, y * 5 + i, v + 40); if (h < 0.5) P(px + Math.floor(h * 32) / 2 % 8, py + Math.floor(hash2(i, x, y) * 16) / 2, 0.5, 0.5, b); }
    if (v === IT.SAND) for (let i = 0; i < 6; i++) P(px + Math.floor(hash2(x, y, i + 60) * 16) / 2, py + Math.floor(hash2(y, x, i + 61) * 16) / 2, 0.5, 0.5, hash2(x, i, y) < 0.5 ? 'rgba(170,125,60,.25)' : 'rgba(255,255,255,.45)');
    if (v === IT.GRASS) for (let i = 0; i < 6; i++) P(px + Math.floor(hash2(x, y, i + 70) * 16) / 2, py + Math.floor(hash2(y, x, i + 71) * 16) / 2, 0.5, 1, hash2(i, y, x) < 0.5 ? 'rgba(25,90,15,.3)' : 'rgba(200,245,130,.35)');
    if (v === IT.FOREST) { const ox = Math.floor(hash2(x, y, 80) * 4); P(px + ox, py + 2, 5, 3, '#1F4D14'); P(px + ox, py, 5, 3, '#4C9A2A'); P(px + ox + 1, py, 2, 1, '#7CC04A'); }
    if (v === IT.ROCK) { P(px + 1, py + 1, 6, 5, '#7E7A86'); P(px + 1.5, py + 1, 3, 0.5, 'rgba(255,255,255,.4)'); P(px + 1, py + 5.5, 6, 0.5, 'rgba(0,0,0,.3)'); }
    if (v === IT.CAIS) { P(px, py + 1, TS, 6, '#A0703F'); for (let k = 0; k < 8; k += 2) P(px + k, py + 1, 0.5, 6, '#7A5230'); P(px, py + 7, TS, 1, 'rgba(0,0,0,.3)'); P(px + 3, py + 7, 1, 2, '#5A3A22'); }
    if (v === IT.SHALLOW && hash2(x, y, 90) < 0.1) P(px + 2, py + 5, 3, 0.5, '#B8F2EA');
    if (v === IT.SAND) { const right = il.g[y * il.W + x + 1]; if (right === IT.SHALLOW) P(px + 6, py, 2, TS, '#E0C68F'); }
  }
  // profundidade
  const gr = x2.createRadialGradient(il.W * TS / 2, il.H * TS / 2, il.W * 2, il.W * TS / 2, il.H * TS / 2, il.W * TS * 0.7);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,15,45,.3)'); x2.fillStyle = gr; x2.fillRect(0, 0, il.W * TS, il.H * TS);
  for (const k of il.coqueiros) { P(k.x + 3, k.y - 2, 1, 9, '#8A5A35'); P(k.x - 1, k.y - 3, 4, 1, '#2F8F3A'); P(k.x + 4, k.y - 3, 4, 1, '#2F8F3A'); P(k.x + 1, k.y - 4, 5, 1, '#3FAE4A'); P(k.x + 3, k.y - 2, 2, 1, '#6B4423'); }
  for (const o of il.obj) {
    if (o.tipo === 'farol') { const { x, y } = o;
      P(x - 6, y + 1, 13, 2, 'rgba(0,0,0,.25)'); P(x - 4, y - 16, 8, 17, '#F4F4F4'); for (let k = 0; k < 3; k++) P(x - 4, y - 14 + k * 5, 8, 2, '#E63946');
      P(x - 5, y - 18, 10, 2, '#3B3A40'); P(x - 3, y - 22, 6, 4, '#FFD166'); P(x - 4, y - 24, 8, 2, '#E63946'); P(x - 1, y - 2, 2, 3, '#5A3A22'); P(x + 2.5, y - 16, 1.5, 17, 'rgba(0,0,0,.12)'); }
    if (o.tipo === 'naufragio') { const { x, y } = o;
      P(x - 10, y - 2, 20, 5, '#6B4423'); P(x - 12, y - 4, 4, 4, '#6B4423'); P(x - 8, y - 3, 16, 1, '#8A5A35'); P(x - 1, y - 12, 1, 10, '#5A3A22'); P(x, y - 11, 5, 6, 'rgba(242,242,242,.7)');
      for (let k = -8; k < 9; k += 3) P(x + k, y + 1, 1, 2, '#3B2A1E'); }
    if (o.tipo === 'mirante') { const { x, y } = o; P(x - 4, y - 1, 8, 2, '#8A5A35'); P(x - 4, y + 1, 1, 2, '#5A3A22'); P(x + 3, y + 1, 1, 2, '#5A3A22'); P(x + 5, y - 6, 1, 7, '#555'); P(x + 4, y - 7, 4, 2, '#3B3A40'); }
  }
  P(il.cais.x0 * TS, il.cais.y * TS - 10, 30, 8, '#F2E2C4'); pixelText(x2, 'CAIS', il.cais.x0 * TS + 2, il.cais.y * TS - 9, '#8E3B46');
  return c;
}

// camada viva da ilha: brilho do mar, poças, X do tesouro, caranguejos, barco no cais
export function desenharIlhaViva(P, il, t, estado) {
  const { W, H } = il;
  for (let i = 0; i < 40; i++) { const x = hash2(i, 1, il.def.seed) * W * TS, y = hash2(i, 2, il.def.seed) * H * TS; if (tileIlha(il, x, y) <= 1 && Math.sin(t * 1.7 + i) > 0.9) P(x, y, 3, 1, 'rgba(255,255,255,.7)'); }
  for (const p of il.pocas) {
    const feita = estado.pocas.includes(il.id + p.id);
    P(p.x - 3, p.y - 1, 7, 3, '#2E86C1'); P(p.x - 2, p.y - 2, 5, 1, '#2E86C1'); P(p.x - 2, p.y, 3, 1, '#5DADE2');
    if (!feita && Math.sin(t * 4 + p.id) > 0.4) { P(p.x + 1, p.y - 4, 1, 2, '#FFFFFF'); P(p.x, p.y - 3, 3, 0.5, '#FFE8A0'); }
  }
  for (const o of il.obj) if (o.tipo === 'tesouro' && !estado.tesouro && estado.pista) { P(o.x - 2, o.y - 2, 1, 1, '#C0392B'); P(o.x + 2, o.y - 2, 1, 1, '#C0392B'); P(o.x - 1, o.y - 1, 3, 1, '#C0392B'); P(o.x - 2, o.y, 1, 1, '#C0392B'); P(o.x + 2, o.y, 1, 1, '#C0392B'); }
  for (let i = 0; i < 4; i++) { // caranguejos andando de lado
    const p = il.pocas[i % il.pocas.length]; if (!p) break;
    const x = p.x + Math.sin(t * 0.8 + i * 2) * 10, y = p.y + 4 + i % 2 * 2, lg = Math.sin(t * 12 + i) > 0 ? 1 : 0;
    P(x - 2, y, 4, 2, '#E63946'); P(x - 3, y - 1 + lg, 1, 1, '#E63946'); P(x + 2, y - lg, 1, 1, '#E63946'); P(x - 1, y - 1, 1, 1, '#1B1B1B'); P(x + 1, y - 1, 1, 1, '#1B1B1B');
  }
  const c = il.cais, bx = (c.x0 - 1) * TS, by = c.y * TS + 6 + Math.round(Math.sin(t * 2)); // barco esperando
  barcoPraia(P,bx,by,t);for(const o of il.obj)if(o.tipo==='farol'){for(let k=3;k<24;k+=2)P(o.x+Math.cos(t*.8)*k,o.y-20+Math.sin(t*.8)*k*.3,2,1,'rgba(255,232,153,.4)');P(o.x-2,o.y-21,4,2,'#FFF5B0');}
}
