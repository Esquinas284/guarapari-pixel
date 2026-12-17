// Arte da cozinha da pizzaria. Tudo é desenhado em "unidades de mundo": a pizza fica sempre em (150,103) com raio 64,
// e a câmera (view) amplia essa região até ocupar a tela do celular. As regras de nota usam as mesmas unidades.
const TAU = Math.PI * 2;
export const CX = 150, CY = 103, R = 64;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = i => ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b), k = clamp(t, 0, 1); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; };
// cor ao longo do forno: lista de [calor, cor]
const tom = (h, ...stops) => { for (let i = 1; i < stops.length; i++) if (h <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (h - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops.at(-1)[1]; };
const el = (c, x, y, rx, ry, col, a = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), a, 0, TAU); c.fillStyle = col; c.fill(); };
const ln = (c, x, y, x2, y2, col, w = 1) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); };
const path = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const rr = (c, x, y, w, h, r, col) => { if (w <= 0 || h <= 0) return; path(c, x, y, w, h, r); c.fillStyle = col; c.fill(); };
const lg = (c, x, y, x2, y2, cs) => { const g = c.createLinearGradient(x, y, x2, y2); cs.forEach((v, i) => g.addColorStop(i / (cs.length - 1), v)); return g; };
const rg = (c, x, y, r0, r1, cs) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); cs.forEach((v, i) => g.addColorStop(i / (cs.length - 1), v)); return g; };
const F = 'Montserrat,system-ui,sans-serif';
export function texto(c, s, x, y, size, col = '#fff5d8', { al = 'center', peso = 800, borda = null } = {}) { c.font = `${peso} ${size}px ${F}`; c.textAlign = al; c.textBaseline = 'middle'; if (borda) { c.lineJoin = 'round'; c.lineWidth = size * .28; c.strokeStyle = borda; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); }

// ---------- câmera ----------
export function view(cv, zoomW = 154, zoomH = 168) {
  const W = cv.width, H = cv.height, s = Math.min(W / zoomW, H / zoomH), v = { s, W, H, x0: CX - W / 2 / s, y0: CY - H / 2 / s, w: W / s, h: H / s };
  v.x1 = v.x0 + v.w; v.y1 = v.y0 + v.h; return v;
}
export function usar(c, v) { c.setTransform(v.s, 0, 0, v.s, -v.x0 * v.s, -v.y0 * v.s); c.imageSmoothingEnabled = true; c.globalAlpha = 1; c.setLineDash([]); }

// ---------- cenários (guardados prontos; só refaz quando o tamanho muda) ----------
const fundos = new Map();
export function fundo(c, v, tipo, logo) {
  const key = [tipo, v.W, v.H, logo?.complete && logo.naturalWidth ? 1 : 0].join();
  let f = fundos.get(key);
  if (!f) { if (fundos.size > 6) fundos.clear(); f = document.createElement('canvas'); f.width = v.W; f.height = v.H; const k = f.getContext('2d'); usar(k, v); ({ mesa, forno: cozinha, salao })[tipo](k, v, logo); fundos.set(key, f); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(f, 0, 0); usar(c, v);
}
function tabuas(c, v, cores, alt = 26) {
  for (let y = Math.floor(v.y0 / alt) * alt, i = 0; y < v.y1; y += alt, i++) {
    c.fillStyle = lg(c, 0, y, 0, y + alt, [cores[0], cores[1], cores[2]]); c.fillRect(v.x0, y, v.w, alt);
    for (let j = 0; j < 9; j++) { const yy = y + 2 + rnd(i * 31 + j) * (alt - 5), xx = v.x0 + rnd(i * 17 + j * 3) * v.w; c.strokeStyle = j % 3 ? 'rgba(48,22,10,.16)' : 'rgba(255,214,160,.09)'; c.lineWidth = .5 + rnd(j + i); c.beginPath(); c.moveTo(xx, yy); c.bezierCurveTo(xx + 18, yy - 1.5, xx + 34, yy + 2, xx + 40 + rnd(j) * 50, yy); c.stroke(); }
    c.fillStyle = 'rgba(30,12,6,.55)'; c.fillRect(v.x0, y, v.w, .9); c.fillStyle = 'rgba(255,220,170,.14)'; c.fillRect(v.x0, y + .9, v.w, .6);
    const jx = v.x0 + (.2 + rnd(i * 7) * .6) * v.w; c.fillStyle = 'rgba(30,12,6,.4)'; c.fillRect(jx, y, .8, alt);
  }
}
function tigela(c, x, y, r, conteudo) { el(c, x + 2, y + 4, r * 1.06, r, 'rgba(20,8,4,.4)'); el(c, x, y, r, r, '#efe7da'); el(c, x, y, r, r, rg(c, x - r * .3, y - r * .4, r * .2, r * 1.3, ['#ffffff', '#e4dacb', '#a89a88'])); el(c, x, y + .6, r * .82, r * .82, '#8f8272'); c.save(); c.beginPath(); c.arc(x, y + .6, r * .8, 0, TAU); c.clip(); conteudo(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .8; c.beginPath(); c.arc(x, y, r * .93, 3.5, 4.9); c.stroke(); }
function folha(c, x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); el(c, .6, 1.4, 6, 3.2, 'rgba(20,10,4,.3)'); c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(-2, -5.5, 6, 0); c.quadraticCurveTo(-2, 5.5, -6, 0); c.fillStyle = lg(c, 0, -4, 0, 4, ['#6cb455', '#3f8a3a', '#2a6a2e']); c.fill(); ln(c, -5, 0, 4.5, 0, 'rgba(205,235,160,.75)', .6); for (const i of [-2, 0, 2]) { ln(c, i, 0, i + 1.6, -1.8, 'rgba(205,235,160,.4)', .35); ln(c, i, 0, i + 1.6, 1.8, 'rgba(205,235,160,.4)', .35); } c.restore(); }
function tomate(c, x, y, r) { el(c, x + 2, y + r * .35, r * 1.02, r * .95, 'rgba(20,8,4,.42)'); el(c, x, y, r, r * .95, rg(c, x - r * .35, y - r * .4, r * .1, r * 1.25, ['#ff8a68', '#e23b2c', '#8f1718'])); el(c, x - r * .38, y - r * .45, r * .26, r * .15, 'rgba(255,255,255,.65)', -.6); c.save(); c.translate(x, y - r * .1); for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .22, -r * .18, r * .52, 0); c.quadraticCurveTo(r * .22, r * .1, 0, 0); c.fillStyle = i % 2 ? '#3d8a3e' : '#2f7234'; c.fill(); } c.restore(); }
function vinheta(c, v, f = .5) { c.fillStyle = rg(c, CX, CY, Math.min(v.w, v.h) * .35, Math.hypot(v.w, v.h) * .56, ['rgba(20,6,2,0)', `rgba(20,6,2,${f})`]); c.fillRect(v.x0, v.y0, v.w, v.h); }
function mesa(c, v) {
  tabuas(c, v, ['#8d5733', '#7a4728', '#653820']);
  // toalha xadrez no canto
  c.save(); c.translate(v.x0 - 6, v.y1 + 4); c.rotate(-.38); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { c.fillStyle = (i + j) % 2 ? '#f7efe2' : i % 2 ? '#c9352d' : '#dd6a5c'; c.fillRect(i * 9 - 14, -j * 9 - 4, 9, 9); } c.fillStyle = 'rgba(40,10,6,.12)'; c.fillRect(-14, -49, 81, 54); c.restore();
  // pedra de mármore enfarinhada
  const m = 76; rr(c, CX - m + 2, CY - m + 5, m * 2, m * 2, 13, 'rgba(22,9,4,.5)'); rr(c, CX - m, CY - m, m * 2, m * 2, 13, '#b9b0a6'); rr(c, CX - m, CY - m - 1.5, m * 2, m * 2, 13, lg(c, CX - m, CY - m, CX + m, CY + m, ['#fbf8f3', '#ece6dd', '#dcd4c9']));
  c.save(); path(c, CX - m, CY - m - 1.5, m * 2, m * 2, 13); c.clip();
  for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(120,116,124,${.1 + rnd(i) * .16})`; c.lineWidth = .4 + rnd(i + 4) * 1.1; c.beginPath(); let x = CX - m + rnd(i * 5) * m * 2, y = CY - m; c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd(i * 9 + k) - .42) * 34; y += 28; c.quadraticCurveTo(x + 8, y - 14, x, y); } c.stroke(); }
  for (let i = 0; i < 260; i++) { const a = rnd(i) * TAU, d = 48 + rnd(i + 99) * 46; el(c, CX + d * Math.cos(a), CY + d * Math.sin(a), .3 + rnd(i + 7) * 1, .3 + rnd(i + 7), 'rgba(255,255,255,.75)'); }
  c.restore();
  // objetos em volta (só onde sobra espaço na tela)
  const topo = (v.y0 + CY - m) / 2, base = (v.y1 + CY + m) / 2, sobraY = CY - m - v.y0, sobraX = CX - m - v.x0;
  const ponto = (lado, n) => sobraY > 24 ? [CX + lado * (n ? 24 : 56), n < 2 ? topo : base] : sobraX > 24 ? [lado < 0 ? (v.x0 + CX - m) / 2 : (v.x1 + CX + m) / 2, CY + (n ? 34 : -38)] : null;
  let p = ponto(-1, 0); if (p) tigela(c, p[0], p[1], Math.min(17, Math.max(sobraX, sobraY) * .4), () => { el(c, p[0], p[1], 20, 20, '#fffaf0'); for (let i = 0; i < 30; i++) el(c, p[0] + (rnd(i) - .5) * 26, p[1] + (rnd(i + 40) - .5) * 26, 1 + rnd(i) * 2, 1, 'rgba(214,200,176,.5)'); });
  p = ponto(1, 0); if (p) { const r = Math.min(12, Math.max(sobraX, sobraY) * .3); tomate(c, p[0] + 6, p[1] + 2, r); tomate(c, p[0] - r * 1.5, p[1] + r * .35, r * .8); folha(c, p[0] - 4, p[1] - r, 1.2, -.5); folha(c, p[0] + 9, p[1] + r + 2, 1, .4); }
  if (sobraY > 24) { const x = v.x1 - 24, y = base; for (const [dx, dy, a] of [[0, 0, .2], [-13, 5, -.5], [9, 8, 1.1], [-3, 12, 2.4]]) folha(c, x + dx, y + dy - 4, 1.35, a); el(c, x - 34, y + 4, 2.4, 2.2, '#3a2a20'); el(c, x - 40, y + 8, 2, 1.9, '#4a352a'); el(c, x - 31, y + 11, 1.8, 1.8, '#33241b'); }
  vinheta(c, v, .42);
}
function tijolos(c, x, y, w, h, cores, bw = 17, bh = 8) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = cores[0]; c.fillRect(x, y, w, h); for (let j = 0, yy = y; yy < y + h; yy += bh, j++) for (let i = -1, xx = x - bw + (j % 2) * bw / 2; xx < x + w; xx += bw, i++) { const k = Math.floor(rnd(i * 13 + j * 57) * (cores.length - 1)) + 1; rr(c, xx + .5, yy + .5, bw - 1, bh - 1, 1.1, cores[k]); c.fillStyle = 'rgba(255,225,190,.11)'; c.fillRect(xx + 1.2, yy + .9, bw - 2.6, .8); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(xx + 1, yy + bh - 1.6, bw - 2, .8); } c.restore(); }
const TIJ = ['#4b2a20', '#9c533a', '#8c4732', '#a85f42', '#7f3f2d', '#b06a4a'];
function cozinha(c, v) {
  tijolos(c, v.x0, v.y0, v.w, v.h, ['#2c1a16', '#54342a', '#4c2e26', '#5d3b2f', '#452a23'], 19, 9);
  // arco do forno
  const y0 = CY - 74, y1 = CY + 56;
  rr(c, CX - 75, y0 - 4, 150, y1 - y0 + 8, 62, 'rgba(12,4,2,.5)');
  c.save(); path(c, CX - 72, y0 - 6, 144, y1 - y0 + 8, 60); c.clip(); tijolos(c, CX - 74, y0 - 8, 150, 150, TIJ); c.restore();
  // aduelas
  for (let i = 0; i <= 14; i++) { const a = Math.PI + i * Math.PI / 14, b = a + Math.PI / 14 - .02; if (i === 14) break; c.beginPath(); c.arc(CX, CY - 4, 64, a, b); c.arc(CX, CY - 4, 52, b, a, true); c.closePath(); c.fillStyle = ['#c98b62', '#b87750', '#d49a70'][i % 3]; c.fill(); c.strokeStyle = 'rgba(60,24,14,.6)'; c.lineWidth = .8; c.stroke(); }
  for (const s of [-1, 1]) for (let j = 0; j < 5; j++) { rr(c, CX + s * 58 - 6, CY - 3 + j * 11, 12, 10.4, 1.4, ['#c98b62', '#b87750', '#d49a70'][(j + (s > 0)) % 3]); }
  // câmara
  c.beginPath(); c.arc(CX, CY - 4, 52, Math.PI, TAU); c.lineTo(CX + 52, CY + 52); c.lineTo(CX - 52, CY + 52); c.closePath(); c.fillStyle = rg(c, CX, CY + 26, 6, 84, ['#c85a22', '#6d2814', '#2a100b', '#140706']); c.fill();
  c.save(); c.clip(); for (let j = 0; j < 4; j++) { c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = .8; c.beginPath(); c.ellipse(CX, CY + 4, 46 - j * 9, 46 - j * 10, 0, Math.PI, TAU); c.stroke(); }
  c.fillStyle = lg(c, 0, CY + 22, 0, CY + 52, ['#4a2417', '#a9623c', '#d08a58']); c.beginPath(); c.ellipse(CX, CY + 54, 62, 33, 0, Math.PI, TAU); c.fill(); c.restore();
  // bancada do forno
  rr(c, CX - 80, y1 - 2, 160, 10, 3, lg(c, 0, y1 - 2, 0, y1 + 8, ['#f3ede4', '#c9beb0', '#8e8276'])); c.fillStyle = 'rgba(15,5,2,.5)'; c.fillRect(v.x0, y1 + 8, v.w, 4);
  if (v.y1 > y1 + 12) { c.save(); c.beginPath(); c.rect(v.x0, y1 + 8, v.w, v.y1); c.clip(); tabuas(c, v, ['#6d4129', '#5d3521', '#4b2918'], 18); c.restore(); c.fillStyle = 'rgba(15,5,2,.35)'; c.fillRect(v.x0, y1 + 8, v.w, 4); }
  // lenha empilhada e pendurados
  for (const s of [-1, 1]) for (const [dx, dy] of [[0, 0], [10, 0], [5, -8]]) { const x = CX + s * (70 + 10) - 5 + dx * s * .9, y = v.y1 - 12 + dy; if (v.y1 > y1 + 40) { el(c, x, y, 5.4, 5.2, '#5b3420'); el(c, x, y, 4.3, 4.1, '#c08a58'); el(c, x, y, 2.7, 2.5, '#a8713f'); el(c, x, y, 1.1, 1, '#7d4d29'); } }
  vinheta(c, v, .55);
}
function salao(c, v, logo) {
  const chao = v.y1 - v.h * .2;
  tijolos(c, v.x0, v.y0, v.w, v.h, ['#5a3125', '#b4684a', '#a65b40', '#bd7554', '#96503a', '#c17d5b'], 20, 9);
  c.fillStyle = lg(c, 0, v.y0, 0, chao, ['rgba(26,8,4,.62)', 'rgba(26,8,4,.1)', 'rgba(26,8,4,.28)']); c.fillRect(v.x0, v.y0, v.w, v.h);
  // prateleira com garrafas e luzes
  const py = v.y0 + v.h * .47; for (const s of [-1, 1]) { const x = s < 0 ? v.x0 : v.x1 - 36; rr(c, x, py, 36, 3, 1, '#5a3320'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, py + 3, 36, 2); for (let i = 0; i < 4; i++) { const xx = x + 4 + i * 8, col = ['#2f7a45', '#b23a30', '#e0b55a', '#3c5e78'][(i + (s > 0 ? 1 : 0)) % 4], h = 12 + rnd(i + s) * 5; rr(c, xx, py - h, 5.4, h, 1.6, col); rr(c, xx + 1.5, py - h - 4, 2.4, 5, .8, col); rr(c, xx + .9, py - h + 3, 1.1, h - 5, .5, 'rgba(255,255,255,.4)'); rr(c, xx + .6, py - h * .55, 4.2, 3.6, .5, '#f6ead0'); } }
  for (const s of [-1, 1]) { const x = CX + s * Math.min(v.w * .34, 62), y = v.y0 + 22; ln(c, x, v.y0, x, y, '#1d1210', .9); c.beginPath(); c.moveTo(x - 10, y + 8); c.quadraticCurveTo(x - 8, y - 2, x, y - 2); c.quadraticCurveTo(x + 8, y - 2, x + 10, y + 8); c.closePath(); c.fillStyle = lg(c, x - 10, 0, x + 10, 0, ['#12603a', '#2a9160', '#0f4d2f']); c.fill(); el(c, x, y + 8.4, 4, 3, '#fff2bf'); c.fillStyle = rg(c, x, y + 10, 2, 62, ['rgba(255,214,130,.5)', 'rgba(255,200,110,.14)', 'rgba(255,190,90,0)']); c.fillRect(x - 64, y - 20, 128, 110); }
  if (v.h > 150) { const w = Math.min(70, v.w * .42), y = v.y0 + 5; rr(c, CX - w / 2, y, w, w * .46, 5, '#0f0d0f'); path(c, CX - w / 2 + 1, y + 1, w - 2, w * .46 - 2, 4); c.strokeStyle = '#d7a64a'; c.lineWidth = 1; c.stroke(); if (logo?.complete && logo.naturalWidth) { const h = w * .4, k = h * logo.naturalWidth / logo.naturalHeight; c.drawImage(logo, CX - k / 2, y + w * .03, k, h); } else texto(c, 'PIXEL', CX, y + w * .23, w * .2, '#ffd98a'); }
}
// balcão da frente (por cima do cliente)
export function balcao(c, v) {
  const y = v.y1 - v.h * .2; c.fillStyle = 'rgba(20,6,3,.35)'; c.fillRect(v.x0, y - 3, v.w, 4);
  rr(c, v.x0 - 4, y, v.w + 8, 8, 2, lg(c, 0, y, 0, y + 8, ['#fff3da', '#e4c393', '#b98853'])); c.fillStyle = lg(c, 0, y + 8, 0, v.y1, ['#7d4527', '#55301c']); c.fillRect(v.x0, y + 8, v.w, v.y1 - y); c.fillStyle = 'rgba(20,6,3,.35)'; c.fillRect(v.x0, y + 8, v.w, 2.4);
  for (let x = v.x0 + 5; x < v.x1; x += 30) { path(c, x, y + 14, 25, Math.max(4, v.y1 - y - 19), 2); c.strokeStyle = 'rgba(255,205,140,.22)'; c.lineWidth = 1; c.stroke(); }
  return y;
}

// ---------- ingredientes (cada um vira figurinha pronta, por ponto de forno) ----------
const figs = new Map(), FS = 7, FT = 26;
function figura(item, quente, vr) {
  const key = item + quente + vr; let f = figs.get(key); if (f) return f;
  f = document.createElement('canvas'); f.width = f.height = FT * FS; const c = f.getContext('2d'); c.scale(FS, FS); c.translate(FT / 2, FT / 2); pintar(c, item, quente / 4, vr); figs.set(key, f); return f;
}
function pintar(c, item, h, vr) {
  const q = (i, a = 1) => (rnd(vr * 41 + i) - .5) * a, sombra = (rx, ry) => el(c, .6, 1.5, rx, ry, 'rgba(45,14,6,.38)');
  const brilho = (x, y, r) => el(c, x, y, r, r * .55, 'rgba(255,255,255,.5)', -.5);
  if (item === 'calabresa') { sombra(7, 6.6); el(c, 0, 0, 6.9, 6.5, tom(h, [0, '#8e241d'], [.6, '#8a2a18'], [1, '#42150d'])); el(c, -.2, -.5, 6, 5.6, rg(c, -2, -2.4, .5, 8, [tom(h, [0, '#e8705a'], [.6, '#d9582f'], [1, '#7a3018']), tom(h, [0, '#c8412f'], [.6, '#b23a1e'], [1, '#571e10'])])); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1 + rnd(i + vr) * 3.8; el(c, d * Math.cos(a), d * Math.sin(a) - .4, .75, .55, 'rgba(255,214,186,.75)', a); } if (h > .4) { c.strokeStyle = 'rgba(70,20,8,.5)'; c.lineWidth = .9; c.beginPath(); c.ellipse(0, -.4, 5.9, 5.5, 0, 0, TAU); c.stroke(); } brilho(-2.4, -3, 1.6 + h); }
  else if (item === 'tomate') { sombra(7.4, 6.8); el(c, 0, 0, 7.3, 6.7, tom(h, [0, '#c22a1f'], [1, '#6e1a10'])); el(c, -.1, -.4, 6.5, 5.9, tom(h, [0, '#f26a4c'], [.6, '#e0522f'], [1, '#93331a'])); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6 + vr); el(c, 3.6, 0, 1.9, 1.25, tom(h, [0, '#d93a26'], [1, '#7a2412'])); el(c, 3.8, -.3, .55, .38, '#ffe0a0'); el(c, 3.1, .4, .5, .35, '#ffd58c'); c.restore(); } el(c, 0, -.2, 1.2, 1.1, '#f9a37f'); brilho(-3, -3.4, 1.3); }
  else if (item === 'queijo' || item === 'parmesao') { const cor = item === 'queijo' ? ['#fff3c4', '#ffe08f', '#f3c765'] : ['#fff0bd', '#f5d27a', '#dcae52']; if (h < .2) { sombra(7, 5); for (let i = 0; i < 15; i++) { const a = q(i, 7), x = q(i + 20, 12), y = q(i + 50, 9); ln(c, x - 2.2 * Math.cos(a), y - 2.2 * Math.sin(a) + .5, x + 2.2 * Math.cos(a), y + 2.2 * Math.sin(a) + .5, 'rgba(150,96,30,.4)', 1.5); ln(c, x - 2.2 * Math.cos(a), y - 2.2 * Math.sin(a), x + 2.2 * Math.cos(a), y + 2.2 * Math.sin(a), cor[i % 3], 1.4); } } else { for (let i = 0; i < 4; i++) el(c, q(i, 8), q(i + 9, 7), 1.6 + rnd(i + vr) * 1.5, 1.1 + rnd(i + vr), tom(h, [.2, '#fff6d4'], [.6, '#f3c46b'], [1, '#6b3214']), q(i, 3)); if (h > .45) for (let i = 0; i < 3; i++) el(c, q(i + 30, 9), q(i + 33, 8), 1.1, .8, tom(h, [.4, '#e0a24c'], [.7, '#a7602a'], [1, '#42200f'])); } }
  else if (item === 'gorgonzola') { sombra(5.5, 4.6); c.beginPath(); c.moveTo(-5, 1); c.lineTo(-3, -4); c.lineTo(2, -4.6); c.lineTo(5, -1); c.lineTo(3, 4); c.lineTo(-3, 4); c.closePath(); c.lineJoin = 'round'; c.fillStyle = tom(h, [0, '#fbf6dc'], [.7, '#f0d99a'], [1, '#8d6233']); c.fill(); for (let i = 0; i < 7; i++) el(c, q(i, 7), q(i + 11, 6), .9, .55, i % 2 ? '#5d8f8a' : '#3f6f7c', i); }
  else if (item === 'manjericao') folha(c, 0, 0, 1.12, vr * 1.7);
  else if (item === 'cebola') { c.rotate(vr); for (const [r, k, w] of [[6, '#8e3f86', 1.7], [5.5, '#f3e2f2', 1.2], [3.7, '#a75a9d', 1.1], [3.4, '#faeef8', .8]]) { c.beginPath(); c.ellipse(0, r > 5 ? 0 : .4, r, r * .78, 0, .25, 5.7); c.strokeStyle = h > .8 ? mix('#7a4030', '#4a2418', h - .8) : k; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); } }
  else if (item === 'cogumelo') { c.rotate(q(1, 2)); sombra(6.6, 5.4); c.beginPath(); c.moveTo(-6.4, .6); c.bezierCurveTo(-6.6, -6.6, 6.6, -6.6, 6.4, .6); c.quadraticCurveTo(3.4, 1.8, 1.9, 1); c.lineTo(2.1, 5); c.quadraticCurveTo(0, 6.2, -2.1, 5); c.lineTo(-1.9, 1); c.quadraticCurveTo(-3.4, 1.8, -6.4, .6); c.fillStyle = tom(h, [0, '#fff4e0'], [.7, '#e6c394'], [1, '#7c5330']); c.fill(); c.strokeStyle = tom(h, [0, '#a98260'], [1, '#4b2d18']); c.lineWidth = .9; c.stroke(); c.beginPath(); c.moveTo(-4.3, .2); c.bezierCurveTo(-3.8, -2, 3.8, -2, 4.3, .2); c.strokeStyle = 'rgba(120,78,50,.75)'; c.lineWidth = .8; c.stroke(); }
  else if (item === 'azeitona') { sombra(4.6, 4.3); el(c, 0, 0, 4.5, 4.2, '#1c2320'); el(c, -.2, -.4, 4, 3.7, rg(c, -1.5, -1.7, .3, 5, ['#6b7a63', '#33403a', '#1b2421'])); el(c, 0, 0, 1.9, 1.7, tom(h, [0, '#b9402b'], [1, '#6a2415'])); brilho(-2, -2.3, .9); }
  else if (item === 'ovo') { sombra(8, 6.8); c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, d = 7 + Math.sin(a * 3 + vr) * .8; c.lineTo(d * Math.cos(a), d * .86 * Math.sin(a)); } c.closePath(); c.fillStyle = tom(h, [0, '#fffdf6'], [.7, '#fbeccb'], [1, '#a97a45']); c.fill(); el(c, .4, -.2, 3.5, 3.2, rg(c, -.7, -1.4, .3, 4.4, ['#ffd75c', '#f7a81f', '#d27c12'])); brilho(-.7, -1.6, 1); }
  else if (item === 'catupiry') { c.lineCap = 'round'; c.lineJoin = 'round'; const s = () => { c.beginPath(); c.moveTo(-6, 2.2); c.bezierCurveTo(-5, -5, -1.6, -4.6, -1.4, 0); c.bezierCurveTo(-1.2, 4.4, 2, 4.2, 2.2, 0); c.bezierCurveTo(2.4, -4, 5.6, -4, 6, .6); }; c.translate(.5, 1.2); s(); c.strokeStyle = 'rgba(70,24,8,.35)'; c.lineWidth = 4.2; c.stroke(); c.translate(-.5, -1.2); s(); c.strokeStyle = tom(h, [0, '#fff8e6'], [.65, '#fbe3ae'], [1, '#a3662f']); c.lineWidth = 3.9; c.stroke(); c.translate(-.3, -.8); s(); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1; c.stroke(); }
  else if (item === 'bacon') { c.rotate(q(2, 2.6)); for (const [dy, cor, w] of [[1.2, 'rgba(45,14,6,.38)', 6.6], [0, tom(h, [0, '#b3402f'], [.6, '#96311d'], [1, '#3c150c']), 6.2], [-1.3, tom(h, [0, '#f7c4ac'], [.6, '#eaa271'], [1, '#7d4526']), 1.5], [1.3, tom(h, [0, '#f3b39c'], [.6, '#dd9060'], [1, '#6d3a20']), 1.1]]) { c.beginPath(); c.moveTo(-6.4, dy); c.bezierCurveTo(-3, dy - 2.6, -1, dy + 2.6, 2, dy); c.bezierCurveTo(4, dy - 1.6, 5, dy, 6.4, dy); c.strokeStyle = cor; c.lineWidth = w; c.lineCap = 'butt'; c.stroke(); } }
  else if (item === 'presunto') { c.rotate(q(3, 3)); sombra(6.4, 5.6); rr(c, -6, -5, 12, 10, 1.8, tom(h, [0, '#d9727a'], [1, '#6e2c22'])); rr(c, -5.2, -4.4, 10.4, 8.6, 1.4, tom(h, [0, '#f7a6a6'], [.6, '#ee8f80'], [1, '#93493a'])); ln(c, -3.6, -1.6, 2.4, -2.4, 'rgba(255,226,220,.8)', .9); ln(c, -2, 1.8, 3.6, 1, 'rgba(255,226,220,.55)', .8); }
  else { sombra(6, 4.6); for (let i = 0; i < 3; i++) { c.save(); c.translate(q(i, 5), (i - 1) * 2.6); c.rotate(q(i + 5, 1.2)); rr(c, -5, -1.7, 10, 3.4, 1.6, tom(h, [0, '#d9a566'], [.6, '#c98a45'], [1, '#68401f'])); rr(c, -4.4, -1.5, 8.6, 1.5, .8, tom(h, [0, '#fbe0b0'], [.6, '#eebb78'], [1, '#8e5c30'])); c.restore(); } }
}
export function ingrediente(c, item, x, y, calor = 0, esc = 1, vr = 0) { const f = figura(item, calor < .15 ? 0 : clamp(Math.round(calor * 4), 1, 5), vr % 5), t = FT * esc; c.drawImage(f, x - t / 2, y - t / 2, t, t); }

// ---------- pizza ----------
function contorno(c, r, f = 1) { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i * TAU / 90, v = (typeof r === 'function' ? r(a) : r) * (1 + f * (.008 * Math.sin(a * 5) + .006 * Math.cos(a * 9 + 1))); c.lineTo(CX + v * Math.cos(a), CY + v * Math.sin(a)); } c.closePath(); }
// abertura 0..1 de cada um dos 12 setores, com transição suave entre vizinhos
export const raioMassa = abrir => a => { const k = ((a + Math.PI) / TAU * 12 - .5 + 12) % 12, i = Math.floor(k), t = k - i, s = t * t * (3 - 2 * t), media = abrir.reduce((p, n) => p + n, 0) / 12; return lerp(25 + media * 8, R, lerp(abrir[i % 12], abrir[(i + 1) % 12], s)); };
export function massa(c, abrir, farinha = 1) {
  const r = raioMassa(abrir); c.save(); c.translate(2, 4); contorno(c, a => r(a) + 1.5); c.fillStyle = 'rgba(70,44,26,.3)'; c.fill(); c.restore();
  contorno(c, r); c.fillStyle = rg(c, CX - 14, CY - 18, 8, 80, ['#fffaeb', '#f8e9c8', '#e6cb98']); c.fill(); c.strokeStyle = 'rgba(176,132,78,.5)'; c.lineWidth = .9; c.stroke();
  c.save(); contorno(c, r); c.clip(); const alt = 1 - abrir.reduce((p, n) => p + n, 0) / 12; c.fillStyle = rg(c, CX - 8, CY - 10, 2, 34, [`rgba(255,255,255,${.75 * alt})`, 'rgba(255,255,255,0)']); c.fillRect(CX - 70, CY - 70, 140, 140);
  for (let i = 0; i < 70 * farinha; i++) { const a = rnd(i) * TAU, d = R * Math.sqrt(rnd(i + 60)); el(c, CX + d * Math.cos(a), CY + d * Math.sin(a), .5 + rnd(i + 5) * 1.3, .4 + rnd(i + 5) * .8, i % 3 ? 'rgba(255,255,255,.55)' : 'rgba(196,156,100,.22)'); } c.restore();
}
function disco(c, h) { // massa aberta, com borda alta
  c.save(); c.translate(2.5, 5); contorno(c, R + 1.5); c.fillStyle = 'rgba(48,22,10,.38)'; c.fill(); c.restore();
  contorno(c, R); c.fillStyle = rg(c, CX, CY, 46, 66, [tom(h, [0, '#f6e6c2'], [.35, '#f0cd8c'], [.6, '#dd9f52'], [.85, '#a8622c'], [1.1, '#3d1d10']), tom(h, [0, '#fff6e0'], [.35, '#fbe0a6'], [.6, '#eeb768'], [.85, '#b9702f'], [1.1, '#4a2413']), tom(h, [0, '#e3c995'], [.35, '#d9a660'], [.6, '#b4702f'], [.85, '#6f3a18'], [1.1, '#1f0f09'])]); c.fill();
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rnd(i) * .2, d = R - 5 + (rnd(i + 8) - .5) * 4, s = 2 + rnd(i + 3) * 2.6; el(c, CX + d * Math.cos(a) - .6, CY + d * Math.sin(a) - .9, s, s * .7, `rgba(255,248,222,${h > .9 ? .08 : .34})`, a + 1.57); if (h > .38 && rnd(i + 70) > .42) el(c, CX + d * Math.cos(a), CY + d * Math.sin(a), s * .62, s * .42, `rgba(84,36,12,${clamp((h - .34) * 1.7, 0, .85)})`, a + 1.57); }
}
export function molhoCompleto(c, h = 0) {
  contorno(c, 54.5); c.fillStyle = rg(c, CX - 12, CY - 14, 6, 64, [tom(h, [0, '#e9523a'], [.6, '#d2411f'], [1, '#5c1a0c']), tom(h, [0, '#cf3527'], [.6, '#ad2c14'], [1, '#3d120a'])]); c.fill(); c.strokeStyle = 'rgba(120,20,10,.35)'; c.lineWidth = 1.4; c.stroke();
  c.save(); contorno(c, 54); c.clip(); for (let i = 0; i < 46; i++) { const a = rnd(i * 7) * TAU, d = 52 * Math.sqrt(rnd(i * 7 + 1)); el(c, CX + d * Math.cos(a), CY + d * Math.sin(a), 1 + rnd(i) * 2.4, .7 + rnd(i) * 1.2, i % 2 ? 'rgba(255,150,104,.28)' : 'rgba(112,14,8,.22)', i); if (i % 4 === 0) el(c, CX + d * Math.sin(a), CY + d * Math.cos(a), .9, .45, 'rgba(52,92,40,.75)', i); } c.strokeStyle = 'rgba(255,170,130,.16)'; c.lineWidth = 2; for (let k = 1; k < 5; k++) { c.beginPath(); c.arc(CX, CY, k * 11, k, k + 4.4); c.stroke(); } c.restore();
}
const PQ = 5; let pz = null, pzKey = '';
function pizzaPronta(postos, h, gotas) { // imagem da pizza inteira; refaz só quando muda
  const b = Math.round(h * 25) / 25, key = postos.length + ':' + b + ':' + (postos.at(-1)?.x || 0) + ':' + (postos[0]?.x || 0) + (postos.at(-1)?.item || ''); if (pz && pzKey === key) return pz;
  if (!pz) { pz = document.createElement('canvas'); pz.width = pz.height = 150 * PQ; } pzKey = key; const c = pz.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, pz.width, pz.height); c.setTransform(PQ, 0, 0, PQ, (75 - CX) * PQ, (75 - CY) * PQ);
  disco(c, b); molhoCompleto(c, b);
  const derretem = postos.filter(p => ['queijo', 'parmesao', 'gorgonzola', 'catupiry'].includes(p.item));
  if (b > .15 && derretem.length) { c.save(); contorno(c, 56); c.clip(); const k = clamp((b - .15) / .35, 0, 1);
    for (const passo of [0, 1]) derretem.forEach((p, i) => { const r = (p.item === 'queijo' ? 9 + 7.5 * k : 7 + 4 * k) - passo * 1.6; c.beginPath(); for (let j = 0; j <= 20; j++) { const a = j / 20 * TAU, d = r * (1 + .16 * Math.sin(a * 3 + i) + .1 * Math.cos(a * 5 + i * 2)); c.lineTo(p.x + d * Math.cos(a), p.y + d * Math.sin(a)); } c.closePath(); c.fillStyle = passo ? tom(b, [.15, '#fff0ba'], [.45, '#ffdd86'], [.65, '#f7c45f'], [.85, '#bf7a30'], [1.1, '#3f2010']) : tom(b, [.15, '#f1cf86'], [.6, '#dd9a3c'], [1, '#5a2c12']); c.fill(); });
    c.restore(); }
  const ordem = ['queijo', 'parmesao', 'presunto', 'frango', 'calabresa', 'tomate', 'bacon', 'cogumelo', 'cebola', 'gorgonzola', 'catupiry', 'ovo', 'azeitona', 'manjericao'];
  postos.map((p, i) => [p, i]).sort((a, z) => ordem.indexOf(a[0].item) - ordem.indexOf(z[0].item) || a[1] - z[1]).forEach(([p, i]) => ingrediente(c, p.item, p.x, p.y, b, 1, i));
  if (b > .3 && b < .95) { c.save(); contorno(c, 54); c.clip(); for (let i = 0; i < 22; i++) { const a = rnd(i * 5) * TAU, d = 50 * Math.sqrt(rnd(i * 5 + 2)); el(c, CX + d * Math.cos(a), CY + d * Math.sin(a), 1.3 + rnd(i), .6, 'rgba(255,255,235,.5)', -.6); } c.restore(); }
  return pz;
}
export function pizza(c, postos, h, { fatias = 0, cortes = null, abre = 0, sombra = true } = {}) {
  const p = pizzaPronta(postos, h), o = [CX - 75, CY - 75, 150, 150];
  if (!fatias || !abre) c.drawImage(p, ...o);
  else for (let i = 0; i < fatias; i++) { const a = i * TAU / fatias - Math.PI, m = a + Math.PI / fatias; c.save(); c.translate(Math.cos(m) * abre, Math.sin(m) * abre); c.beginPath(); c.moveTo(CX, CY); c.arc(CX, CY, 76, a, a + TAU / fatias); c.closePath(); c.clip(); c.drawImage(p, ...o); c.restore(); }
  if (cortes && !abre) for (const i of cortes) { const a = i * TAU / fatias - Math.PI, x = CX + 64 * Math.cos(a), y = CY + 64 * Math.sin(a); ln(c, CX, CY, x, y, 'rgba(58,20,8,.85)', 2.2); ln(c, CX + .7, CY + .7, x + .7, y + .7, 'rgba(255,232,176,.6)', .6); }
}
// pizza deitada, vista de frente (forno, balcão)
export function pizzaDeitada(c, postos, h, x, y, esc, achata = .42) { c.save(); c.translate(x, y); c.scale(esc, esc * achata); c.translate(-CX, -CY); c.save(); c.translate(0, 9); contorno(c, R); c.fillStyle = tom(h, [0, '#c9a56b'], [.6, '#8a4f20'], [1, '#1c0d07']); c.fill(); c.restore(); c.drawImage(pizzaPronta(postos, h), CX - 75, CY - 75, 150, 150); c.restore(); }
export const postosDemo = itens => itens.flatMap((item, k) => Array.from({ length: item === 'queijo' ? 12 : 7 }, (_, i) => { const n = item === 'queijo' ? 12 : 7, a = (i + .5 + k * .37) * TAU / n, r = item === 'queijo' ? 14 + (i % 3) * 14 : 18 + ((i + k) % 3) * 12; return { item, x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) }; }));

// ---------- fogo, ferramentas e caixa ----------
export function fogo(c, t, forca = 1, leve = false) {
  c.save(); c.beginPath(); c.arc(CX, CY - 4, 51, Math.PI, TAU); c.lineTo(CX + 51, CY + 50); c.lineTo(CX - 51, CY + 50); c.closePath(); c.clip();
  c.fillStyle = rg(c, CX, CY + 18, 4, 64, [`rgba(255,170,70,${.42 + .1 * Math.sin(t / 130)})`, 'rgba(255,110,30,0)']); c.fillRect(CX - 60, CY - 60, 120, 120);
  for (const s of [-1, 1]) { for (const [dx, a] of [[0, .25], [5, -.3]]) { c.save(); c.translate(CX + s * (41 - dx), CY + 30); c.rotate(s * a); rr(c, -11, -3, 22, 6, 2.6, '#4c2614'); rr(c, -10, -2.4, 20, 1.6, .8, '#8a4b25'); c.restore(); } }
  const n = leve ? 4 : 7; for (const [k, cor] of [[1, '#e2451b'], [.72, '#ff8a26'], [.42, '#ffd45c']]) for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = CX + s * (30 + i * (22 / n)), b = CY + 31, hh = (17 + 13 * Math.sin(i * 2.1 + s) + 7 * Math.sin(t / 95 + i * 1.9 + s)) * k * forca * (1.25 - Math.abs(i - n * .6) / n * .6), w = 5.4 * k, j = Math.sin(t / 120 + i * 2) * 2.4; if (hh < 2) continue; c.beginPath(); c.moveTo(x - w, b); c.bezierCurveTo(x - w * 1.3, b - hh * .45, x - w * .2 + j, b - hh * .6, x + j, b - hh); c.bezierCurveTo(x + w * .6 + j, b - hh * .55, x + w * 1.3, b - hh * .4, x + w, b); c.closePath(); c.fillStyle = cor; c.globalAlpha = .9; c.fill(); }
  c.globalAlpha = 1; c.restore();
}
export function pa(c, y) { rr(c, CX - 5, y + 14, 10, 130, 3, lg(c, CX - 5, 0, CX + 5, 0, ['#b27a48', '#e0ad75', '#9a6436'])); c.beginPath(); c.ellipse(CX, y, 45, 18, 0, 0, TAU); c.fillStyle = '#7b4a27'; c.fill(); c.beginPath(); c.ellipse(CX, y - 1.6, 45, 18, 0, 0, TAU); c.fillStyle = lg(c, CX - 45, 0, CX + 45, 0, ['#d9a26a', '#f0c996', '#c98f58']); c.fill(); }
export function ferramenta(c, qual, x, y, giro = 0, ang = 0) {
  c.save(); c.translate(x, y);
  if (qual === 'rolo') { c.rotate(ang); rr(c, -40, 1, 82, 14, 7, 'rgba(40,16,6,.28)'); for (const s of [-1, 1]) { rr(c, s * 34 - 8, -3, 16, 6, 3, lg(c, 0, -3, 0, 3, ['#e6584a', '#b52a22', '#7e1714'])); } rr(c, -27, -8.5, 54, 17, 6, lg(c, 0, -8.5, 0, 8.5, ['#f9dcae', '#e2b077', '#b97c43', '#8f5a2c'])); for (let i = 0; i < 4; i++) { const yy = ((i * 4.6 + giro) % 17 + 17) % 17 - 8; ln(c, -22 + i * 3, yy, 20 - i * 2, yy, 'rgba(120,70,30,.28)', .7); } rr(c, -23, -6.4, 46, 2, 1, 'rgba(255,255,255,.4)'); }
  if (qual === 'concha') { c.rotate(.55); rr(c, -2.4, -52, 4.8, 48, 2.4, lg(c, -2.4, 0, 2.4, 0, ['#f1f3f4', '#aeb6ba', '#7f888d'])); el(c, 1.5, 3, 12, 10.5, 'rgba(40,10,4,.3)'); el(c, 0, 0, 11.5, 10, rg(c, -4, -4, 1, 14, ['#ffffff', '#b9c1c5', '#767f85'])); el(c, 0, .4, 9.2, 7.8, rg(c, -3, -3, 1, 11, ['#f6694b', '#cf3325', '#a31f16'])); el(c, -3, -2.6, 2.6, 1.1, 'rgba(255,255,255,.5)', -.5); }
  if (qual === 'cortador') { c.rotate(ang + Math.PI / 2); rr(c, -3.6, 10, 7.2, 28, 3.4, lg(c, -3.6, 0, 3.6, 0, ['#d8463a', '#a92a22', '#6f1512'])); rr(c, -2.2, 2, 4.4, 10, 1, '#596166'); el(c, 0, 0, 12, 12, rg(c, -4, -4, 1, 15, ['#ffffff', '#cfd7db', '#8b959a'])); c.strokeStyle = 'rgba(70,82,88,.7)'; c.lineWidth = .7; c.beginPath(); c.arc(0, 0, 11.4, 0, TAU); c.stroke(); for (let i = 0; i < 3; i++) { const a = giro + i * TAU / 3; ln(c, 4 * Math.cos(a), 4 * Math.sin(a), 8.5 * Math.cos(a), 8.5 * Math.sin(a), 'rgba(90,102,108,.45)', 1); } el(c, 0, 0, 3, 3, '#4b5358'); }
  if (qual === 'dedo') { el(c, 0, 0, 9 + giro * 5, 9 + giro * 5, `rgba(255,255,255,${.35 * (1 - giro)})`); c.rotate(-.35); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(30,14,8,.85)'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-3, 1); c.arc(0, 0, 3.2, Math.PI, 0); c.lineTo(3.2, 10); c.quadraticCurveTo(12, 10, 12.4, 15); c.lineTo(11.4, 24); c.lineTo(-1.6, 24); c.quadraticCurveTo(-9, 17, -8.4, 13.4); c.quadraticCurveTo(-6, 11.6, -3.2, 14.6); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
}
export function caixa(c, postos, h, fatias, p, logo) {
  const L = 72, y = CY - L + 2; rr(c, CX - L + 3, y + 6, L * 2, L * 2, 5, 'rgba(22,9,4,.45)'); rr(c, CX - L, y, L * 2, L * 2, 4, '#a8753f'); rr(c, CX - L + 3, y + 3, L * 2 - 6, L * 2 - 6, 3, lg(c, 0, y, 0, y + L * 2, ['#c59059', '#e6bd88', '#dcae74'])); for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(120,74,32,.07)'; c.fillRect(CX - L + 4 + i * 6, y + 4, 2, L * 2 - 8); }
  c.save(); c.translate(CX, CY); c.scale(.97, .97); c.translate(-CX, -CY); pizza(c, postos, h, { fatias, abre: 1.4 }); c.restore();
  // tampa: gira de aberta (para cima) até fechada
  const a = Math.cos((1 - p) * Math.PI), alt = L * 2 * Math.abs(a);
  if (a < 0) { rr(c, CX - L, y - alt * .42, L * 2, alt * .42 + 2, 3, lg(c, 0, y - alt * .42, 0, y, ['#e9c592', '#c08b52'])); return; }
  rr(c, CX - L, y, L * 2, Math.max(3, alt), 4, lg(c, 0, y, 0, y + alt, ['#f3dcb6', '#e2bd88'])); c.save(); path(c, CX - L, y, L * 2, Math.max(3, alt), 4); c.clip(); c.translate(0, y); c.scale(1, Math.max(.02, a)); c.translate(0, -y);
  rr(c, CX - L + 7, y + 7, L * 2 - 14, L * 2 - 14, 4, '#fff6e4'); c.strokeStyle = '#c8352b'; c.lineWidth = 2; path(c, CX - L + 10, y + 10, L * 2 - 20, L * 2 - 20, 3); c.stroke(); for (const [k, cor] of [[0, '#e8622c'], [1, '#ffc94d'], [2, '#e8622c']]) { c.fillStyle = cor; c.fillRect(CX - 24 + k * 16, y + 110, 16, 4); }
  if (logo?.complete && logo.naturalWidth) { const w = 92, hh = w * logo.naturalHeight / logo.naturalWidth; c.drawImage(logo, CX - w / 2, y + 62 - hh / 2, w, hh); } else texto(c, 'PIXEL', CX, y + 62, 26, '#c8352b'); texto(c, 'PIZZA QUENTINHA', CX, y + 124, 7.5, '#7a3f22'); c.restore();
}

// ---------- partículas e balões ----------
export function particulas() {
  const l = []; return { l,
    solta(x, y, n, cor, { vel = 40, g = 60, vida = .6, tam = 1.6, sobe = 0 } = {}) { for (let i = 0; i < n && l.length < 160; i++) { const a = Math.random() * TAU, v = vel * (.3 + Math.random() * .7); l.push({ x, y, vx: v * Math.cos(a), vy: v * Math.sin(a) - sobe, g, t: vida * (.6 + Math.random() * .4), v0: vida, tam: tam * (.6 + Math.random() * .8), cor: Array.isArray(cor) ? cor[i % cor.length] : cor }); } },
    anda(dt) { for (const p of l) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.t -= dt; } for (let i = l.length - 1; i >= 0; i--) if (l[i].t <= 0) l.splice(i, 1); },
    pinta(c) { for (const p of l) { c.globalAlpha = clamp(p.t / p.v0 * 1.5, 0, 1); el(c, p.x, p.y, p.tam, p.tam, p.cor); } c.globalAlpha = 1; } };
}
export function carimbo(c, v, txt, k, cor = '#ffe08a') { const s = k < .18 ? lerp(1.7, 1, k / .18) : 1; c.save(); c.globalAlpha = clamp(k / .1, 0, 1); c.translate(CX, CY); c.scale(s, s); c.rotate(-.05); const t = Math.min(19, v.w / (txt.length * .74)); texto(c, txt, 0, 0, t, cor, { peso: 900, borda: '#3a140a' }); c.restore(); }
export function balao(c, x, y, w, h, px, py) { c.save(); c.shadowColor = 'rgba(20,6,2,.4)'; c.shadowBlur = 8; c.shadowOffsetY = 3; c.beginPath(); c.moveTo(px - 5, y + h - 2); c.lineTo(px, py); c.lineTo(px + 8, y + h - 2); c.closePath(); c.fillStyle = '#fffaf0'; c.fill(); rr(c, x, y, w, h, 9, '#fffaf0'); c.restore(); rr(c, x, y, w, h, 9, '#fffaf0'); }
export function coracao(c, x, y, s, cor = '#e8384f') { c.beginPath(); c.moveTo(x, y + s * .9); c.bezierCurveTo(x - s * 1.5, y - s * .2, x - s * .7, y - s * 1.2, x, y - s * .35); c.bezierCurveTo(x + s * .7, y - s * 1.2, x + s * 1.5, y - s * .2, x, y + s * .9); c.fillStyle = cor; c.fill(); }

// ---------- entrega de moto (treino e rota rápida) ----------
export const FAIXAS = [CX - 33, CX, CX + 33];
export function rua(c, v, dist, t) {
  const y0 = v.y0, y1 = v.y1; c.fillStyle = '#e9cf98'; c.fillRect(v.x0, y0, v.w, v.h);
  c.fillStyle = lg(c, v.x1 - 24, 0, v.x1, 0, ['#f3e3bb', '#57c3cf', '#1f8fb0']); c.fillRect(v.x1 - 22, y0, 22, v.h); for (let i = 0; i < 9; i++) { const y = y0 + ((i * 41 + dist * 1) % (v.h + 40)) - 20; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(v.x1 - 18 + Math.sin(t / 500 + i) * 2, y, 3, 11, 0, 1.6, 4.7); c.stroke(); }
  c.fillStyle = '#cbbca6'; c.fillRect(CX - 62, y0, 124, v.h); c.fillStyle = '#43474f'; c.fillRect(CX - 52, y0, 104, v.h); c.fillStyle = '#f2e6c8'; c.fillRect(CX - 50, y0, 1.4, v.h); c.fillRect(CX + 48.6, y0, 1.4, v.h);
  for (let y = y0 - 30 + (dist % 30); y < y1; y += 30) for (const x of [CX - 16.5, CX + 16.5]) rr(c, x - 1, y, 2, 15, 1, '#ffe29a');
  for (let i = -1; i < v.h / 62 + 1; i++) { const y = y0 + i * 62 + (dist % 62), n = Math.floor(dist / 62) - i; for (const s of [-1, 1]) { const x = s < 0 ? Math.max(v.x0 + 9, CX - 74) : Math.min(v.x1 - 30, CX + 74); if (s < 0 && n % 2) { rr(c, x - 16, y - 12, 26, 26, 2, ['#e8836b', '#79b9c9', '#f0c767'][((n % 3) + 3) % 3]); rr(c, x - 16, y - 12, 26, 6, 2, '#a4472f'); rr(c, x - 10, y - 1, 6, 7, 1, '#34506b'); rr(c, x, y - 1, 6, 7, 1, '#34506b'); continue; } el(c, x + 3, y + 5, 12, 8, 'rgba(60,40,10,.28)'); for (let k = 0; k < 7; k++) { const a = k * TAU / 7 + n; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8 * Math.cos(a) - 3 * Math.sin(a), y + 8 * Math.sin(a) + 3 * Math.cos(a), x + 14 * Math.cos(a), y + 14 * Math.sin(a)); c.quadraticCurveTo(x + 7 * Math.cos(a) + 3 * Math.sin(a), y + 7 * Math.sin(a) - 3 * Math.cos(a), x, y); c.fillStyle = k % 2 ? '#2f8a46' : '#43a858'; c.fill(); } el(c, x, y, 2.4, 2.4, '#7b5230'); } }
}
export function carro(c, x, y, cor) { c.save(); c.translate(x, y); rr(c, -11, -18, 24, 42, 7, 'rgba(15,12,18,.35)'); for (const [a, b] of [[-13, -12], [10, -12], [-13, 9], [10, 9]]) rr(c, a, b, 3.4, 9, 1.4, '#17181c'); rr(c, -11.5, -20, 23, 40, 7, lg(c, -11, 0, 11, 0, [mix(cor, '#000000', .25), cor, mix(cor, '#ffffff', .25), mix(cor, '#000000', .2)])); rr(c, -9, -9, 18, 22, 4, mix(cor, '#000000', .18)); rr(c, -8.5, 7, 17, 6.5, 2.4, '#bfe3ee'); rr(c, -8, -10, 16, 4.6, 2, '#86b4c4'); rr(c, -7.6, -4, 15.2, 10, 2.4, mix(cor, '#ffffff', .22)); rr(c, -10, 17, 5, 2.4, 1, '#fff0b8'); rr(c, 5, 17, 5, 2.4, 1, '#fff0b8'); rr(c, -10, -19.6, 5, 2, 1, '#ff5a4a'); rr(c, 5, -19.6, 5, 2, 1, '#ff5a4a'); c.restore(); }
export function moto(c, x, y, inclina, t, logo) { c.save(); c.translate(x, y); c.rotate(inclina); el(c, 2, 4, 9, 22, 'rgba(15,12,18,.35)'); rr(c, -2.4, -24, 4.8, 12, 2.2, '#17181c'); rr(c, -2.6, 12, 5.2, 11, 2.2, '#17181c'); rr(c, -9, -14, 18, 2.4, 1.2, '#b9c0c6'); rr(c, -4.4, -16, 8.8, 30, 4, lg(c, -4, 0, 4, 0, ['#9c1d1b', '#ea4a3c', '#9c1d1b'])); el(c, 0, -17, 2.8, 2, '#fff3b4'); rr(c, -7.6, -8, 15.2, 12, 5, '#1d1e24'); rr(c, -9.6, -13, 3.4, 9, 1.7, '#1d1e24'); rr(c, 6.2, -13, 3.4, 9, 1.7, '#1d1e24'); el(c, 0, -4, 5.8, 5.8, rg(c, -2, -6, .5, 8, ['#ff8a76', '#d63a2f', '#8c1815'])); rr(c, -4, -9, 8, 2.8, 1.4, '#20303e'); rr(c, -9, 4, 18, 17, 2.5, '#141316'); rr(c, -8, 5, 16, 15, 2, '#26222a'); c.strokeStyle = '#d8a94e'; c.lineWidth = .8; path(c, -7.4, 5.6, 14.8, 13.8, 1.6); c.stroke(); if (logo?.complete && logo.naturalWidth) c.drawImage(logo, -6, 8, 12, 12 * logo.naturalHeight / logo.naturalWidth); c.restore(); }
