// Ep. 3½ (aviso, não é episódio da série) "A cidade virou jogo": mostra a atualização (login com @, profissões, quests, tesouro, chat) e o prêmio de fama (top 3 no próximo vídeo).
// Abrir: /?video=manual&dados=ep03&ep=ep35  (&t=5 congela; &render exporta quadros)
import { TS, LANDMARKS, AREAS_INFO, BAIRRO } from '../js/config.js';
import { paintStatic } from '../js/paint.js';
import { Gente } from '../js/gente.js';
import { desenharBonecoHD, retrato, lookPadrao } from '../js/boneco.js';
import { desenharDog } from '../js/veiculos.js';
import { SAND_W } from '../js/world.js';
import { LINES, KEYWORDS, FPS, estimateSegments, beats } from './ep35.timeline.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const easeOut = k => 1 - (1 - k) ** 3;
const back = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const prog = (t, a, b) => clamp01((t - a) / (b - a));
const L = Object.fromEntries([...AREAS_INFO, ...LANDMARKS].map(l => [l.id, l]));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9@]/g, '');

function buildWords(seg, silences = []) {
  const out = [];
  LINES.forEach((line, i) => {
    const [a, b] = seg[i];
    const inner = silences.filter(s => s.start > a && s.end < b).sort((x, y) => x.start - y.start);
    const spans = []; let cur = a; for (const s of inner) { spans.push([cur, s.start]); cur = s.end; } spans.push([cur, b]);
    const speak = spans.reduce((s, [x, y]) => s + (y - x), 0);
    const at = f => { let r = f * speak; for (const [x, y] of spans) { if (r <= y - x) return x + r; r -= y - x; } return b; };
    const ws = line.split(/\s+/), wt = ws.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1), tot = wt.reduce((s, v) => s + v, 0);
    let acc = 0; ws.forEach((w, k) => { out.push({ w, t: at(acc / tot), line: i, brk: /[.?!…:,]$/.test(w) }); acc += wt[k]; });
  });
  const chunks = []; let cur = null;
  for (const w of out) { if (!cur || cur.words.length >= 3 || cur.line !== w.line) { cur = { t: w.t, line: w.line, words: [] }; chunks.push(cur); } cur.words.push(w); if (w.brk) cur = null; }
  chunks.forEach((c, i) => { c.end = chunks[i + 1] && chunks[i + 1].line === c.line ? chunks[i + 1].t : seg[c.line][1] + 0.18; });
  return { chunks, words: out };
}

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  let seg = estimateSegments(), silences = [];
  try { const r = await fetch('video/ep35.segments.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); seg = j.seg; silences = j.silences || []; } } catch {}
  const B = beats(seg), { chunks } = buildWords(seg, silences);
  const { world, live, ctx, canvas, city, info, stats } = GP.state();
  try { await Promise.all([document.fonts.load('800 66px Montserrat'), document.fonts.load('900 66px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}
  const W = canvas.width, H = canvas.height;
  const fund = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador).map(m => m.n);
  const hd = paintStatic(world, stats, city.populacao, fund, { fences: true, hd: 2 });
  const gente = new Gente(world, city, hd.info || info);
  const ativos = city.moradores.filter(m => m.s === 'ativo' && m.home);
  const posto = L['posto-saude'], camara = L.camara, radium = L.radium;
  const rowsPM = gente.sandRows('praia-do-morro'), yMeio = rowsPM[Math.floor(rowsPM.length / 2)];
  const areia = y => (world.coast[y] + SAND_W * 0.5) * TS, agua = y => (world.coast[y] + SAND_W + 0.4) * TS;
  // visitantes anônimos (sem @) pras falas do chat: ninguém real recebe frase inventada
  const V = [{ ...lookPadrao(), shirt: '#FF8C42', hs: 'cacheado', hair: '#3B2A1E' }, { ...lookPadrao(), shirt: '#2EC4B6', hs: 'longo', hair: '#6B4423', skin: '#C98E66' }, { ...lookPadrao(), shirt: '#8E6CCF', hs: 'curto', hatT: 'bone', hatColor: '#E63946' }];
  const praiaX = areia(yMeio), praiaY = yMeio * TS + 4;
  const visit = [{ x: praiaX - 8, y: praiaY, o: V[0], fala: 'oi gente!! 👋', t: 0.5 }, { x: praiaX + 9, y: praiaY + 6, o: V[1], fala: 'bora pro píer?', t: 1.3 }, { x: praiaX - 2, y: praiaY + 14, o: V[2], fala: 'alguém no frescobol?', t: 2.1 }];
  const quem = ativos.find(m => gente.cur.get(m)) || ativos[0];
  const loteNovo = world.lots.filter(l => !l.moradores?.length).sort((a, b) => Math.hypot(a.x - BAIRRO.centro.lx, a.y - BAIRRO.centro.ly) - Math.hypot(b.x - BAIRRO.centro.lx, b.y - BAIRRO.centro.ly))[0];
  const ze = { x: agua(121), y: 121 * TS + 4, o: { ...lookPadrao(), shirt: '#1B1B1B', pants: '#1B1B1B', skin: '#A56B45', hair: '#DADADA', oculos: 'mergulho' } };
  const xis = { x: areia(127), y: 127 * TS + 4 };
  const pierX0 = (world.coast[79] + SAND_W - 1) * TS, ponta = { x: pierX0 + 9 * TS - 8, y: 79 * TS + 5 };
  const topoRadium = { x: (radium.x + 1) * TS + 2, y: radium.y * TS - 1 };
  const meioCta = () => (seg[7][0] + seg[7][1]) / 2;

  const shotStart = i => (i === 0 ? 0 : seg[i][0] - 0.06);
  const shotOf = t => { let i = 0; while (i < 7 && t >= shotStart(i + 1)) i++; return i; };
  const sub = (i, t, n) => Math.min(n - 1, Math.floor(prog(t, shotStart(i), i < 7 ? shotStart(i + 1) : B.end) * n));

  function camera(t) {
    const i = shotOf(t), a = shotStart(i), b = i < 7 ? shotStart(i + 1) : B.end, k = prog(t, a, b);
    let c;
    switch (i) {
      case 0: c = { x: praiaX / TS + 0.5, y: praiaY / TS + 0.6, z: Math.exp(lerp(Math.log(16), Math.log(9), ease(k))) }; break;
      case 1: c = { x: (world.coast[124] - 1), y: 124, z: lerp(3.4, 4.6, ease(k)) }; break;
      case 2: c = { x: loteNovo.x + 1, y: loteNovo.y + 1.6, z: lerp(11, 13, ease(k)) }; break;
      case 3: { const s = sub(3, t, 3); c = s === 0 ? { x: posto.x + posto.w / 2, y: posto.y + posto.h - 0.6, z: 11 } : s === 1 ? { x: world.coast[120] - 0.5, y: 120, z: 12 } : { x: BAIRRO.centro.lx, y: BAIRRO.centro.ly, z: 11 }; break; }
      case 4: { const s = sub(4, t, 2); c = s === 0 ? (() => { const st = gente.cur.get(quem); return { x: st.x / TS, y: st.y / TS - 0.6, z: 14 }; })() : { x: (ze.x + xis.x) / 2 / TS, y: (ze.y + xis.y) / 2 / TS, z: lerp(9, 11, k) }; break; }
      case 5: c = { x: ponta.x / TS - 0.3, y: ponta.y / TS - 0.9, z: 15 }; break;
      case 6: c = { x: radium.x + radium.w / 2, y: radium.y + 2, z: lerp(3.2, 3.8, k) }; break;
      default: c = t < meioCta() ? { x: loteNovo.x + 1, y: loteNovo.y + 1.6, z: lerp(9, 10.5, ease(k * 2)) } : { x: topoRadium.x / TS, y: topoRadium.y / TS - 0.6, z: Math.exp(lerp(Math.log(9), Math.log(14), ease(prog(t, meioCta(), B.end)))) };
    }
    const since = t - a; if (i > 0 && since < 0.13) c.z *= 1 + 0.09 * (1 - since / 0.13);
    return { ...c, i, k };
  }

  function extras(c, t, P) {
    const i = shotOf(t);
    if (i === 0) for (const v of visit) desenharBonecoHD(c, v.x, v.y + 1, v.o, t, { walk: false });
    if (i === 5) { // Titanic: um atrás do outro na ponta do píer, de braços abertos
      const py0 = 79 * TS + 1; P(pierX0, py0 + 7, 9 * TS, 1, 'rgba(0,0,0,.25)'); P(pierX0, py0, 9 * TS, 6, '#A0703F'); for (let x = pierX0; x < pierX0 + 9 * TS; x += 2) P(x, py0, 0.5, 6, '#7A5230');
      for (let x = pierX0 + 4; x < pierX0 + 9 * TS; x += 10) { P(x, py0 + 6, 1, 3, '#5A3A22'); P(x, py0 - 2, 1, 2, '#5A3A22'); }
      desenharBonecoHD(c, ponta.x - 7, ponta.y + 1, V[1], t, {}); desenharBonecoHD(c, ponta.x - 2, ponta.y + 1.5, V[0], t, {});
      const ab = prog(t, B.chat + 0.8, B.chat + 1.1); if (ab > 0) { P(ponta.x - 7, ponta.y - 5, 3 * ab + 0.5, 0.6, V[0].skin); P(ponta.x + 1.5, ponta.y - 5, 3 * ab + 0.5, 0.6, V[0].skin); }
      for (let j = 0; j < 5; j++) P(ponta.x + 8 + ((t * 12 + j * 5) % 18), ponta.y + 3 + (j % 3), 3, 0.5, 'rgba(255,255,255,.7)'); }
    if (i === 7 && t >= meioCta()) { // Rei Leão: ergue o caramelo no alto do Radium
      const { x, y } = topoRadium, sobe = easeOut(prog(t, meioCta() + 0.2, meioCta() + 0.9));
      desenharBonecoHD(c, x, y + 1, { ...lookPadrao(), shirt: '#FFD166' }, t, {});
      P(x - 3, y - 8 - sobe * 3, 0.6, 3 + sobe * 3, '#E8B48F'); P(x + 2.4, y - 8 - sobe * 3, 0.6, 3 + sobe * 3, '#E8B48F');
      desenharDog({ ...P, ctx: c, __proto__: null } && Object.assign((xx, yy, w, h, col) => P(xx, yy, w, h, col), { ctx: c }), x, y - 9 - sobe * 4, '#D9A05B', t, false, 1); }
    if (i === 2 || i === 7) { // seu boneco nascendo na porta do lote
      const k = prog(t, B.login + 0.9, B.login + 1.5), x = loteNovo.x * TS + 8, y = loteNovo.y * TS + 16;
      if (i === 2 && k > 0) { desenharBonecoHD(c, x, y, { ...lookPadrao(), shirt: '#FFD166' }, t, { walk: false });
        if (k < 1) for (let j = 0; j < 10; j++) { const an = j * 0.628, r = 3 + k * 10; P(x + Math.cos(an) * r, y - 5 + Math.sin(an) * r, 1, 1, j % 2 ? '#FFD166' : '#FFFFFF'); } }
      if (i === 7) { const kc = prog(t, B.cta + 1.1, B.cta + 1.5); if (kc > 0) { const lx = loteNovo.x * TS, ly = loteNovo.y * TS; P(lx + 1, ly + 3 - (1 - back(kc)) * 6, 14, 10, '#F2E2C4'); P(lx, ly + 1 - (1 - back(kc)) * 6, 16, 3, '#E63946'); P(lx + 6, ly + 8, 4, 5, '#8A5A35'); P(lx + 2, ly + 6, 3, 3, '#8ECAE6'); P(lx + 11, ly + 6, 3, 3, '#8ECAE6'); } }
    }
    if (i === 3 && sub(3, t, 3) === 2) { // prédio pegando fogo e o bombeiro
      const bx = BAIRRO.centro.lx * TS - 14, by = BAIRRO.centro.ly * TS - 22;
      P(bx, by, 28, 22, '#B5651D'); for (let j = 0; j < 3; j++) { P(bx + 3 + j * 9, by + 4, 5, 5, '#3B1A0A'); const h = 4 + Math.sin(t * 14 + j) * 2; P(bx + 3 + j * 9, by + 9 - h, 5, h, j % 2 ? '#FFD166' : '#FF8C42'); }
      desenharBonecoHD(c, bx + 36, by + 24, { ...lookPadrao(), fantasia: 'bombeiro' }, t, {}); P(bx + 38, by + 14, 1, 1, '#8ECAE6'); for (let j = 0; j < 6; j++) P(bx + 30 - j * 2, by + 12 - j * 0.6 + Math.sin(t * 20 + j), 2, 1, 'rgba(142,202,230,.85)');
    }
    if (i === 4 && sub(4, t, 2) === 1) { // Seu Zé na água, X na areia e o baú (e uma barbatana suspeita…)
      P(ze.x - 5, ze.y + 1, 11, 1, 'rgba(255,255,255,.75)'); desenharBonecoHD(c, ze.x, ze.y + 2, ze.o, t, { corte: Math.round(ze.y) - 1 });
      { const a = t * 1.6, fx = ze.x + Math.cos(a) * 16 + 4, fy = ze.y + 6 + Math.sin(a) * 5; for (let r = 0; r < 5; r++) P(fx - r * 0.5 + (Math.cos(a) > 0 ? 0 : r * 0.6), fy - r, 0.6 + (4 - r) * 0.6, 1, '#6E7F8C'); P(fx - 3, fy + 1, 7, 0.6, 'rgba(255,255,255,.6)'); }
      const ko = prog(t, B.quest + (seg[4][1] - seg[4][0]) * 0.72, B.quest + (seg[4][1] - seg[4][0]) * 0.85), { x, y } = xis;
      if (ko <= 0) for (let s = 0; s < 5; s++) { P(x - 2 + s, y - 2 + s, 1, 1, '#E63946'); P(x + 2 - s, y - 2 + s, 1, 1, '#E63946'); }
      else { P(x - 5, y - 1, 10, 6, '#8A5A35'); P(x - 1, y, 2, 2, '#FFD166'); P(x - 5, y - 3 - Math.round(back(ko) * 4), 10, 2, '#A0703F'); P(x - 4, y - 2, 8, 2, '#FFD166');
        for (let j = 0; j < 12; j++) { const an = -Math.PI / 2 + (j - 5.5) * 0.26, r = 6 + ko * 14 + Math.sin(t * 9 + j) * 2; P(x + Math.cos(an) * r, y - 2 + Math.sin(an) * r, 1, 1, j % 2 ? '#FFD166' : '#FFFFFF'); } }
    }
  }
  live.extra = (c, t, P, v) => { gente.draw(c, t, P, v); extras(c, t, P); };

  // ---------- 2D ----------
  const F = (size, w = 800) => `${w} ${size}px Montserrat`, T = size => F(size, 900);
  const outlined = (text, x, y, font, fill, stroke = '#0B1730', lw = 14) => { ctx.font = font; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y); };
  function pill(text, cx, cy, k, bg = '#0B2545', fg = '#FFFFFF', size = 44) {
    if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp01(k * 3); ctx.translate(cx, cy); const s = lerp(0.8, 1, back(clamp01(k * 2))); ctx.scale(s, s);
    ctx.font = F(size); const w = ctx.measureText(text).width + 60, h = size + 36;
    ctx.fillStyle = '#000'; ctx.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 3); ctx.restore();
  }
  const toScreen = (x, y) => { const v = GP.view(), s = v.s; return [x * s - Math.round(v.cam.x * s), y * s - Math.round(v.cam.y * s)]; };
  function etiquetas(max) {
    const placed = []; let n = 0; ctx.font = F(26, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [m, st] of gente.cur) { if (n >= max || st.hidden || m.s !== 'ativo') continue; const [sx, sy] = toScreen(st.x, st.y - 9); if (sx < 70 || sx > W - 70 || sy < 640 || sy > 1450) continue;
      const w = ctx.measureText('@' + m.u).width + 18, r = { x: sx - w / 2, y: sy - 38, w, h: 38 }; if (placed.some(q => r.x < q.x + q.w + 4 && r.x + r.w + 4 > q.x && r.y < q.y + q.h + 2 && r.y + r.h + 2 > q.y)) continue;
      placed.push(r); n++; ctx.fillStyle = 'rgba(11,23,48,.86)'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = '#FFFFFF'; ctx.fillText('@' + m.u, sx, r.y + 20); }
  }
  function balao(texto, wx, wy, k) {
    if (k <= 0) return; const [sx, sy] = toScreen(wx, wy - 10); ctx.save(); ctx.globalAlpha = clamp01(k * 4); ctx.font = F(34, 800);
    const w = ctx.measureText(texto).width + 40, h = 64, top = sy - h - 26; const s = lerp(0.7, 1, back(clamp01(k * 3)));
    ctx.translate(sx, top + h); ctx.scale(s, s); ctx.translate(-sx, -(top + h));
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#0B1730'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(sx - w / 2, top, w, h, 16); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 12, top + h - 2); ctx.lineTo(sx + 12, top + h - 2); ctx.lineTo(sx, top + h + 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0B1730'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, sx, top + h / 2 + 2); ctx.restore();
  }
  function captions(t, y = 1300) {
    const c = chunks.find(ch => t >= ch.t && t < ch.end); if (!c) return; const k = clamp01((t - c.t) / 0.09);
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F(70);
    const parts = c.words.map(w => w.w), sp = ctx.measureText(' ').width, widths = parts.map(p => ctx.measureText(p).width), total = widths.reduce((s, v) => s + v, 0) + sp * (parts.length - 1);
    ctx.translate(W / 2, y); const sc = lerp(1.12, 1, easeOut(k)) * Math.min(1, (W - 80) / total); ctx.scale(sc, sc); let x = -total / 2;
    parts.forEach((p, j) => { const key = KEYWORDS.some(kw => norm(p).startsWith(kw)); outlined(p, x, 0, F(70), key ? '#FFD166' : t >= c.words[j].t - 0.02 ? '#FFFFFF' : 'rgba(255,255,255,.55)', '#0B1730', 15); x += widths[j] + sp; });
    ctx.restore();
  }
  function cartaoLogin(t) { // tela "Entrar com meu @" digitando
    const a = seg[2][0], k = prog(t, a, a + 0.3), out = prog(t, B.login + 1.0, B.login + 1.3); if (k <= 0 || out >= 1) return;
    const cx = W / 2, top = 330, w = 820, h = 330; ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(cx, top + h / 2); ctx.scale(lerp(0.85, 1, back(k)), lerp(0.85, 1, back(k))); ctx.translate(-cx, -(top + h / 2));
    ctx.fillStyle = '#000'; ctx.fillRect(cx - w / 2 - 6, top - 6, w + 12, h + 12); ctx.fillStyle = '#0B2545'; ctx.fillRect(cx - w / 2, top, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = F(42, 900); ctx.fillStyle = '#FFD166'; ctx.fillText('🎮 Entrar na cidade', cx, top + 60);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(cx - 340, top + 110, 680, 84); const txt = '@seu.arroba'.slice(0, Math.max(1, Math.floor(prog(t, a + 0.2, a + 0.9) * 11)));
    ctx.textAlign = 'left'; ctx.font = F(46, 800); ctx.fillStyle = '#0B1730'; ctx.fillText(txt + (Math.sin(t * 12) > 0 ? '|' : ''), cx - 310, top + 154);
    ctx.textAlign = 'center'; ctx.fillStyle = prog(t, a + 0.9, a + 1) > 0 ? '#FFB703' : '#FFD166'; ctx.fillRect(cx - 340, top + 222, 680, 76); ctx.fillStyle = '#0B1730'; ctx.font = F(38, 900); ctx.fillText('Entrar com meu @', cx, top + 262);
    ctx.restore();
  }
  function cartaoProf(t) {
    const s = sub(3, t, 3), d = [['🩺', 'MÉDICO', 'atende no Posto'], ['👮', 'POLICIAL', 'caça suspeito na orla'], ['🚒', 'BOMBEIRO', 'apaga incêndio']][s];
    const a = seg[3][0] + (seg[3][1] - seg[3][0] + 0.06) * s / 3, k = prog(t, a, a + 0.22);
    ctx.save(); ctx.translate(W / 2, 470); const sc = lerp(1.3, 1, easeOut(k)); ctx.scale(sc, sc); ctx.globalAlpha = clamp01(k * 3);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '150px sans-serif'; ctx.fillText(d[0], 0, -40);
    outlined(d[1], 0, 110, T(96), '#FFD166'); outlined(d[2], 0, 200, F(46), '#FFFFFF', '#0B1730', 12); ctx.restore();
    pill('11 PROFISSÕES COM SALÁRIO', W / 2, 250, prog(t, seg[3][0], seg[3][0] + 0.3), '#E63946', '#FFFFFF', 38);
  }
  function marcadorQuest(t) {
    const st = gente.cur.get(quem); if (!st) return; const [sx, sy] = toScreen(st.x, st.y - 11), b = Math.abs(Math.sin(t * 4)) * 16, y = sy - 90 - b;
    ctx.fillStyle = '#0B1730'; ctx.beginPath(); ctx.arc(sx, y, 46, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(sx, y, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0B1730'; ctx.font = '900 60px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', sx, y + 3);
    ctx.font = F(28, 800); ctx.fillStyle = 'rgba(11,23,48,.86)'; const tag = '@' + quem.u, w = ctx.measureText(tag).width + 18; ctx.fillRect(sx - w / 2, sy - 36, w, 36); ctx.fillStyle = '#FFFFFF'; ctx.fillText(tag, sx, sy - 18);
  }
  function ranking(t) {
    const a = seg[6][0], cx = W / 2, top = 360, w = 860, h = 760, k = prog(t, a, a + 0.3); if (k <= 0) return;
    ctx.save(); ctx.translate(cx, top + h / 2); ctx.scale(lerp(0.85, 1, back(k)), lerp(0.85, 1, back(k))); ctx.translate(-cx, -(top + h / 2));
    ctx.fillStyle = '#000'; ctx.fillRect(cx - w / 2 - 6, top - 6, w + 12, h + 12); ctx.fillStyle = '#0B2545'; ctx.fillRect(cx - w / 2, top, w, h);
    ctx.fillStyle = '#13315C'; ctx.fillRect(cx - w / 2, top, w, 110); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; outlined('🏆 TOP 3 DA SEMANA', cx, top + 58, T(52), '#FFD166');
    ['🥇', '🥈', '🥉', 'VOCÊ?'].forEach((m, j) => { const kk = prog(t, a + 0.35 + j * 0.3, a + 0.55 + j * 0.3); if (kk <= 0) return; const y = top + 170 + j * 130;
      const voce = j === 3, pisca = voce && Math.sin(t * 8) > 0; ctx.globalAlpha = clamp01(kk * 3);
      ctx.fillStyle = voce ? (pisca ? '#FFD166' : '#FF8C42') : '#13315C'; ctx.fillRect(cx - 380, y, 760, 110);
      ctx.font = voce ? T(54) : '70px sans-serif'; ctx.fillStyle = voce ? '#0B1730' : '#FFFFFF'; ctx.textAlign = 'left'; ctx.fillText(voce ? '4º' : m, cx - 350, y + 58);
      ctx.font = F(48, 900); ctx.fillText(voce ? 'VOCÊ? 👀' : '???', cx - 200, y + 58); });
    ctx.globalAlpha = 1; ctx.textAlign = 'center'; outlined('+ quem achar o tesouro primeiro', cx, top + h - 50, F(36), '#B8E0D2', '#0B1730', 10);
    ctx.restore();
    pill('APARECEM NO PRÓXIMO EPISÓDIO', W / 2, 1180, prog(t, a + 1.4, a + 1.7), '#E63946', '#FFFFFF', 40);
  }

  function overlay(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
    const i = shotOf(t);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,15,35,.4)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (i === 0) { etiquetas(8); for (const v of visit) balao(v.fala, v.x, v.y, prog(t, v.t, v.t + 0.3)); pill('SEGUIDORES DE VERDADE JOGANDO', W / 2, 330, prog(t, 0.05, 0.35), '#FFD166', '#0B1730', 40); }
    if (i === 1) { const f = prog(t, B.flash - 0.05, B.flash + 0.5); if (f < 1) { ctx.fillStyle = `rgba(255,255,255,${(1 - f).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
      // paródia de abertura de saga espacial: céu estrelado e texto amarelo subindo em perspectiva
      const a = prog(t, B.flash + 0.05, B.flash + 0.3); ctx.fillStyle = `rgba(0,0,8,${(0.92 * a).toFixed(2)})`; ctx.fillRect(0, 0, W, H);
      for (let j = 0; j < 140; j++) { const sx = (j * 389) % W, sy = (j * 577) % H; ctx.fillStyle = `rgba(255,255,255,${(a * (0.4 + (j % 5) / 8)).toFixed(2)})`; ctx.fillRect(sx, sy, 3, 3); }
      const sobe = prog(t, B.flash + 0.1, seg[1][1] + 0.1) * 520, linhas = [['EPISÓDIO 3½', 60], ['UMA NOVA ATUALIZAÇÃO', 64], ['', 30], ['Há pouco tempo, numa praia', 44], ['não tão distante…', 44]];
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = a; let yy = 1500 - sobe;
      for (const [txt, tam] of linhas) { const k2 = clamp01((yy - 300) / 1200), sc = 0.45 + 0.75 * k2; ctx.save(); ctx.translate(W / 2, yy); ctx.scale(sc, sc * 0.8); ctx.font = T(tam); ctx.fillStyle = '#FFE81F'; ctx.fillText(txt, 0, 0); ctx.restore(); yy += tam * 1.6 * (0.45 + 0.75 * k2); }
      ctx.restore(); }
    if (i === 2) { cartaoLogin(t); if (t > B.login + 1.0) pill('ENTRA COM O SEU @', W / 2, 400, prog(t, B.login + 1.0, B.login + 1.3), '#FFD166', '#0B1730', 46); }
    if (i === 3) cartaoProf(t);
    if (i === 4) { if (sub(4, t, 2) === 0) { marcadorQuest(t); pill('MISSÕES DOS MORADORES', W / 2, 360, prog(t, seg[4][0], seg[4][0] + 0.3), '#FFD166', '#0B1730', 44); }
      else { pill(t > B.quest + (seg[4][1] - seg[4][0]) * 0.72 ? 'O TESOURO DE 1677 💰' : 'CAÇA AO TESOURO', W / 2, 360, 1, '#0B2545', '#FFD166', 44);
        const [fx, fy] = toScreen(ze.x + 18, ze.y - 6); ctx.save(); ctx.textAlign = 'center'; ctx.globalAlpha = Math.sin(t * 6) > -0.3 ? 1 : 0.4; outlined('tã-dã… tã-dã…', fx, fy, F(34, 900), '#E63946', '#FFFFFF', 8); ctx.restore(); } }
    if (i === 5) { balao('olha esse mar!', ponta.x - 7, ponta.y - 2, prog(t, B.chat + 0.15, B.chat + 0.45)); balao('tô voando!! 🚢', ponta.x - 2, ponta.y - 12, prog(t, B.chat + 0.9, B.chat + 1.2)); pill('CHAT AO VIVO 💬', W / 2, 360, prog(t, B.chat, B.chat + 0.3), '#2EC4B6', '#0B1730', 46); }
    if (i === 6) ranking(t);
    if (i === 7 && t >= meioCta()) { // sol nascendo atrás do Rei Leão
      const [sx, sy] = toScreen(topoRadium.x, topoRadium.y - 12), k3 = prog(t, meioCta(), meioCta() + 0.6);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * k3; for (let j = 0; j < 12; j++) { const an = j * Math.PI / 6 + t * 0.4; ctx.fillStyle = 'rgba(255,190,90,.35)'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, 900, an, an + 0.16); ctx.closePath(); ctx.fill(); }
      const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, 420); gr.addColorStop(0, 'rgba(255,214,120,.9)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - 420, sy - 420, 840, 840); ctx.restore(); }
    if (i === 7) { pill('LINK NA BIO 🎮', W / 2, 380, prog(t, B.cta, B.cta + 0.3), '#FFD166', '#0B1730', 58); pill('COMENTA NOME + PROFISSÃO', W / 2, 520, prog(t, B.cta + 0.8, B.cta + 1.1), '#FF8C42', '#0B1730', 42); }
    if (i !== 1) captions(t);
  }

  function frame(t) {
    const c = camera(t);
    GP.setStatic(hd.canvas); const hora = c.i === 1 ? 20.4 : 10.5; GP.hour(hora);
    gente.update(hora * 3600 + t, false, t); live.scene.vanishAt = null;
    GP.cameraRaw(c.x, c.y, c.z); GP.render(t); overlay(t);
  }
  window.EP = { frame, seg, B, end: B.end, fps: FPS };
  if (params.has('render')) {
    const n = Math.ceil(B.end * FPS);
    for (let f = 0; f < n; f++) { frame(f / FPS); const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); await fetch(`/__save/frames/ep35/${String(f).padStart(5, '0')}.png`, { method: 'POST', body: blob }); document.title = `render ${f + 1}/${n}`; }
    await fetch('/__save/frames/ep35/done.txt', { method: 'POST', body: String(n) }); document.title = 'render ok'; return;
  }
  if (params.has('t')) { frame(Number(params.get('t'))); return; }
  let t0 = performance.now(); const loop = now => { let t = (now - t0) / 1000; if (t > B.end) { t0 = now; t = 0; } frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
