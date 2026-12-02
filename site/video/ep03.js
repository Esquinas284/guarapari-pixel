// Ep. 03: "Essa cidade não tem prefeito." Moradores REAIS (data/ep03.json), bonecos HD, Posto de Saúde e eleição.
// Abrir: /?video=manual&dados=ep03&ep=ep03  (&t=5 congela; &render exporta quadros)
// O fim emenda no começo: o último quadro volta a câmera para o Batman no Radium, igual ao quadro 0.
import { TS, LANDMARKS, BAIRRO, AREAS_INFO } from '../js/config.js';
import { paintStatic } from '../js/paint.js';
import { Gente } from '../js/gente.js';
import { desenharBonecoHD, retrato, lookPadrao } from '../js/boneco.js';
import { desenharBike } from '../js/veiculos.js';
import { pixelText } from '../js/util.js';
import { LINES, KEYWORDS, FPS, estimateSegments, beats } from './ep03.timeline.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const easeOut = k => 1 - (1 - k) ** 3;
const back = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const prog = (t, a, b) => clamp01((t - a) / (b - a));
const L = Object.fromEntries([...AREAS_INFO, ...LANDMARKS].map(l => [l.id, l]));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

function buildWords(seg, silences = []) {
  const out = [];
  LINES.forEach((line, i) => {
    const [a, b] = seg[i];
    const inner = silences.filter(s => s.start > a && s.end < b).sort((x, y) => x.start - y.start);
    const spans = []; let cur = a;
    for (const s of inner) { spans.push([cur, s.start]); cur = s.end; }
    spans.push([cur, b]);
    const speak = spans.reduce((s, [x, y]) => s + (y - x), 0);
    const at = f => { let r = f * speak; for (const [x, y] of spans) { if (r <= y - x) return x + r; r -= y - x; } return b; };
    const ws = line.split(/\s+/), wt = ws.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1), tot = wt.reduce((s, v) => s + v, 0);
    let acc = 0;
    ws.forEach((w, k) => { out.push({ w, t: at(acc / tot), line: i, brk: /[.?!…:,]$/.test(w) }); acc += wt[k]; });
  });
  const chunks = []; let cur = null;
  for (const w of out) { if (!cur || cur.words.length >= 3 || cur.line !== w.line) { cur = { t: w.t, line: w.line, words: [] }; chunks.push(cur); } cur.words.push(w); if (w.brk) cur = null; }
  chunks.forEach((c, i) => { c.end = chunks[i + 1] && chunks[i + 1].line === c.line ? chunks[i + 1].t : seg[c.line][1] + 0.18; });
  return { chunks, words: out };
}

// marlim saltando (pixels do mapa), bico pra cima
function marlim(P, x, y, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const dot = (u, v, w, h, cor) => P(Math.round(x + u * c - v * s), Math.round(y + u * s + v * c), w, h, cor);
  for (let u = -7; u <= 7; u++) { const th = Math.max(0, Math.round(2.6 - Math.abs(u) * 0.28)); for (let v = -th; v <= th; v++) dot(u, v, 1, 1, v > 0 ? '#BFE3F2' : '#1F6FB2'); }
  for (let u = 8; u <= 13; u++) dot(u, 0, 1, 1, '#163E66');            // bico
  for (let u = -3; u <= 3; u++) for (let v = 3; v <= 3 + (3 - Math.abs(u)); v++) dot(u, -v, 1, 1, '#2B4C9A'); // vela
  dot(-8, -2, 1, 1, '#1F6FB2'); dot(-9, -3, 1, 1, '#1F6FB2'); dot(-8, 2, 1, 1, '#1F6FB2'); dot(-9, 3, 1, 1, '#1F6FB2'); // rabo
  dot(5, -1, 1, 1, '#FFFFFF');
}

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  let seg = estimateSegments(), silences = [];
  try { const r = await fetch('video/ep03.segments.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); seg = j.seg; silences = j.silences || []; } } catch {}
  const B = beats(seg);
  const { chunks, words } = buildWords(seg, silences);
  const wordT = (line, w, n = 0) => words.filter(x => x.line === line && norm(x.w).startsWith(w))[n]?.t;
  // tempos reais das palavras (pelas pausas), com o estimado como reserva
  const T = {
    verdade: wordT(0, 'cada') ?? B.verdade, casa: wordT(1, 'ganhou') ?? B.casa, boneco: wordT(1, 'bonequinho') ?? B.boneco, arroba: wordT(1, 'proprio') ?? B.arroba,
    preso: wordT(2, 'foi') ?? B.preso, joga: wordT(3, 'voce') ?? B.joga, tesouro: wordT(3, 'tesouro') ?? B.tesouro, bau: wordT(3, 'ilha') ?? B.bau,
    construiu: wordT(4, 'gente') ?? B.construiu, vago: wordT(5, 'ela') ?? B.vago, aero: wordT(6, 'um') ?? B.aero, shop: wordT(6, 'outro') ?? B.shop,
    elege: wordT(7, 'elege') ?? B.elege, cadeado: wordT(7, 'so') ?? B.cadeado, mora: wordT(8, 'em') ?? B.mora, fora: wordT(8, 'comentar') ?? B.fora,
  };
  T.clips = [0, 1, 2, 3].map(j => lerp(T.joga, T.tesouro - 0.05, j / 4));
  const { world, live, ctx, canvas, city, info } = GP.state();
  try { await Promise.all([document.fonts.load('800 66px Montserrat'), document.fonts.load('700 18px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}
  const W = canvas.width, H = canvas.height;

  // mapa em alta (2x) e moradores HD com a rotina das 10h30 de um dia útil
  const { stats } = GP.state();
  const fund = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador).map(m => m.n);
  const hd = paintStatic(world, stats, city.populacao, fund, { fences: true, hd: 2 });
  const gente = new Gente(world, city, hd.info || info);
  const HORA = 10.5 * 3600;

  const ativos = city.moradores.filter(m => m.s === 'ativo' && m.home);
  const presos = city.moradores.filter(m => m.s === 'ilha_rasa');
  const batman = ativos.find(m => /batman/i.test(m.pt || ''));
  const destaque = ativos.find(m => m.u === 'lannay_apolinario') || ativos.find(m => m.pt && m.bt) || ativos[0];
  const cands = (city.eleicao?.candidatos || []).map(c => ({ ...c, m: city.moradores.find(m => m.u === c.u) })).filter(c => c.m);
  const candU = new Set(cands.map(c => c.u));
  const godz = cands.find(c => c.num === 10), dav = cands.find(c => c.num === 20);
  const pm = BAIRRO['praia-do-morro'];
  const rowsPM = gente.sandRows('praia-do-morro');
  const radium = { x: (L.radium.x + 1) * TS, y: L.radium.y * TS - 1 };
  const CAM0 = { x: radium.x / TS + 0.05, y: radium.y / TS - 0.5, z: 22 };
  // lote vazio mais perto do Radium (o "VOCÊ?")
  const vazio = world.lots.filter(l => !l.moradores?.length).sort((a, b) => Math.hypot(a.x - 56, a.y - 150) - Math.hypot(b.x - 56, b.y - 150))[0];
  const eu = { ...lookPadrao(), shirt: '#FF8C42' };
  const cinza = { ...lookPadrao(), skin: '#9A9AA6', hair: '#6E6A74', shirt: '#C9C9D1', pants: '#55525C' };
  const posto = L['posto-saude'], camara = L.camara;
  const camF = { x: (camara.x + camara.w / 2), y: camara.y + camara.h + 0.6 };
  const urna = { x: (camara.x + 2) * TS, y: (camara.y + camara.h) * TS + 6 };
  const ilha = { x: (L['tres-ilhas'].x + 6) * TS, y: (L['tres-ilhas'].y + 7) * TS };
  const pierX0 = (world.coast[79] + 2) * TS, pier = { x: pierX0 + 9 * TS - 6, y: 79 * TS + 4 };
  const surfY = 184, surf = { x: (world.coast[surfY] + (world.sandW?.[surfY] || 2) + 1.5) * TS, y: surfY * TS };
  const walkY = rowsPM[Math.floor(rowsPM.length / 2)], bikeY = rowsPM[Math.max(0, rowsPM.length - 3)];

  const shotStart = i => (i === 0 ? 0 : seg[i][0] - 0.06);
  const shotOf = t => { let i = 0; while (i < 8 && t >= shotStart(i + 1)) i++; return i; };
  const clipOf = t => { let k = -1; T.clips.forEach((ct, j) => { if (t >= ct - 0.05) k = j; }); return t >= T.tesouro - 0.06 ? 9 : k; };
  // sub-planos do "você joga": 0 andar, 1 bike, 2 pesca, 3 surf
  const playerAt = (k, t) => {
    const a = T.clips[k], d = t - a;
    if (k === 0) { const y = walkY * TS + d * 24; return { x: (world.coast[Math.floor(y / TS)] + 1.5) * TS, y, walk: true }; }
    if (k === 1) { const y = bikeY * TS + d * 60; return { x: (world.coast[Math.floor(y / TS)] - 0.5) * TS, y, bike: true }; }
    if (k === 2) return { x: pier.x, y: pier.y, rod: true };
    return { x: surf.x + Math.sin(d * 3) * 6 + d * 12, y: surf.y + Math.sin(d * 5) * 1.5, surf: true };
  };

  function camera(t) {
    const i = shotOf(t), a = shotStart(i), b = i < 8 ? shotStart(i + 1) : B.end, k = prog(t, a, b);
    let c;
    switch (i) {
      case 0: { // zoom-out do Batman até a cidade inteira
        const kk = ease(prog(t, 0, b - 0.1));
        c = { x: lerp(CAM0.x, 50, kk), y: lerp(CAM0.y, 138, kk), z: Math.exp(lerp(Math.log(CAM0.z), Math.log(3.2), kk)) }; break; }
      case 1: { const h = destaque.home; c = { x: h.x + 1.4, y: h.y + 1.8, z: lerp(11.5, 12.8, ease(k)) }; break; }
      case 2: c = { x: gente.jail.x / TS + 2.3, y: gente.jail.y / TS + 1.2, z: lerp(10, 11, ease(k)) }; break;
      case 3: {
        const ck = clipOf(t);
        if (ck === 9) { const kk = prog(t, T.tesouro, b); c = { x: ilha.x / TS, y: ilha.y / TS - 0.3, z: lerp(8, 10.5, ease(kk)) }; break; }
        if (ck < 0) { const o = gente.orla(walkY); c = { x: o.x / TS - 0.5, y: o.y / TS, z: lerp(5.5, 6.5, k) }; break; }
        const p = playerAt(ck, t); c = { x: p.x / TS + (ck === 2 ? 1.8 : 0.4), y: p.y / TS - 0.8, z: ck === 2 ? 12 : 15 }; break; }
      case 4: c = { x: (posto.x + posto.w / 2), y: posto.y + posto.h - 1, z: lerp(11, 12.5, ease(k)) }; break;
      case 5: c = { x: camF.x, y: camF.y - 1, z: lerp(13, 16, ease(k)) }; break;
      case 6: c = { x: camF.x, y: camF.y + 0.6, z: lerp(13, 14, ease(k)) }; break;
      case 7: c = { x: urna.x / TS, y: urna.y / TS - 0.6, z: lerp(16, 18, ease(k)) }; break;
      default: {
        const lot = { x: vazio.x + 1, y: vazio.y + 1.6 }, f0 = T.fora + 0.25;
        if (t < f0) { c = { x: lot.x, y: lot.y, z: lerp(11.5, 12.5, ease(prog(t, a, f0))) }; break; }
        // volta pro quadro 0: afasta e mergulha no Batman (o loop fica sem emenda)
        const kk = ease(prog(t, f0, B.end));
        const zOut = Math.exp(lerp(Math.log(12), Math.log(3), Math.sin(Math.PI * Math.min(1, kk * 1.25)) * (kk < 0.4 ? 1 : 0) + (kk >= 0.4 ? lerp(1, 0, (kk - 0.4) / 0.6) : 0)));
        const z = kk >= 0.4 ? Math.exp(lerp(Math.log(3), Math.log(CAM0.z), (kk - 0.4) / 0.6)) : zOut;
        c = { x: lerp(lot.x, CAM0.x, kk), y: lerp(lot.y, CAM0.y, kk), z };
      }
    }
    const since = t - a;
    if (i > 0 && i !== 5 && since < 0.13) c.z *= 1 + 0.08 * (1 - since / 0.13); // zoom punch em cada corte
    return { ...c, i, k };
  }

  // ---------- camada do mundo ----------
  function patchStates(t, i) {
    if (batman) gente.cur.set(batman, { x: radium.x, y: radium.y, moving: false, act: 'batman' });
    if (i === 5) for (const [m, st] of gente.cur) if (candU.has(m.u) || st.sign) st.hidden = true;
    if (i === 6 || i === 7) for (const [m, st] of gente.cur) if (st.sign && !candU.has(m.u)) st.hidden = true; // só os 5 da urna
    if (i === 1) {
      const st = gente.cur.get(destaque), h = destaque.home, k = prog(t, T.boneco - 0.05, T.boneco + 1.1);
      if (st) Object.assign(st, t < T.boneco - 0.05 ? { hidden: true } : { hidden: false, x: h.x * TS + 8 + k * 14, y: h.y * TS + 18, moving: k < 1, water: false, rod: false, sign: false, car: false });
    }
  }
  function extras(c, t, P) {
    const i = shotOf(t);
    if (i === 1) { // a casa da pessoa pisca em dourado
      const h = destaque.home, k = prog(t, T.casa, T.casa + 0.5);
      if (k > 0 && t < T.boneco + 0.2) { const g = Math.round(3 * (1 - k)) + 1, a = (0.5 + 0.5 * Math.sin(t * 18)).toFixed(2);
        P(h.x * TS - g, h.y * TS - 6 - g, 16 + 2 * g, 1, `rgba(255,209,102,${a})`); P(h.x * TS - g, h.y * TS + 16 + g, 16 + 2 * g, 1, `rgba(255,209,102,${a})`);
        P(h.x * TS - g, h.y * TS - 6 - g, 1, 22 + 2 * g, `rgba(255,209,102,${a})`); P(h.x * TS + 16 + g, h.y * TS - 6 - g, 1, 22 + 2 * g, `rgba(255,209,102,${a})`); }
      const kb = prog(t, T.boneco - 0.05, T.boneco + 0.35), st = gente.cur.get(destaque);
      if (kb > 0 && kb < 1 && st) for (let j = 0; j < 8; j++) { const an = j * 0.785, r = 3 + kb * 8; P(st.x + Math.cos(an) * r, st.y - 4 + Math.sin(an) * r, 1, 1, j % 2 ? '#FFD166' : '#FFFFFF'); }
    }
    if (i === 3) {
      const ck = clipOf(t);
      if (ck >= 0 && ck < 9) {
        const p = playerAt(ck, t), d = t - T.clips[ck];
        if (p.bike) { desenharBike(P, p.x, p.y + 1, 0, t, true); desenharBonecoHD(c, p.x, p.y - 1, eu, t, { walk: true }); }
        else if (p.surf) {
          for (let j = 0; j < 5; j++) { const wx = ((t * 18 + j * 13) % 60) - 30; P(p.x + wx, p.y + 5 + (j % 3) * 4, 6, 1, 'rgba(255,255,255,.7)'); }
          P(p.x - 6, p.y + 2, 13, 2, '#F2F2F2'); P(p.x - 6, p.y + 3, 13, 1, '#FFD166'); P(p.x - 8, p.y + 4, 17, 1, 'rgba(255,255,255,.8)');
          desenharBonecoHD(c, p.x, p.y + 2, eu, t, { corte: Math.round(p.y) + 1 });
        } else desenharBonecoHD(c, p.x, p.y + 1, eu, t, { walk: !!p.walk });
        if (p.rod) { // o píer de madeira, a vara, a linha tensa e o marlim saltando
          P(pierX0, 79 * TS + 1, 9 * TS, 6, '#A0703F'); for (let px = pierX0; px < pierX0 + 9 * TS; px += 3) P(px, 79 * TS + 1, 1, 6, '#7A4A2E');
          for (let px = pierX0 + 4; px < pierX0 + 9 * TS; px += 12) P(px, 79 * TS + 7, 1, 3, '#5A3A22');
          const tip = { x: p.x + 7, y: p.y - 11 }, jump = prog(d, 0.05, 0.6), mx = p.x + 22 + jump * 8, my = p.y + 6 - Math.sin(Math.PI * jump) * 16;
          P(p.x + 2, p.y - 4, 1, 1, '#6B4423'); for (let s = 0; s < 8; s++) P(p.x + 2 + s * 0.65, p.y - 4 - s * 0.9, 1, 1, '#6B4423');
          for (let s = 0; s <= 12; s++) P(lerp(tip.x, mx, s / 12), lerp(tip.y, my - 2, s / 12) + Math.sin(s / 12 * Math.PI) * 1.5, 1, 1, 'rgba(255,255,255,.85)');
          desenharBonecoHD(c, p.x, p.y + 1, eu, t, {});
          if (jump > 0) { marlim(P, mx, my, -0.9 + jump * 1.6); if (jump < 0.25 || jump > 0.85) for (let j = 0; j < 6; j++) P(mx - 6 + j * 2, p.y + 6 - (j % 2) * 2, 1, 1, '#FFFFFF'); }
        }
      }
      if (ck === 9) { // tesouro: areia, X, cavando, baú abrindo
        const { x, y } = ilha, ko = prog(t, T.bau - 0.1, T.bau + 0.3);
        for (let r = 0; r < 12; r++) P(x - 14 + Math.round(Math.abs(r - 6) * 0.9), y - 6 + r, 28 - Math.round(Math.abs(r - 6) * 1.8), 1, r % 4 ? '#F2D59B' : '#E7C784');
        P(x + 10, y - 16, 2, 12, '#7A4A2E'); P(x + 5, y - 19, 12, 4, '#3E8424'); P(x + 3, y - 17, 6, 2, '#4C9A2A'); P(x + 12, y - 17, 6, 2, '#4C9A2A'); // coqueiro
        if (ko <= 0) { for (let s = 0; s < 6; s++) { P(x - 3 + s, y - 3 + s, 1, 1, '#E63946'); P(x + 2 - s, y - 3 + s, 1, 1, '#E63946'); }
          const dig = Math.floor((t - T.tesouro) * 8) % 2; P(x + 3, y - 9 + dig, 1, 7, '#8A5A35'); P(x + 2, y - 2 + dig, 3, 2, '#9AA3AD'); }
        else {
          P(x - 5, y - 1, 10, 6, '#8A5A35'); P(x - 5, y + 1, 10, 1, '#5A3A22'); P(x - 1, y, 2, 2, '#FFD166');
          const lid = Math.round(back(ko) * 4); P(x - 5, y - 3 - lid, 10, 2, '#A0703F');
          P(x - 4, y - 2, 8, 2, '#FFD166'); P(x - 3, y - 3, 2, 1, '#FFF3B0');
          for (let j = 0; j < 10; j++) { const an = -Math.PI / 2 + (j - 4.5) * 0.28, r = 6 + ko * 12 + Math.sin(t * 9 + j) * 2;
            P(x + Math.cos(an) * r, y - 2 + Math.sin(an) * r, 1, 1, j % 2 ? '#FFD166' : '#FFFFFF'); }
        }
      }
    }
    if (i === 4) { // poeira da obra quando aparece "construiu"
      const k = prog(t, T.construiu - 0.05, T.construiu + 0.7);
      if (k > 0 && k < 1) for (let j = 0; j < 22; j++) { const px = (posto.x + 1) * TS + (j * 37) % 72, py = (posto.y + posto.h) * TS - 2 - (j % 4) * 4 - k * 8;
        P(px, py, 3, 2, `rgba(235,228,214,${(0.9 * (1 - k)).toFixed(2)})`); }
    }
    if (i === 7) { // urna eletrônica na frente da Câmara
      const { x, y } = urna;
      P(x - 5, y - 2, 10, 7, '#3B3A40'); P(x - 4, y - 1, 8, 3, '#8ECAE6'); P(x - 4, y + 3, 8, 1, '#1B1B1B'); P(x - 1, y + 5, 2, 4, '#5A3A22');
      if (Math.sin(t * 6) > 0) P(x + 3, y - 4, 1, 1, '#E63946');
      pixelText(c, 'URNA', x - 7, y - 10, '#FFD166');
    }
    if (i === 8) { // o "você" chegando no lote vazio
      const k = easeOut(prog(t, B.cta, B.cta + 1.2)), lx = vazio.x * TS, ly = vazio.y * TS;
      const blink = (0.45 + 0.45 * Math.sin(t * 8)).toFixed(2);
      P(lx, ly, 16, 1, `rgba(255,209,102,${blink})`); P(lx, ly + 15, 16, 1, `rgba(255,209,102,${blink})`); P(lx, ly, 1, 16, `rgba(255,209,102,${blink})`); P(lx + 15, ly, 1, 16, `rgba(255,209,102,${blink})`);
      if (t >= T.fora) { for (let fx = lx - 2; fx < lx + 18; fx += 3) P(fx, ly + 17, 1, 4, '#F2F2F2'); P(lx - 2, ly + 18, 20, 1, '#F2F2F2'); } // cerca: ficou de fora
      const vx = lerp(lx - 40, lx + 4, k), vy = ly + (t >= T.fora ? 26 : 12);
      desenharBonecoHD(c, vx, vy, cinza, t, { walk: k < 1 });
    }
  }
  live.extra = (c, t, P, v) => { gente.draw(c, t, P, v); extras(c, t, P); };

  // ---------- 2D por cima ----------
  const F = (size, w = 800) => `${w} ${size}px Montserrat`;
  const PX = size => `${size}px "Press Start 2P"`;
  const outlined = (text, x, y, font, fill, stroke = '#0B1730', lw = 12) => { ctx.font = font; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y); };
  function pill(text, cx, cy, k, bg = '#0B2545', fg = '#FFFFFF', size = 40) {
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp01(k * 3); ctx.translate(cx, cy); const s = lerp(0.8, 1, back(clamp01(k * 2))); ctx.scale(s, s);
    ctx.font = F(size); const w = ctx.measureText(text).width + 56, h = size + 34;
    ctx.fillStyle = '#000'; ctx.fillRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 3); ctx.restore();
  }
  const toScreen = (x, y) => { const v = GP.view(), s = v.s; return [x * s - Math.round(v.cam.x * s), y * s - Math.round(v.cam.y * s)]; };
  function labels(maxN = 999, pred = () => true, extra = []) {
    const placed = [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = F(27, 800);
    const items = [...extra];
    for (const [m, st] of gente.cur) { if (st.hidden || m.s !== 'ativo' || !pred(m)) continue; const [sx, sy] = toScreen(st.x, st.y - 9); items.push({ sx, sy, txt: '@' + m.u, gold: candU.has(m.u) }); }
    const vis = items.filter(p => p.sx > 60 && p.sx < W - 60 && p.sy > 250 && p.sy < 1500).sort((a, b) => (b.you ? 2 : b.gold ? 1 : 0) - (a.you ? 2 : a.gold ? 1 : 0) || a.sy - b.sy);
    let n = 0;
    for (const p of vis) {
      if (n >= maxN && !p.you) continue;
      ctx.font = F(p.big ? 40 : 27, 800);
      const w = ctx.measureText(p.txt).width + 20, h = p.big ? 54 : 38, r = { x: p.sx - w / 2, y: p.sy - h, w, h };
      if (placed.some(q => r.x < q.x + q.w + 4 && r.x + r.w + 4 > q.x && r.y < q.y + q.h + 2 && r.y + r.h + 2 > q.y)) continue;
      placed.push(r); n++;
      ctx.save(); if (p.k != null) { const s = lerp(0.6, 1, back(clamp01(p.k))); ctx.translate(p.sx, p.sy); ctx.scale(s, s); ctx.translate(-p.sx, -p.sy); }
      ctx.fillStyle = p.you || p.gold ? '#FFD166' : 'rgba(11,23,48,.86)';
      ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillRect(p.sx - 3, r.y + h, 6, 5);
      ctx.fillStyle = p.you || p.gold ? '#0B1730' : '#FFFFFF'; ctx.fillText(p.txt, p.sx, r.y + h / 2 + 1); ctx.restore();
    }
  }
  function captions(t, y = 1290) {
    const c = chunks.find(ch => t >= ch.t && t < ch.end); if (!c) return;
    const k = clamp01((t - c.t) / 0.09);
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F(68);
    const parts = c.words.map(w => w.w.replace(/\.\.\.$/, '…')), sp = ctx.measureText(' ').width, widths = parts.map(p => ctx.measureText(p).width);
    const total = widths.reduce((s, v) => s + v, 0) + sp * (parts.length - 1);
    ctx.translate(W / 2, y); const sc = lerp(1.1, 1, easeOut(k)) * Math.min(1, (W - 80) / total); ctx.scale(sc, sc);
    let x = -total / 2;
    parts.forEach((p, j) => {
      const key = KEYWORDS.some(kw => norm(p).startsWith(kw));
      outlined(p, x, 0, F(68), key ? '#FFD166' : t >= c.words[j].t - 0.02 ? '#FFFFFF' : 'rgba(255,255,255,.55)', '#0B1730', 14);
      x += widths[j] + sp;
    });
    ctx.restore();
  }
  function card(cx, top, w, h, k, bg = '#0B2545', head = null, headBg = '#13315C') {
    ctx.translate(cx, top + h / 2); const s = lerp(0.85, 1, back(clamp01(k))); ctx.scale(s, s); ctx.translate(-cx, -(top + h / 2));
    ctx.fillStyle = '#000'; ctx.fillRect(cx - w / 2 - 6, top - 6, w + 12, h + 12); ctx.fillStyle = bg; ctx.fillRect(cx - w / 2, top, w, h);
    if (head) { ctx.fillStyle = headBg; ctx.fillRect(cx - w / 2, top, w, 80); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = PX(30); ctx.fillStyle = '#FFD166'; ctx.fillText(head, cx, top + 42); }
  }
  const look = m => m.look || gente.cur.get(m) && m.look;

  // ----- cartões de cada plano -----
  function counter(t) { // 0–verdade: contador de moradores
    const k = easeOut(prog(t, 0.05, 1.1)), v = Math.round(lerp(0, city.populacao, k)), sai = prog(t, T.verdade - 0.1, T.verdade + 0.15);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (sai >= 1) { pill('PESSOAS DE VERDADE ✓', W / 2, 380, prog(t, T.verdade, T.verdade + 0.3), '#FFD166', '#0B1730', 46); return; }
    ctx.save(); ctx.globalAlpha = 1 - sai;
    outlined(String(v), W / 2, 380, PX(110), k >= 1 ? '#FFD166' : '#FFFFFF', '#0B1730', 18);
    outlined('MORADORES', W / 2, 500, PX(38), '#8ECAE6', '#0B1730', 10); ctx.restore();
  }
  function commentCard(t) { // o comentário que virou morador
    const m = destaque, a = seg[1][0];
    const k = prog(t, a, a + 0.3), out = prog(t, T.casa - 0.05, T.casa + 0.3);
    if (k <= 0) return;
    const cx = W / 2, top = lerp(420, 300, easeOut(out)), w = 940, h = 230;
    ctx.save(); ctx.globalAlpha = 1 - out * 0.15; card(cx, top, w, h, k, '#FFFFFF');
    const ax = cx - w / 2 + 30, ay = top + 30;
    ctx.save(); ctx.beginPath(); ctx.arc(ax + 55, ay + 55, 55, 0, Math.PI * 2); ctx.clip(); retrato(ctx, ax + 55 - 44, ay - 8, 8, m.look); ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#111'; ctx.font = F(34, 800); ctx.fillText(m.u, ax + 140, ay + 40);
    ctx.font = F(30, 600); ctx.fillStyle = '#222';
    const txt = `${m.n}, ${(m.pt || '').toLowerCase()}${m.bt ? ', ' + m.bt : ''}`;
    ctx.fillText(txt.length > 44 ? txt.slice(0, 43) + '…' : txt, ax + 140, ay + 95);
    ctx.font = F(26, 600); ctx.fillStyle = '#8E8E8E'; ctx.fillText('agora   Responder', ax + 140, ay + 150);
    ctx.fillStyle = '#E63946'; ctx.font = F(40, 800); ctx.fillText('♥', cx + w / 2 - 70, ay + 75);
    ctx.restore();
    if (t >= T.casa) pill('GANHOU CASA ✓', W / 2, 640, prog(t, T.casa, T.casa + 0.25), '#FFD166', '#0B1730', 38);
    if (t >= T.casa && t < T.boneco + 0.3) { // seta pulando em cima da casa
      const [hx, hy] = toScreen(m.home.x * TS + 8, m.home.y * TS - 10), b = Math.abs(Math.sin(t * 9)) * 26;
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(hx - 40, hy - 90 - b); ctx.lineTo(hx + 40, hy - 90 - b); ctx.lineTo(hx, hy - 30 - b); ctx.fill();
      ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.moveTo(hx - 28, hy - 84 - b); ctx.lineTo(hx + 28, hy - 84 - b); ctx.lineTo(hx, hy - 42 - b); ctx.fill(); }
  }
  function jailCard(t) {
    const a = seg[2][0], k = prog(t, a + 0.05, a + 0.3), bars = easeOut(prog(t, T.preso - 0.12, T.preso + 0.1));
    if (k <= 0 || !presos.length) return;
    const cx = W / 2, top = 300, w = 760, h = 560;
    ctx.save(); card(cx, top, w, h, k, '#2B2B3A', 'CADEIA', '#8E3B46');
    const ps = presos.slice(0, 3), gap = w / (ps.length + 1);
    ps.forEach((m, j) => { const x = cx - w / 2 + gap * (j + 1); retrato(ctx, x - 77, top + 110, 14, m.look);
      ctx.textAlign = 'center'; ctx.font = F(32); ctx.fillStyle = '#FFFFFF'; ctx.fillText(m.n, x, top + 365); });
    ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2, top + 80, w, h - 80); ctx.clip();
    const by = top + 80 - (1 - bars) * (h - 80); ctx.fillStyle = '#9AA0A8';
    for (let x = cx - w / 2 + 24; x < cx + w / 2; x += 50) ctx.fillRect(x, by, 12, h - 80 - 150);
    ctx.fillRect(cx - w / 2, by + (h - 230) / 2 - 6, w, 12); ctx.restore();
    ctx.font = F(32, 800); ctx.fillStyle = '#FFD166'; ctx.textAlign = 'center'; if (bars >= 1) ctx.fillText(`${presos.length} presos na Ilha Rasa 🚔`, cx, top + h - 60);
    ctx.restore();
    const f = prog(t, T.preso - 0.1, T.preso + 0.6); // giroflex
    if (f > 0 && f < 1) { ctx.fillStyle = Math.floor(t * 10) % 2 ? 'rgba(230,57,70,.22)' : 'rgba(46,134,193,.22)'; ctx.fillRect(0, 0, W, H); }
  }
  function joystick(t, ck) {
    const cx = 230, cy = 1420, a = t * 3;
    ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = 'rgba(11,23,48,.55)'; ctx.beginPath(); ctx.arc(cx, cy, 110, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
    const kx = cx + (ck === 2 ? 0 : 55 + Math.sin(a) * 8), ky = cy + (ck === 2 ? 0 : Math.cos(a) * 12);
    ctx.fillStyle = '#FFD166'; ctx.beginPath(); ctx.arc(kx, ky, 48, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const lbl = ['🚶 ANDAR', '🚲 BIKE', '🎣 PESCAR', '🏄 SURFAR'][ck];
    pill(lbl, W - 260, 1420, prog(t, T.clips[ck], T.clips[ck] + 0.12), '#0B2545', '#FFD166', 40);
  }
  function pollCard(t) { // o pedido dos Stories
    const a = seg[4][0], k = prog(t, a, a + 0.3), out = prog(t, T.construiu - 0.1, T.construiu + 0.15);
    if (k <= 0 || out >= 1) return;
    const cx = W / 2, top = 330, w = 820, h = 470;
    ctx.save(); ctx.globalAlpha = 1 - out; card(cx, top, w, h, k, '#1B1F3A', 'NOS STORIES', '#8E3B46');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = F(40, 800); ctx.fillStyle = '#FFFFFF'; ctx.fillText('Os moradores pediram:', cx, top + 150);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(cx - 330, top + 220, 660, 120); ctx.fillStyle = '#E63946'; ctx.fillRect(cx - 330, top + 220, 660 * easeOut(prog(t, a + 0.2, a + 1.1)), 120);
    ctx.font = F(48, 800); ctx.fillStyle = '#0B1730'; ctx.fillText('🏥 POSTO DE SAÚDE', cx, top + 282);
    ctx.font = F(30, 700); ctx.fillStyle = '#B8E0D2'; ctx.fillText('e a cidade obedeceu…', cx, top + 410);
    ctx.restore();
  }
  function stamp(t, txt, at, color = '#2E9E5B') {
    const k = prog(t, at - 0.05, at + 0.18); if (k <= 0) return;
    ctx.save(); ctx.translate(W / 2, 470); ctx.rotate(-0.12); const s = lerp(2.2, 1, easeOut(k)); ctx.scale(s, s); ctx.globalAlpha = clamp01(k * 2);
    ctx.font = F(76, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(txt).width + 60;
    ctx.lineWidth = 12; ctx.strokeStyle = color; ctx.strokeRect(-w / 2, -60, w, 120); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(-w / 2 + 6, -54, w - 12, 108);
    ctx.fillStyle = color; ctx.fillText(txt, 0, 4); ctx.restore();
  }
  function vagoCard(t) { // a cadeira vazia do prefeito
    const k = prog(t, T.vago - 0.05, T.vago + 0.25); if (k <= 0) return;
    ctx.fillStyle = `rgba(5,10,25,${(0.45 * clamp01(k * 2)).toFixed(2)})`; ctx.fillRect(0, 0, W, H);
    const s = 22, cx = W / 2, top = 330, px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(cx + x * s, top + y * s, w * s, h * s); };
    ctx.save(); ctx.translate(cx, top + 300); const sc = lerp(0.7, 1, back(k)); ctx.scale(sc, sc); ctx.translate(-cx, -(top + 300));
    outlined('PREFEITO', cx, top - 20, PX(44), '#FFFFFF', '#000', 10);
    px(-6, 2, 12, 12, '#8E3B46'); px(-5, 3, 10, 10, '#B04A5A'); px(-7, 14, 14, 3, '#6B2E38'); px(-6, 17, 2, 8, '#4A1F27'); px(4, 17, 2, 8, '#4A1F27');
    px(-8, 9, 2, 7, '#6B2E38'); px(6, 9, 2, 7, '#6B2E38');
    const sw = Math.sin(t * 3) * 0.04; ctx.save(); ctx.translate(cx, top + 5 * s); ctx.rotate(sw);
    ctx.fillStyle = '#000'; ctx.fillRect(-5.5 * s, 3 * s, 11 * s, 5 * s); ctx.fillStyle = '#E63946'; ctx.fillRect(-5 * s, 3.5 * s, 10 * s, 4 * s);
    ctx.fillStyle = '#333'; ctx.fillRect(-3 * s, 0, 0.3 * s, 3.5 * s); ctx.fillRect(3 * s, 0, 0.3 * s, 3.5 * s);
    ctx.font = PX(56); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('VAGO', 0, 5.6 * s); ctx.restore();
    ctx.restore();
  }
  function candRow(t) {
    const a = B.cinco, out = prog(t, T.aero - 0.1, T.aero + 0.1);
    if (out >= 1) return;
    const n = cands.length, cw = 196, x0 = W / 2 - (n * cw) / 2;
    ctx.save(); ctx.globalAlpha = 1 - out;
    cands.forEach((c, j) => {
      const k = prog(t, a + 0.25 + j * 0.16, a + 0.45 + j * 0.16); if (k <= 0) return;
      const x = x0 + j * cw + 8, y = 330 + (1 - back(k)) * 60;
      ctx.fillStyle = '#000'; ctx.fillRect(x - 4, y - 4, cw - 8, 300); ctx.fillStyle = '#0B2545'; ctx.fillRect(x, y, cw - 16, 292);
      retrato(ctx, x + (cw - 16) / 2 - 55, y + 10, 10, c.m.look);
      ctx.fillStyle = '#FFD166'; ctx.fillRect(x, y + 176, cw - 16, 56); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = PX(34); ctx.fillStyle = '#0B1730'; ctx.fillText(String(c.num), x + (cw - 16) / 2, y + 206);
      ctx.font = F(28, 800); ctx.fillStyle = '#FFFFFF'; ctx.fillText(c.n.length > 9 ? c.n.slice(0, 8) + '…' : c.n, x + (cw - 16) / 2, y + 262);
    });
    ctx.restore();
  }
  function promessa(t, c, at, until, txt, fx) {
    if (!c || t < at - 0.05 || t >= until) return;
    const k = prog(t, at - 0.05, at + 0.25), cx = W / 2, top = 300, w = 900, h = 640;
    ctx.save(); card(cx, top, w, h, k, '#F2E2C4');
    retrato(ctx, cx - w / 2 + 40, top + 40, 22, c.m.look);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#0B2545'; ctx.font = PX(54); ctx.fillText(String(c.num), cx - w / 2 + 330, top + 90);
    ctx.font = F(44, 800); ctx.fillText(c.n, cx - w / 2 + 330, top + 170); ctx.font = F(28, 700); ctx.fillStyle = '#5A4A3A'; ctx.fillText('@' + c.u, cx - w / 2 + 330, top + 220);
    ctx.font = F(30, 700); ctx.fillStyle = '#8E3B46'; ctx.fillText('PROMESSA:', cx - w / 2 + 330, top + 300);
    ctx.font = F(46, 800); ctx.fillStyle = '#C0392B';
    const ws = txt.split(' '); let line = '', ly = top + 400; const lines = [];
    for (const wd of ws) { const tt = line ? line + ' ' + wd : wd; if (ctx.measureText(tt).width > w - 100) { lines.push(line); line = wd; } else line = tt; } lines.push(line);
    ctx.textAlign = 'center'; lines.forEach((l, j) => ctx.fillText(l, cx, ly + j * 58));
    ctx.restore();
    fx?.(t - at);
  }
  function aviao(d) { // avião cruzando a tela
    const k = clamp01(d / 1.3), x = lerp(-260, W + 260, k), y = 1120 - k * 160, s = 9;
    const px = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a * s, y + b * s, w * s, h * s); };
    px(-12, -1, 24, 3, '#FFFFFF'); px(10, -1, 4, 2, '#8ECAE6'); px(-3, -7, 6, 6, '#E0E0E0'); px(-3, 2, 6, 6, '#E0E0E0'); px(-13, -5, 3, 5, '#E63946'); px(-12, 1, 24, 1, '#C9C9D1');
    for (let j = 0; j < 4; j++) px(-6 + j * 4, -1, 1, 1, '#2E86C1');
  }
  function grana(d) { // moedas caindo
    for (let j = 0; j < 18; j++) { const x = (j * 137) % W, y = ((d * 900 + j * 211) % 1500) + 200; ctx.fillStyle = '#000'; ctx.fillRect(x - 3, y - 3, 46, 46); ctx.fillStyle = '#FFD166'; ctx.fillRect(x, y, 40, 40);
      ctx.fillStyle = '#C9A13A'; ctx.font = PX(24); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', x + 20, y + 22); }
  }
  function cadeado(t) {
    const k = prog(t, T.cadeado - 0.05, T.cadeado + 0.25); if (k <= 0) return;
    const cx = W / 2, cy = 820, s = 16, dy = lerp(-3, 0, easeOut(prog(t, T.cadeado + 0.05, T.cadeado + 0.25)));
    ctx.save(); ctx.globalAlpha = clamp01(k * 3);
    ctx.fillStyle = '#000'; ctx.fillRect(cx - 7.5 * s, cy - 0.5 * s, 15 * s, 12 * s);
    ctx.fillStyle = '#9AA3AD'; ctx.fillRect(cx - 5 * s, cy - (7 - dy) * s, 2 * s, 7 * s); ctx.fillRect(cx + 3 * s, cy - (7 - dy) * s, 2 * s, (7 - dy) * s); ctx.fillRect(cx - 5 * s, cy - (8 - dy) * s, 10 * s, 2 * s);
    ctx.fillStyle = '#FFD166'; ctx.fillRect(cx - 7 * s, cy, 14 * s, 11 * s); ctx.fillStyle = '#0B1730'; ctx.fillRect(cx - 1 * s, cy + 3 * s, 2 * s, 4 * s);
    ctx.restore();
    pill('SÓ MORADOR VOTA', W / 2, 1080, prog(t, T.cadeado, T.cadeado + 0.3), '#E63946', '#FFFFFF', 48);
  }

  function overlay(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
    const i = shotOf(t);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,15,35,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (i === 0) { if (t >= T.verdade) labels(Math.round(lerp(4, 60, prog(t, T.verdade, seg[0][1])))); counter(t); }
    if (i === 1) {
      const st = gente.cur.get(destaque);
      const ex = st && !st.hidden && t >= T.arroba ? [{ ...(() => { const [sx, sy] = toScreen(st.x, st.y - 9); return { sx, sy }; })(), txt: '@' + destaque.u, you: true, big: true, k: prog(t, T.arroba, T.arroba + 0.3) }] : [];
      labels(ex.length ? 4 : 0, m => m !== destaque, ex); commentCard(t);
    }
    if (i === 2) { jailCard(t); if (t >= T.preso) pill('PRESO NA HORA 🚔', W / 2, 960, prog(t, T.preso, T.preso + 0.25), '#E63946', '#FFFFFF', 44); }
    if (i === 3) {
      const ck = clipOf(t);
      if (ck < 0) { labels(8); pill('NÃO É SÓ PRA OLHAR', W / 2, 420, prog(t, seg[3][0], seg[3][0] + 0.25), '#0B2545', '#FFD166', 46); }
      else if (ck < 9) { const p = playerAt(ck, t), [sx, sy] = toScreen(p.x, p.y - 9); labels(0, () => false, [{ sx, sy, txt: 'VOCÊ', you: true, big: true }]); joystick(t, ck); pill('VOCÊ JOGA 🎮', W / 2, 400, 1, '#FFD166', '#0B1730', 52); }
      else pill(t >= T.bau ? 'ACHA O TESOURO? 💰' : 'TESOURO ESCONDIDO', W / 2, 420, prog(t, T.tesouro, T.tesouro + 0.25), '#FFD166', '#0B1730', 46);
    }
    if (i === 4) { pollCard(t); if (t >= T.construiu) { labels(6, m => /saude|medic|enferm|dent/.test(norm(m.pt || '') + m.p)); stamp(t, 'CONSTRUÍDO ✓', T.construiu); } }
    if (i === 5) { if (t < T.vago) pill('MAS…', W / 2, 420, prog(t, seg[5][0], seg[5][0] + 0.2), '#0B2545', '#FFFFFF', 46); vagoCard(t); if (t >= T.vago) pill('SEM PREFEITO', W / 2, 1060, prog(t, T.vago + 0.1, T.vago + 0.4), '#E63946', '#FFFFFF', 50); }
    if (i === 6) {
      if (t < T.aero) { labels(5, m => candU.has(m.u)); candRow(t); pill('5 CANDIDATOS', W / 2, 700, prog(t, B.cinco + 0.2, B.cinco + 0.5), '#FFD166', '#0B1730', 46); }
      promessa(t, godz, T.aero, T.shop - 0.06, godz?.promessa || 'Aeroporto internacional', aviao);
      promessa(t, dav, T.shop, B.end, dav?.promessa || 'Shopping pra quem votar', grana);
    }
    if (i === 7) {
      pill('EP. 04: ELEIÇÃO', W / 2, 400, prog(t, seg[7][0] + 0.05, seg[7][0] + 0.3), '#FFD166', '#0B1730', 52);
      cadeado(t);
      if (t >= T.cadeado + 0.5) pill('URNA FECHA SEXTA 22H', W / 2, 520, prog(t, T.cadeado + 0.5, T.cadeado + 0.8), '#0B2545', '#FFFFFF', 36);
    }
    if (i === 8 && t < T.fora + 0.25) {
      const lx = (vazio.x + 0.5) * TS, ly = vazio.y * TS + (t >= T.fora ? 26 : 12) - 9;
      const k = easeOut(prog(t, B.cta, B.cta + 1.2)), [sx, sy] = toScreen(lerp(vazio.x * TS - 40, vazio.x * TS + 4, k), ly);
      labels(6, () => true, [{ sx, sy, txt: t >= T.fora ? 'DE FORA?' : 'VOCÊ?', you: true, big: true }]);
      pill('COMENTE: NOME + PROFISSÃO', W / 2, 400, prog(t, B.cta + 0.1, B.cta + 0.4), '#FF8C42', '#0B1730', 42);
      if (t >= T.mora) pill('EM POUCOS MINUTOS VOCÊ MORA AQUI', W / 2, 520, prog(t, T.mora, T.mora + 0.3), '#0B2545', '#FFD166', 32);
    }
    captions(t);
  }

  function frame(t) {
    const c = camera(t);
    GP.setStatic(hd.canvas);
    GP.hour(10.5);
    gente.update(HORA + t, false, t);
    patchStates(t, c.i);
    live.scene.vanishAt = null;
    GP.cameraRaw(c.x, c.y, c.z);
    GP.render(t);
    overlay(t);
  }
  window.EP = { frame, seg, B, T, end: B.end, fps: FPS };

  if (params.has('render')) {
    const n = Math.ceil(B.end * FPS);
    for (let f = 0; f < n; f++) {
      frame(f / FPS);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      await fetch(`/__save/frames/ep03/${String(f).padStart(5, '0')}.png`, { method: 'POST', body: blob });
      document.title = `render ${f + 1}/${n}`;
    }
    await fetch('/__save/frames/ep03/done.txt', { method: 'POST', body: String(n) });
    document.title = 'render ok'; return;
  }
  if (params.has('t')) { frame(Number(params.get('t'))); return; }
  let t0 = performance.now();
  const loop = now => { let t = (now - t0) / 1000; if (t > B.end) { t0 = now; t = 0; } frame(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
