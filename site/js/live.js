// Camada viva. TUDO é função do tempo t (segundos): mesma t => mesmo quadro.
// Isso deixa a animação igual em qualquer tela (60/120 Hz) e permite renderizar vídeo quadro a quadro.
import { TS, MAP_H } from './config.js';
import { rodoviaX, isRocky, BLACK_RANGE, SAND_W } from './world.js';
import { rng, pick, hash2 } from './util.js';

const SKIN = ['#F5D0B5', '#E8B48F', '#C98E66', '#A56B45', '#7A4A2E'];
const CLOTH = ['#FF3C38', '#FFD166', '#2EC4B6', '#F7B2AD', '#8E6CCF', '#2E86C1', '#FFFFFF', '#FF8C42'];
const CARS = ['#C8553D', '#F2F2F2', '#2E86C1', '#3B3A40', '#FFD166', '#27AE60', '#9A9A9A'];
const wrap = (v, m) => ((v % m) + m) % m;
// brilho redondo pré-desenhado (luz de janela/poste à noite)
let GLOW = null;
function glow() {
  if (GLOW) return GLOW;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,200,110,.9)'); r.addColorStop(0.35, 'rgba(255,170,80,.35)'); r.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (GLOW = c);
}
let NUVEM = null;
function nuvem() {
  if (NUVEM) return NUVEM;
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  for (const [x, y, r] of [[90, 80, 70], [150, 70, 60], [190, 95, 45], [60, 100, 40], [130, 110, 55]]) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(10,30,50,.5)'); gr.addColorStop(1, 'rgba(10,30,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 160);
  }
  return (NUVEM = c);
}
const pingpong = (v, m) => { const k = wrap(v, 2 * m); return k < m ? k : 2 * m - k; };

export class Live {
  constructor(world, city, info, opts = {}) {
    this.w = world; this.city = city; this.info = info;
    const r = rng(42);
    this.beach = [];
    for (let y = 0; y < MAP_H; y++) if (world.sandW[y] > 0 && !isRocky(y)) this.beach.push(y);
    // opts.crowd: multidão "da Guarapari real" para cenas de vídeo (NPCs anônimos, não são moradores)
    const pop = opts.crowd || city.populacao || 0;
    this.scene = { vanishAt: null, vanishDur: 0.9 };
    this.extra = null;
    this.umbrellas = [];
    if (opts.crowd) {
      const cols = ['#FF3C38', '#FFD166', '#2EC4B6', '#F7B2AD', '#8E6CCF', '#FF8C42', '#FFFFFF'];
      const n = Math.min(this.beach.length * 2, Math.round(opts.crowd / 2));
      for (let i = 0; i < n; i++) {
        const y = this.beach[Math.floor(hash2(i, 3, 11) * this.beach.length)];
        this.umbrellas.push({ x: (world.coast[y] + 0.8 + hash2(i, 4, 12) * (SAND_W - 2)) * TS, y: y * TS + Math.floor(hash2(i, 5, 13) * 6),
          c: cols[Math.floor(hash2(i, 6, 14) * cols.length)], towel: hash2(i, 7, 15) >= 0.6 });
      }
    }
    this.walkers = Array.from({ length: opts.crowd ? Math.min(900, pop) : 0 }, () => ({ // a praia já tem os moradores de verdade
      i0: r() * this.beach.length, off: 0.4 + r() * (SAND_W - 1), v: (0.15 + r() * 0.5) * (r() < 0.5 ? -1 : 1),
      skin: pick(r, SKIN), cloth: pick(r, CLOTH), ph: r() * 10,
    }));
    const verao = city.estacao === 'verao';
    const nC = pop ? Math.min(verao ? 40 : 16, Math.ceil(pop / 40)) : 0;
    this.cars = Array.from({ length: nC }, (_, i) => ({ y0: r() * MAP_H, lane: i % 2, c: pick(r, CARS), v: (verao ? 1 : 2) + r() * 1.5 }));
    this.gulls = Array.from({ length: 7 }, () => ({ x: 70 + r() * 20, y0: r() * MAP_H, v: 1 + r(), ph: r() * 6 }));
    this.boats = [
      { x: world.coast[204] + SAND_W + 3, y: 204, c: '#FF3C38' }, { x: world.coast[209] + SAND_W + 4, y: 209, c: '#2E86C1' },
      { x: world.coast[214] + SAND_W + 2, y: 213, c: '#FFD166' }, { x: world.coast[145] + SAND_W + 2, y: 144, c: '#27AE60' },
    ];
    this.crab = { x: 0, y: 0 };
  }

  // noite de verdade: escuro com "buracos" de luz nos postes, janelas, carros e no jogador (camada em 1/3 da resolução)
  escuro(ctx, view, light, t, y0, y1) {
    const W2 = ctx.canvas.width, H2 = ctx.canvas.height, k = 3, lw = Math.ceil(W2 / k), lh = Math.ceil(H2 / k);
    if (!this._lc || this._lc.width !== lw || this._lc.height !== lh) { this._lc = document.createElement('canvas'); this._lc.width = lw; this._lc.height = lh; }
    const c = this._lc.getContext('2d'), s = W2 / view.w / k, w = this.w;
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, lw, lh);
    c.fillStyle = `rgba(6,16,46,${(0.7 * light.night).toFixed(3)})`; c.fillRect(0, 0, lw, lh);
    c.globalCompositeOperation = 'destination-out';
    const furo = (wx, wy, r, forca = 1) => { const x = (wx - view.x) * s, y = (wy - view.y) * s, rr = r * s; if (x < -rr || y < -rr || x > lw + rr || y > lh + rr) return;
      const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `rgba(0,0,0,${forca})`); g.addColorStop(0.55, `rgba(0,0,0,${(forca * 0.55).toFixed(2)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); };
    for (let y = y0; y <= y1; y += 4) if (!isRocky(y)) furo((w.coast[y] - 1) * TS + 4, y * TS, 22, 0.95); // postes da orla
    let n = 0; for (const [x, y] of this.info.windows) if (hash2(x, y, 1) < 0.45 && y > view.y - 20 && y < view.y + view.h + 20 && n++ < 160) furo(x + 1, y + 3, 9, 0.7); // janelas
    for (const cr of this.cars) { const yy = wrap(cr.y0 + (cr.lane ? -1 : 1) * cr.v * t, MAP_H), py = yy * TS; if (py < view.y - 30 || py > view.y + view.h + 30) continue; furo((rodoviaX(Math.floor(yy)) + cr.lane) * TS + 4, py + (cr.lane ? -8 : 14), 14, 0.8); }
    for (const f of this.focos || []) furo(f.x, f.y, f.r || 26, f.f ?? 0.9); // jogador, fogueira, etc.
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(this._lc, 0, 0, W2, H2); ctx.restore();
  }
  draw(ctx, t, view, light, highlight) {
    const { w } = this;
    const P = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), ww, hh); };
    const y0 = Math.max(0, Math.floor(view.y / TS) - 2), y1 = Math.min(MAP_H - 1, Math.ceil((view.y + view.h) / TS) + 2);
    const vis = yPx => yPx > view.y - 60 && yPx < view.y + view.h + 60;

    // brilho do sol na água
    for (let y = y0; y <= y1; y += 2) for (let k = 0; k < 3; k++) {
      const ph = hash2(y, k, 21) * 6.28;
      if (Math.sin(t * 1.7 + ph) > 0.92) P((w.coast[y] + SAND_W + 2 + hash2(y, k, 22) * 22) * TS, y * TS + k * 3, 3, 1, 'rgba(255,255,255,.7)');
    }
    // espuma
    for (let y = y0; y <= y1; y++) {
      const sx = (w.coast[y] + Math.max(w.sandW[y], 2)) * TS;
      for (let k = 0; k < 8; k += 2) {
        const sw = Math.sin(t * 1.6 + y * 0.7 + k * 0.4);
        P(sx + 1 + sw * 1.5, y * TS + k, 2, 2, sw > -0.3 ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.45)');
      }
    }
    // monazita brilhando
    for (let y = BLACK_RANGE[0]; y <= BLACK_RANGE[1]; y++) for (let k = 0; k < 5; k++) {
      if (Math.sin(t * 3 + hash2(y, k, 7) * 6.28) > 0.85) P((w.coast[y] + hash2(y, k, 8) * 2.8) * TS, y * TS + hash2(y, k, 9) * 8, 1, 1, '#9CF6C8');
    }
    // coqueiros (balançando)
    for (const p of w.palms) {
      const px = p.x * TS + 1, py = p.y * TS; if (!vis(py)) continue;
      const sway = Math.round(Math.sin(t * 1.2 + p.y) * 1);
      P(px + 3, py + 7, 5, 1, 'rgba(0,0,0,.15)');
      P(px + 3, py - 2, 1, 9, '#8A5A35'); P(px + 4, py - 6, 1, 5, '#8A5A35');
      const tx = px + 4 + sway, ty = py - 8;
      P(tx - 4, ty + 1, 4, 1, '#2F8F3A'); P(tx + 1, ty + 1, 4, 1, '#2F8F3A');
      P(tx - 5, ty + 2, 2, 1, '#2F8F3A'); P(tx + 4, ty + 2, 2, 1, '#2F8F3A');
      P(tx - 2, ty, 5, 1, '#3FAE4A'); P(tx - 1, ty - 1, 3, 1, '#3FAE4A');
      P(tx, ty + 2, 1, 1, '#6B4423');
    }
    // "sumiço": cada coisa desaparece num instante, varrendo de cima para baixo da tela
    const sc = this.scene;
    const gone = (py) => {
      if (sc.vanishAt == null) return 0;
      const k = Math.max(0, Math.min(1, (py - view.y) / Math.max(1, view.h)));
      const vt = sc.vanishAt + k * sc.vanishDur;
      return t < vt ? 0 : t < vt + 0.32 ? (t - vt) / 0.32 : 2; // 0 visível, 0..1 fumaça, 2 sumiu
    };
    const puff = (x, y, k) => {
      const r = 1 + k * 4, a = (1 - k).toFixed(2);
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4], [1.4, 0], [-1.4, 0]])
        P(x + dx * r, y + dy * r, 2, 2, `rgba(255,255,255,${a})`);
    };
    for (const u of this.umbrellas) {
      if (!vis(u.y)) continue;
      const gk = gone(u.y); if (gk === 2) continue;
      if (gk > 0) { puff(u.x + 2, u.y, gk); continue; }
      if (u.towel) P(u.x, u.y, 2, 4, u.c);
      else { P(u.x - 1, u.y + 4, 6, 2, 'rgba(0,0,0,.15)'); P(u.x, u.y, 5, 2, u.c); P(u.x + 1, u.y - 1, 3, 1, u.c); P(u.x + 2, u.y, 1, 2, '#FFFFFF'); P(u.x + 2, u.y + 2, 1, 3, '#6B4423'); }
    }
    // banhistas
    const n = this.beach.length;
    for (const p of this.walkers) {
      const k = pingpong(p.i0 + p.v * t, n - 1);
      const yi = this.beach[Math.floor(k)], py = yi * TS + (k % 1) * TS;
      if (!vis(py)) continue;
      const px = (w.coast[yi] + p.off) * TS;
      const gk = gone(py); if (gk === 2) continue;
      if (gk > 0) { puff(px + 1, py - 1, gk); continue; }
      const step = Math.sin(t * 8 + p.ph) > 0 ? 1 : 0;
      P(px, py - 3, 2, 2, p.skin); P(px, py - 1, 2, 2, p.cloth); P(px + step, py + 1, 1, 1, p.skin);
    }
    // Rodovia do Sol
    for (const c of this.cars) {
      const y = wrap(c.y0 + (c.lane ? -1 : 1) * c.v * t, MAP_H), py = y * TS;
      if (!vis(py)) continue;
      const px = (rodoviaX(Math.floor(y)) + c.lane) * TS + 2;
      const gk = gone(py); if (gk === 2) continue;
      if (gk > 0) { puff(px + 2, py + 3, gk); continue; }
      P(px, py + 7, 4, 1, 'rgba(0,0,0,.25)');
      P(px, py, 4, 7, c.c); P(px, py + (c.lane ? 1 : 4), 4, 2, '#8ECAE6');
    }
    // carro de som
    { const y = wrap(60 + 0.6 * t, MAP_H), py = y * TS, px = rodoviaX(Math.floor(y)) * TS + 2;
      P(px, py, 4, 8, '#F2F2F2'); P(px, py + 5, 4, 2, '#8ECAE6'); P(px + 1, py - 2, 2, 2, '#FFD166');
      this.somPos = [px + 2, py]; }
    // bandeira da Câmara
    if (this.info.flag) { const [fx, fy] = this.info.flag;
      for (let i = 0; i < 7; i++) { const o = Math.round(Math.sin(t * 5 - i * 0.8)); P(fx + i, fy + o, 1, 2, '#2EC4B6'); P(fx + i, fy + 2 + o, 1, 2, '#FFD166'); } }
    // gaivotas
    for (const g of this.gulls) {
      const y = wrap(g.y0 - g.v * 1.2 * t, MAP_H + 4) - 2, py = y * TS; if (!vis(py)) continue;
      const px = (g.x + Math.sin(t * 0.5 + g.ph) * 4) * TS;
      const f = Math.sin(t * 10 + g.ph) > 0 ? 1 : 0;
      P(px - 2, py - f, 2, 1, '#FFFFFF'); P(px, py, 1, 1, '#FFFFFF'); P(px + 1, py - f, 2, 1, '#FFFFFF');
      P(px, py + 10, 1, 1, 'rgba(0,0,0,.15)');
    }
    // barcos
    for (const b of this.boats) {
      const py = b.y * TS + Math.round(Math.sin(t * 2 + b.y)), px = b.x * TS;
      if (!vis(py)) continue;
      P(px, py + 2, 8, 3, b.c); P(px + 1, py + 5, 6, 1, '#5A3A22'); P(px + 3, py - 4, 1, 6, '#555'); P(px + 4, py - 4, 3, 4, '#F2F2F2');
    }
    // passeio de barco Praia do Morro <-> Três Ilhas
    { const k = (Math.sin(t * 0.08) + 1) / 2;
      const px = (w.coast[110] + SAND_W + 3 + k * 13) * TS, py = (110 - k * 34) * TS;
      if (vis(py)) { P(px, py, 10, 4, '#F2F2F2'); P(px + 2, py - 3, 6, 3, '#2E86C1'); P(px, py + 4, 10, 1, '#1A5276');
        P(px + 10, py + 2, 4, 1, 'rgba(255,255,255,.6)'); } }
    // vapor da panela de Meaípe
    if (this.info.panela) { const [vx, vy] = this.info.panela;
      for (let i = 0; i < 4; i++) { const k = (t * 0.6 + i * 0.25) % 1; P(vx + Math.sin(k * 6 + i) * 3, vy - k * 14, 2, 2, `rgba(255,255,255,${(0.6 * (1 - k)).toFixed(2)})`); } }
    // nível da caixa d'água de Setiba
    if (this.info.caixa) { const [x, y, ww, hh] = this.info.caixa; const nivel = Math.max(0, Math.min(100, this.city.agua_setiba ?? 100));
      const vazio = Math.round(hh * (1 - nivel / 100)); if (vazio) P(x, y, ww, vazio, '#4A5A66'); }
    // Monazito
    { const y = 157.5 + Math.sin(t * 0.3) * 2.5;
      const px = Math.round((w.coast[Math.floor(y)] + 2.5 + Math.sin(t * 0.9) * 1.5) * TS), py = Math.round(y * TS);
      const g = Math.sin(t * 3) > 0 ? 'rgba(156,246,200,.35)' : 'rgba(156,246,200,.2)';
      P(px - 3, py - 4, 13, 11, g); P(px - 1, py - 6, 9, 15, g);
      const lg = Math.sin(t * 12) > 0 ? 1 : 0;
      P(px, py, 7, 4, '#E63946'); P(px + 1, py - 1, 5, 1, '#E63946');
      P(px - 2, py - 2 + lg, 2, 2, '#E63946'); P(px + 7, py - 1 - lg, 2, 2, '#E63946');
      P(px + 1, py - 3, 1, 2, '#1B1B1B'); P(px + 5, py - 3, 1, 2, '#1B1B1B');
      for (const lx of [0, 2, 4, 6]) P(px + lx, py + 4, 1, 1, '#B02A35');
      this.crab = { x: px + 3, y: py + 1 }; }
    // destaque da casa procurada
    if (highlight) {
      const { x, y, top } = highlight;
      const b = Math.round(Math.abs(Math.sin(t * 4)) * 4);
      const ay = top - 14 - b;
      P(x + 5, ay, 6, 5, '#0B2545'); P(x + 6, ay, 4, 4, '#FFD166');
      P(x + 4, ay + 4, 8, 2, '#0B2545'); P(x + 5, ay + 4, 6, 1, '#FFD166'); P(x + 6, ay + 5, 4, 1, '#FFD166'); P(x + 7, ay + 6, 2, 1, '#FFD166');
      if (Math.sin(t * 6) > -0.2) {
        P(x, top - 1, 16, 1, '#FFD166'); P(x, y + 16, 16, 1, '#FFD166');
        P(x - 1, top - 1, 1, y + 18 - top, '#FFD166'); P(x + 16, top - 1, 1, y + 18 - top, '#FFD166');
      }
    }

    // cenas do diretor (vídeos) desenham aqui, no espaço do mundo, antes da luz
    if (this.extra) this.extra(ctx, t, P, view);

    // sombras de nuvens passando devagar (de dia)
    if (this.nuvens !== false && light.night < 0.85) {
      const nv = nuvem(), a = 0.32 * (1 - light.night);
      ctx.save(); ctx.globalAlpha = a; ctx.imageSmoothingEnabled = true;
      for (let i = 0; i < 9; i++) {
        const cw = 150 + hash2(i, 1, 501) * 140, chh = cw * 0.62;
        const cx = wrap(hash2(i, 2, 502) * 900 + t * (2.2 + hash2(i, 3, 503) * 1.6), 900) - 150;
        const cy = wrap(hash2(i, 4, 504) * MAP_H * TS + t * 1.1, MAP_H * TS + 200) - 100;
        if (cy + chh < view.y || cy > view.y + view.h || cx + cw < view.x || cx > view.x + view.w) continue;
        ctx.drawImage(nv, cx, cy, cw, chh);
      }
      ctx.restore();
    }

    // luz do dia: entardecer dourado e noite
    if (light.golden > 0 || light.night > 0) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (light.golden > 0) { // pôr do sol: luz quente vinda de cima, sem "esverdear" a grama
        const g = light.golden, H = ctx.canvas.height;
        ctx.globalCompositeOperation = 'soft-light';
        const gr = ctx.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, `rgba(255,94,70,${(0.55 * g).toFixed(3)})`); gr.addColorStop(1, `rgba(255,150,110,${(0.3 * g).toFixed(3)})`);
        ctx.fillStyle = gr; ctx.fillRect(0, 0, ctx.canvas.width, H);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(255,120,90,${(0.08 * g).toFixed(3)})`; ctx.fillRect(0, 0, ctx.canvas.width, H);
      }
      if (light.night > 0) {
        if (this.leve) { ctx.fillStyle = `rgba(11,26,58,${(0.58 * light.night).toFixed(3)})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
        else this.escuro(ctx, view, light, t, y0, y1);
      }
      ctx.restore();
    }
    // de dia: luz do sol suave vindo de cima-esquerda (quente) e sombra fria no canto oposto
    if (!this.leve && light.night < 0.6) {
      const a = 1 - light.night / 0.6, W2 = ctx.canvas.width, H2 = ctx.canvas.height;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'soft-light';
      const sol = ctx.createLinearGradient(0, 0, W2, H2); sol.addColorStop(0, `rgba(255,236,170,${(0.22 * a).toFixed(3)})`); sol.addColorStop(0.55, 'rgba(255,255,255,0)'); sol.addColorStop(1, `rgba(60,110,190,${(0.16 * a).toFixed(3)})`);
      ctx.fillStyle = sol; ctx.fillRect(0, 0, W2, H2); ctx.restore();
    }
    if (light.night > 0.3) {
      // luz quente das janelas e dos postes, somando (fica bonito no escuro)
      const gl = glow(), ka = this.leve ? 0 : Math.min(1, (light.night - 0.3) / 0.5);
      if (ka) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * ka; ctx.imageSmoothingEnabled = true;
      for (const [x, y] of this.info.windows) if (hash2(x, y, 1) < 0.45 && vis(y)) ctx.drawImage(gl, x - 5, y - 5, 12, 12);
      ctx.globalAlpha = 0.5 * ka;
      for (let y = y0; y <= y1; y += 4) if (!isRocky(y)) ctx.drawImage(gl, (w.coast[y] - 1) * TS - 6, y * TS - 8, 20, 18);
      ctx.restore(); }
      for (const [x, y] of this.info.windows) if (hash2(x, y, 1) < 0.45 && vis(y)) P(x, y, 2, 2, '#FFD166');
      for (let y = y0; y <= y1; y += 4) if (!isRocky(y)) {
        const lx = (w.coast[y] - 1) * TS + 4, ly = y * TS;
        P(lx - 2, ly - 2, 5, 5, 'rgba(255,209,102,.18)'); P(lx, ly, 1, 1, '#FFF3C4');
      }
      const rw = this.info.radiumWindows?.[11];
      if (rw && Math.sin(t * 13) + Math.sin(t * 7.3) > -0.6) { P(rw[0] - 3, rw[1] - 3, 9, 9, 'rgba(156,246,200,.25)'); P(rw[0], rw[1], 3, 3, '#B8FFD9'); }
      for (const c of this.cars) {
        const y = wrap(c.y0 + (c.lane ? -1 : 1) * c.v * t, MAP_H), py = y * TS;
        if (vis(py)) P((rodoviaX(Math.floor(y)) + c.lane) * TS + 2, py + (c.lane ? -2 : 8), 4, 2, 'rgba(255,243,196,.8)');
      }
    }
  }
}
