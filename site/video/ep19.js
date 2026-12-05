// Ep. 19 (Parte 2): "Um Godzilla quase virou prefeito". Cena renderizada pelo próprio jogo + camadas.
// Abrir: /?video=manual&dados=ep19&ep=ep19  (&t=5 congela; &render exporta quadros)
// Caixas fixas (layout.js): título y150–400 · cena y420–1070 · legenda y1110–1280 · CTA y1320–1490.
import { TS, LANDMARKS, AREAS_INFO } from '../js/config.js';
import { paintStatic } from '../js/paint.js';
import { Gente } from '../js/gente.js';
import { retrato } from '../js/boneco.js';
import { fundo } from '../js/cenarios-hd.js';
import { drawKaraoke } from './captions.js';
import { VIDEO_LAYOUT as VL } from './layout.js';
import { LINES, FPS, WT, estimateSegments, beats } from './ep19.timeline.js';
import { createCameraTrack, entrance, enterLayer, actions } from './motion.js';
import { cardSeguidor, closeRetrato, poseGodzilla, vinheta, particulas, transicao, VIDEO_COLORS } from './visuals.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = k => 1 - (1 - k) ** 3;
const prog = (t, a, b) => clamp01((t - a) / (b - a));
const L = Object.fromEntries([...AREAS_INFO, ...LANDMARKS].map(l => [l.id, l]));

const GODZ = ['.............gg...', '............gggg..', '...........gggeg..', '..........ggggggg.', '.........gggggwDw.', '..s.....ggggggggg.', '..ss...gggggggggg.', '...ss.ggggggggg...', '...sssggggggggg...', '....sgggggggggg...', '.....ggggggggggg..', '.....gGggggggGgg..', '....gggg...gggg...', '....gGgg...gGgg...', '...ggggg...ggggg..'];
const PAL = { g: '#3E8E5A', G: '#2C6B42', s: '#F2C14E', e: '#E63946', w: '#FFFFFF', D: '#0B1730' };

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  let seg = estimateSegments(), words = [];
  try { const r = await fetch('video/ep19.segments.json', { cache: 'no-store' }); if (r.ok) seg = (await r.json()).seg; } catch {}
  try { const r = await fetch('video/ep19.words.json', { cache: 'no-store' }); if (r.ok) words = (await r.json()).words; } catch {}
  const B = beats(seg);
  const { world, live, ctx, canvas, city, info, stats } = GP.state();
  try { await Promise.all([document.fonts.load('900 66px Montserrat'), document.fonts.load('800 40px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}
  const W = canvas.width, H = canvas.height;
  const fund = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador).map(m => m.n);
  const hd = paintStatic(world, stats, city.populacao, fund, { fences: true, hd: 2 });
  const gente = new Gente(world, city, hd.info || info);
  let focusTime = 0;
  live.extra = (c, t, P, v) => {
    gente.draw(c, t, P, v);
    if (lannay && focusTime >= 6.8 && focusTime < 7.92) {
      const st = gente.cur.get(lannay), x = st?.x, y = st?.y;
      if (Number.isFinite(x) && Number.isFinite(y)) {
        const pulse = Math.floor(focusTime * 3) % 2;
        P(x - 11, y - 14, 22, 2, VIDEO_COLORS.yellow);
        P(x - 11, y + 8, 22, 2, VIDEO_COLORS.yellow);
        P(x - 11, y - 14, 2, 24, VIDEO_COLORS.yellow);
        P(x + 9, y - 14, 2, 24, VIDEO_COLORS.yellow);
        P(x - 2, y - 23 - pulse * 2, 4, 5, VIDEO_COLORS.red);
      }
    }
  };
  const HORA = 10.5 * 3600;

  const ativos = city.moradores.filter(m => m.s === 'ativo' && m.home);
  const lannay = ativos.find(m => m.u === 'lannay_apolinario');
  const cands = (city.eleicao?.candidatos || []).map(c => ({ ...c, m: city.moradores.find(m => m.u === c.u) })).filter(c => c.m);
  const godz = cands.find(c => c.u === 'godzilla_evolved_ofc'), paulo = cands.find(c => c.u === city.prefeito) || cands.find(c => c.num === 30);
  const candU = new Set(cands.map(c => c.u));
  const ordem = [...cands].sort((a, b) => b.votos - a.votos);
  const centro = l => ({ x: l.x + l.w / 2, y: l.y + l.h / 2 });
  const camF = { x: L.camara.x + L.camara.w / 2, y: L.camara.y + L.camara.h + 0.7 };
  const LOC = {
    camara: camF, vlt: centro(L['vlt-obras']), ilha: centro(L['ilha-rasa']), cidade: { x: 50, y: 138 },
    radium: { x: L.radium.x + 1, y: L.radium.y + 0.5 },
    paulo: { x: camF.x + 1.5, y: camF.y }, mar: { x: centro(L['ilha-rasa']).x - 7, y: centro(L['ilha-rasa']).y - 3 },
  };
  const orla = y => { const o = gente.orla(y); return { x: o.x / TS - 0.5, y: o.y / TS }; };
  const rowsMorro = gente.sandRows('praia-do-morro'), rowsSet = gente.sandRows('setiba');
  LOC.morro = orla(rowsMorro[Math.floor(rowsMorro.length / 2)]); LOC.setiba = orla(rowsSet[Math.floor(rowsSet.length / 2)]);
  const casa = k => { const h = ativos[k % ativos.length].home; return { x: h.x + 1.4, y: h.y + 1.8 }; };

  // ---------- câmera: [início, fim, de, para, zoom0, zoom1] ----------
  const SHOTS = [
    [0, 1.0, 'camara', 'camara', 13, 14.5], [1.0, 2.05, 'cidade', 'camara', 3.6, 6.5], [2.05, 3.03, 'radium', 'radium', 10, 11.5],
    [3.03, 4.0, 'cidade', 'cidade', 3.2, 3.9], [4.0, 5.6, 'morro', 'morro', 8, 9.5], [5.6, 6.8, casa(2), casa(2), 11.5, 13], [6.8, 7.92, casa(7), casa(7), 12, 13.5],
    [7.92, 9.6, 'camara', 'camara', 8.5, 9.5], [9.6, 10.4, 'camara', 'camara', 9.5, 10.5], [10.4, 11.8, 'camara', 'camara', 10.5, 12], [11.8, 13.43, 'cidade', 'cidade', 3.6, 4.6],
    [13.43, 14.78, 'camara', 'camara', 9, 11], [14.78, 16.09, 'camara', 'camara', 11, 12.5], [16.09, 17.36, 'paulo', 'paulo', 12.5, 14], [17.36, 18.37, 'vlt', 'vlt', 10, 12],
    [18.37, 19.53, 'morro', 'setiba', 6.5, 7], [19.53, 20.55, 'camara', 'camara', 9, 10], [20.55, 21.54, 'camara', 'camara', 10, 11.5],
    [21.54, 23.12, 'camara', 'camara', 6.5, 7.5], [23.12, 24.2, 'paulo', 'paulo', 15, 16.5], [24.2, 25.04, 'cidade', 'camara', 4, 7],
    [25.04, 26.3, 'camara', 'camara', 12.5, 14], [26.3, 27.45, 'cidade', 'vlt', 4.5, 8], [27.45, 29.13, 'vlt', 'vlt', 13, 15],
    [29.13, 30.7, 'camara', 'camara', 15.5, 16.5], [30.7, 31.75, 'mar', 'ilha', 7.5, 9.5], [31.75, 32.61, 'ilha', 'ilha', 9.5, 11],
    [32.61, 34.02, 'camara', 'camara', 6, 7.2], [34.02, 35.0, 'ilha', 'ilha', 7, 8], [35.0, 35.76, 'vlt', 'vlt', 7, 8.5],
    [35.76, 37.49, 'cidade', 'camara', 4, 5.5], [37.49, 40.4, 'camara', 'cidade', 5.5, 6.5],
  ];
  const track = createCameraTrack(SHOTS, LOC, { punches: [14.78, 20.55, 23.66, 35.76] });
  function camera(t) {
    const c = track.at(t);
    return { ...c, y: c.y + (H / 2 - 745) / (c.z * TS) };
  }

  // ---------- personagens no mapa ----------
  const sx = camF.x * TS, sy = camF.y * TS;
  const crowd = ativos.filter(m => !candU.has(m.u)).slice(0, 16);
  function patch(t) {
    const place = (m, state) => { if (m) gente.cur.set(m, { ...state, hidden: false }); };
    for (const [m, st] of gente.cur) if (candU.has(m.u)) st.hidden = true;
    const gx = sx - 1.5 * TS, px = sx + 1.5 * TS;
    if (lannay && t >= 6.8 && t < 7.92) {
      const h = lannay.home;
      place(lannay, { x: (h.x + 1.4) * TS, y: (h.y + 1.8) * TS, moving: false, pose: 'wave', act: 'reagindo' });
    }
    if (godz && t < 24.8) {
      const walk = actions.walk({ x: gx - 2 * TS, y: sy }, { x: gx, y: sy }, t, 13.43, 14.78);
      place(godz.m, t >= 21.54 ? actions.godzillaSad(gx, sy, t, 21.54) : t >= 13.43 && t < 14.78 ? walk : { x: gx, y: sy, moving: false, act: 'parado' });
    }
    if (paulo && ((t >= 13.43 && t < 21.54) || t >= 22.4)) {
      place(paulo.m, t >= 23.4 && t < 25 ? actions.cheer(sx, sy, t, 23.4) : t >= 22.4 ? actions.react(sx, sy, t, 22.4) : { x: px, y: sy, moving: false, act: 'parado' });
    }
    const crowdOn = (t >= 13.43 && t < 21.54) || (t >= 22.8 && t < 29.13) || (t >= 7.92 && t < 9.6);
    crowd.forEach((m, j) => {
      const st = gente.cur.get(m); if (!st) return;
      if (!crowdOn) return;
      const ang = Math.PI * (0.08 + 0.84 * (j / (crowd.length - 1))), r = (2.4 + (j % 3) * 0.9) * TS;
      const cheer = (t >= 20.0 && t < 21.54) || (t >= 23.4 && t < 26.3);
      const x = sx + Math.cos(ang) * r * 1.45, y = sy + 1 + Math.sin(ang) * r * 0.65;
      place(m, cheer ? actions.cheer(x, y, t, 20, j) : { x, y, moving: false, act: 'parado' });
    });
  }

  // ---------- texto e desenho ----------
  const F = (size, w = 900) => `${w} ${size}px Montserrat`;
  const PX = size => `${size}px "Press Start 2P"`;
  const outlined = (text, x, y, font, fill, stroke = '#0B1730', lw = 14) => { ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y); };
  const fit = (text, font, maxW, size) => { ctx.font = font(size); const w = ctx.measureText(text).width; return w > maxW ? Math.floor(size * maxW / w) : size; };
  const sprite = (grid, cx, cy, s, flip = false) => { const w = grid[0].length, h = grid.length; grid.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.') return; ctx.fillStyle = PAL[ch]; const ii = flip ? w - 1 - i : i; ctx.fillRect(Math.round(cx + (ii - w / 2) * s), Math.round(cy + (j - h / 2) * s), Math.ceil(s), Math.ceil(s)); })); };
  const used = []; // caixas das camadas desta imagem (auditoria de layout)
  const reg = (name, x, y, w, h) => {
    const S = VL.scene, bad = x < S.x || x + w > S.x + S.w || y < S.y || y + h > S.y + S.h;
    if (bad) throw new Error(`ep19: ${name} fora da caixa da cena (${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)})`);
    for (const u of used) if (x < u.x + u.w && x + w > u.x && y < u.y + u.h && y + h > u.y) throw new Error(`ep19: ${name} colide com ${u.name}`);
    used.push({ name, x, y, w, h });
  };
  const dim = a => { ctx.fillStyle = `rgba(5,10,24,${a})`; ctx.fillRect(0, 0, W, H); };
  function box(cx, top, w, h, k, bg = '#0B2545') {
    ctx.globalAlpha *= clamp01(k); ctx.translate(0, 24 * (1 - clamp01(k)));
    ctx.fillStyle = '#000'; ctx.fillRect(cx - w / 2 - 6, top - 6, w + 12, h + 12); ctx.fillStyle = bg; ctx.fillRect(cx - w / 2, top, w, h);
  }
  const TITULOS = [[0, 3.03, 'UM GODZILLA', 'QUASE VIROU PREFEITO', '#FFFFFF'], [3.03, 7.92, 'GUARAPARI PIXEL', 'A CIDADE DOS SEGUIDORES', '#FFD166'], [7.92, 13.43, 'A ELEIÇÃO', '5 CANDIDATOS', '#FFFFFF'],
    [13.43, 21.54, 'A DISPUTA', 'VOTO A VOTO', '#FFFFFF'], [21.54, 25.04, 'NOVO PREFEITO', 'DA CIDADE', '#FFD166'], [25.04, 32.61, 'AS PROMESSAS', 'SAEM DO PAPEL', '#FFFFFF'], [32.61, 99, 'PARTE 3', 'VOCÊ DECIDE', '#FFD166']];
  function titulo(t, ft = t) {
    const g = ctx.createLinearGradient(0, 0, 0, 470); g.addColorStop(0, 'rgba(5,10,24,.92)'); g.addColorStop(1, 'rgba(5,10,24,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 470);
    const tt = TITULOS.find(x => ft >= x[0] && ft < x[1]) || TITULOS[0], k = prog(ft, tt[0], tt[0] + 0.2);
    ctx.save(); ctx.translate(W / 2, 270);
    ctx.globalAlpha = clamp01(k * 4 + (tt[0] === 0 ? 1 : 0));
    if (tt[2] !== 'PARTE 3') {
      const sm = 'PARTE 2'; ctx.font = F(36, 900); const pw = ctx.measureText(sm).width + 44;
      ctx.fillStyle = '#E63946'; ctx.fillRect(-pw / 2, -100, pw, 56); outlined(sm, 0, -71, F(36), '#FFFFFF', '#E63946', 2);
    }
    outlined(tt[2], 0, -8, F(fit(tt[2], z => F(z), 860, 76)), tt[4] || '#FFFFFF');
    outlined(tt[3], 0, 70, F(fit(tt[3], z => F(z), 860, 76)), tt[4] === undefined && tt[2] === 'PARTE 3' ? '#FFFFFF' : tt[4] ? '#FFD166' : '#FFD166');
    ctx.restore();
  }
  // retrato num cartão de candidato
  function cartao(c, cx, top, k, tag, cor = '#13315C') {
    ctx.save(); box(cx, top, 360, 470, k, cor);
    retrato(ctx, cx - 99, top + 24, 18 / 1.636 * 1, c.m.look); // 11×16 unidades
    ctx.restore();
  }
  function hero(t) { // Godzilla + coroa (primeiros 2 s)
    if (t >= 2.05) return;
    const k = prog(t, 0, 0.25), s = 22; ctx.save(); ctx.translate(0, 0);
    const bob = t < 0.8 ? Math.sin(t * 7) * 3 : 0, cx = 540, cy = 790 + bob;
    const sh = t < 1.0 ? Math.sin(t * 60) * 5 * (1 - t) : 0;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(cx - 180, cy + 190, 360, 24);
    sprite(GODZ, cx + sh, cy, s * lerp(0.6, 1, entrance(t, 0, { duration: 0.25, pop: true })));
    // coroa cai na cabeça em "prefeito" e escorrega em "quase"
    const kc = prog(t, 1.2, 1.5), fall = prog(t, 1.75, 2.05), cy2 = lerp(cy - 330, cy - 215, easeOut(kc)) + fall * 160, rot = fall * 0.8;
    if (t >= 1.2) { ctx.translate(cx + 40 + fall * 120, cy2); ctx.rotate(rot); ctx.fillStyle = '#000'; ctx.fillRect(-60, -34, 120, 70); ctx.fillStyle = '#FFD166'; ctx.fillRect(-54, -28, 108, 58); ctx.fillRect(-54, -58, 20, 32); ctx.fillRect(-10, -66, 20, 40); ctx.fillRect(34, -58, 20, 32); ctx.fillStyle = '#E63946'; ctx.fillRect(-8, -14, 16, 16); }
    ctx.restore(); reg('godzilla', 340, 600, 400, 340);
    if (godz) { outlined('@' + godz.u, 540, 1012, F(30, 800), '#FFD166'); reg('godzilla-handle', 340, 980, 400, 60); }
  }
  function godzillaAcao(t) {
    if (!godz || !((t >= 9.6 && t < 10.4) || (t >= 24.2 && t < 25.04))) return;
    const sad = t >= 24.2;
    poseGodzilla(ctx, (x, y, s) => sprite(GODZ, x, y, s), {
      x: 540, y: 780, scale: 19, t, start: sad ? 24.2 : 9.6, pose: sad ? 'triste' : 'andando',
    });
    reg('godzilla-acao', 290, 560, 500, 440);
    outlined('@' + godz.u, 540, 1030, F(29, 800), '#FFD166'); reg('godzilla-acao-handle', 290, 1001, 500, 55);
  }
  function candRow(t) { // 5 cartões; lista completa antes do corte
    if (t < 7.92 || t >= 9.6) return;
    const cw = 168, gap = 15, x0 = 90, y = 500, out = prog(t, 9.45, 9.6);
    ctx.save(); ctx.globalAlpha = 1 - out;
    cands.forEach((c, j) => {
      const k = prog(t, 7.98 + j * 0.13, 8.2 + j * 0.13); if (k <= 0) return;
      const x = x0 + j * (cw + gap), yy = y + (1 - k) * 50, g = c.u === godz?.u;
      ctx.fillStyle = '#000'; ctx.fillRect(x - 4, yy - 4, cw + 8, 316); ctx.fillStyle = g ? '#FFD166' : '#0B2545'; ctx.fillRect(x, yy, cw, 308);
      retrato(ctx, x + (cw - 99) / 2, yy + 12, 9, c.m.look);
      ctx.fillStyle = g ? '#0B1730' : '#FFD166'; ctx.fillRect(x, yy + 178, cw, 50); ctx.font = PX(30); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = g ? '#FFD166' : '#0B1730'; ctx.fillText(String(c.num), x + cw / 2, yy + 204);
      ctx.font = F(fit(c.n, z => F(z, 800), cw - 16, 30), 800); ctx.fillStyle = g ? '#0B1730' : '#FFFFFF'; ctx.fillText(c.n, x + cw / 2, yy + 262);
      ctx.font = F(fit('@' + c.u, z => F(z, 700), cw - 12, 19), 700); ctx.fillText('@' + c.u, x + cw / 2, yy + 291);
    });
    ctx.restore(); reg('candidatos', 90, 480, 900, 340);
  }
  function retratoCard(c, a, b, t, cor) { // cartão grande do candidato (Nº + nome)
    if (!c || t < a || t >= b) return;
    const k = prog(t, a, a + 0.22), out = prog(t, b - 0.08, b);
    ctx.save(); ctx.globalAlpha = 1 - out; box(540, 500, 380, 520, k, cor);
    if (c === paulo) closeRetrato(ctx, c.m, { x: 419, y: 530, scale: 22, expression: 'surpreso' });
    else retrato(ctx, 540 - 121, 530, 22, c.m.look);
    ctx.fillStyle = '#FFD166'; ctx.fillRect(540 - 190, 890, 380, 62); ctx.font = PX(34); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#0B1730'; ctx.fillText('Nº ' + c.num, 540, 922);
    outlined(c.n.toUpperCase(), 540, 978, F(fit(c.n.toUpperCase(), z => F(z), 340, 42)), '#FFFFFF');
    outlined('@' + c.u, 540, 1008, F(fit('@' + c.u, z => F(z, 700), 340, 25), 700), '#FFD166', '#0B1730', 3);
    ctx.restore(); reg('cartao-' + c.n, 344, 494, 392, 532);
  }
  function aviao(t) { // avião cruzando a tela
    const a = 11.8, k = prog(t, a, 13.2); if (k <= 0 || k >= 1) return;
    const x = lerp(150, 930, k), y = 760 - k * 110, s = 9; ctx.save();
    const px = (u, v, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + u * s, y + v * s, w * s, h * s); };
    px(-12, -1, 24, 3, '#FFFFFF'); px(10, -1, 4, 2, '#8ECAE6'); px(-3, -7, 6, 6, '#E0E0E0'); px(-3, 2, 6, 6, '#E0E0E0'); px(-13, -5, 3, 5, '#E63946'); px(-12, 1, 24, 1, '#C9C9D1');
    for (let j = 0; j < 4; j++) px(-6 + j * 4, -1, 1, 1, '#2E86C1');
    ctx.restore(); reg('aviao', 90, 480, 900, 520);
  }
  function numero(t, a, b, n, label, cor, ticks) { // contador grande (votos)
    if (t < a - 0.05 || t >= b) return;
    const k = prog(t, a - 0.05, a + 0.15), v = Math.min(n, Math.floor(prog(t, a, a + ticks) * (n + 0.999))), out = prog(t, b - 0.08, b);
    ctx.save(); ctx.globalAlpha = 1 - out; box(540, 520, 560, 470, k, '#0B2545');
    outlined(String(v), 540, 730 - (v === n ? Math.sin(Math.min(1, (t - a - ticks) * 8) * 3) * 10 : 0), PX(v >= 10 ? 190 : 250), cor, '#000', 14);
    ctx.fillStyle = '#FFFFFF'; ctx.font = F(52, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 540, 905);
    ctx.restore(); reg('numero', 254, 514, 572, 482);
  }
  function resultado(t) { // 5 barras, todas visíveis antes do corte
    const a = 21.54, b = 23.12; if (t < a || t >= b) return;
    ctx.save(); const out = prog(t, b - 0.08, b); ctx.globalAlpha = 1 - out;
    ordem.forEach((c, j) => {
      const k = prog(t, a + 0.06 + j * 0.1, a + 0.3 + j * 0.1), y = 480 + j * 100, w = 20 + 440 * (c.votos / ordem[0].votos) * easeOut(prog(t, a + 0.1 + j * 0.1, a + 0.9));
      if (k <= 0) return;
      ctx.fillStyle = '#000'; ctx.fillRect(100, y - 4, 880, 88); ctx.fillStyle = '#0B2545'; ctx.fillRect(104, y, 872, 80);
      ctx.fillStyle = j === 0 ? '#FFD166' : c.u === godz?.u ? '#3E8E5A' : '#5C7AA6'; ctx.fillRect(310, y + 10, w, 60);
      outlined(c.n.toUpperCase(), 200, y + 29, F(fit(c.n.toUpperCase(), z => F(z, 800), 190, 29), 800), '#FFFFFF', '#0B1730', 4);
      outlined('@' + c.u, 200, y + 66, F(fit('@' + c.u, z => F(z, 700), 190, 20), 700), '#FFD166', '#0B1730', 2);
      outlined(String(c.votos), 310 + w + 50, y + 42, PX(36), j === 0 ? '#FFD166' : '#FFFFFF', '#0B1730', 6);
    });
    ctx.restore(); reg('barras', 90, 470, 900, 520);
  }
  function prefeito(t) {
    const a = 23.12, b = 24.2; if (t < a || t >= b) return;
    const k = prog(t, a, a + 0.2), out = prog(t, b - 0.08, b);
    ctx.save(); ctx.globalAlpha = 1 - out; box(540, 480, 380, 470, k, '#0B2545'); retrato(ctx, 540 - 121, 504, 22, paulo?.m.look);
    if (paulo) outlined('@' + paulo.u, 540, 931, F(fit('@' + paulo.u, z => F(z, 700), 340, 25), 700), '#FFD166', '#0B1730', 2);
    const cy = lerp(430, 500, easeOut(prog(t, a + 0.05, a + 0.35)));
    ctx.fillStyle = '#000'; ctx.fillRect(480, cy - 6, 120, 70); ctx.fillStyle = '#FFD166'; ctx.fillRect(486, cy, 108, 58); ctx.fillRect(486, cy - 30, 20, 32); ctx.fillRect(530, cy - 38, 20, 40); ctx.fillRect(574, cy - 30, 20, 32);
    ctx.restore();
    const s = prog(t, a + 0.35, a + 0.55); if (s > 0) { ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(540, 1000); ctx.rotate(-0.05); const pop = entrance(t, a + 0.35, { duration: 0.2, pop: true }); ctx.scale(pop, pop); ctx.fillStyle = '#000'; ctx.fillRect(-250, -44, 500, 88); ctx.fillStyle = '#E63946'; ctx.fillRect(-244, -38, 488, 76); outlined('PREFEITO', 0, 3, F(54), '#FFFFFF', '#E63946', 2); ctx.restore(); }
    reg('prefeito', 270, 420, 540, 620);
  }
  function confete(t, a, b) {
    if (t < a || t >= b) return; const d = t - a;
    for (let j = 0; j < 46; j++) { const x = (j * 137 + 60) % W, y = ((d * 520 + j * 83) % 1300) + 180; ctx.fillStyle = ['#FFD166', '#E63946', '#64E9D3', '#FFFFFF'][j % 4]; ctx.fillRect(x, y, 14, 22); }
  }
  function trem(t) { // VLT: vagão azul entrando
    const a = 17.36, b = 18.37; if (t < a || t >= b) return;
    const x = lerp(400, 680, prog(t, a, b)), y = 720; ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#000'; ctx.fillRect(-306, -106, 612, 232); ctx.fillStyle = '#2E86C1'; ctx.fillRect(-300, -100, 600, 200); ctx.fillStyle = '#FFD166'; ctx.fillRect(-300, 30, 600, 24);
    ctx.fillStyle = '#BFE3F2'; for (let j = 0; j < 4; j++) ctx.fillRect(-270 + j * 140, -76, 110, 80);
    ctx.fillStyle = '#0B1730'; ctx.fillRect(-260, 100, 70, 40); ctx.fillRect(190, 100, 70, 40); ctx.fillRect(-310, 140, 620, 10); ctx.restore(); reg('vlt', 220, 560, 600, 300);
  }
  function cone(t) { // obras: cones e martelo
    const a = 27.45, b = 29.13; if (t < a || t >= b) return;
    const k = prog(t, a, a + 0.2); ctx.save(); ctx.translate(540, 720); ctx.globalAlpha *= k;
    [-200, 200].forEach(dx => { ctx.fillStyle = '#000'; ctx.fillRect(dx - 70, -94, 140, 214); ctx.fillStyle = '#FF8C42'; ctx.beginPath(); ctx.moveTo(dx - 56, 110); ctx.lineTo(dx + 56, 110); ctx.lineTo(dx + 14, -80); ctx.lineTo(dx - 14, -80); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(dx - 32, -10, 64, 30); });
    const ang = -0.9 + Math.abs(Math.sin((t - a) * 9)) * 1.2; ctx.translate(0, 40); ctx.rotate(ang); ctx.fillStyle = '#8B5A2B'; ctx.fillRect(-12, -150, 24, 170); ctx.fillStyle = '#000'; ctx.fillRect(-78, -190, 156, 68); ctx.fillStyle = '#9AA3AD'; ctx.fillRect(-72, -184, 144, 56);
    ctx.restore(); reg('obras', 260, 500, 560, 380);
  }
  function grades(cx, cy, s, aberta = 0) { // cela com grades
    ctx.fillStyle = '#000'; ctx.fillRect(cx - 5.5 * s, cy - 5.5 * s, 11 * s, 11 * s); ctx.fillStyle = '#3A3A44'; ctx.fillRect(cx - 5 * s, cy - 5 * s, 10 * s, 10 * s);
    ctx.fillStyle = '#9AA3AD'; for (let j = 0; j < 5; j++) ctx.fillRect(cx - 4.4 * s + j * 2.2 * s + aberta * (j % 2 ? 6 : -6), cy - 5 * s, 0.9 * s, 10 * s);
    ctx.fillStyle = '#FFD166'; ctx.fillRect(cx - 1 * s, cy + 1 * s, 2 * s, 2.4 * s);
  }
  function cadeiaCard(t) {
    const a = WT.cadeia, b = 32.61; if (t < a || t >= b) return;
    const k = prog(t, a, a + 0.2), out = prog(t, b - 0.08, b), go = prog(t, WT.ilha + 0.1, b - 0.1);
    ctx.save(); ctx.globalAlpha = (1 - out) * k; ctx.translate(go * 150, 24 * (1 - k));
    grades(540, 720, 30, prog(t, a + 0.3, a + 0.5)); ctx.restore();
    if (go > 0) { ctx.save(); ctx.globalAlpha = 1 - out; ctx.fillStyle = '#E63946'; for (let j = 0; j < 3; j++) { const x = 220 + j * 50 + Math.sin(t * 10 + j) * 6; ctx.beginPath(); ctx.moveTo(x, 700); ctx.lineTo(x - 36, 664); ctx.lineTo(x - 36, 736); ctx.fill(); } ctx.restore(); }
    reg('cadeia', 150, 520, 760, 400);
  }
  function duvida(t) { // "?" pulsando na hora de escolher
    const a = WT.agora, b = 34.02; if (t < a || t >= b) return; const k = prog(t, a, a + 0.16);
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(540, 760 + (1 - k) * 24); outlined('?', 0, 0, PX(380), '#FFD166', '#000', 22); ctx.restore(); reg('duvida', 340, 520, 400, 480);
  }
  function decisao(t) { // VLT × CADEIA
    const a = WT.vlt2, b = 40.4; if (t < a || t >= b) return;
    const k = prog(t, a, a + 0.22), out = prog(t, b - 0.1, b);
    const hl = t < WT.cadeia2 ? 0 : t < WT.comenta ? 1 : Math.floor((t - WT.comenta) / 0.6) % 2;
    ctx.save(); ctx.globalAlpha = 1 - out;
    [[100, 'VLT', '#2E86C1', 0], [570, 'CADEIA', '#E63946', 1]].forEach(([x, label, cor, id]) => {
      ctx.save(); const cx = x + 205, cy = 700, s0 = hl === id ? 1 : 0.94; ctx.globalAlpha *= k; ctx.translate(cx, cy + 24 * (1 - k)); ctx.scale(s0, s0); ctx.translate(-cx, -cy);
      ctx.fillStyle = '#000'; ctx.fillRect(x - 6, 474, 422, 546); ctx.fillStyle = hl === id ? cor : '#0B2545'; ctx.fillRect(x, 480, 410, 534);
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x + 20, 500, 370, 330);
      if (id === 0) { ctx.save(); ctx.translate(cx, 660); ctx.scale(0.62, 0.62); ctx.fillStyle = '#2E86C1'; ctx.fillRect(-300, -100, 600, 200); ctx.fillStyle = '#FFD166'; ctx.fillRect(-300, 30, 600, 24); ctx.fillStyle = '#BFE3F2'; for (let j = 0; j < 4; j++) ctx.fillRect(-270 + j * 140, -76, 110, 80); ctx.fillStyle = '#0B1730'; ctx.fillRect(-260, 100, 70, 40); ctx.fillRect(190, 100, 70, 40); ctx.restore(); }
      else grades(cx, 660, 28);
      ctx.fillStyle = '#FFD166'; ctx.fillRect(x, 870, 410, 144); outlined(label, cx, 942, PX(label === 'VLT' ? 70 : 54), '#0B1730', '#FFD166', 2);
      ctx.restore();
    });
    ctx.restore(); reg('decisao', 94, 474, 892, 546);
  }
  function cta(t) { // bloco próprio de CTA (y1320–1490)
    if (t < WT.comenta) return;
    const c = VL.cta, fim = t >= WT.parte, k = prog(t, fim ? WT.parte : WT.comenta, (fim ? WT.parte : WT.comenta) + 0.18), cx = c.x + c.w / 2;
    ctx.save(); enterLayer(ctx, t, fim ? WT.parte : WT.comenta, { x: cx, y: c.y + c.h / 2 });
    ctx.fillStyle = '#000'; ctx.fillRect(c.x - 6, c.y - 6, c.w + 12, c.h + 12); ctx.fillStyle = fim ? '#E63946' : '#FFD166'; ctx.fillRect(c.x, c.y, c.w, c.h);
    if (!fim) outlined('COMENTA: VLT OU CADEIA', cx, c.y + c.h / 2, F(fit('COMENTA: VLT OU CADEIA', z => F(z), c.w - 40, 56)), '#0B1730', '#FFD166', 3);
    else { outlined('SEGUE PRA PARTE 3', cx, c.y + 56, F(fit('SEGUE PRA PARTE 3', z => F(z), c.w - 40, 58)), '#FFFFFF', '#E63946', 3); outlined('@guaraparipixel', cx, c.y + 120, F(46, 800), '#FFD166', '#E63946', 3); }
    ctx.restore();
  }
  function caso(t) { // a "história do seguidor": comentário vira morador
    const a = 6.8, b = 7.92; if (!lannay || t < a || t >= b) return;
    const k = prog(t, a, a + 0.16);
    cardSeguidor(ctx, lannay, { alpha: k });
    reg('seguidora', 174, 424, 732, 232);
  }
  function populacao(t) { // contador de moradores
    const a = 5.6, b = 6.8; if (t < a || t >= b) return; const k = prog(t, a, a + 0.2), n = Math.round(city.populacao * easeOut(prog(t, a + 0.1, b - 0.2)));
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, 24 * (1 - k)); ctx.translate(540, 700); ctx.fillStyle = '#000'; ctx.fillRect(-300, -120, 600, 240); ctx.fillStyle = '#0B2545'; ctx.fillRect(-294, -114, 588, 228);
    outlined(String(n), 0, -22, PX(96), '#FFD166', '#000', 10); outlined('MORADORES', 0, 62, F(46), '#FFFFFF', '#0B1730', 6); ctx.restore(); reg('populacao', 230, 570, 620, 260);
  }
  function creditos(t) {
    if (t < 39.48 || t >= 40.4) return;
    const people = [...cands.map(c => c.u), lannay?.u].filter(Boolean);
    ctx.save(); ctx.fillStyle = '#0B1730'; ctx.fillRect(100, 425, 880, 45);
    ctx.font = F(19, 800); ctx.fillStyle = '#FFD166'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('MORADORES: ' + people.map(u => '@' + u).join('  '), 540, 447, 850);
    ctx.restore(); reg('creditos', 100, 425, 880, 45);
  }
  function cenarioHD(t) {
    const beat = [[18.37, 19.53, 'orla'], [27.45, 29.13, 'obra'], [30.7, 31.75, 'mar']].find(([a, b]) => t >= a && t < b);
    if (!beat) return;
    const [a, b, nome] = beat, S = VL.scene;
    ctx.save(); ctx.beginPath(); ctx.rect(S.x, S.y, S.w, S.h); ctx.clip();
    ctx.globalAlpha = Math.min(0.9, prog(t, a, a + 0.15), 1 - prog(t, b - 0.12, b));
    ctx.translate(S.x - 15 + prog(t, a, b) * 30, S.y); ctx.scale(3.05, S.h / 190);
    fundo(ctx, nome); ctx.restore();
  }

  function overlay(t, ft) {
    used.length = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center';
    const dimmed = (t >= 7.92 && t < 9.6) || (t >= 21.54 && t < 23.12) || (t >= 35.76 && t < 40.4) || (t >= 32.61 && t < 34.02) || (t >= 31.2 && t < 32.61) || (t >= 14.78 && t < 16.09) || (t >= 19.53 && t < 20.55) || (t >= 5.6 && t < 6.8) || (t < 2.05);
    if (dimmed) dim(t >= 35.76 || t < 2.05 ? 0.5 : 0.42);
    titulo(t, ft);
    hero(t); populacao(t); caso(t); candRow(t); godzillaAcao(t); retratoCard(godz, 10.4, 11.8, t, '#1E4D2B'); aviao(t);
    numero(t, WT.oito, 16.09, 8, 'VOTOS', '#64E9D3', 0.55); retratoCard(paulo, 16.09, 17.36, t, '#13315C'); trem(t);
    numero(t, WT.treze, 20.55, 13, 'VOTOS', '#FFD166', 0.95); resultado(t); prefeito(t); cone(t); cadeiaCard(t); duvida(t); decisao(t);
    confete(t, 20.55, 21.54); confete(t, 24.2, 25.04); confete(t, 25.04, 26.3);
    creditos(t); cta(t);
    if (words.length) drawKaraoke(ctx, words, t, { caption: VL.caption, title: VL.title, scene: VL.scene, cta: VL.cta });
  }
  const render0 = (t, ft = t) => {
    const c = camera(ft);
    focusTime = ft;
    GP.setStatic(hd.canvas); GP.hour(10.5); gente.update(HORA + ft, false, ft); patch(ft); live.scene.vanishAt = null;
    GP.cameraRaw(c.x, c.y, c.z); GP.render(ft);
    cenarioHD(ft);
    vinheta(ctx, W, H, 0.22);
    particulas(ctx, ft, 27.45, 29.13, 'poeira');
    particulas(ctx, ft, 30.7, 32.61, 'agua');
    overlay(t, ft);
    for (const [at, kind] of [[3.03, 'whip'], [13.43, 'match'], [30.7, 'wipe']]) transicao(ctx, ft, at, kind, { w: W, h: H });
  };
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  function frame(t) {
    const tail = B.end - 0.4;
    if (t < tail) { render0(t); return; }
    // último quadro ecoa o primeiro (loop): dissolve para o plano de abertura
    render0(t, Math.min(t, 40.4)); const o = off.getContext('2d'); o.clearRect(0, 0, W, H); o.drawImage(canvas, 0, 0);
    render0(0.0, 0.0);
    const f = prog(t, tail, B.end - 0.05); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - f; ctx.drawImage(off, 0, 0); ctx.globalAlpha = 1;
  }
  window.EP = { frame, seg, B, end: B.end, fps: FPS, audit: used, motion: track };

  if (params.has('render')) {
    const n = Math.ceil(B.end * FPS);
    for (let f = 0; f < n; f++) {
      frame(f / FPS);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      await fetch(`/__save/frames/ep19/${String(f).padStart(5, '0')}.png`, { method: 'POST', body: blob });
      document.title = `render ${f + 1}/${n}`;
    }
    await fetch('/__save/frames/ep19/done.txt', { method: 'POST', body: String(n) });
    document.title = 'render ok'; return;
  }
  if (params.has('t')) { frame(Number(params.get('t'))); return; }
  let t0 = performance.now();
  const loop = now => { let t = (now - t0) / 1000; if (t > B.end) { t0 = now; t = 0; } frame(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
