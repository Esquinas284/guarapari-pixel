// GOTHAMPARI HD — a noite em que Guarapari virou outra cidade.
// Desenho vetorial suave (sem pixel), luz, chuva, parallax e efeitos; roda em qualquer celular (canvas 2D, sem filtros pesados).
// 5 fases: enigmas, briga com finta e fúria, telhados, cofre e chefão em 3 fases.
// O progresso fica salvo por fase (gp_gotham: fase, tempo, inicio, fim). O servidor registra quem zera primeiro: é ele quem diz quem foi o 1º.
import { gameNow } from './estabilidade55.js';
import { overlay, vib } from './minigames.js';
import { codigoVitoria } from './gotham-codigo.js';
import { desenharBonecoHD } from './boneco.js';

export const GOTHAM = { abre: Date.parse('2026-12-03T19:00:00-03:00'), nome: 'GOTHAMPARI' };
const LS = 'gp_gotham';
export function estadoGotham() { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch { return {}; } }
const salvar = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch {} };
export const gothamAberto = () => Date.now() >= GOTHAM.abre || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /gotham=teste/.test(location.search);

// ================= utilidades =================
const W = 300, H = 190, K = 1; // coordenadas lógicas 300x190, camadas em resolução lógica
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const embaralha = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dentro = (p, r) => p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const semente = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const FONTE = 'Montserrat, "Segoe UI", Roboto, system-ui, sans-serif';
function texto(c, s, x, y, { tam = 10, cor = '#FFFFFF', peso = 800, al = 'center', borda = 'rgba(4,7,18,.9)', lw = null, base = 'middle', alpha = 1 } = {}) {
  c.save(); c.globalAlpha *= alpha; c.font = `${peso} ${tam}px ${FONTE}`; c.textAlign = al; c.textBaseline = base; c.lineJoin = 'round';
  if (borda) { c.lineWidth = lw ?? Math.max(1.4, tam / 4.2); c.strokeStyle = borda; c.strokeText(s, x, y); }
  c.fillStyle = cor; c.fillText(s, x, y); c.restore();
}
function quebra(c, s, max, tam, peso = 700) {
  c.save(); c.font = `${peso} ${tam}px ${FONTE}`; const out = []; let l = '';
  for (const w of String(s).split(' ')) { const tt = l ? l + ' ' + w : w; if (c.measureText(tt).width > max && l) { out.push(l); l = w; } else l = tt; }
  if (l) out.push(l); c.restore(); return out;
}
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function brilho(c, x, y, r, cor, a = 1) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
function vidro(c, x, y, w, h, r = 8, { borda = 'rgba(100,233,211,.55)', fundo = 'rgba(8,14,34,.78)' } = {}) {
  rr(c, x, y, w, h, r); c.fillStyle = fundo; c.fill();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.45, 'rgba(255,255,255,.02)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fill(); c.lineWidth = 1; c.strokeStyle = borda; c.stroke();
}
function coracao(c, x, y, s, cheio) {
  c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 3); c.bezierCurveTo(-6, -1, -4, -6, 0, -3); c.bezierCurveTo(4, -6, 6, -1, 0, 3); c.closePath();
  if (cheio) { const g = c.createLinearGradient(0, -6, 0, 3); g.addColorStop(0, '#FF6B7A'); g.addColorStop(1, '#D62839'); c.fillStyle = g; c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-2, -2.6, 1.2, .8, -.5, 0, 7); c.fill(); }
  else { c.lineWidth = .9; c.strokeStyle = 'rgba(200,210,230,.6)'; c.stroke(); }
  c.restore();
}
// emblema do Morcego das Ondas: morcego estilizado com uma onda embaixo
function emblema(c, x, y, r, cor = '#64E9D3') {
  c.save(); c.translate(x, y); c.scale(r / 10, r / 10); c.fillStyle = cor; c.beginPath();
  c.moveTo(0, -2.5); c.lineTo(-1.6, -5.5); c.lineTo(-2.4, -2.2); c.quadraticCurveTo(-6, -4.8, -10, -2.2); c.quadraticCurveTo(-7.4, -1.4, -7.6, 1.6);
  c.quadraticCurveTo(-5, -.2, -3.4, 1.8); c.quadraticCurveTo(-1.6, .8, 0, 3.4); c.quadraticCurveTo(1.6, .8, 3.4, 1.8); c.quadraticCurveTo(5, -.2, 7.6, 1.6);
  c.quadraticCurveTo(7.4, -1.4, 10, -2.2); c.quadraticCurveTo(6, -4.8, 2.4, -2.2); c.lineTo(1.6, -5.5); c.closePath(); c.fill();
  c.strokeStyle = '#FFD166'; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 16; i++) { const xx = -7 + i * 14 / 16; c.lineTo(xx, 6 + Math.sin(i / 16 * Math.PI * 2) * 1.2); } c.stroke();
  c.restore();
}

// ================= cenário (com cache) =================
const cache = {};
function tela(w = W, h = H) { const cv = document.createElement('canvas'); cv.width = Math.round(w * K); cv.height = Math.round(h * K); const c = cv.getContext('2d'); c.scale(K, K); return [cv, c]; }
function ceuCache() {
  if (cache.ceu) return cache.ceu; const [cv, c] = tela(), r = semente(7);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#03050D'); g.addColorStop(.45, '#0B1433'); g.addColorStop(.78, '#24194A'); g.addColorStop(1, '#3F2655');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(220,230,255,${.25 + r() * .6})`; c.beginPath(); c.arc(r() * W, r() * H * .6, r() * .7 + .15, 0, 7); c.fill(); }
  // lua
  const mx = 240, my = 34; const halo = c.createRadialGradient(mx, my, 6, mx, my, 48); halo.addColorStop(0, 'rgba(255,244,214,.45)'); halo.addColorStop(1, 'rgba(255,244,214,0)'); c.fillStyle = halo; c.fillRect(mx - 50, my - 50, 100, 100);
  const lg = c.createRadialGradient(mx - 4, my - 4, 2, mx, my, 13); lg.addColorStop(0, '#FFFBEA'); lg.addColorStop(1, '#E9DDB4'); c.fillStyle = lg; c.beginPath(); c.arc(mx, my, 13, 0, 7); c.fill();
  c.fillStyle = 'rgba(170,155,120,.35)'; for (const [a, b, rr2] of [[-4, -3, 2.6], [4, 3, 2], [3, -5, 1.4], [-3, 6, 1.6]]) { c.beginPath(); c.arc(mx + a, my + b, rr2, 0, 7); c.fill(); }
  return (cache.ceu = cv);
}
function prediosCache(nome, { hMin, hMax, cor, cor2, jan = .28, tamJ = 2, base = H, seed = 3, placas = false }) {
  if (cache[nome]) return cache[nome]; const LW = 600, [cv, c] = tela(LW, H), r = semente(seed);
  let x = -4; const neons = [];
  while (x < LW) {
    const w = 16 + r() * 30, h = hMin + r() * (hMax - hMin), y = base - h;
    const g = c.createLinearGradient(0, y, 0, base); g.addColorStop(0, cor); g.addColorStop(1, cor2); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x, y, w, 1.2);
    if (r() < .35) { c.fillStyle = cor; c.fillRect(x + w * .3, y - 6, w * .3, 6); } // caixa d'água
    if (r() < .4) { c.strokeStyle = cor; c.lineWidth = .8; c.beginPath(); c.moveTo(x + w * .7, y); c.lineTo(x + w * .7, y - 12); c.moveTo(x + w * .6, y - 9); c.lineTo(x + w * .8, y - 9); c.stroke(); }
    for (let yy = y + 5; yy < base - 4; yy += tamJ * 2.6) for (let xx = x + 3; xx < x + w - 3; xx += tamJ * 2.2) {
      if (r() < jan) { const cc = ['#FFD58A', '#FFC266', '#FFE6A8', '#9BE7FF'][Math.floor(r() * 4)]; c.fillStyle = cc; c.globalAlpha = .55 + r() * .45; c.fillRect(xx, yy, tamJ, tamJ * 1.3); c.globalAlpha = 1; }
      else { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(xx, yy, tamJ, tamJ * 1.3); }
    }
    if (placas && r() < .22 && w > 22) neons.push({ x: x + w / 2, y: y + 14 });
    x += w + 1 + r() * 4;
  }
  if (placas) neons.slice(0, 4).forEach((n, i) => { const [t, cc] = [['RADIUM', '#64E9D3'], ['BAR', '#FF4D6D'], ['HOTEL', '#FFD166'], ['MORRO', '#B983FF']][i % 4];
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, 22); g.addColorStop(0, cc + '66'); g.addColorStop(1, cc + '00'); c.fillStyle = g; c.fillRect(n.x - 22, n.y - 22, 44, 44); c.restore();
    c.font = `800 6px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = cc; c.fillText(t, n.x, n.y); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText(t, n.x, n.y - .2); });
  return (cache[nome] = cv);
}
function camada(c, cv, off, y = 0) { const x = -(((off % 600) + 600) % 600); c.drawImage(cv, x, y, 600, H); c.drawImage(cv, x + 600, y, 600, H); }
function vinheta(c) {
  if (!cache.vin) { const [cv, v] = tela(); const g = v.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,8,.55)'); v.fillStyle = g; v.fillRect(0, 0, W, H); cache.vin = cv; }
  c.drawImage(cache.vin, 0, 0, W, H);
}
const gotas = Array.from({ length: 70 }, () => ({ x: Math.random() * 340, y: Math.random() * H, v: 260 + Math.random() * 140, l: 5 + Math.random() * 6 }));
let raioT = 6, raioFlash = 0, raioPts = null;
function noite(c, t, dt, { off = 0, chuva = true, farol = true, nuvens = true } = {}) {
  c.drawImage(ceuCache(), 0, 0, W, H);
  // relâmpago de vez em quando
  raioT -= dt; if (raioT <= 0 && chuva) { raioT = rnd(5, 11); raioFlash = 1; let x = rnd(40, 260), y = 0; raioPts = [[x, y]]; while (y < 90) { x += rnd(-10, 10); y += rnd(8, 16); raioPts.push([x, y]); } }
  if (raioFlash > 0) { raioFlash = Math.max(0, raioFlash - dt * 3.2); if (raioPts && raioFlash > .5) { c.save(); c.strokeStyle = 'rgba(220,235,255,.9)'; c.lineWidth = 1.2; c.beginPath(); raioPts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); } }
  // feixe do sinal do Morcego das Ondas
  if (farol) { const a = Math.sin(t * .35) * .35 - .15, bx = 70, by = H, tx = bx + Math.sin(a) * 200, ty = by - Math.cos(a) * 200;
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(bx, by, tx, ty); g.addColorStop(0, 'rgba(255,240,190,.20)'); g.addColorStop(1, 'rgba(255,240,190,0.02)');
    c.fillStyle = g; c.beginPath(); c.moveTo(bx - 3, by); c.lineTo(tx - 22, ty); c.lineTo(tx + 22, ty); c.lineTo(bx + 3, by); c.fill(); c.restore();
    const ex = lerp(bx, tx, .78), ey = lerp(by, ty, .78); brilho(c, ex, ey, 26, 'rgba(255,240,190,.35)'); c.save(); c.globalAlpha = .55; emblema(c, ex, ey, 11, '#0B1226'); c.restore(); }
  if (nuvens) for (let i = 0; i < 4; i++) { const x = ((i * 97 + t * (3 + i)) % 380) - 40, y = 20 + i * 13; c.save(); c.globalAlpha = .22; c.fillStyle = '#8D8BB8'; c.beginPath(); c.ellipse(x, y, 34, 6, 0, 0, 7); c.ellipse(x + 18, y - 4, 20, 6, 0, 0, 7); c.fill(); c.restore(); }
  camada(c, prediosCache('longe', { hMin: 40, hMax: 92, cor: '#141A3A', cor2: '#0C1028', jan: .18, tamJ: 1.4, seed: 11 }), off * .25, 0);
  camada(c, prediosCache('perto', { hMin: 30, hMax: 70, cor: '#0B0F22', cor2: '#06080F', jan: .3, tamJ: 2.2, seed: 5, placas: true }), off * .55, 8);
  // névoa
  const ng = c.createLinearGradient(0, H * .55, 0, H); ng.addColorStop(0, 'rgba(90,70,140,0)'); ng.addColorStop(1, 'rgba(90,70,140,.18)'); c.fillStyle = ng; c.fillRect(0, H * .55, W, H * .45);
  if (raioFlash > 0) { c.fillStyle = `rgba(200,215,255,${raioFlash * .35})`; c.fillRect(0, 0, W, H); }
}
function chuva(c, dt, limite = gotas.length) {
  c.save(); c.strokeStyle = 'rgba(170,190,235,.32)'; c.lineWidth = .6; c.beginPath();
  for (let i = 0; i < limite; i++) { const g = gotas[i]; g.y += g.v * dt; g.x -= g.v * .18 * dt; if (g.y > H) { g.y = -10; g.x = Math.random() * 340; } c.moveTo(g.x, g.y); c.lineTo(g.x + g.l * .18, g.y - g.l); }
  c.stroke(); c.restore();
}

// ================= personagens (vetor) =================
const ESCURO = '#0A0E22';
// herói: pé em (x,y); s = escala (1 ≈ 42 de altura). o: { lado, pose:'parado'|'corre'|'pulo'|'soco', t, dano, furia }
export function heroiHD(c, x, y, s, o = {}) {
  const { lado = 1, pose = 'parado', t = 0, dano = false, furia = false } = o;
  if (dano && Math.floor(t * 18) % 2) return;
  c.save(); c.translate(x, y); c.scale(s * lado, s);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 0, 10, 2.2, 0, 0, 7); c.fill();
  const corre = pose === 'corre', pulo = pose === 'pulo', soco = pose === 'soco';
  const fase = t * 14, sw = corre ? Math.sin(fase) : 0, vento = Math.sin(t * 6) * 2 + (corre ? 4 : 0) + (pulo ? 5 : 0);
  // capa
  const cg = c.createLinearGradient(-14, -32, 2, 0); cg.addColorStop(0, '#222A5A'); cg.addColorStop(1, '#0A0E26');
  c.fillStyle = cg; c.beginPath(); c.moveTo(-5, -31); c.quadraticCurveTo(-12 - vento, -18, -15 - vento * 1.4, -2 + Math.sin(t * 9) * 1.2);
  c.lineTo(-10 - vento, -4); c.lineTo(-7 - vento * .6, -1); c.lineTo(-3, -4); c.lineTo(4, -30); c.closePath(); c.fill();
  c.strokeStyle = furia ? '#FFD166' : 'rgba(100,233,211,.55)'; c.lineWidth = .7; c.stroke();
  // pernas
  const perna = (px, ang, cor) => { c.save(); c.translate(px, -14); c.rotate(ang); c.fillStyle = cor; rr(c, -2, 0, 4, 11, 1.8); c.fill(); c.fillStyle = ESCURO; rr(c, -2.4, 9.5, 5.4, 4, 1.5); c.fill(); c.fillStyle = '#2EC4B6'; c.fillRect(-2.4, 12.8, 5.4, .7); c.restore(); };
  if (pulo) { perna(-2, -.5, '#1C2248'); perna(2, .7, '#262E60'); }
  else { perna(-2, sw * .6, '#1C2248'); perna(2, -sw * .6, '#262E60'); }
  // tronco
  const tg = c.createLinearGradient(0, -31, 0, -14); tg.addColorStop(0, '#46509A'); tg.addColorStop(1, '#262E62');
  c.fillStyle = tg; c.beginPath(); c.moveTo(-7, -30); c.quadraticCurveTo(0, -32, 7, -30); c.lineTo(5, -14); c.lineTo(-5, -14); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.10)'; c.beginPath(); c.moveTo(-5, -29); c.quadraticCurveTo(-1, -30, 1, -29); c.lineTo(0, -20); c.lineTo(-4, -20); c.fill();
  emblema(c, 0, -24, 4.2, furia ? '#FFD166' : '#64E9D3'); if (furia) brilho(c, 0, -24, 9, 'rgba(255,209,102,.6)');
  c.fillStyle = '#FFD166'; c.fillRect(-5.5, -16.5, 11, 2.4); c.fillStyle = '#C99A2E'; c.fillRect(-1.2, -16.5, 2.4, 2.4);
  // braços
  const braco = (bx, ang, comp, cor) => { c.save(); c.translate(bx, -28); c.rotate(ang); c.fillStyle = cor; rr(c, -1.9, 0, 3.8, comp, 1.8); c.fill(); c.fillStyle = ESCURO; c.beginPath(); c.arc(0, comp + .6, 2.4, 0, 7); c.fill(); c.restore(); };
  braco(-5.5, corre ? -sw * .8 + .2 : .15, 11, '#262E62');
  if (soco) { c.save(); c.translate(5, -26); c.fillStyle = '#323B78'; rr(c, 0, -1.9, 15, 3.8, 1.8); c.fill(); c.fillStyle = ESCURO; c.beginPath(); c.arc(16, 0, 3.2, 0, 7); c.fill();
    c.strokeStyle = furia ? 'rgba(255,209,102,.8)' : 'rgba(255,255,255,.55)'; c.lineWidth = .8; c.beginPath(); for (const dy of [-3, 0, 3]) { c.moveTo(4, dy); c.lineTo(-6, dy); } c.stroke(); c.restore(); }
  else braco(5.5, corre ? sw * .8 - .2 : -.15, 11, '#323B78');
  // cabeça (capuz com orelhas)
  c.fillStyle = '#1A2048'; c.beginPath(); c.moveTo(-4.8, -37); c.lineTo(-4.2, -42.5); c.lineTo(-2, -38.5); c.lineTo(2, -38.5); c.lineTo(4.2, -42.5); c.lineTo(4.8, -37); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(0, -34.5, 5.2, 5.8, 0, 0, 7); c.fill();
  c.fillStyle = '#E8B48F'; c.beginPath(); c.moveTo(-3.6, -33); c.quadraticCurveTo(0, -27.4, 4.2, -33); c.lineTo(4.4, -31.5); c.quadraticCurveTo(0, -28.6, -3.4, -31.5); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(.6, -36); c.lineTo(4.2, -35.4); c.lineTo(3.8, -34.4); c.lineTo(.8, -34.8); c.fill();
  brilho(c, 2.5, -35.2, 3.5, furia ? 'rgba(255,209,102,.8)' : 'rgba(150,255,240,.6)');
  c.restore();
}
const PELES = ['#F1C27D', '#C68642', '#8D5524', '#E0AC69', '#5C3A21', '#FFDBAC'];
const TIPOS = {
  normal: { camisa: '#3E5C76', listra: '#C9D1D9', calca: '#2B3440', s: 1, gorro: '#1B1B1B' },
  rapido: { camisa: '#2D8C5A', listra: null, calca: '#1F2933', s: .95, capuz: true },
  brutao: { camisa: '#7A1F2B', listra: null, calca: '#262626', s: 1.25, careca: true, barba: true },
  finta: { camisa: '#6A3FA0', listra: '#B983FF', calca: '#221A33', s: 1, bone: '#B983FF' },
  preso: { camisa: '#E8772E', listra: null, calca: '#E8772E', s: 1.05, numero: true },
};
// capanga: pé em (x,y); o: { lado(de onde vem: -1 esquerda), tipo, prepara(0..1), golpe, cai(0..1), t, pele, ph }
export function capangaHD(c, x, y, s, o = {}) {
  const T = TIPOS[o.tipo] || TIPOS.normal, olha = -(o.lado || 1), cai = o.cai || 0, t = o.t || 0, pele = o.pele || PELES[0];
  c.save(); c.translate(x + cai * 26 * (o.lado || 1), y); c.scale(s * T.s * olha, s * T.s);
  c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(0, 0, 9, 2, 0, 0, 7); c.fill();
  if (cai) c.rotate(-cai * 1.35);
  const anda = o.anda ? Math.sin(t * 12 + (o.ph || 0)) : 0;
  const perna = (px, ang) => { c.save(); c.translate(px, -13); c.rotate(ang); c.fillStyle = T.calca; rr(c, -2, 0, 4, 10.5, 1.6); c.fill(); c.fillStyle = '#141414'; rr(c, -2.2, 9.6, 5.6, 3.4, 1.4); c.fill(); c.restore(); };
  perna(-2, anda * .5); perna(2.2, -anda * .5);
  // tronco
  c.fillStyle = T.camisa; c.beginPath(); c.moveTo(-6.5, -28); c.quadraticCurveTo(0, -30, 6.5, -28); c.lineTo(5.2, -13); c.lineTo(-5.2, -13); c.closePath(); c.fill();
  if (T.listra) { c.fillStyle = T.listra; c.globalAlpha = .6; for (let i = 0; i < 4; i++) c.fillRect(-6, -26 + i * 3.4, 12, 1); c.globalAlpha = 1; }
  if (T.numero) { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-5.2, -22, 10.4, 1.2); c.fillStyle = '#B85A1E'; c.fillRect(-1, -28, 2, 15); }
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-5.2, -15, 10.4, 2);
  // braços: prepara = puxa pra trás e pra cima; golpe = estica
  const pr = o.prepara || 0, gl = o.golpe || 0;
  c.save(); c.translate(-5, -26); c.rotate(.2 + anda * .4); c.fillStyle = T.camisa; rr(c, -1.8, 0, 3.6, 10, 1.6); c.fill(); c.fillStyle = pele; c.beginPath(); c.arc(0, 10.5, 2.1, 0, 7); c.fill(); c.restore();
  c.save(); c.translate(5, -26); c.rotate(gl ? -1.5 : -anda * .4 - .2 + pr * 2.4); c.fillStyle = T.camisa; rr(c, -1.8, 0, 3.6, gl ? 13 : 10, 1.6); c.fill(); c.fillStyle = pele; c.beginPath(); c.arc(0, gl ? 13.5 : 10.5, 2.4, 0, 7); c.fill(); c.restore();
  // cabeça
  c.fillStyle = pele; c.beginPath(); c.ellipse(0, -33.5, 4.6, 5.2, 0, 0, 7); c.fill();
  if (T.barba) { c.fillStyle = '#2B1D14'; c.beginPath(); c.ellipse(.5, -30.5, 4, 2.6, 0, 0, Math.PI); c.fill(); }
  if (T.gorro) { c.fillStyle = T.gorro; c.beginPath(); c.ellipse(0, -36.5, 4.9, 3.4, 0, Math.PI, 0); c.fill(); c.fillRect(-4.9, -36.8, 9.8, 1.6); }
  if (T.bone) { c.fillStyle = T.bone; c.beginPath(); c.ellipse(0, -36.4, 4.8, 3, 0, Math.PI, 0); c.fill(); c.fillRect(0, -37, 7.5, 1.4); }
  if (T.capuz) { c.fillStyle = '#23704A'; c.beginPath(); c.ellipse(-.6, -34.4, 5.6, 6.2, 0, Math.PI * .55, Math.PI * 2.05); c.fill(); }
  if (!T.careca && !T.gorro && !T.bone && !T.capuz) { c.fillStyle = '#1E140E'; c.beginPath(); c.ellipse(0, -36.2, 4.8, 2.6, 0, Math.PI, 0); c.fill(); }
  c.fillStyle = '#101010'; c.fillRect(1.4, -35, 1.6, pr > .3 ? .8 : 1.4); c.fillRect(-1.6, -35, 1.4, pr > .3 ? .8 : 1.4);
  c.strokeStyle = '#3A2418'; c.lineWidth = .6; c.beginPath(); c.moveTo(-.4, -31); c.lineTo(2.4, pr > .3 ? -31.6 : -31); c.stroke();
  c.restore();
}
export function drMareHD(c, x, y, s, t, { dano = 0, furia = 0, ataque = 0 } = {}) {
  c.save(); c.translate(x + (dano > 0 ? Math.sin(t * 70) * 1.5 : 0), y); c.scale(s, s);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 0, 14, 2.6, 0, 0, 7); c.fill();
  const olho = furia > 1 ? '#FF4D6D' : furia > 0 ? '#FFB703' : '#52FFB8';
  // casaco longo com algas
  const g = c.createLinearGradient(0, -34, 0, 0); g.addColorStop(0, '#1F5F4A'); g.addColorStop(1, '#0E2E26');
  c.fillStyle = g; c.beginPath(); c.moveTo(-9, -32); c.quadraticCurveTo(0, -35, 9, -32); c.lineTo(13, -1); c.quadraticCurveTo(0, 2, -13, -1); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(82,183,136,.7)'; c.lineWidth = .9; c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const bx = -10 + i * 5; c.beginPath(); c.moveTo(bx, -2); c.quadraticCurveTo(bx + Math.sin(t * 3 + i) * 2.5, 4, bx + Math.sin(t * 2 + i), 8); c.stroke(); }
  c.fillStyle = '#D8F3DC'; c.fillRect(-1.6, -31, 3.2, 26); c.fillStyle = '#8D6E3F'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, -27 + i * 6, .9, 0, 7); c.fill(); }
  // tridente
  const tg = ataque ? -.5 : Math.sin(t * 1.5) * .05;
  c.save(); c.translate(12, -22); c.rotate(tg); c.fillStyle = '#ADB5BD'; c.fillRect(-.7, -24, 1.4, 34); c.strokeStyle = '#E9ECEF'; c.lineWidth = 1.2; c.beginPath();
  c.moveTo(-4, -30); c.lineTo(-4, -24); c.lineTo(4, -24); c.lineTo(4, -30); c.moveTo(0, -33); c.lineTo(0, -24); c.stroke(); brilho(c, 0, -28, 10 + ataque * 8, 'rgba(100,233,211,.7)'); c.restore();
  c.fillStyle = '#1F5F4A'; c.save(); c.translate(9, -30); c.rotate(-.6); rr(c, -2, 0, 4, 10, 2); c.fill(); c.restore();
  c.save(); c.translate(-9, -30); c.rotate(.25); rr(c, -2, 0, 4, 12, 2); c.fill(); c.fillStyle = '#B5838D'; c.beginPath(); c.arc(0, 12.5, 2.2, 0, 7); c.fill(); c.restore();
  // capacete de mergulho de bronze
  const hg = c.createRadialGradient(-3, -46, 2, 0, -42, 11); hg.addColorStop(0, '#F2C46D'); hg.addColorStop(1, '#9C6B1F');
  c.fillStyle = hg; c.beginPath(); c.arc(0, -42, 9.5, 0, 7); c.fill(); c.fillStyle = '#7A5418'; c.fillRect(-8, -34.5, 16, 3);
  c.fillStyle = '#5B3F12'; for (const a of [0, 1.6, 3.2, 4.7]) { c.beginPath(); c.arc(Math.cos(a) * 8, -42 + Math.sin(a) * 8, .9, 0, 7); c.fill(); }
  c.fillStyle = '#0B2A2B'; c.beginPath(); c.arc(1, -42, 5.2, 0, 7); c.fill(); c.strokeStyle = '#E9C46A'; c.lineWidth = 1.3; c.stroke();
  brilho(c, 1, -42, 11, olho + 'CC'); c.fillStyle = olho; c.beginPath(); c.arc(1, -42, 3.4, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-1, -44, 1.4, .8, -.6, 0, 7); c.fill();
  c.restore();
}

// ================= efeitos =================
function fxNovo(limit) {
  const lista = [];
  return {
    faisca(x, y, cor, n = 12, v = 120) { for (let i = 0; i < n && lista.length < limit; i++) { const a = Math.random() * 6.28, vv = v * (.4 + Math.random()); lista.push({ k: 'f', x, y, vx: Math.cos(a) * vv, vy: Math.sin(a) * vv - 30, t: 0, max: .35 + Math.random() * .35, cor, r: .8 + Math.random() * 1.4 }); } },
    anel(x, y, cor, r = 22) { lista.push({ k: 'a', x, y, t: 0, max: .35, cor, r }); },
    pop(x, y, s, cor = '#FFD166', tam = 12) { lista.push({ k: 't', x, y, s, cor, tam, t: 0, max: .8 }); },
    draw(c, dt) {
      for (const p of lista) { p.t += dt; const e = p.t / p.max; if (e >= 1) continue;
        if (p.k === 'f') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; c.globalAlpha = 1 - e; c.fillStyle = p.cor; c.beginPath(); c.arc(p.x, p.y, p.r * (1 - e * .5), 0, 7); c.fill(); }
        else if (p.k === 'a') { c.globalAlpha = (1 - e) * .9; c.strokeStyle = p.cor; c.lineWidth = 2.2 * (1 - e) + .3; c.beginPath(); c.arc(p.x, p.y, 3 + easeOut(e) * p.r, 0, 7); c.stroke(); }
        else { c.globalAlpha = Math.min(1, 2 - e * 2); texto(c, p.s, p.x, p.y - easeOut(e) * 16, { tam: p.tam * (1 + (1 - Math.min(1, e * 5)) * .4), cor: p.cor, peso: 900 }); }
      }
      c.globalAlpha = 1; for (let i = lista.length - 1; i >= 0; i--) if (lista[i].t >= lista[i].max) lista.splice(i, 1);
    },
  };
}

// ================= enigmas (lógica + Guarapari; nada óbvio) =================
const ENIGMAS = [
  ['Um tijolo pesa 1 kg mais meio tijolo. Quanto pesa o tijolo inteiro?', '2 kg', '1,5 kg', '1 kg', '3 kg'],
  ['5 capangas abrem 5 cofres em 5 minutos. Quantos minutos 100 capangas levam pra abrir 100 cofres?', '5', '100', '20', '1'],
  ['Qual número vem depois: 2, 6, 12, 20, 30, …', '42', '40', '36', '44'],
  ['A areia preta de Guarapari brilha por causa de qual mineral?', 'Monazita', 'Quartzo', 'Mica', 'Pirita'],
  ['Na moqueca capixaba de verdade NÃO vai…', 'Dendê', 'Coentro', 'Urucum', 'Tomate'],
  ['A mãe da Ana tem 4 filhas: Mara, Mira, Mura e…', 'Ana', 'Mora', 'Mera', 'Miro'],
  ['Quantos meses do ano têm 28 dias?', 'Os 12', 'Só 1', '2', 'Depende'],
  ['Um barco tem 10 degraus da escada fora d’água. A maré sobe 1 degrau por hora. Depois de 5 horas, quantos ficam fora?', '10', '5', '0', '15'],
  ['Duas luzes do farol piscam juntas agora: uma a cada 4 s, outra a cada 6 s. Em quantos segundos piscam juntas de novo?', '12', '24', '10', '2'],
  ['Quantas vezes dá pra tirar 2 de 10?', '1 vez', '5 vezes', '4 vezes', '2 vezes'],
  ['Numa corrida você passa o 2º colocado. Em que lugar você fica?', '2º', '1º', '3º', 'Último'],
  ['Qual vem depois: 1, 4, 9, 16, 25, …', '36', '30', '35', '49'],
  ['Caixas "Conchas", "Pedras" e "Misto": TODAS com etiqueta errada. Tirando 1 item de qual você descobre as três?', 'Misto', 'Conchas', 'Pedras', 'Nenhuma'],
  ['Hotel histórico do Centro de Guarapari com nome de elemento químico:', 'Radium', 'Netuno', 'Atlântico', 'Urânio'],
  ['Se eu te conto, você quer dividir comigo. Se divide, eu deixo de existir. O que sou?', 'Um segredo', 'Uma pizza', 'Um barco', 'Um amigo'],
  ['Um pato pesa 2 kg em pé numa perna só. Quanto pesa nas duas?', '2 kg', '4 kg', '1 kg', '3 kg'],
  ['Qual número, multiplicado por qualquer outro, dá sempre o mesmo resultado?', '0', '1', '10', 'Nenhum'],
  ['O Dr. Maré tem 3 maçãs e você tira 2. Quantas maçãs VOCÊ tem?', '2', '1', '3', '0'],
];
const FASES = ['Os enigmas do Dr. Maré', 'Briga no beco', 'Os telhados do Centro', 'O cofre do farol', 'Dr. Maré'];

// ================= o jogo =================
export function gothampari({ som = () => {}, look = null, nome = 'Você', arroba = null, online = null } = {}) {
  return new Promise(resolve => {
    const ui = overlay('🦇 GOTHAMPARI', 'TOCA AQUI', { pause: true });
    const btn = ui.el.querySelector('.mgbtn'); ui.el.classList.add('gotham');
    const cv = ui.cv, scale = ui.light ? 1 : 2; cv.width = W * scale; cv.height = H * scale; cv.style.imageRendering = 'auto';
    const c = ui.c; c.imageSmoothingEnabled = true;
    try { document.fonts?.load(`800 12px Montserrat`); document.fonts?.load(`900 12px Montserrat`); } catch {}
    const st = estadoGotham(); st.fase = Math.min(st.fase || 0, 6); st.tempo ||= 0; st.inicio ||= Date.now(); salvar(st);
    const fx = fxNovo(ui.light ? 12 : 42);
    let cena = null, last = gameNow(), closed = false, emJogo = false, tremor = 0, pausa = 0, flash = 0, flashCor = '255,255,255', segurando = false;
    const treme = (v = 4) => (tremor = Math.max(tremor, v)), congela = (s = .06) => (pausa = Math.max(pausa, s)), pisca = (a = .5, cor = '255,255,255') => { flash = a; flashCor = cor; };
    let pointer = null;
    const delays = [];
    const after = (callback, ms) => { delays.push({ at: gameNow() + ms, callback }); };
    const sair = r => { if (closed) return; closed = true; delays.length = 0; document.removeEventListener('visibilitychange', visibility); removeEventListener('blur', release); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); salvar(st); delete window.__frame; delete window.__gc; delete window.__gst; ui.close(); resolve(r); };
    ui.el.querySelector('.mgx').onclick = () => sair(st.fim ? { zerou: true } : null);
    const kd = e => {
      if (ui.phase !== 'play' || e.target?.closest?.('.mgx,.mgPause')) return;
      const k = e.key, mapa = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
      if (k in mapa) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) cena?.lado?.(mapa[k]); return; }
      const sim = { '1': 0, '2': 1, '3': 2, '4': 3 };
      if (cena?.simbolo && k in sim) { e.preventDefault(); e.stopPropagation(); cena.simbolo(sim[k]); return; }
      if ([' ', 'Enter', 'e', 'E', 'w', 'W', 'ArrowUp'].includes(k)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) { segurando = true; cena?.toque?.(null); } }
    };
    const ku = e => { if ([' ', 'Enter', 'e', 'E', 'w', 'W', 'ArrowUp'].includes(e.key)) { segurando = false; cena?.solta?.(); } };
    addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
    const release = () => { pointer = null; if (segurando) { segurando = false; cena?.solta?.(); } };
    const visibility = () => { if (document.hidden) { release(); salvar(st); } };
    const up = e => { if (e.pointerId === pointer) release(); };
    document.addEventListener('visibilitychange', visibility);
    addEventListener('blur', release);
    ui.el.addEventListener('gp:release', release);
    for (const [alvo, comPos] of [[cv, true], [btn, false]]) {
      alvo.addEventListener('pointerdown', e => {
        if (pointer !== null || ui.phase !== 'play' || e.button !== 0) return;
        e.preventDefault();
        pointer = e.pointerId;
        try { alvo.setPointerCapture(pointer); } catch {}
        segurando = true;
        cena?.toque?.(comPos ? pos(e) : null);
      });
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) alvo.addEventListener(event, up);
      alvo.addEventListener('contextmenu', e => e.preventDefault());
    }
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { window.__gc = () => cena; window.__gst = st; } // só pra teste local
    const setBtn = t => { btn.style.display = t ? '' : 'none'; if (t) btn.textContent = t; };
    const hud = (titulo, vidas, extra = '') => {
      vidro(c, 6, 5, 132, 17, 8); texto(c, titulo, 13, 13.8, { tam: 7.2, cor: '#64E9D3', al: 'left', borda: null, peso: 800 });
      if (extra) texto(c, extra, 132, 13.8, { tam: 7.2, cor: '#FFD166', al: 'right', borda: null, peso: 900 });
      for (let i = 0; i < 3; i++) coracao(c, 290 - i * 13, 13, 1.25, i < vidas);
    };
    const tituloFase = () => `FASE ${st.fase}/5`;

    // ---------- cartão entre fases ----------
    function cartao(titulo, linhas, botao, prox, { heroiOn = true, vilao = false } = {}) {
      emJogo = false; setBtn(botao); ui.msg(''); const pode = gameNow() + 450, t0 = gameNow();
      cena = {
        toque() { if (gameNow() < pode) return; som('oi'); prox(); },
        draw(dt, t) { noite(c, t, dt, { off: t * 6 }); chuva(c, dt, ui.light ? 24 : 70);
          const e = easeOut((gameNow() - t0) / 450);
          c.save(); c.globalAlpha = e; c.translate(0, (1 - e) * 10);
          vidro(c, 16, 22, 196, 146, 12);
          let y = 40; for (const l of quebra(c, titulo, 176, 10.5, 900)) { texto(c, l, 114, y, { tam: 10.5, cor: '#FFD166', peso: 900 }); y += 13; }
          y += 4; c.fillStyle = 'rgba(100,233,211,.5)'; c.fillRect(30, y - 4, 168, .8); y += 6;
          for (const par of linhas) { for (const l of quebra(c, par, 176, 7.4, 600)) { texto(c, l, 114, y, { tam: 7.4, cor: '#E8ECF5', peso: 600, borda: null }); y += 10.5; } y += 5; }
          c.restore();
          if (vilao) drMareHD(c, 256, 172, 2.1, t); else if (heroiOn) { brilho(c, 256, 120, 50, 'rgba(100,233,211,.25)'); heroiHD(c, 256, 176, 2.6, { t, pose: 'parado', lado: -1 }); }
          vinheta(c); },
      };
    }
    function perdeu(retentar, motivo = 'O Dr. Maré riu da tua cara…') { som('erro'); vib([60, 40, 60]); treme(6); cartao('ACABOU A ENERGIA', [motivo, 'Respira e tenta de novo: as fases que você já passou continuam salvas.'], 'TENTAR DE NOVO', retentar, { vilao: true }); }
    function venceuFase() { st.fase++; salvar(st); som('missao'); vib([40, 40, 90]); pisca(.6, '100,233,211'); proxima(); }

    // ---------- FASE 1: enigmas ----------
    function enigmas(inicio = 0, anteriores = null) {
      emJogo = true; setBtn(null); ui.msg('Lê com calma, mas não demora: <b>errar ou estourar o tempo tira 1 coração</b>.');
      const lista = anteriores || embaralha(ENIGMAS).slice(0, 4), LIM = 20; let i = inicio, vidas = 3, t0 = gameNow(), ops, aviso = null, trava = 0;
      const prepara = () => { const q = lista[i]; ops = embaralha(q.slice(1)).map(o => ({ o, ok: o === q[1] })); t0 = gameNow(); };
      const rects = () => ops.map((o, k) => ({ x: 14 + (k % 2) * 138, y: 112 + Math.floor(k / 2) * 36, w: 134, h: 31, ...o }));
      const segue = () => { trava = gameNow() + 650; after(() => { if (cena !== me) return; if (++i >= lista.length) return venceuFase(); prepara(); }, 650); };
      const erra = r => { vidas--; som('erro'); vib(60); treme(4); pisca(.35, '230,57,70'); aviso = { t: gameNow(), txt: 'ERROU! era: ' + lista[i][1], cor: '#FF6B7A', r }; if (vidas <= 0) return perdeu(() => enigmas(Math.max(0, i - 1), lista), 'Volte um enigma e tente de novo.'); segue(); };
      prepara();
      const me = cena = {
        get estado() { return { enigma: true, rects: rects(), i, vidas }; },
        toque(p) { if (gameNow() < trava) return; const r = rects().find(r => dentro(p, r)); if (!r) return;
          if (r.ok) { som('concha'); fx.faisca(r.x + r.w / 2, r.y + r.h / 2, '#64E9D3', 16); fx.anel(r.x + r.w / 2, r.y + r.h / 2, '#64E9D3', 30); aviso = { t: gameNow(), txt: 'CERTO!', cor: '#64E9D3', r }; segue(); } else erra(r); },
        draw(dt, t) {
          noite(c, t, dt, { off: t * 3, farol: false }); c.fillStyle = 'rgba(3,6,16,.45)'; c.fillRect(0, 0, W, H);
          drMareHD(c, 34, 104, 1.45, t, { ataque: aviso && !aviso.r?.ok && gameNow() - aviso.t < 500 ? 1 : 0 });
          vidro(c, 66, 28, 226, 70, 10);
          const ls = quebra(c, lista[i]?.[0] || '', 206, 8.2, 700); let y = 62 - (ls.length - 1) * 5.5; for (const l of ls) { texto(c, l, 179, y, { tam: 8.2, peso: 700, borda: null }); y += 11; }
          const k = Math.max(0, 1 - (gameNow() - t0) / 1000 / LIM);
          rr(c, 66, 101, 226, 4, 2); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill(); rr(c, 66, 101, Math.max(4, 226 * k), 4, 2); c.fillStyle = k < .3 ? '#FF4D6D' : '#64E9D3'; c.fill();
          if (k <= 0 && gameNow() > trava) { erra(null); return; }
          const agora = gameNow();
          for (const r of rects()) { const mostra = aviso && agora - aviso.t < 650, cor = mostra && r.ok ? '#2E9E6E' : mostra && aviso.r === r && !r.ok ? '#C1121F' : null;
            vidro(c, r.x, r.y, r.w, r.h, 9, { fundo: cor || 'rgba(14,24,54,.85)', borda: cor ? '#FFFFFF' : 'rgba(100,233,211,.45)' });
            texto(c, r.o, r.x + r.w / 2, r.y + r.h / 2 + .5, { tam: r.o.length > 12 ? 7.4 : 8.6, peso: 800, borda: null }); }
          if (aviso && agora - aviso.t < 1000) texto(c, aviso.txt, 179, 22, { tam: 8.5, cor: aviso.cor, peso: 900 });
          hud(`${tituloFase()} · ENIGMA ${i + 1}/${lista.length}`, vidas);
          vinheta(c);
        },
      };
    }

    const fugitivos = ['Capanga Concha', 'Capanga Farol', 'Capanga Ressaca'];
    // ---------- FASE 2: briga no beco (finta, brutão, fúria) ----------
    function beco(inicio = 0) {
      emJogo = true; setBtn(null);
      ui.msg('Toque do <b>lado</b> de quem vem (ou ← →). <b style="color:#FF6B7A">!</b> vermelho = bate JÁ. <b style="color:#B983FF">?</b> roxo = finta: <b>espera</b>. 6 acertos seguidos = <b>FÚRIA</b>.');
      const META = 12, CHAO = 166, HX = 150, ALC = 62; let vidas = 3, derrub = inicio, inim = [], prox = .9, socoT = 0, lado = 1, esfria = 0, dano = 0, fug = 0, combo = 0, furia = 0, mancha = 0;
      const chegar = () => {
        const vivos = inim.filter(e => e.fase !== 'cai').length; if (vivos >= 3) return;
        const l = Math.random() < .5 ? -1 : 1, prog = derrub / META, r = Math.random();
        let tipo = 'normal'; if (fug < fugitivos.length && derrub >= 2 && r < .3) tipo = 'preso'; else if (prog > .2 && r < .5) tipo = 'finta'; else if (prog > .35 && r < .72) tipo = 'brutao'; else if (prog > .15 && r < .9) tipo = 'rapido';
        const hp = { normal: 1, rapido: 1, finta: 1, brutao: 3, preso: 2 }[tipo];
        inim.push({ lado: l, x: HX + l * 190, hp, tipo, nome: tipo === 'preso' ? fugitivos[fug++] : null, fase: 'anda', t: 0, v: (tipo === 'rapido' ? 72 : tipo === 'brutao' ? 30 : 42) + derrub * 1.5, pele: PELES[Math.floor(Math.random() * PELES.length)], ph: Math.random() * 6, fintou: false });
      };
      const janela = e => Math.max(.65, (e.tipo === 'rapido' ? .8 : e.tipo === 'brutao' ? 1.05 : .95) - derrub * .012);
      const leva = () => { if (dano > 0) return false; vidas--; dano = 1; combo = 0; som('erro'); vib(80); treme(7); pisca(.4, '230,57,70'); fx.faisca(HX, CHAO - 30, '#FF4D6D', 14); if (vidas <= 0) { perdeu(() => beco(Math.max(0, derrub - 3)), 'Volte três capangas e tente de novo.'); return true; } return false; };
      const me = cena = {
        get estado() { return { inim, vidas, derrub, combo, furia }; },
        lado(d) {
          if (esfria > 0 || derrub >= META) return; lado = d; socoT = .16; som('oi');
          const alvo = inim.filter(e => e.lado === d && e.fase !== 'cai' && Math.abs(e.x - HX) < ALC).sort((a, b) => Math.abs(a.x - HX) - Math.abs(b.x - HX))[0];
          if (!alvo) { esfria = .32; combo = 0; fx.pop(HX + d * 30, CHAO - 50, 'ERROU', '#8D99AE', 8); return; }
          if (alvo.fase === 'finta' && !furia) { esfria = .55; combo = 0; som('erro'); fx.pop(alvo.x, CHAO - 62, 'CAIU NA FINTA!', '#B983FF', 8); alvo.fase = 'prepara'; alvo.t = 0; alvo.fintou = true; return; }
          const forte = furia > 0; alvo.hp -= forte ? 9 : 1; combo++; congela(forte ? .09 : .05); treme(forte ? 5 : 3); vib(25);
          fx.faisca(alvo.x - d * 6, CHAO - 28, forte ? '#FFD166' : '#FFFFFF', forte ? 22 : 12, forte ? 170 : 120); fx.anel(alvo.x - d * 6, CHAO - 28, forte ? '#FFD166' : '#64E9D3', 18);
          if (combo === 6 && !furia) { furia = 4; pisca(.5, '255,209,102'); fx.pop(HX, CHAO - 80, 'FÚRIA!', '#FFD166', 16); som('missao'); }
          else if (combo > 1) fx.pop(alvo.x, CHAO - 58, `${combo}x`, '#FFD166', 9);
          if (alvo.hp <= 0) { alvo.fase = 'cai'; alvo.t = 0; derrub++; som('concha'); if (alvo.nome) ui.msg(`🚔 <b>${alvo.nome}</b> foi pego! Amanhã ele volta pra cidade como morador.`);
            if (derrub >= META) { emJogo = false; after(() => cena === me && venceuFase(), 800); } }
          else { alvo.x += d * 22; alvo.fase = 'anda'; alvo.t = 0; }
        },
        toque(p) { if (p) return this.lado(p.x < HX ? -1 : 1); const e = inim.filter(e => e.fase !== 'cai').sort((a, b) => Math.abs(a.x - HX) - Math.abs(b.x - HX))[0]; this.lado(e ? e.lado : lado); },
        draw(dt0, t) {
          const dt = pausa > 0 ? 0 : dt0; socoT = Math.max(0, socoT - dt); esfria = Math.max(0, esfria - dt); dano = Math.max(0, dano - dt); furia = Math.max(0, furia - dt);
          noite(c, t, dt0, { off: 40 });
          // beco: parede de tijolo, placa neon, tambor com fogo, chão molhado
          c.fillStyle = '#120E1C'; c.fillRect(0, 108, W, CHAO - 108);
          c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = .6; c.beginPath(); for (let y = 112; y < CHAO; y += 6) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
          vidro(c, 22, 76, 42, 18, 4, { fundo: 'rgba(30,5,15,.85)', borda: '#FF4D6D' }); texto(c, 'BAR', 43, 85.5, { tam: 9, cor: Math.sin(t * 9) > -.8 ? '#FF4D6D' : '#5A1A28', peso: 900, borda: null }); brilho(c, 43, 85, 34, 'rgba(255,77,109,.28)');
          c.fillStyle = '#3B2F2F'; rr(c, 252, CHAO - 26, 16, 26, 2); c.fill(); brilho(c, 260, CHAO - 30, 26, 'rgba(255,150,50,.45)');
          for (let i = 0; i < 3; i++) { c.fillStyle = ['#FFD166', '#FF8C42', '#FF4D6D'][i]; c.beginPath(); c.ellipse(260 + Math.sin(t * 13 + i) * 2, CHAO - 29 - i * 2.4, 5 - i * 1.4, 4 + Math.sin(t * 17 + i) * 1.2, 0, 0, 7); c.fill(); }
          const fg = c.createLinearGradient(0, CHAO, 0, H); fg.addColorStop(0, '#1A1730'); fg.addColorStop(1, '#0A0912'); c.fillStyle = fg; c.fillRect(0, CHAO, W, H - CHAO);
          for (const [rx, rw, cc] of [[43, 30, '255,77,109'], [260, 20, '255,140,66']]) { const rg = c.createLinearGradient(0, CHAO, 0, H); rg.addColorStop(0, `rgba(${cc},.32)`); rg.addColorStop(1, `rgba(${cc},0)`); c.fillStyle = rg; c.beginPath(); c.ellipse(rx, CHAO + 12, rw / 2, 12, 0, 0, 7); c.fill(); }
          if (derrub < META && (prox -= dt) <= 0) { chegar(); prox = Math.max(.5, 1.45 - derrub * .05); }
          for (const e of inim) {
            e.t += dt;
            if (e.fase === 'anda') { e.x -= e.lado * e.v * dt; if (Math.abs(e.x - HX) < 40) { e.fase = e.tipo === 'finta' && !e.fintou ? 'finta' : 'prepara'; e.t = 0; } }
            else if (e.fase === 'finta' && e.t > .7) { e.fase = 'recua'; e.t = 0; e.fintou = true; }
            else if (e.fase === 'recua') { e.x += e.lado * 50 * dt; if (e.t > .35) { e.fase = 'anda'; e.t = 0; } }
            else if (e.fase === 'prepara' && e.t > janela(e)) { e.fase = 'golpe'; e.t = 0; if (derrub < META && leva()) return; }
            else if (e.fase === 'golpe' && e.t > .25) { e.fase = 'anda'; e.t = 0; e.x += e.lado * 46; }
          }
          inim = inim.filter(e => !(e.fase === 'cai' && e.t > .9));
          for (const e of [...inim].sort((a, b) => Math.abs(b.x - HX) - Math.abs(a.x - HX))) {
            const caiK = e.fase === 'cai' ? Math.min(1, e.t * 2.2) : 0; if (caiK) c.globalAlpha = 1 - Math.max(0, e.t - .6) * 3;
            capangaHD(c, e.x, CHAO, 1.55, { lado: e.lado, tipo: e.tipo, anda: e.fase === 'anda' || e.fase === 'recua', prepara: e.fase === 'prepara' || e.fase === 'finta' ? Math.min(1, e.t * 4) : 0, golpe: e.fase === 'golpe', cai: caiK, t, pele: e.pele, ph: e.ph });
            c.globalAlpha = 1;
            if (e.nome && !caiK) texto(c, e.nome.toUpperCase(), e.x, CHAO - 72, { tam: 7, cor: '#FFB066', peso: 900 });
            if (e.hp > 1 && !caiK) for (let k = 0; k < e.hp; k++) { c.fillStyle = '#FFD166'; c.beginPath(); c.arc(e.x - (e.hp - 1) * 3 + k * 6, CHAO - 64, 1.8, 0, 7); c.fill(); }
            if (e.fase === 'prepara') { const pul = 1 + Math.sin(e.t * 30) * .12; brilho(c, e.x, CHAO - 82, 18, 'rgba(255,77,109,.55)'); texto(c, '!', e.x, CHAO - 82, { tam: 17 * pul, cor: '#FF4D6D', peso: 900 }); }
            if (e.fase === 'finta') { brilho(c, e.x, CHAO - 82, 16, 'rgba(185,131,255,.5)'); texto(c, '?', e.x, CHAO - 82, { tam: 15, cor: '#B983FF', peso: 900 }); }
          }
          if (furia > 0) { brilho(c, HX, CHAO - 30, 60, 'rgba(255,209,102,.35)'); mancha += dt; }
          heroiHD(c, HX, CHAO, 1.6, { pose: socoT > 0 ? 'soco' : 'parado', lado, dano: dano > 0, t, furia: furia > 0 });
          rr(c, 92, 30, 116, 6, 3); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill(); rr(c, 92, 30, Math.max(6, 116 * derrub / META), 6, 3); c.fillStyle = '#64E9D3'; c.fill();
          hud(`${tituloFase()} · BECO`, vidas, `${derrub}/${META}`);
          if (furia > 0) texto(c, `FÚRIA ${furia.toFixed(1)}s`, 150, 46, { tam: 8, cor: '#FFD166', peso: 900 }); else if (combo >= 2) texto(c, `COMBO ${combo}`, 150, 46, { tam: 7.5, cor: '#FFFFFF', peso: 900, alpha: .85 });
          chuva(c, dt0, ui.light ? 24 : 70); vinheta(c);
        },
      };
    }

    // ---------- FASE 3: telhados (pulo segurado, caixas d'água e drones) ----------
    function telhados(inicio = 0) {
      emJogo = true; setBtn('PULAR (segura = mais alto)');
      ui.msg('Toque pra <b>pular</b>, <b>segure</b> pra pular mais alto. Caixa d’água pede pulo alto; <b>drone</b> pede ficar no chão.');
      const META = 2600, G = 760, HX = 72; let vidas = 3, dist = 0, v = 108, y = 0, vy = 0, chao = true, dano = 0, blocos = [], fimX = 0, seg = 0, poeira = 0;
      let x0 = 0, hAnt = 62;
      while (x0 < META + 400) {
        const prog = x0 / META, w = x0 ? rnd(90, 190) : 240, h = x0 < 150 ? 62 : Math.max(46, Math.min(88, hAnt + rnd(-22, 16))); hAnt = h;
        const obs = []; if (x0 > 220) { // obstáculos com folga entre si (nunca drone em cima de caixa)
          // nunca colado no começo do prédio (quem acabou de pousar de um vão precisa de espaço)
          if (w > 140 && Math.random() < .8) obs.push({ k: Math.random() < .35 + prog * .3 ? 'caixa' : 'antena', x: rnd(85, Math.min(110, w - 45)) });
          if (!obs.length && prog > .2 && w > 130 && Math.random() < .55 + prog * .3) obs.push({ k: 'drone', x: rnd(60, w - 60), ph: Math.random() * 6 }); } // drone: longe do vão e sem outro obstáculo (não dá pra pular e ficar no chão ao mesmo tempo)
        blocos.push({ x: x0, w, h, obs }); x0 += w + rnd(24, 38 + prog * 26);
      }
      fimX = blocos[blocos.length - 1].x;
      if (inicio > 0) { const b = [...blocos].reverse().find(b => b.x <= inicio) || blocos[0]; dist = b.x + 8 - HX; }
      const bloco = wx => blocos.find(b => wx >= b.x && wx <= b.x + b.w), topo = wx => { const b = bloco(wx); return b ? H - b.h : null; };
      y = topo(dist + HX) ?? H - blocos[0].h;
      const retomar = () => telhados(Math.max(0, Math.floor(dist / 700) * 700));
      const machuca = motivo => { if (dano > 0) return false; vidas--; dano = 1.3; som('erro'); vib(80); treme(6); pisca(.35, '230,57,70'); fx.faisca(HX, y - 20, '#FF4D6D', 14); if (vidas <= 0) { perdeu(retomar, motivo); return true; } return false; };
      const cair = () => { if (dano <= 0) { vidas--; som('erro'); vib(80); treme(6); if (vidas <= 0) { perdeu(retomar, 'Caiu dos telhados do Centro.'); return true; } } dano = 1.3; const b = blocos.find(b => b.x > dist + HX) || blocos[blocos.length - 1]; dist = b.x - HX + 8; y = H - b.h; vy = 0; chao = true; return false; };
      const me = cena = {
        get estado() { const cur = bloco(dist + HX), nb = blocos.find(b => b.x > dist + HX); return { vidas, dist, chao, y, fimBloco: cur ? cur.x + cur.w - dist - HX : null, obs: cur ? cur.obs.map(o => ({ k: o.k, dx: cur.x + o.x - dist - HX })) : [], prox: nb ? nb.x - dist - HX : null }; },
        toque() { if (chao) { vy = -235; chao = false; seg = 0; som('oi'); fx.faisca(HX, y, 'rgba(200,210,255,.8)', 6, 50); } },
        solta() { if (vy < -90) vy = -90; },
        draw(dt0, t) {
          const dt = pausa > 0 ? 0 : dt0; dano = Math.max(0, dano - dt);
          v = Math.min(172, 108 + dist / 60); dist += v * dt;
          noite(c, t, dt0, { off: dist * .4 });
          const fx2 = fimX - dist + 50; if (fx2 < 340) { const g = c.createLinearGradient(fx2, 0, fx2 + 12, 0); g.addColorStop(0, '#E9ECEF'); g.addColorStop(1, '#ADB5BD'); c.fillStyle = g; c.fillRect(fx2, 50, 12, 100); c.fillStyle = '#E63946'; c.fillRect(fx2, 70, 12, 8); c.fillRect(fx2, 100, 12, 8); c.fillStyle = '#343A40'; c.fillRect(fx2 - 3, 40, 18, 10); brilho(c, fx2 + 6, 44, 40, 'rgba(255,209,102,.6)'); }
          for (const b of blocos) { const bx = b.x - dist; if (bx > 310 || bx + b.w < -10) continue; const ty = H - b.h;
            const g = c.createLinearGradient(0, ty, 0, H); g.addColorStop(0, '#20284E'); g.addColorStop(1, '#0B0F22'); c.fillStyle = g; c.fillRect(bx, ty, b.w, b.h);
            c.fillStyle = '#3A4578'; c.fillRect(bx - 1.5, ty - 2, b.w + 3, 3); c.fillStyle = 'rgba(100,233,211,.25)'; c.fillRect(bx - 1.5, ty - 2, b.w + 3, .6);
            for (let yy = ty + 10; yy < H - 4; yy += 11) for (let xx = bx + 6; xx < bx + b.w - 6; xx += 10) if (((xx + b.x - bx) * 7 + yy * 3 | 0) % 4 === 0) { c.fillStyle = 'rgba(255,213,138,.75)'; c.fillRect(xx, yy, 3.5, 5); }
            for (const o of b.obs) { const ox = bx + o.x;
              if (o.k === 'antena') { c.strokeStyle = '#ADB5BD'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ox, ty); c.lineTo(ox, ty - 14); c.moveTo(ox - 5, ty - 11); c.lineTo(ox + 5, ty - 11); c.moveTo(ox - 3.5, ty - 7); c.lineTo(ox + 3.5, ty - 7); c.stroke(); if (Math.sin(t * 6) > 0) brilho(c, ox, ty - 14, 5, 'rgba(255,77,109,.9)'); }
              else if (o.k === 'caixa') { c.fillStyle = '#5C6B8A'; rr(c, ox - 9, ty - 33, 18, 25, 2.5); c.fill(); c.fillStyle = '#46557A'; c.fillRect(ox - 9, ty - 26, 18, 1.2); c.fillStyle = '#3B4566'; c.fillRect(ox - 8, ty - 8, 2, 8); c.fillRect(ox + 6, ty - 8, 2, 8); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(ox - 7, ty - 31, 3, 20); }
              else { const dy = ty - 58 + Math.sin(t * 4 + o.ph) * 3; c.fillStyle = '#4A5272'; rr(c, ox - 7, dy - 2.5, 14, 5, 2); c.fill(); c.strokeStyle = '#9AA5C8'; c.lineWidth = .5; c.stroke(); c.strokeStyle = 'rgba(200,210,230,.7)'; c.lineWidth = .7; c.beginPath(); c.moveTo(ox - 11, dy - 4); c.lineTo(ox - 3, dy - 4); c.moveTo(ox + 3, dy - 4); c.lineTo(ox + 11, dy - 4); c.stroke(); brilho(c, ox, dy + 1, 8, 'rgba(255,77,109,.8)'); c.save(); c.globalAlpha = .12; c.fillStyle = '#FF4D6D'; c.beginPath(); c.moveTo(ox - 3, dy + 2); c.lineTo(ox - 10, ty); c.lineTo(ox + 10, ty); c.lineTo(ox + 3, dy + 2); c.fill(); c.restore(); o.dy = dy; }
            } }
          // física (segurar = gravidade menor na subida, até 0,24 s)
          seg += dt; const gg = segurando && vy < 0 && seg < .24 ? G * .42 : G;
          vy += gg * dt; const ny = y + vy * dt, tp = topo(dist + HX);
          if (tp != null && y <= tp + 1 && ny >= tp) { if (!chao && vy > 200) fx.faisca(HX, tp, 'rgba(200,210,255,.7)', 5, 40); y = tp; vy = 0; chao = true; }
          else { y = ny; if (tp == null || y > tp + 1) chao = false; }
          if (tp != null && y > tp + 1 && !chao && vy >= 0) { if (y - tp <= 16) { y = tp; vy = 0; chao = true; } else if (cair()) return; }
          if (y > H + 10 && cair()) return;
          const b = bloco(dist + HX);
          if (b && dano <= 0) for (const o of b.obs) { const dx = b.x + o.x - (dist + HX), ty = H - b.h;
            if (o.k === 'antena' && Math.abs(dx) < 4.5 && y > ty - 13 && machuca('Bateu numa antena.')) return;
            if (o.k === 'caixa' && Math.abs(dx) < 10 && y > ty - 32 && machuca('Bateu numa caixa d’água: segura o pulo!')) return;
            if (o.k === 'drone' && o.dy != null && Math.abs(dx) < 9 && y - 42 < o.dy + 3 && y > o.dy - 3 && machuca('O drone do Dr. Maré te pegou.')) return; }
          poeira += dt; if (chao && poeira > .12) { poeira = 0; fx.faisca(HX - 4, y, 'rgba(160,170,210,.5)', 1, 25); }
          heroiHD(c, HX, y, 1.05, { pose: chao ? 'corre' : 'pulo', dano: dano > 0, t });
          const k = Math.min(1, dist / (fimX - HX)); rr(c, 92, 30, 160, 6, 3); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill(); rr(c, 92, 30, Math.max(6, 160 * k), 6, 3); c.fillStyle = '#64E9D3'; c.fill(); texto(c, 'FAROL', 262, 33.5, { tam: 6.5, cor: '#FFD166', al: 'left' });
          hud(`${tituloFase()} · TELHADOS`, vidas, `${Math.round(k * 100)}%`);
          chuva(c, dt0, ui.light ? 24 : 70); vinheta(c);
          if (dist + HX >= fimX + 12) { emJogo = false; cena = null; venceuFase(); }
        },
      };
    }

    // ---------- FASE 4: cofre (memória que embaralha) ----------
    function cofre(inicio = 0) {
      emJogo = true; setBtn(null);
      ui.msg('Decore a <b>ordem dos bichos</b> e repita. Da 3ª senha em diante <b>o cofre embaralha</b>: siga os bichos, não o lugar!');
      const S = [['🦀', '#FF4D6D'], ['🐟', '#3A86FF'], ['🐢', '#52B788'], ['⚓', '#FFD166']];
      const SLOT = [{ x: 74, y: 50 }, { x: 156, y: 50 }, { x: 74, y: 118 }, { x: 156, y: 118 }], PW = 70, PH = 60;
      const RODADAS = [3, 4, 5]; let r = inicio, vidas = 3, seq = [], i = 0, modo = 'mostra', tm = 0, aceso = -1, acesoAte = 0, onde = [0, 1, 2, 3], de = [0, 1, 2, 3], troca = 0, trocas = 0;
      const nova = (mesma = false) => { if (!mesma) seq = Array.from({ length: RODADAS[r] }, () => Math.floor(Math.random() * 4)); i = 0; modo = 'mostra'; tm = -.7; onde = [0, 1, 2, 3]; de = [...onde]; };
      const embaralhar = () => { de = [...onde]; let novo; do novo = embaralha(onde); while (novo.every((v, k) => v === onde[k])); onde = novo; troca = 0; modo = 'troca'; som('oi'); };
      nova();
      const posDo = (simb, kk = 1) => { const a = SLOT[de[simb]], b = SLOT[onde[simb]], e = easeOut(kk); return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) - Math.sin(e * Math.PI) * 10 }; };
      const escolhe = k => {
        if (modo !== 'vez') return; aceso = k; acesoAte = gameNow() + 220; som('concha'); const p = posDo(k);
        if (k !== seq[i]) { vidas--; som('erro'); vib(70); treme(5); pisca(.35, '230,57,70'); if (vidas <= 0) return perdeu(() => cofre(r), 'Repita só a senha atual.'); fx.pop(150, 108, 'ERROU! OLHA DE NOVO', '#FF6B7A', 9); return nova(true); }
        fx.faisca(p.x + PW / 2, p.y + PH / 2, S[k][1], 10); fx.anel(p.x + PW / 2, p.y + PH / 2, S[k][1], 24);
        if (++i >= seq.length) { fx.pop(150, 108, 'SENHA CERTA!', '#64E9D3', 11); if (++r >= RODADAS.length) { modo = 'fim'; emJogo = false; return after(() => cena === me && venceuFase(), 700); } modo = 'espera'; after(() => cena === me && nova(), 800); }
      };
      const me = cena = {
        simbolo: k => { const simb = onde.indexOf(k); if (simb >= 0) escolhe(simb); }, // teclas 1–4 = posição na tela
        get estado() { return { modo, seq, i, vidas, r, onde }; },
        toque(p) { const k = [0, 1, 2, 3].find(s => { const q = posDo(s); return dentro(p, { x: q.x, y: q.y, w: PW, h: PH }); }); if (k != null) escolhe(k); },
        draw(dt, t) {
          noite(c, t, dt, { off: 80, farol: false }); c.fillStyle = 'rgba(4,6,16,.55)'; c.fillRect(0, 0, W, H);
          vidro(c, 62, 32, 176, 152, 14, { fundo: 'rgba(18,22,40,.92)', borda: 'rgba(233,196,106,.6)' });
          c.strokeStyle = 'rgba(233,196,106,.25)'; c.lineWidth = 3; c.beginPath(); c.arc(150, 108, 64, 0, 7); c.stroke();
          if (modo === 'mostra') { tm += dt; const passo = Math.max(.3, .62 - r * .08), k = Math.floor(tm / passo); aceso = tm >= 0 && k < seq.length && (tm % passo) < passo * .7 ? seq[k] : -1;
            if (k >= seq.length) { aceso = -1; if (r >= 2) { trocas = r >= 3 ? 2 : 1; embaralhar(); } else modo = 'vez'; } }
          else if (modo === 'troca') { troca += dt / .7; if (troca >= 1) { troca = 1; if (--trocas > 0) embaralhar(); else { de = [...onde]; modo = 'vez'; } } }
          else if (gameNow() > acesoAte) aceso = -1;
          for (let s = 0; s < 4; s++) { const p = posDo(s, modo === 'troca' ? troca : 1), on = aceso === s;
            if (on) brilho(c, p.x + PW / 2, p.y + PH / 2, 52, S[s][1] + 'AA');
            vidro(c, p.x, p.y, PW, PH, 10, { fundo: on ? S[s][1] : 'rgba(20,30,62,.95)', borda: on ? '#FFFFFF' : S[s][1] + '88' });
            c.save(); c.font = `${on ? 30 : 25}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(S[s][0], p.x + PW / 2, p.y + PH / 2 + 1); c.restore();
            texto(c, String(onde[s] + 1), p.x + 8, p.y + 9, { tam: 6, cor: 'rgba(255,255,255,.45)', borda: null }); }
          texto(c, modo === 'vez' ? `SUA VEZ · ${i}/${seq.length}` : modo === 'mostra' ? 'OLHA BEM…' : modo === 'troca' ? 'EMBARALHANDO… SEGUE OS BICHOS!' : 'BOA!', 150, 40, { tam: 7.5, cor: modo === 'vez' ? '#FFD166' : modo === 'troca' ? '#FF6B7A' : '#C9D1D9', peso: 900 });
          hud(`${tituloFase()} · COFRE`, vidas, `SENHA ${Math.min(r + 1, RODADAS.length)}/${RODADAS.length}`);
          vinheta(c);
        },
      };
    }

    // ---------- FASE 5: chefão em 3 fases ----------
    function chefe(inicio = 9) {
      emJogo = true; setBtn('TOCA! (segura = pulo alto)');
      ui.msg('<b>Ataque:</b> toque com a agulha no <b>verde</b> (no centro = CRÍTICO). <b>Defesa:</b> pule as ondas (onda gigante = <b>segura</b>) e esteja <b>no ar</b> quando o raio cair.');
      const HPMAX = 9, CHAO = 166, HX = 78, BX = 228; let hp = inicio, vidas = 3, modo = 'ataque', cur = 0, dir = 1, zona = 90, larg = 52, zdir = 1, golpes = 0, dano = 0, danoBoss = 0, ataques = [], y = CHAO, vy = 0, chao = true, espera = 0, socoT = 0, fase = 0, seg = 0, aviso = 0;
      const faseBoss = () => hp > 6 ? 0 : hp > 3 ? 1 : 2;
      const novaZona = () => { larg = [52, 42, 32][fase]; zona = rnd(8, 200 - larg - 8); };
      fase = faseBoss(); novaZona();
      const leva = () => { if (dano > 0) return false; vidas--; dano = 1.1; som('erro'); vib(80); treme(7); pisca(.4, '230,57,70'); fx.faisca(HX, y - 22, '#FF4D6D', 14); if (vidas <= 0) { perdeu(() => chefe(Math.min(HPMAX, hp + 2)), 'Volte só dois pontos de vida do chefe.'); return true; } return false; };
      const defesa = () => { modo = 'defesa'; ataques = []; const n = 2 + fase; let x = 240;
        for (let k = 0; k < n; k++) { const r = Math.random(); if (fase >= 2 && r < .35) ataques.push({ k: 'raio', t: -(k * .9) - .2, feito: false }); else { ataques.push({ k: fase >= 1 && r < .55 ? 'gigante' : 'onda', x, passou: false }); x += rnd(80, 110); } } };
      const me = cena = {
        get estado() { return { modo, cur, zona, larg, hp, vidas, ataques, chao, fase }; },
        toque() {
          if (espera > 0 || modo === 'fim') return;
          if (modo === 'ataque') {
            if (cur >= zona && cur <= zona + larg) { const crit = Math.abs(cur - (zona + larg / 2)) < 3.5, d = crit ? 2 : 1; hp = Math.max(0, hp - d); danoBoss = .5; socoT = .28; som('concha'); vib(30); congela(crit ? .12 : .06); treme(crit ? 6 : 3);
              fx.faisca(BX - 8, CHAO - 40, crit ? '#FFD166' : '#FFFFFF', crit ? 26 : 14, 150); fx.anel(BX - 8, CHAO - 40, crit ? '#FFD166' : '#64E9D3', 30); fx.pop(BX - 8, CHAO - 70, crit ? 'CRÍTICO! -2' : '-1', crit ? '#FFD166' : '#FFFFFF', crit ? 12 : 10); golpes++;
              if (hp <= 0) { emJogo = false; modo = 'fim'; espera = 9; som('missao'); pisca(.8, '255,209,102'); return after(() => cena === me && venceuFase(), 1100); }
              const nf = faseBoss(); if (nf !== fase) { fase = nf; aviso = 1.6; pisca(.6, '230,57,70'); treme(8); som('erro'); }
              if (golpes % 2 === 0) defesa(); else novaZona(); }
            else { if (leva()) return; novaZona(); espera = .45; fx.pop(150, 62, 'FORA DO VERDE', '#FF6B7A', 9); }
          } else if (chao) { vy = -235; chao = false; seg = 0; som('oi'); }
        },
        solta() { if (vy < -90) vy = -90; },
        draw(dt0, t) {
          const dt = pausa > 0 ? 0 : dt0; dano = Math.max(0, dano - dt); danoBoss = Math.max(0, danoBoss - dt); espera = Math.max(0, espera - dt); socoT = Math.max(0, socoT - dt); aviso = Math.max(0, aviso - dt);
          noite(c, t, dt0, { off: 120, farol: false });
          // farol da Escalvada apagado e o mar
          const lx = 262; c.fillStyle = '#2B2F3A'; c.beginPath(); c.moveTo(lx - 7, 128); c.lineTo(lx - 4, 40); c.lineTo(lx + 4, 40); c.lineTo(lx + 7, 128); c.fill(); c.fillStyle = '#8B1E2B'; c.fillRect(lx - 5.5, 70, 11, 6); c.fillRect(lx - 6.2, 98, 12.4, 6); c.fillStyle = '#1B1E26'; c.fillRect(lx - 7, 32, 14, 9);
          brilho(c, lx, 36, 14 + Math.sin(t * 5) * 3, `rgba(${['82,255,184', '255,183,3', '255,77,109'][fase]},.7)`);
          const mg = c.createLinearGradient(0, 128, 0, H); mg.addColorStop(0, '#102A4C'); mg.addColorStop(1, '#06101F'); c.fillStyle = mg; c.fillRect(0, 128, W, H - 128);
          c.strokeStyle = 'rgba(142,202,230,.25)'; c.lineWidth = .8; for (let row = 0; row < 4; row++) { c.beginPath(); for (let x = 0; x <= W; x += 6) c.lineTo(x, 136 + row * 9 + Math.sin(x / 16 + t * 2 + row) * 1.6); c.stroke(); }
          c.fillStyle = '#2A2F45'; c.fillRect(0, CHAO, W, 4); c.fillStyle = '#171B2C'; c.fillRect(0, CHAO + 4, W, H - CHAO - 4);
          drMareHD(c, BX, CHAO, 1.75, t, { dano: danoBoss, furia: fase, ataque: modo === 'defesa' ? 1 : 0 });
          // vida do chefe
          vidro(c, 150, 26, 142, 20, 8); texto(c, 'DR. MARÉ', 157, 32.5, { tam: 6, cor: '#52FFB8', al: 'left', borda: null }); texto(c, ['FASE 1', 'FASE 2 · FURIOSO', 'FASE 3 · DESESPERADO'][fase], 285, 32.5, { tam: 5.5, cor: ['#C9D1D9', '#FFB703', '#FF4D6D'][fase], al: 'right', borda: null });
          rr(c, 157, 37, 128, 5, 2.5); c.fillStyle = 'rgba(255,255,255,.1)'; c.fill(); rr(c, 157, 37, Math.max(5, 128 * hp / HPMAX), 5, 2.5); c.fillStyle = hp > 6 ? '#52FFB8' : hp > 3 ? '#FFB703' : '#FF4D6D'; c.fill();
          if (modo === 'ataque') {
            if (fase >= 1) { zona += zdir * (fase === 1 ? 26 : 44) * dt; if (zona < 6) { zona = 6; zdir = 1; } if (zona + larg > 194) { zona = 194 - larg; zdir = -1; } }
            cur += dir * (115 + (HPMAX - hp) * 9) * dt; if (cur > 200) { cur = 200; dir = -1; } if (cur < 0) { cur = 0; dir = 1; }
            vidro(c, 46, 58, 208, 18, 9); rr(c, 50 + zona, 61, larg, 12, 5); c.fillStyle = '#2E9E6E'; c.fill(); c.fillStyle = '#FFD166'; c.fillRect(50 + zona + larg / 2 - 1.2, 61, 2.4, 12);
            c.fillStyle = '#FFFFFF'; rr(c, 50 + cur - 1.3, 55, 2.6, 24, 1.3); c.fill(); brilho(c, 50 + cur, 67, 10, 'rgba(255,255,255,.5)');
            texto(c, 'ATACA NO VERDE!', 150, 88, { tam: 8, cor: '#FFD166', peso: 900 });
          } else if (modo === 'defesa') {
            seg += dt; const gg = segurando && vy < 0 && seg < .24 ? 760 * .42 : 760; vy += gg * dt; y += vy * dt; if (y >= CHAO) { y = CHAO; vy = 0; chao = true; }
            const vel = 150 + fase * 30;
            for (const a of ataques) {
              if (a.k === 'raio') { a.t += dt; if (a.t > 0 && a.t < .9) { const k = a.t / .9; c.save(); c.globalAlpha = .4 + k * .5; c.strokeStyle = '#FF4D6D'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(HX, CHAO, 16 - k * 9, 3 - k * 1.5, 0, 0, 7); c.stroke(); c.restore(); texto(c, 'PULA!', HX, CHAO - 56, { tam: 9, cor: '#FF4D6D', peso: 900, alpha: .6 + Math.sin(t * 30) * .4 }); }
                if (a.t >= .9 && !a.feito) { a.feito = true; treme(5); pisca(.4, '180,220,255'); const noAr = CHAO - y > 8; c.save(); c.strokeStyle = '#E0F7FF'; c.lineWidth = 2.2; c.beginPath(); let xx = HX, yy = 0; c.moveTo(xx, yy); while (yy < CHAO) { xx += rnd(-7, 7); yy += rnd(10, 18); c.lineTo(xx, Math.min(yy, CHAO)); } c.stroke(); c.restore(); fx.faisca(HX, CHAO, '#E0F7FF', 18, 140); if (!noAr && leva()) return; } }
              else { a.x -= vel * dt; const alto = a.k === 'gigante' ? 30 : 13, wl = a.k === 'gigante' ? 13 : 9;
                const g = c.createLinearGradient(0, CHAO - alto, 0, CHAO); g.addColorStop(0, '#8ECAE6'); g.addColorStop(1, '#1D5FA8'); c.fillStyle = g;
                c.beginPath(); c.moveTo(a.x - wl, CHAO); c.quadraticCurveTo(a.x - wl * .6, CHAO - alto, a.x + wl * .3, CHAO - alto); c.quadraticCurveTo(a.x + wl * .9, CHAO - alto * .7, a.x + wl, CHAO); c.fill();
                c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(a.x, CHAO - alto + 1, wl * .5, 1.6, 0, 0, 7); c.fill();
                if (!a.passou && Math.abs(a.x - HX) < wl * .8 && CHAO - y < alto - 2) { a.passou = true; if (leva()) return; } if (a.x < HX - 14) a.passou = true; }
            }
            ataques = ataques.filter(a => a.k === 'raio' ? a.t < 1.3 : a.x > -30);
            if (!ataques.length && chao) { modo = 'ataque'; novaZona(); }
            texto(c, 'DEFENDE!', 150, 70, { tam: 9, cor: '#8ECAE6', peso: 900 });
          }
          heroiHD(c, modo === 'ataque' && socoT > 0 ? BX - 30 : HX, modo === 'ataque' ? CHAO : y, 1.35, { pose: socoT > 0 ? 'soco' : !chao ? 'pulo' : 'parado', dano: dano > 0, t });
          if (aviso > 0) { c.fillStyle = `rgba(120,10,30,${aviso * .2})`; c.fillRect(0, 0, W, H); texto(c, fase === 1 ? 'ELE FICOU FURIOSO!' : 'ÚLTIMA FASE: TUDO OU NADA', 150, 112, { tam: 12, cor: '#FF4D6D', peso: 900 }); }
          hud(`${tituloFase()} · CHEFÃO`, vidas);
          chuva(c, dt0, ui.light ? 24 : 70); vinheta(c);
        },
      };
    }

    // ---------- final: troféu e foto ----------
    let posicao = null, codigo = null, total = null, codDM = null;
    async function registrar() {
      if (!online) return;
      for (let i = 0; i < 6 && !posicao; i++) { // tenta algumas vezes: o save pode estar ocupado (salvamento automático) ou a rede oscilar
        try { await online.save?.(true); const r = await online.request('/api/conquistas/gothampari'); posicao = r.voce?.pos || null; codigo = r.voce?.codigo || null; total = r.total ?? null; } catch {}
        if (!posicao) await new Promise(ok => setTimeout(ok, 2000));
      }
    }
    function trofeu(c, x, y, s) {
      c.save(); c.translate(x, y); c.scale(s, s); const g = c.createLinearGradient(-8, -22, 8, 0); g.addColorStop(0, '#FFF3C4'); g.addColorStop(.5, '#FFD166'); g.addColorStop(1, '#C99A2E');
      c.fillStyle = '#5C3A21'; rr(c, -8, -3, 16, 4, 1); c.fill(); c.fillStyle = g; c.fillRect(-1.4, -9, 2.8, 6); c.beginPath(); c.moveTo(-7, -22); c.lineTo(7, -22); c.quadraticCurveTo(7, -9, 0, -9); c.quadraticCurveTo(-7, -9, -7, -22); c.fill();
      c.strokeStyle = '#FFD166'; c.lineWidth = 1.5; c.beginPath(); c.arc(-7, -17.5, 3, Math.PI * .5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(7, -17.5, 3, -Math.PI * .5, Math.PI * .5); c.stroke();
      emblema(c, 0, -16, 4, '#0B1226'); c.restore();
    }
    function cenaFinal(c, t, dt) {
      noite(c, t, dt, { off: t * 4 });
      for (let i = 0; i < 6; i++) { const fx0 = 40 + (i * 47) % 230, fy = 26 + (i * 23) % 50, e = ((t * .8 + i * .37) % 1), cor = ['#FFD166', '#FF4D6D', '#64E9D3', '#FFFFFF', '#B983FF', '#8ECAE6'][i];
        c.save(); c.globalAlpha = 1 - e; c.fillStyle = cor; for (let a = 0; a < 14; a++) { c.beginPath(); c.arc(fx0 + Math.cos(a * .45) * e * 26, fy + Math.sin(a * .45) * e * 26 + e * e * 6, 1.2, 0, 7); c.fill(); } c.restore(); }
      c.save(); c.globalAlpha = .22 + Math.sin(t * 3) * .05; const g = c.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, 'rgba(255,243,196,0)'); g.addColorStop(1, 'rgba(255,243,196,.9)'); c.fillStyle = g; c.beginPath(); c.moveTo(120, 0); c.lineTo(180, 0); c.lineTo(205, 150); c.lineTo(95, 150); c.fill(); c.restore();
      const pg = c.createLinearGradient(0, 140, 0, 160); pg.addColorStop(0, '#FFD166'); pg.addColorStop(1, '#B07D1E'); c.fillStyle = pg; rr(c, 100, 146, 100, 14, 3); c.fill(); c.fillStyle = '#0B1226'; c.fillRect(0, 160, W, 30);
      texto(c, posicao ? posicao + 'º' : '🏆', 150, 154, { tam: 9, cor: '#0B1226', borda: null, peso: 900 });
      if (look) { c.save(); c.imageSmoothingEnabled = false; c.translate(128, 146); c.scale(6.4, 6.4); try { desenharBonecoHD(c, 0, 0, look, t, {}); } catch {} c.restore(); c.imageSmoothingEnabled = true; }
      heroiHD(c, look ? 172 : 150, 146, 1.75, { t, lado: -1 });
      trofeu(c, look ? 150 : 132, 118 + Math.sin(t * 4) * 1.5, 1.4); brilho(c, look ? 150 : 132, 104, 24, 'rgba(255,209,102,.5)');
      vinheta(c);
    }
    async function final() {
      emJogo = false; st.fase = 6; if (!st.fim) { st.fim = Date.now(); } salvar(st); setBtn('📸 SALVAR FOTO PRO STORY');
      som('missao'); vib([60, 60, 120]); fx.faisca(150, 80, '#FFD166', 30, 160); fx.faisca(150, 80, '#64E9D3', 30, 160);
      ui.msg('Registrando tua vitória no servidor…');
      await registrar();
      const regra = !arroba ? '⚠️ Entra com teu @ (menu Conta) pra tua vitória valer no ranking e no prêmio.'
        : posicao === 1 ? '🏆 <b>VOCÊ FOI O 1º A ZERAR!</b> Posta essa foto no Story marcando <b>@guaraparipixel</b> e manda DM: o Pix de <b>R$10</b> vai pra um adulto responsável por você.'
        : `Você foi o <b>${posicao ? posicao + 'º' : 'mais novo'}</b> a zerar! Posta no Story marcando <b>@guaraparipixel</b>: os mais rápidos aparecem no próximo episódio 🎬`;
      codDM = arroba && !posicao ? codigoVitoria(arroba, st.tempo, st.fim) : null;
      const falhou = codDM ? ` 📩 <b>Manda no direct do @guaraparipixel:</b> <b style="color:#FFD166;letter-spacing:1px">ZEREI ${codDM}</b> — o robô confere na hora. Vale a hora em que você terminou.` : '';
      ui.msg(regra + falhou + (codigo ? ` <small>código ${codigo}</small>` : ''));
      cena = {
        toque() { foto(); },
        draw(dt, t) { cenaFinal(c, t, dt);
          texto(c, 'ZEREI GOTHAMPARI', 150, 26, { tam: 15, cor: '#FFD166', peso: 900 }); texto(c, `${arroba ? '@' + arroba : nome} · ${mmss(st.tempo)}`, 150, 44, { tam: 9, peso: 800 });
          if (posicao) texto(c, `${posicao}º A ZERAR`, 150, 58, { tam: 8.5, cor: '#64E9D3', peso: 900 });
          else if (codDM) { texto(c, 'MANDA NO DIRECT: ZEREI ' + codDM, 150, 58, { tam: 7.5, cor: '#64E9D3', peso: 900 }); } },
      };
    }
    async function foto() {
      const FW = 1080, FH = 1920, fc = document.createElement('canvas'); fc.width = FW; fc.height = FH; const x = fc.getContext('2d');
      try { await document.fonts?.load('900 40px Montserrat'); } catch {}
      const g = x.createLinearGradient(0, 0, 0, FH); g.addColorStop(0, '#03050D'); g.addColorStop(.5, '#0B1433'); g.addColorStop(1, '#24194A'); x.fillStyle = g; x.fillRect(0, 0, FW, FH);
      x.save(); x.translate(0, 560); x.scale(3.6, 3.6); cenaFinal(x, gameNow() / 1000, 0); x.restore();
      texto(x, 'ZEREI', FW / 2, 210, { tam: 120, peso: 900, lw: 18 }); texto(x, 'GOTHAMPARI', FW / 2, 350, { tam: 120, cor: '#FFD166', peso: 900, lw: 18 });
      texto(x, arroba ? '@' + arroba : nome, FW / 2, 470, { tam: 62, peso: 800, lw: 12 });
      texto(x, `${posicao ? posicao + 'º a zerar · ' : ''}${mmss(st.tempo)}`, FW / 2, 1330, { tam: 58, cor: '#64E9D3', peso: 900, lw: 12 });
      texto(x, 'SEGUE E MARCA', FW / 2, FH - 330, { tam: 50, peso: 800, lw: 10 }); texto(x, '@guaraparipixel', FW / 2, FH - 250, { tam: 72, cor: '#FFD166', peso: 900, lw: 14 }); texto(x, 'guaraparipixel.vercel.app', FW / 2, FH - 165, { tam: 40, cor: '#8ECAE6', peso: 700, lw: 8 });
      if (codigo || codDM) texto(x, `código ${codigo || codDM}`, FW / 2, FH - 90, { tam: 32, cor: '#8D99AE', peso: 700, borda: null });
      const blob = await new Promise(r => fc.toBlob(r, 'image/png')); if (!blob) return;
      const arq = new File([blob], 'zerei-gothampari.png', { type: 'image/png' });
      try { if (navigator.canShare?.({ files: [arq] })) { await navigator.share({ files: [arq], title: 'Zerei Gothampari', text: 'Zerei Gothampari em Guarapari Pixel 🦇 @guaraparipixel' }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'zerei-gothampari.png'; document.body.appendChild(a); a.click(); a.remove();
      ui.msg('📸 Foto salva! Agora posta no Story marcando <b>@guaraparipixel</b>.');
    }

    // ---------- roteiro ----------
    function proxima() {
      const f = st.fase;
      if (f >= 6 || st.fim) return final();
      if (f === 0) return cartao('GOTHAMPARI', ['Você desceu pelo porão do Radium… e saiu numa Guarapari que ninguém conhece.', 'O Dr. Maré roubou a luz do farol da Escalvada: à meia-noite a maré engole a cidade.', 'Só o Morcego das Ondas pode impedir. 5 fases. Bora?'], 'COMEÇAR', () => { st.fase = 1; salvar(st); proxima(); });
      const intros = [null,
        ['Na porta do Radium, o Dr. Maré deixou 4 enigmas de lógica.', 'Você tem 20 segundos por pergunta e 3 corações. Se cair, volta só um enigma.'],
        fugitivos.length ? ['O Dr. Maré soltou os presos da Ilha Rasa! Eles e os capangas fecharam o beco.', `Derrube 12. Toque no lado do inimigo (ou ← →). Laranja (${fugitivos.slice(0, 5).join(', ')}) aguenta 2 socos, vermelho 3. Roxo finge: espere o ! vermelho.`] : ['Os capangas fecharam o beco.', 'Derrube 12. Toque no lado do inimigo. Roxo finge: espere o ! vermelho.'],
        ['O Dr. Maré fugiu pelos telhados do Centro.', 'Pule os vãos e as antenas, segure o pulo nas caixas d’água e fique no chão quando passar drone.'],
        ['A luz do farol tá trancada num cofre.', '3 senhas de bichos. Na 3ª o cofre embaralha os botões. Teclas 1–4 escolhem a posição na tela.'],
        ['Ele tá no farol. É agora ou nunca.', '3 fases de chefão: toque no verde para atacar; na defesa, pule as ondas e o raio. 9 de vida.'],
      ];
      const jogos = [null, enigmas, beco, telhados, cofre, chefe];
      cartao(`FASE ${f}/5 · ${FASES[f - 1].toUpperCase()}`, intros[f], 'BORA', jogos[f], { heroiOn: f !== 1, vilao: f === 1 || f === 5 });
    }

    if (!gothamAberto() && !st.fim) {
      const falta = GOTHAM.abre - Date.now(), h = Math.floor(falta / 3600e3), m = Math.floor(falta / 60e3) % 60;
      cartao('GOTHAMPARI ABRE ÀS 19H', ['O porão do Radium tá trancado… por enquanto.', `Abre em ${h ? h + 'h ' : ''}${m}min. O 1º a zerar leva R$10 no Pix e aparece no próximo episódio.`, 'Fica de olho nos Stories da @guaraparipixel.'], 'OK', () => sair(null));
    } else proxima();

    const quadro = (dt, tS) => {
      if (emJogo && !st.fim) st.tempo += dt * 1000;
      pausa = Math.max(0, pausa - dt); tremor = Math.max(0, tremor - dt * 30); flash = Math.max(0, flash - dt * 2.5);
      const sx = tremor ? rnd(-tremor, tremor) * .5 : 0, sy = tremor ? rnd(-tremor, tremor) * .5 : 0;
      c.setTransform(scale, 0, 0, scale, sx * scale, sy * scale);
      try { cena?.draw(dt, tS); } catch (e) { console.error(e); }
      fx.draw(c, pausa > 0 ? 0 : dt);
      if (flash > 0) { c.fillStyle = `rgba(${flashCor},${flash * .5})`; c.fillRect(-10, -10, W + 20, H + 20); }
    };
    const loop = now => {
      if (closed) return;
      for (let i = delays.length - 1; i >= 0; i--) {
        if (now >= delays[i].at) delays.splice(i, 1)[0].callback();
      }
      if (closed) return;
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      quadro(dt, now / 1000);
      ui.frame(loop);
    };
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { let tf = 0; window.__frame = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { tf += dt; quadro(dt, tf); } }; } // teste local: avança quadros sem depender da tela
    ui.frame(loop);
  });
}
