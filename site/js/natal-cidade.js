// Cidade natalina (pedido do prefeito Paulo): luzes na orla e nas casas, árvores, portal, trenó e 10 presentes escondidos.
import { natalAberto } from './natal.js';
import { hash2 } from './util.js';
import { TS, MAP_W, BAIRROS, LANDMARKS } from './config.js';
import { T, isRocky } from './world.js';
const COR = ['#FF5261', '#FFD166', '#57ECA0', '#6EC8FF', '#FF9DE2'], L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
const frente = (id, dx, dy = 5) => ({ x: (L[id].x + L[id].w / 2) * TS + dx, y: (L[id].y + L[id].h) * TS + dy });
let cache = null;
export function pontosNatal(w) {
  if (cache?.w === w) return cache; const arvores = [], bom = [T.GRASS, T.PLAZA, T.RESTINGA];
  const livre = (x, y) => w.lotMap[y * MAP_W + x] < 0 && bom.includes(w.get(x, y)) && !LANDMARKS.some(l => x >= l.x - 1 && x <= l.x + l.w && y >= l.y - 2 && y <= l.y + l.h);
  for (const b of BAIRROS) {
    if (b.id === 'outros' || b.bx0 == null) continue; let m = null, d = 18;
    for (let y = Math.max(2, b.by0 - 4); y <= b.by1 + 4; y++) for (let x = Math.max(1, b.bx0 - 4); x <= b.bx1 + 4; x++) { const k = Math.hypot(x - b.lx, y - b.ly); if (k < d && livre(x, y)) { d = k; m = { x: x * TS + 4, y: y * TS + 7, h: 22 }; } }
    if (m) arvores.push(m);
  }
  const grande = { x: w.coast[125] * TS + 34, y: 125 * TS, h: 58, grande: true }; arvores.push(grande);
  const praia = (y, f = 24) => ({ x: w.coast[y] * TS + f, y: y * TS });
  const presentes = [{ x: 61 * TS + 5, y: 155 * TS + 5 }, frente('igreja', -14), frente('camara', 14), frente('posto-saude', 34), frente('petshop', 34, 8), { x: grande.x + 15, y: grande.y + 5 }, praia(58), praia(151), praia(180), praia(200)].map((p, i) => ({ id: 'cidade26-' + i, ...p }));
  return (cache = { w, arvores, grande, presentes });
}
export const presenteCidadePerto = (w, p, got, agora = Date.now()) => natalAberto(agora) ? pontosNatal(w).presentes.find(q => !got.includes(q.id) && Math.hypot(q.x - p.x, q.y - p.y) < 10) || null : null;
const ve = (v, x, y, f = 60) => x > v.x - f && x < v.x + v.w + f && y > v.y - f && y < v.y + v.h + f;
export function desenharArvore(P, a) {
  const { x, y, h } = a, n = Math.round(h / 5), p = (h - 4) / n; P(x - h * .3, y - .5, h * .6, 2, 'rgba(15,30,30,.25)'); P(x - 1.5, y - 4, 3, 5, '#6B4423');
  for (let i = 0; i < n; i++) { const r = 1.5 + i / n * h * .3, yy = y - h + i * p; P(x - r, yy, r * 2, p + 1, i % 2 ? '#1F6B47' : '#2C8A5A'); P(x - r, yy, r * .7, 1, '#4DB07B'); P(x - r, yy + p, r * 2, .8, '#15503A'); }
  if (a.grande) { P(x - 12, y, 7, 5, '#D8343C'); P(x - 9, y, 1, 5, '#FFD166'); P(x + 4, y + 1, 6, 4, '#3A7CA5'); P(x + 6.5, y + 1, 1, 4, '#FFFFFF'); P(x - 4, y + 1, 5, 4, '#E5A93B'); }
}
export function desenharPresente(P, q, t, i = 0) {
  const v = i % 2, y = q.y - Math.abs(Math.sin(t * 2.4 + i)) * 1.5; P(q.x - 3, q.y + 1, 7, 1, 'rgba(0,0,0,.22)');
  P(q.x - 3, y - 5, 7, 6, v ? '#2E9B63' : '#D8343C'); P(q.x - 3.5, y - 6, 8, 1.5, v ? '#45BD80' : '#F0565C'); P(q.x, y - 6, 1, 7, '#FFE9A8'); P(q.x - 1.5, y - 7.5, 1.5, 1.5, '#FFE9A8'); P(q.x + 1, y - 7.5, 1.5, 1.5, '#FFE9A8');
  if (Math.sin(t * 5 + i) > .6) { P(q.x + 4, y - 9, .7, 2.6, '#FFFFFF'); P(q.x + 3, y - 8, 2.7, .7, '#FFFFFF'); }
}
export function gorro(P, x, y) { P(x - 2.6, y, 5.2, 1.2, '#FFFFFF'); P(x - 2.1, y - 1.3, 4.2, 1.4, '#D8343C'); P(x - 1.1, y - 2.4, 2.8, 1.2, '#C02A33'); P(x + 1.5, y - 2, 1.2, 1.2, '#FFFFFF'); }
// Corpo dos enfeites, antes da luz do dia.
export function desenharNatalCidade(P, w, t, v, got = []) {
  if (!natalAberto()) return; const C = pontosNatal(w);
  for (const a of C.arvores) if (ve(v, a.x, a.y, 70)) desenharArvore(P, a);
  C.presentes.forEach((q, i) => { if (!got.includes(q.id) && ve(v, q.x, q.y, 20)) desenharPresente(P, q, t, i); });
}
export function desenharPortal(P, v) { // por cima dos carros: o pórtico da entrada
  if (!natalAberto() || !ve(v, 33 * TS, 23 * TS, 60)) return; const x0 = 29 * TS + 4, x1 = 34 * TS + 2, y = 23 * TS;
  for (const x of [x0, x1]) for (let k = 0; k < 6; k++) { P(x, y - 20 + k * 4, 3, 4, '#C73B3B'); P(x, y - 20 + k * 4, 3, 2, '#FFFFFF'); }
  P(x0, y - 25, x1 - x0 + 3, 7, '#1F6B47'); P(x0, y - 25, x1 - x0 + 3, 1, '#4DB07B'); for (let k = 0; k < 4; k++) P(x0 + 4 + k * 10, y - 23, 3, 3, k % 2 ? '#FFD166' : '#FF5261');
}
// Luzes por último: continuam acesas por cima do escuro da noite.
export function luzesNatal(ctx, w, t, v, noite, occ = [], topo = null) {
  if (!natalAberto()) return; const C = pontosNatal(w), P = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); };
  const luz = (x, y, i, r = 1) => { const on = Math.sin(t * 2.6 + i * 1.9) > -.25, c = COR[((i % 5) + 5) % 5]; if (on && noite > .3) { ctx.globalAlpha = .22; P(x - 1.5, y - 1.5, r + 3, r + 3, c); ctx.globalAlpha = 1; } P(x, y, r, r, on ? c : '#5A5F5C'); };
  const y0 = Math.max(0, Math.floor(v.y / TS) - 1), y1 = Math.min(w.coast.length - 2, Math.ceil((v.y + v.h) / TS) + 1);
  for (let y = y0; y <= y1; y++) { // varal de luzes acompanhando o calçadão
    if (!w.sandW[y] || isRocky(y) || isRocky(y + 1)) continue; const a = (w.coast[y] - 1) * TS - 4, b = (w.coast[y + 1] - 1) * TS - 4; if (a < v.x - 12 || a > v.x + v.w + 12 || Math.abs(a - b) > 9) continue;
    if (y % 4 === 0) P(a, y * TS - 1, .8, 5, '#6B4423');
    for (let k = 0; k < 4; k++) P(a + (b - a) * k / 4 + Math.sin(((y % 4) + k / 4) / 4 * Math.PI) * 2 + .2, y * TS + k * 2 - 2, .6, 2, '#24382F'); // fio
    for (let k = 0; k < 2; k++) { const f = k / 2, g = ((y % 4) + f) / 4; luz(a + (b - a) * f + Math.sin(g * Math.PI) * 2, y * TS + f * TS - 2, y * 2 + k); }
  }
  for (const l of occ) { const x = l.x * TS, y = l.y * TS; if (!ve(v, x, y, 20) || hash2(l.x, l.y, 2612) > .42) continue; const yy = topo ? topo(l) : y + 5; for (let k = 0; k < 6; k++) luz(x + 1.5 + k * 2.3, yy + (k % 2) * .8, l.x + k, .9); }
  for (const a of C.arvores) { if (!ve(v, a.x, a.y, 70)) continue; const n = a.grande ? 34 : 11, s = a.grande ? 2 : 1;
    for (let i = 0; i < n; i++) { const k = (i + .7) / n, r = k * a.h * .28; luz(a.x + Math.sin(i * 2.4) * r, a.y - a.h + 3 + k * (a.h - 9), i, a.grande ? 1.4 : 1); }
    P(a.x - .6 * s, a.y - a.h - 3 * s, 1.2 * s, 4 * s, '#FFE58B'); P(a.x - 2 * s, a.y - a.h - 1.6 * s, 4 * s, 1.2 * s, '#FFE58B'); }
  const g = C.grande; if (ve(v, g.x, g.y, 70)) for (let i = 0; i < 26; i++) { const k = (t * .16 + hash2(i, 1, 88)) % 1; P(g.x - 34 + hash2(i, 2, 88) * 68 + Math.sin(t + i) * 3, g.y - 62 + k * 66, 1, 1, `rgba(255,255,255,${(.9 * (1 - k * .6)).toFixed(2)})`); } // neve de espuma
  const ALT = { camara: 9, igreja: 17, radium: 4, mozer: 9, petshop: 5, 'posto-saude': 9, 'qg-policia': 9 };
  for (const id in ALT) { const l = L[id]; if (!l || !ve(v, l.x * TS, l.y * TS, 110)) continue; const n = Math.floor(l.w * 2); for (let i = 0; i <= n; i++) luz(l.x * TS + i * (l.w * TS - 1) / n, l.y * TS + ALT[id] + Math.abs(Math.sin(i * .9)) * 1.4, i); }
  if (ve(v, 33 * TS, 23 * TS, 60)) for (let i = 0; i < 12; i++) luz(29 * TS + 5 + i * 3.3, 23 * TS - 18 + (i % 2), i);
  const ciclo = t % 75; if (ciclo < 16) trenó(P, v, t, ciclo / 16);
}
function trenó(P, v, t, k) { // Papai Noel cruza o céu de tempos em tempos
  const x = v.x - 60 + k * (v.w + 120), y = v.y + v.h * .24 + Math.sin(k * 9) * 5;
  for (let i = 0; i < 3; i++) { const rx = x + 12 + i * 8, ry = y + Math.sin(t * 7 + i), p = Math.sin(t * 14 + i) > 0 ? 1 : 0; P(rx - 4, ry + .6, 4, .5, '#FFD166'); P(rx, ry, 5, 2.5, '#9A6238'); P(rx + 4, ry - 2, 2, 2, '#9A6238'); P(rx + 4.5, ry - 3.5, .6, 1.6, '#E7D2A8'); P(rx + 6, ry - 1, .8, .8, i === 2 ? '#FF3C38' : '#1B1B1B'); P(rx + p, ry + 2.5, .8, 1.5, '#6B4423'); P(rx + 4 - p, ry + 2.5, .8, 1.5, '#6B4423'); }
  P(x - 3, y - 4, 4.5, 4.5, '#2E9B63'); P(x + 2, y - 4, 4, 4.5, '#D8343C'); P(x + 2.5, y - 6, 3, 2.2, '#F5D0B5'); P(x + 2.5, y - 5, 3, 2, '#FFFFFF'); P(x + 2, y - 7.4, 4, 1.5, '#D8343C'); P(x + 1.2, y - 7, 1, 1, '#FFFFFF'); P(x - 3, y, 11, 3.5, '#C73B3B'); P(x - 4, y + 3.5, 14, .8, '#FFD166');
  for (let i = 0; i < 7; i++) P(x - 7 - i * 5, y + 2 + Math.sin(i * 2 + t * 5) * 3, 1, 1, `rgba(255,233,168,${(.9 - i * .12).toFixed(2)})`);
}
// Pontos claros na noite: faróis dos trens e a árvore gigante.
export function focosObras(linhas, w, v) {
  const out = []; for (const l of Object.values(linhas)) { const q = l.pos(l.s + l.dir * 14); if (ve(v, q.x, q.y, 40)) out.push({ x: q.x, y: q.y, r: 30, f: .85 }); }
  if (ve(v, 464, 1240, 70)) out.push({ x: 464, y: 1240, r: 48, f: .8 });
  if (natalAberto()) for (const a of pontosNatal(w).arvores) if (ve(v, a.x, a.y, 70)) out.push({ x: a.x, y: a.y - a.h * .45, r: a.h * .95, f: .75 });
  return out;
}
