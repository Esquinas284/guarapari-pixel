// Ep. 02 — "Em três horas, mais de cem pessoas se mudaram." Usa os moradores REAIS (data/ep02.json).
// Abrir: /?video=manual&dados=ep02&ep=ep02  (&t=5 congela; &render exporta quadros)
import { TS, LANDMARKS, BAIRRO, PROF, SETORES } from '../js/config.js';
import { drawAvatar, drawHouse, assignHomes, paintStatic, popSign } from '../js/paint.js';
import { buildWorld } from '../js/world.js';
import { hashStr, rng, pick, pixelText } from '../js/util.js';
import { LINES, KEYWORDS, FPS, estimateSegments, beats } from './ep02.timeline.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const easeOut = k => 1 - (1 - k) ** 3;
const back = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const prog = (t, a, b) => clamp01((t - a) / (b - a));
const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
const SKIN = ['#F5D0B5', '#E8B48F', '#C98E66', '#A56B45', '#7A4A2E'];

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
  chunks.forEach((c, i) => { c.end = chunks[i + 1] && chunks[i + 1].line === c.line ? chunks[i + 1].t : seg[c.line][1] + 0.12; });
  return { chunks, words: out };
}

// bonequinho pequeno no mundo (5x8 px), com roupa pela profissão
function mini(P, x, y, o, t, walk = false) {
  const step = walk && Math.sin(t * 14 + (o.ph || 0)) > 0 ? 1 : 0;
  P(x, y + 7, 5, 1, 'rgba(0,0,0,.25)');
  P(x + 1, y + 5, 1, 2 - step, o.pants || '#2C3E50'); P(x + 3, y + 5, 1, 1 + step, o.pants || '#2C3E50');
  P(x, y + 2, 5, 3, o.shirt); P(x + 1, y, 3, 2, o.skin || '#C98E66');
  if (o.hat) P(x, y - 1, 5, 1, o.hat); else P(x + 1, y - 1, 3, 1, o.hair || '#1B1B1B');
  if (o.cape) { P(x - 1, y + 2, 1, 4, o.cape); P(x + 5, y + 2, 1, 4, o.cape); }
  if (o.mask) P(x + 1, y + 1, 3, 1, o.mask);
}
function outfitOf(m) {
  const r = rng(hashStr(m.u)), prof = PROF[m.p] || PROF['faz-tudo'], pt = (m.pt || '').toLowerCase();
  const o = { skin: pick(r, SKIN), shirt: SETORES[prof.setor].cor, pants: pick(r, ['#2C3E50', '#34495E', '#5D4037', '#1A5276']), hair: pick(r, ['#1B1B1B', '#3B2A1E', '#6B4423', '#E8C35A']), ph: r() * 6 };
  if (prof.setor === 'ordem' || /pol[ií]c|coronel|delegad|militar/.test(pt)) { o.shirt = '#2C5FA8'; o.hat = '#1B2A4A'; }
  if (m.p === 'salva-vidas') { o.shirt = '#FF3C38'; o.hat = '#FFD166'; }
  if (m.p === 'pedreiro') { o.shirt = '#E8A33D'; o.hat = '#FFD166'; }
  if (m.p === 'medico') o.shirt = '#F2F2F2';
  if (/batman/.test(pt)) Object.assign(o, { shirt: '#2B2B3A', hat: '#1B1B1B', cape: '#1B1B1B', pants: '#1B1B1B', skin: '#C98E66' });
  if (/tartaruga/.test(pt)) Object.assign(o, { skin: '#4C9A2A', shirt: '#8A5A35', mask: '#FF8C42', hat: null, hair: '#4C9A2A' });
  return o;
}
// avatar grande com fantasia (Batman / tartaruga ninja) por cima do avatar padrão
function bigAvatar(ctx, x, y, s, m) {
  drawAvatar(ctx, x, y, s, m);
  const pt = (m.pt || '').toLowerCase();
  const px = (cx, cy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + cx * s, y + cy * s, w * s, h * s); };
  if (/batman/.test(pt)) {
    px(4, 1, 8, 6, '#1B1B1B'); px(4, 0, 2, 1, '#1B1B1B'); px(10, 0, 2, 1, '#1B1B1B');
    px(6, 5, 1, 1, '#FFFFFF'); px(9, 5, 1, 1, '#FFFFFF'); px(6, 7, 4, 2, '#C98E66'); px(7, 8, 2, 1, '#8E3B46');
    px(4, 10, 8, 7, '#2B2B3A'); px(3, 10, 1, 9, '#1B1B1B'); px(12, 10, 1, 9, '#1B1B1B'); px(2, 12, 1, 8, '#1B1B1B'); px(13, 12, 1, 8, '#1B1B1B');
    px(6, 12, 4, 1, '#FFD166'); px(7, 11, 2, 1, '#FFD166'); px(4, 16, 8, 1, '#FFD166');
  }
  if (/tartaruga/.test(pt)) {
    px(5, 3, 6, 7, '#4C9A2A'); px(5, 2, 6, 1, '#4C9A2A'); px(4, 5, 8, 2, '#FF8C42'); px(3, 6, 2, 1, '#FF8C42'); px(2, 7, 2, 1, '#FF8C42');
    px(6, 5, 1, 1, '#FFFFFF'); px(9, 5, 1, 1, '#FFFFFF'); px(7, 8, 2, 1, '#2F6B1F');
    px(4, 10, 8, 7, '#8A5A35'); px(5, 11, 6, 5, '#C9A15A'); px(3, 11, 1, 5, '#4C9A2A'); px(12, 11, 1, 5, '#4C9A2A');
    px(3, 16, 1, 1, '#4C9A2A'); px(12, 16, 1, 1, '#4C9A2A'); px(5, 17, 2, 5, '#4C9A2A'); px(9, 17, 2, 5, '#4C9A2A');
  }
}

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  let seg = estimateSegments(), silences = [];
  try { const r = await fetch('video/ep02.segments.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); seg = j.seg; silences = j.silences || []; } } catch {}
  const B = beats(seg);
  const { chunks, words } = buildWords(seg, silences);
  const wordT = (line, w) => words.find(x => x.line === line && x.w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '').startsWith(w))?.t;
  const census = ['policial', 'medica', 'pedreiro', 'batman', 'tartaruga'].map((w, i) => wordT(3, w) ?? B.census[i]);
  const { world, live, ctx, canvas, city, staticCanvas } = GP.state();
  try { await Promise.all([document.fonts.load('800 66px Montserrat'), document.fonts.load('700 18px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}
  const W = canvas.width, H = canvas.height;

  // cidade vazia (para o "antes") e cidade cheia (a camada normal)
  const fullStatic = staticCanvas;
  const w0 = buildWorld(); const st0 = assignHomes(w0, [], ['praia-do-morro']);
  const empty = paintStatic(w0, st0, 0, [], { fences: false });

  const ativos = city.moradores.filter(m => m.s === 'ativo' && m.home);
  const presos = city.moradores.filter(m => m.s === 'ilha_rasa');
  const fundadores = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador);
  ativos.forEach(m => (m.look = outfitOf(m)));
  // ordem em que as casas brotam = ordem de chegada
  const lotsOcc = world.lots.filter(l => l.moradores?.length).sort((a, b) => Math.min(...a.moradores.map(m => m.o)) - Math.min(...b.moradores.map(m => m.o)));
  lotsOcc.forEach((l, i) => (l.popT = lerp(B.popStart, B.popEnd, i / Math.max(1, lotsOcc.length - 1))));
  const pm = BAIRRO['praia-do-morro'];
  const godz = ativos.find(m => m.u === 'godzilla_evolved_ofc') || ativos.find(m => /prefeito/i.test(m.pt || ''));
  const PROPOSTAS = ['Saúde de qualidade pro interior', 'Ruas organizadas', 'Novos ônibus', 'NOVO AEROPORTO INTERNACIONAL', 'Escolas com computadores novos', 'Reforma nos postos de salva-vidas'];
  const pick1 = (f) => ativos.find(f);
  const cards = [
    { m: pick1(m => m.p === 'policial'), titulo: 'POLICIAL', n: ativos.filter(m => m.look.hat === '#1B2A4A').length },
    { m: pick1(m => m.p === 'medico' && /médica|medica/i.test(m.pt || '')) || pick1(m => m.p === 'medico'), titulo: 'MÉDICA', n: ativos.filter(m => m.p === 'medico').length },
    { m: pick1(m => m.p === 'pedreiro'), titulo: 'PEDREIRO', n: ativos.filter(m => m.p === 'pedreiro').length },
    { m: pick1(m => /batman/i.test(m.pt || '')), titulo: 'BATMAN', n: 1 },
    { m: pick1(m => /tartaruga/i.test(m.pt || '')), titulo: 'TARTARUGA NINJA', n: 1 },
  ];

  const shotStart = i => (i === 0 ? 0 : seg[i][0] - 0.06);
  const shotOf = t => { let i = 0; while (i < 7 && t >= shotStart(i + 1)) i++; return i; };
  const crowdC = { x: pm.lx + 4, y: pm.ly - 4 };

  function camera(t) {
    const i = shotOf(t), a = shotStart(i), b = i < 7 ? shotStart(i + 1) : B.end, k = prog(t, a, b);
    let c;
    switch (i) {
      case 0: c = { x: pm.lx + 2, y: pm.ly, z: Math.exp(lerp(Math.log(5.2), Math.log(3.6), ease(k))) }; break;
      case 1: c = { x: lerp(crowdC.x - 1, crowdC.x + 1, ease(k)), y: lerp(crowdC.y - 2, crowdC.y + 2, ease(k)), z: 8.5 }; break;
      case 2: c = { x: crowdC.x, y: crowdC.y, z: 6 }; break;
      case 3: c = { x: crowdC.x + 1, y: lerp(crowdC.y + 4, crowdC.y + 8, k), z: 6.5 }; break;
      case 4: c = { x: crowdC.x - 2, y: lerp(crowdC.y - 3, crowdC.y - 5, k), z: 7 }; break;
      case 5: c = { x: L.fundadores.x + 5.5, y: L.fundadores.y + 6.5, z: lerp(9, 10.2, ease(k)) }; break;
      case 6: c = { x: 46, y: lerp(102.5, 101.5, ease(k)), z: lerp(8, 8.8, ease(k)) }; break;
      default: c = { x: crowdC.x, y: lerp(crowdC.y + 1, crowdC.y, ease(k)), z: lerp(7, 7.6, ease(k)) };
    }
    const since = t - a;
    if (i > 0 && i !== 2 && since < 0.13) c.z *= 1 + 0.07 * (1 - since / 0.13);
    return { ...c, i, k };
  }

  // posição de cada morador: anda pra lá e pra cá na rua em frente de casa
  const posOf = (m, t) => { const l = m.home; const k = (m.home.moradores.indexOf(m)); const sw = Math.sin(t * 0.8 + m.look.ph) * 5;
    return [l.x * TS + 5 + sw + k * 2, l.y * TS + 16 + (k % 2) * 2]; };
  let labelPts = [];

  function world2(c, t, P) {
    const i = shotOf(t);
    labelPts = [];
    if (i === 0) { // casas brotando + bonequinhos chegando
      for (const l of lotsOcc) {
        if (t < l.popT) continue;
        const k = prog(t, l.popT, l.popT + 0.22), x = l.x * TS, y = l.y * TS;
        P(x, y, 16, 16, '#5AA832');
        drawHouse(c, x, y - Math.round((1 - back(k)) * 7), l.moradores.length, hashStr('lot' + l.id), []);
        if (k < 1) for (let j = 0; j < 6; j++) { const a = j * 1.05, r = 5 + k * 9; P(x + 8 + Math.cos(a) * r, y + 9 + Math.sin(a) * r, 2, 2, `rgba(255,255,255,${(1 - k).toFixed(2)})`); }
        for (const m of l.moradores) if (m.look) { const [mx, my] = posOf(m, t); if (k >= 1) mini(P, mx, my, m.look, t, true); }
      }
      return;
    }
    if (i === 5) { // a placa enche, nome por nome
      popSign(c, empty.info, city.populacao); // a placa da entrada mostra a população real
      const slots = empty.info.fundadoresSlots;
      fundadores.forEach((m, j) => { if (t >= B.placaFill + j * 0.07 && slots[j]) pixelText(c, m.n.slice(0, 9), slots[j][0], slots[j][1], j === 0 ? '#FFD166' : '#FFFFFF'); });
      return;
    }
    // demais planos: a cidade cheia, com cada morador andando
    for (const m of ativos) {
      const [mx, my] = posOf(m, t);
      mini(P, mx, my, m.look, t, true);
      labelPts.push({ x: mx + 2, y: my - 2, txt: '@' + m.u, gold: m.fundador });
    }
    if (i === 6 && godz) { // o candidato em cima do caixote, na frente da Câmara
      const gx = 45.5 * TS, gy = 104.2 * TS, hop = Math.abs(Math.sin(t * 6)) > 0.7 ? 1 : 0;
      P(gx - 2, gy + 6, 10, 5, '#8A5A35'); P(gx - 2, gy + 6, 10, 1, '#A0703F');
      mini(P, gx, gy - 2 - hop, godz.look, t);
      P(gx + 6, gy - 12, 1, 12, '#555'); P(gx + 7, gy - 12, 16, 7, '#FFD166'); pixelText(c, 'VOTE', gx + 8, gy - 11, '#8E3B46');
      labelPts.push({ x: gx + 2, y: gy - 4, txt: '@' + godz.u, gold: true });
    }
    if (i === 6 && godz) { // o candidato em cima do caixote, na frente da Câmara
      const gx = 45.5 * TS, gy = 104.2 * TS, hop = Math.abs(Math.sin(t * 6)) > 0.7 ? 1 : 0;
      P(gx - 2, gy + 6, 10, 5, '#8A5A35'); P(gx - 2, gy + 6, 10, 1, '#A0703F');
      mini(P, gx, gy - 2 - hop, godz.look, t);
      P(gx + 6, gy - 12, 1, 12, '#555'); P(gx + 7, gy - 12, 18, 7, '#FFD166'); pixelText(c, 'VOTE', gx + 9, gy - 11, '#8E3B46');
    }
    if (i === 7) { // o "VOCÊ?" chegando
      const k = easeOut(prog(t, B.cta, B.cta + 0.9));
      const vx = lerp((crowdC.x - 9) * TS, (crowdC.x - 1) * TS, k), vy = (crowdC.y + 1.6) * TS;
      mini(P, vx, vy, { shirt: '#C9C9D1', skin: '#9A9AA6', hair: '#6E6A74', pants: '#55525C' }, t, k < 1);
      labelPts.push({ x: vx + 2, y: vy - 2, txt: 'VOCÊ?', gold: true, you: true });
    }
  }
  live.extra = (c, t, P) => world2(c, t, P);

  // ---------- 2D por cima ----------
  const F = (size, w = 800) => `${w} ${size}px Montserrat`;
  const PX = size => `${size}px "Press Start 2P"`;
  const outlined = (text, x, y, font, fill, stroke = '#0B1730', lw = 12) => { ctx.font = font; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y); };
  function pill(text, cx, cy, k, bg = '#0B2545', fg = '#FFFFFF', size = 40) {
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp01(k * 3); ctx.translate(cx, cy); const s = lerp(0.85, 1, back(clamp01(k * 2))); ctx.scale(s, s);
    ctx.font = F(size); const w = ctx.measureText(text).width + 56, h = size + 34;
    ctx.fillStyle = '#000'; ctx.fillRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 3); ctx.restore();
  }
  function labels(maxN = 999) {
    const v = GP.view(), s = v.s, ox = Math.round(v.cam.x * s), oy = Math.round(v.cam.y * s);
    const placed = [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = F(27, 800);
    const items = labelPts.map(p => ({ ...p, sx: p.x * s - ox, sy: p.y * s - oy - 18 })).filter(p => p.sx > 40 && p.sx < W - 40 && p.sy > 260 && p.sy < 1500)
      .sort((a, b) => (b.you ? 1 : 0) - (a.you ? 1 : 0) || (b.gold ? 1 : 0) - (a.gold ? 1 : 0));
    let n = 0;
    for (const p of items) {
      if (n >= maxN) break;
      const w = ctx.measureText(p.txt).width + 20, h = 38, r = { x: p.sx - w / 2, y: p.sy - h, w, h };
      if (placed.some(q => r.x < q.x + q.w + 4 && r.x + r.w + 4 > q.x && r.y < q.y + q.h + 2 && r.y + r.h + 2 > q.y)) continue;
      placed.push(r); n++;
      ctx.fillStyle = p.you ? '#FFD166' : p.gold ? 'rgba(255,209,102,.95)' : 'rgba(11,23,48,.86)';
      ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillRect(p.sx - 3, r.y + h, 6, 5);
      ctx.fillStyle = p.you || p.gold ? '#0B1730' : '#FFFFFF'; ctx.fillText(p.txt, p.sx, r.y + h / 2 + 1);
    }
  }
  function wall(t) { // mural "pausa e procura o seu"
    const k = prog(t, B.wall - 0.05, B.wall + 0.25);
    ctx.save(); ctx.globalAlpha = clamp01(k * 1.5);
    ctx.fillStyle = 'rgba(6,14,32,.9)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined('PAUSA E PROCURA', W / 2, 300, PX(40), '#FFFFFF', '#000', 10); outlined('O SEU @', W / 2, 360, PX(40), '#FFD166', '#000', 10);
    const list = ativos.slice().sort((a, b) => a.o - b.o);
    const cols = 4, cw = (W - 60) / cols, top = 420, rows = Math.ceil(list.length / cols), rh = Math.min(70, (1490 - top) / rows);
    list.forEach((m, j) => {
      const cx = 30 + (j % cols) * cw, cy = top + Math.floor(j / cols) * rh;
      const kk = prog(t, B.wall + j * 0.006, B.wall + j * 0.006 + 0.15); if (kk <= 0) return;
      ctx.globalAlpha = clamp01(k * 1.5) * kk;
      ctx.fillStyle = m.fundador ? 'rgba(255,209,102,.16)' : 'rgba(255,255,255,.05)'; ctx.fillRect(cx + 2, cy + 2, cw - 6, rh - 6);
      ctx.save(); ctx.imageSmoothingEnabled = false; bigAvatar(ctx, cx + 6, cy + 6, rh > 60 ? 2.4 : 2, m); ctx.restore();
      ctx.textAlign = 'left'; ctx.font = F(Math.min(19, rh * 0.29), 700); ctx.fillStyle = m.fundador ? '#FFD166' : '#FFFFFF';
      let u = '@' + m.u; while (ctx.measureText(u).width > cw - 56 && u.length > 4) u = u.slice(0, -2) + '…';
      ctx.fillText(u, cx + 50, cy + rh * 0.38);
      ctx.font = F(Math.min(15, rh * 0.23), 600); ctx.fillStyle = '#B8E0D2';
      let p = (m.pt || PROF[m.p]?.nome || '').replace('(a)', ''); while (ctx.measureText(p).width > cw - 56 && p.length > 4) p = p.slice(0, -2) + '…';
      ctx.fillText(p, cx + 50, cy + rh * 0.68);
    });
    ctx.restore();
  }
  function censusCard(t) {
    let idx = -1; census.forEach((ct, j) => { if (t >= ct - 0.05) idx = j; });
    if (idx < 0) return;
    const cd = cards[idx]; if (!cd.m) return;
    const k = prog(t, census[idx] - 0.05, census[idx] + 0.15), cx = W / 2, top = 300;
    ctx.save(); ctx.translate(cx, top + 260); const s = lerp(1.15, 1, easeOut(k)); ctx.scale(s, s); ctx.translate(-cx, -(top + 260));
    ctx.fillStyle = '#000'; ctx.fillRect(cx - 270, top - 6, 540, 532); ctx.fillStyle = '#0B2545'; ctx.fillRect(cx - 264, top, 528, 520);
    ctx.fillStyle = '#13315C'; ctx.fillRect(cx - 264, top, 528, 70);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = PX(idx >= 3 ? 26 : 30); ctx.fillStyle = '#FFD166'; ctx.fillText(cd.titulo, cx, top + 37);
    ctx.fillStyle = '#8ECAE6'; ctx.fillRect(cx - 100, top + 92, 200, 290);
    ctx.save(); ctx.imageSmoothingEnabled = false; bigAvatar(ctx, cx - 88, top + 98, 11, cd.m); ctx.restore();
    ctx.font = F(40); ctx.fillStyle = '#FFFFFF'; ctx.fillText('@' + cd.m.u, cx, top + 425);
    if (cd.n > 1) { ctx.font = F(30, 700); ctx.fillStyle = '#B8E0D2'; ctx.fillText(`+ ${cd.n - 1} na cidade`, cx, top + 478); }
    ctx.restore();
  }
  function captions(t, y = 1260) {
    const c = chunks.find(ch => t >= ch.t && t < ch.end); if (!c) return;
    const k = clamp01((t - c.t) / 0.09);
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F(68);
    const parts = c.words.map(w => w.w), sp = ctx.measureText(' ').width, widths = parts.map(p => ctx.measureText(p).width);
    const total = widths.reduce((s, v) => s + v, 0) + sp * (parts.length - 1);
    ctx.translate(W / 2, y); const sc = lerp(1.1, 1, easeOut(k)) * Math.min(1, (W - 80) / total); ctx.scale(sc, sc);
    let x = -total / 2;
    parts.forEach((p, j) => {
      const key = KEYWORDS.some(kw => p.toLowerCase().replace(/[^\p{L}]/gu, '').startsWith(kw));
      outlined(p, x, 0, F(68), key ? '#FFD166' : t >= c.words[j].t - 0.02 ? '#FFFFFF' : 'rgba(255,255,255,.55)', '#0B1730', 14);
      x += widths[j] + sp;
    });
    ctx.restore();
  }

  function jailCard(t) { // "foram direto pra cadeia": grades descendo sobre os 3
    const a = seg[4][0], k = prog(t, a + 0.1, a + 0.35), bars = easeOut(prog(t, B.jail - 0.12, B.jail + 0.1));
    if (k <= 0 || !presos.length) return;
    const cx = W / 2, top = 330, w = 640, h = 520;
    ctx.save(); ctx.translate(cx, top + h / 2); const s = lerp(0.85, 1, back(k)); ctx.scale(s, s); ctx.translate(-cx, -(top + h / 2));
    ctx.fillStyle = '#000'; ctx.fillRect(cx - w / 2 - 6, top - 6, w + 12, h + 12); ctx.fillStyle = '#2B2B3A'; ctx.fillRect(cx - w / 2, top, w, h);
    ctx.fillStyle = '#8E3B46'; ctx.fillRect(cx - w / 2, top, w, 76);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = PX(40); ctx.fillStyle = '#FFD166'; ctx.fillText('CADEIA', cx, top + 40);
    const ps = presos.slice(0, 3), gap = w / (ps.length + 1);
    ps.forEach((m, j) => {
      const x = cx - w / 2 + gap * (j + 1);
      ctx.save(); ctx.imageSmoothingEnabled = false; drawAvatar(ctx, x - 64, top + 110, 8, m); ctx.restore();
      ctx.font = F(34); ctx.fillStyle = '#FFFFFF'; ctx.fillText(m.n, x, top + 345);
    });
    // grades
    const by = top + 80 - (1 - bars) * (h - 80);
    ctx.fillStyle = '#9AA0A8';
    for (let x = cx - w / 2 + 24; x < cx + w / 2; x += 46) ctx.fillRect(x, by, 12, h - 80 - 120);
    ctx.fillRect(cx - w / 2, by + (h - 200) / 2 - 6, w, 12);
    ctx.font = F(30, 800); ctx.fillStyle = '#FFD166'; if (bars >= 1) ctx.fillText('pediram pra ser bandido 🚔', cx, top + h - 50);
    ctx.restore();
  }
  function campaignCard(t) { // plano de governo real, comentado pelo morador
    if (!godz) return;
    const a = seg[6][0], k = prog(t, a + 0.15, a + 0.45);
    if (k <= 0) return;
    const cx = W / 2, top = 300, w = 820, h = 600;
    ctx.save(); ctx.globalAlpha = clamp01(k * 3); ctx.translate(cx, top + h / 2); const s = lerp(0.9, 1, back(k)); ctx.scale(s, s); ctx.translate(-cx, -(top + h / 2));
    ctx.fillStyle = '#000'; ctx.fillRect(cx - w / 2 - 6, top - 6, w + 12, h + 12); ctx.fillStyle = '#F2E2C4'; ctx.fillRect(cx - w / 2, top, w, h);
    ctx.fillStyle = '#0B2545'; ctx.fillRect(cx - w / 2, top, w, 86);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = PX(28); ctx.fillStyle = '#FFD166'; ctx.fillText('PLANO DE GOVERNO', cx, top + 30);
    ctx.font = F(30); ctx.fillStyle = '#FFFFFF'; ctx.fillText('@' + godz.u, cx, top + 66);
    ctx.textAlign = 'left';
    PROPOSTAS.forEach((p, j) => {
      const kk = prog(t, a + 0.35 + j * 0.28, a + 0.5 + j * 0.28); if (kk <= 0) return;
      const y = top + 140 + j * 70, big = /AEROPORTO/.test(p);
      ctx.globalAlpha = clamp01(k * 3) * kk;
      ctx.font = F(big ? 38 : 32, big ? 800 : 700); ctx.fillStyle = big ? '#C0392B' : '#2B2B3A';
      ctx.fillText('✓ ' + p, cx - w / 2 + 50, y);
      if (big && t > B.aero) { ctx.strokeStyle = '#C0392B'; ctx.lineWidth = 6; ctx.strokeRect(cx - w / 2 + 36, y - 32, w - 72, 64); }
    });
    ctx.restore();
  }

  function overlay(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
    const i = shotOf(t);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,15,35,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (i === 0) {
      const k = prog(t, B.popStart, B.popEnd), v = Math.round(lerp(0, city.populacao, easeOut(k)));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      outlined('POPULAÇÃO', W / 2, 330, PX(30), '#8ECAE6', '#0B1730', 10); outlined(String(v), W / 2, 430, PX(104), k >= 1 ? '#FFD166' : '#FFFFFF', '#0B1730', 18);
      pill('3 HORAS DEPOIS DO 1º VÍDEO', W / 2, 560, 1, '#FF8C42', '#0B1730', 34); // entende-se sem som, desde o 1º quadro
    }
    if (i === 1 || i === 3 || i === 7) labels(i === 1 ? 14 : 10);
    if (i === 2) wall(t);
    if (i === 3) censusCard(t);
    if (i === 4) { labels(6); jailCard(t); }
    if (i === 6) campaignCard(t);
    if (i === 5) pill(t > B.placaFill + 1.45 ? 'LOTOU: 20/20 ✓' : 'PLACA DOS FUNDADORES', W / 2, 1420, prog(t, seg[5][0], seg[5][0] + 0.3), t > B.placaFill + 1.45 ? '#FFD166' : '#0B2545', t > B.placaFill + 1.45 ? '#0B1730' : '#FFD166', 44);
    if (i === 7) pill('COMENTE: NOME + PROFISSÃO', W / 2, 380, prog(t, B.cta + 0.3, B.cta + 0.7), '#FF8C42', '#0B1730', 40);
    if (i !== 2) captions(t);
  }

  const allWalkers = live.walkers, allCars = live.cars;
  function frame(t) {
    const c = camera(t);
    // no "antes" a cidade está vazia: banhistas e carros chegam junto com as casas
    const grow = c.i === 0 ? prog(t, B.popStart, B.popEnd) : 1;
    live.walkers = allWalkers.slice(0, Math.floor(allWalkers.length * grow));
    live.cars = allCars.slice(0, Math.floor(allCars.length * grow));
    GP.setStatic(c.i === 0 ? empty.canvas : c.i === 5 ? empty.canvas : fullStatic);
    live.scene.vanishAt = null;
    GP.hour(c.i === 7 ? lerp(16.3, 16.9, c.k) : 10.5);
    GP.cameraRaw(c.x, c.y, c.z);
    GP.render(t);
    overlay(t);
  }
  window.EP = { frame, seg, B, end: B.end, fps: FPS };

  if (params.has('render')) {
    const n = Math.ceil(B.end * FPS);
    for (let f = 0; f < n; f++) {
      frame(f / FPS);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      await fetch(`/__save/frames/ep02/${String(f).padStart(5, '0')}.png`, { method: 'POST', body: blob });
      document.title = `render ${f + 1}/${n}`;
    }
    await fetch('/__save/frames/ep02/done.txt', { method: 'POST', body: String(n) });
    document.title = 'render ok'; return;
  }
  if (params.has('t')) { frame(Number(params.get('t'))); return; }
  let t0 = performance.now();
  const loop = now => { let t = (now - t0) / 1000; if (t > B.end) { t0 = now; t = 0; } frame(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
