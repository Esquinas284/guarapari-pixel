// Ep. 01 — "Eu tirei todo mundo de Guarapari." Direção de cena usando o jogo como cenário.
// Abrir: /?video=manual&vazia&ep=ep01            (pré-visualização em tempo real)
//        /?video=manual&vazia&ep=ep01&render     (exporta os quadros PNG para _render/ep01)
import { TS, LANDMARKS } from '../js/config.js';
import { drawAvatar, drawHouse } from '../js/paint.js';
import { rodoviaX } from '../js/world.js';
import { hashStr, pixelText, pixelTextWidth } from '../js/util.js';
import { LINES, KEYWORDS, FPS, estimateSegments, beats } from './ep01.timeline.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const easeOut = k => 1 - (1 - k) ** 3;
const back = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const prog = (t, a, b) => clamp01((t - a) / (b - a));
const fmtBR = n => Math.round(n).toLocaleString('pt-BR');
const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));

// ---------- legendas: palavra a palavra, distribuídas pelo peso de cada palavra dentro da frase ----------
function buildWords(seg, silences = []) {
  const out = [];
  LINES.forEach((line, i) => {
    const [a, b] = seg[i];
    // trechos em que há fala de fato (descontando as pausas internas da frase)
    const inner = silences.filter(s => s.start > a && s.end < b).sort((x, y) => x.start - y.start);
    const spans = []; let cur = a;
    for (const s of inner) { spans.push([cur, s.start]); cur = s.end; }
    spans.push([cur, b]);
    const speak = spans.reduce((s, [x, y]) => s + (y - x), 0);
    const at = f => { let r = f * speak; for (const [x, y] of spans) { if (r <= y - x) return x + r; r -= y - x; } return b; };
    const ws = line.split(/\s+/);
    const wt = ws.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1);
    const tot = wt.reduce((s, v) => s + v, 0);
    let acc = 0;
    ws.forEach((w, k) => { out.push({ w, t: at(acc / tot), line: i, brk: /[.?!…:,]$/.test(w) }); acc += wt[k]; });
  });
  // agrupa em blocos de até 3 palavras, quebrando na pontuação
  const chunks = []; let cur = null;
  for (const w of out) {
    if (!cur || cur.words.length >= 3 || cur.line !== w.line) { cur = { t: w.t, line: w.line, words: [] }; chunks.push(cur); }
    cur.words.push(w); if (w.brk) cur = null;
  }
  chunks.forEach((c, i) => { c.end = chunks[i + 1] && chunks[i + 1].line === c.line ? chunks[i + 1].t : seg[c.line][1] + 0.12; });
  return chunks;
}

// ---------- personagem pequeno (no mundo) ----------
function mini(P, x, y, o, t, walk = false) {
  const step = walk && Math.sin(t * 14) > 0 ? 1 : 0;
  P(x, y + 7, 5, 1, 'rgba(0,0,0,.25)');
  P(x + 1, y + 5, 1, 2 - step, o.pants || '#2C3E50'); P(x + 3, y + 5, 1, 1 + step, o.pants || '#2C3E50');
  P(x, y + 2, 5, 3, o.shirt);
  P(x + 1, y, 3, 2, o.skin || '#C98E66');
  if (o.hat) P(x, y - 1, 5, 1, o.hat);
  else P(x + 1, y - 1, 3, 1, o.hair || '#1B1B1B');
  if (o.glasses) P(x + 1, y + 1, 3, 1, '#1B1B1B');
}

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  let seg = estimateSegments(), silences = [];
  try { const r = await fetch('video/ep01.segments.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); seg = j.seg; silences = j.silences || []; } } catch {}
  const B = beats(seg);
  const chunks = buildWords(seg, silences);
  const { world, live, ctx, canvas } = GP.state();
  try { await Promise.all([document.fonts.load('800 66px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}

  const W = canvas.width, H = canvas.height;
  const lotA = world.bairroLots['praia-do-morro'][0];
  const lotB = world.bairroLots['praia-do-morro'][1];
  const posto = world.posto;
  const kioskY = 108, kx = world.coast[kioskY] * TS + 1, ky = kioskY * TS;
  const shotStart = i => (i === 0 ? 0 : seg[i][0] - 0.06);
  const shotOf = t => { let i = 0; while (i < 9 && t >= shotStart(i + 1)) i++; return i; };

  // ---------- câmera por plano (x,y em tiles, z = px de tela por px do mundo) ----------
  function camera(t) {
    const i = shotOf(t), a = shotStart(i), b = i < 9 ? shotStart(i + 1) : B.end, k = prog(t, a, b);
    let c;
    switch (i) {
      case 0: c = { x: world.coast[118] - 0.5, y: 118, z: lerp(7, 7.6, ease(k)) }; break;
      case 1: c = { x: kx / TS + 0.6, y: lerp(107.2, 109.2, ease(k)), z: lerp(12, 13, ease(k)) }; break;
      case 2: { const e = ease(k); c = { x: lerp(57, 52, e), y: lerp(154, 118, e), z: Math.exp(lerp(Math.log(4), Math.log(2), e)) }; break; }
      case 3: c = { x: 34, y: lerp(13.2, 12.6, ease(k)), z: lerp(10, 10.6, ease(k)) }; break;
      case 4: c = { x: lotA.x + 1, y: lotA.y + lerp(0.2, 0.9, ease(k)), z: 9 }; break;
      case 5: {
        const pA = { x: lotB.x + 1, y: lotB.y + 0.6 }, pB = { x: posto.x / TS + 0.6, y: posto.y / TS + 1 };
        const w = prog(t, B.split - 0.12, B.split + 0.12); // whip-pan rápido
        c = { x: lerp(pA.x, pB.x, ease(w)), y: lerp(pA.y, pB.y, ease(w)), z: 9 }; break;
      }
      case 6: c = { x: L.fundadores.x + 5.5, y: L.fundadores.y + 7, z: lerp(9, 10.2, ease(k)) }; break;
      case 7: c = { x: 46, y: lerp(103.5, 100.5, ease(k)), z: 8 }; break;
      default: c = { x: world.coast[118] - 0.5, y: 118, z: i === 9 ? lerp(7.6, 8.2, ease(k)) : 7.6 };
    }
    // "punch" de 4 quadros a cada corte (energia sem bagunça)
    const since = t - a;
    if (i > 0 && i !== 9 && since < 0.13) c.z *= 1 + 0.07 * (1 - since / 0.13);
    return { ...c, i, k };
  }

  // ---------- desenhos no mundo ----------
  const grass = (P, x, y, w, h) => { P(x, y, w, h, '#5AA832'); for (let i = 0; i < 6; i++) P(x + (i * 5) % w, y + (i * 7) % h, 1, 1, '#64B53A'); };
  const outfits = [
    { label: 'PESCADOR', shirt: '#1A8FA0', hat: '#E8C98A' },
    { label: 'MÉDICA', shirt: '#F2F2F2', hair: '#3B2A1E' },
    { label: 'SALVA-VIDAS', shirt: '#FF3C38', glasses: true },
    { label: 'PEDREIRO', shirt: '#E8A33D', hat: '#FFD166' },
  ];
  const outfitAt = t => { let k = -1; B.outfits.forEach((ot, i) => { if (t >= ot) k = i; }); return k; };

  function world2(ctx, t, P) {
    const i = shotOf(t);
    // 1) quiosque vazio + gaivota pousando
    if (i === 1) {
      const k = prog(t, B.gull - 0.7, B.gull);
      const gx = lerp(kx + 46, kx + 3, easeOut(k)), gy = lerp(ky - 34, ky, easeOut(k));
      const f = k < 1 && Math.sin(t * 22) > 0 ? 1 : 0;
      if (k < 1) { P(gx - 2, gy - f, 2, 1, '#FFFFFF'); P(gx, gy, 2, 1, '#FFFFFF'); P(gx + 2, gy - f, 2, 1, '#FFFFFF'); }
      else { P(gx, gy - 1, 3, 2, '#FFFFFF'); P(gx + 3, gy - 1, 1, 1, '#FFD166'); P(gx, gy - 2, 1, 1, '#FFFFFF'); }
    }
    // 3) ônibus na Rodovia do Sol + o "VOCÊ?"
    if (i === 3) {
      const stopY = 13.8 * TS, k = easeOut(prog(t, B.bus - 0.5, B.bus + 0.35));
      const by = lerp(-3 * TS, stopY, k), bx = rodoviaX(12) * TS + 1;
      P(bx + 1, by + 15, 6, 1, 'rgba(0,0,0,.3)');
      P(bx, by, 7, 15, '#F2F2F2'); P(bx, by + 2, 7, 3, '#2E86C1'); P(bx, by + 6, 7, 1, '#2E86C1');
      for (let r = 0; r < 3; r++) P(bx + 1, by + 7 + r * 2, 5, 1, '#8ECAE6');
      P(bx + 1, by + 13, 5, 1, '#FFD166');
      const wk = prog(t, B.bus + 0.35, B.arrive);
      if (wk > 0) {
        const vx = lerp(bx + 7, bx + 17, easeOut(wk)), vy = stopY + 7;
        mini(P, vx, vy, { shirt: '#C9C9D1', skin: '#9A9AA6', hair: '#6E6A74', pants: '#55525C' }, t, wk < 1);
        const tw = pixelTextWidth('VOCE?');
        P(vx + 2 - tw / 2 - 2, vy - 10, tw + 4, 7, '#0B2545'); pixelText(ctx, 'VOCE?', vx + 2 - tw / 2, vy - 9, '#FFD166');
      }
    }
    // 4) o seu personagem e a sua casa nascendo
    if (i === 4) {
      const x = lotA.x * TS, y = lotA.y * TS;
      grass(P, x, y, 16, 16);
      const oi = outfitAt(t), o = outfits[Math.max(0, oi)];
      mini(P, x - 7, y + 8, oi < 0 ? { shirt: '#C9C9D1', skin: '#9A9AA6', hair: '#6E6A74' } : o, t);
      if (t >= B.house) {
        const k = prog(t, B.house, B.house + 0.25);
        drawHouse(ctx, x, y - Math.round((1 - back(k)) * 6), 1, hashStr('lot' + lotA.id), []);
        if (k < 1) for (let j = 0; j < 8; j++) { const ang = j * 0.785, r = 6 + k * 10; P(x + 8 + Math.cos(ang) * r, y + 10 + Math.sin(ang) * r, 2, 2, `rgba(255,255,255,${(1 - k).toFixed(2)})`); }
      } else if (t >= B.tapume) {
        const h = Math.round(6 * easeOut(prog(t, B.tapume, B.tapume + 0.15)));
        for (let j = 0; j < 8; j++) P(x + j * 2, y + 15 - h, 1, h, j % 2 ? '#8A5A35' : '#A0703F');
        B.hammers.forEach(ht => { const d = t - ht; if (d >= 0 && d < 0.25) for (let j = 0; j < 4; j++) P(x + 4 + j * 3, y + 9 - d * 20 - j, 1, 1, `rgba(230,210,170,${(1 - d * 4).toFixed(2)})`); });
      }
    }
    // 5a) pedreiro levantando a casa ao lado / 5b) salva-vidas de olho no mar
    if (i === 5) {
      const x = lotB.x * TS, y = lotB.y * TS;
      grass(P, x, y, 16, 16);
      const k = prog(t, seg[5][0], B.split);
      const reveal = Math.round(lerp(3, 18, easeOut(k)));
      ctx.save(); ctx.beginPath(); ctx.rect(x - 2, y + 16 - reveal, 22, reveal + 1); ctx.clip();
      drawHouse(ctx, x, y, 2, hashStr('lot' + lotB.id), []); ctx.restore();
      if (k < 1) { P(x + 1, y + 15 - reveal, 1, reveal, '#8A5A35'); P(x + 14, y + 15 - reveal, 1, reveal, '#8A5A35'); }
      const hit = B.hammers2.some(ht => t - ht >= 0 && t - ht < 0.1);
      mini(P, x - 6, y + 8, { shirt: '#E8A33D', hat: '#FFD166' }, t);
      P(x - 1, y + 9 + (hit ? 1 : -1), 3, 1, '#8F8A96');
      const px = posto.x, py = posto.y;
      const look = prog(t, B.split + 0.15, B.wave - 0.1);
      mini(P, px + 3, py - 4, { shirt: '#FF3C38', glasses: true, skin: '#A56B45' }, t);
      P(px + 4 + Math.round(look * 2), py - 4, 1, 1, '#A56B45');
      const wk = prog(t, B.wave - 0.15, B.wave + 0.7);
      if (wk > 0 && wk < 1) { // onda chegando: espuma em arco, pontilhada
        const wx = lerp(px + 64, px + 24, easeOut(wk)), a = (1 - wk * 0.6).toFixed(2);
        for (let j = -14; j <= 14; j++) { const o = (j / 14) ** 2 * 8; if ((j + Math.floor(t * 20)) % 3) P(wx + o, py + j * 2, 2, 2, `rgba(255,255,255,${a})`); P(wx + o + 3, py + j * 2 + 1, 1, 1, `rgba(184,242,234,${a})`); }
      }
    }
    // 6) brilho na Placa dos Fundadores + cursor piscando na 1ª vaga
    if (i === 6) {
      const x = L.fundadores.x * TS, y = L.fundadores.y * TS;
      const k = prog(t, B.shimmer, B.shimmer + 0.7);
      if (k > 0 && k < 1) { ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 1, 80, 63); ctx.clip();
        const sx = lerp(x - 20, x + 100, k); for (let j = 0; j < 70; j++) P(sx + j * 0.5, y + j, 4, 1, 'rgba(255,255,255,.35)'); ctx.restore(); }
      if (t >= B.cursor && Math.floor(t * 2.5) % 2 === 0) P(x + 7, y + 13, 1, 6, '#FFD166');
    }
    // 8) easter egg: uma janela do Radium pisca (sem narração)
    if (i === 8 || i === 9) {
      const rw = live.info.radiumWindows?.[11];
      const d = t - B.flicker;
      if (rw && d > 0 && d < 0.9 && Math.sin(d * 38) > -0.2) { P(rw[0] - 2, rw[1] - 2, 7, 7, 'rgba(156,246,200,.35)'); P(rw[0], rw[1], 3, 3, '#B8FFD9'); }
    }
  }
  live.extra = (c, t, P) => world2(c, t, P);

  // ---------- textos na tela ----------
  const F = (size, w = 800) => `${w} ${size}px Montserrat`;
  const PX = size => `${size}px "Press Start 2P"`;
  function outlined(text, x, y, font, fill, stroke = '#0B1730', lw = 12) {
    ctx.font = font; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y);
  }
  function pill(text, cx, cy, k, bg = '#0B2545', fg = '#FFFFFF', size = 40) {
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp01(k * 3); ctx.translate(cx, cy); const s = lerp(0.85, 1, back(clamp01(k * 2))); ctx.scale(s, s);
    ctx.font = F(size); const w = ctx.measureText(text).width + 56, h = size + 34;
    ctx.fillStyle = '#000'; ctx.fillRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-w / 2, -h / 2, w, 5);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 3); ctx.restore();
  }
  function counter(label, value, cy, shake = 0, color = '#FFFFFF') {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const dx = shake ? Math.sin(shake * 60) * 10 * (1 - shake) : 0;
    outlined(label, W / 2, cy - 92, PX(30), '#8ECAE6', '#0B1730', 10);
    outlined(value, W / 2 + dx, cy, PX(104), color, '#0B1730', 18);
    ctx.restore();
  }
  function captions(t) {
    const c = chunks.find(ch => t >= ch.t && t < ch.end);
    if (!c) return;
    const k = clamp01((t - c.t) / 0.09);
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F(68);
    const parts = c.words.map(w => w.w); const sp = ctx.measureText(' ').width;
    const widths = parts.map(p => ctx.measureText(p).width); const total = widths.reduce((s, v) => s + v, 0) + sp * (parts.length - 1);
    const s = lerp(1.1, 1, easeOut(k)); ctx.translate(W / 2, 1260); ctx.scale(s, s);
    let x = -total / 2;
    parts.forEach((p, j) => {
      const key = KEYWORDS.some(kw => p.toLowerCase().replace(/[^\p{L}]/gu, '').startsWith(kw));
      const spoken = t >= c.words[j].t - 0.02;
      outlined(p, x, 0, F(68), key ? '#FFD166' : spoken ? '#FFFFFF' : 'rgba(255,255,255,.55)', '#0B1730', 14);
      x += widths[j] + sp;
    });
    ctx.restore();
  }
  function avatarCard(t) {
    const a = seg[4][0], k = prog(t, a - 0.05, a + 0.25), out = prog(t, seg[5][0] - 0.2, seg[5][0]);
    if (k <= 0 || out >= 1) return;
    const oi = outfitAt(t), o = outfits[Math.max(0, oi)];
    ctx.save(); ctx.globalAlpha = 1 - out; const cx = W / 2, top = 270;
    const s = lerp(0.8, 1, back(k)); ctx.translate(cx, top + 230); ctx.scale(s, s); ctx.translate(-cx, -(top + 230));
    ctx.fillStyle = '#000'; ctx.fillRect(cx - 250, top - 6, 500, 472); ctx.fillStyle = '#0B2545'; ctx.fillRect(cx - 244, top, 488, 460);
    ctx.fillStyle = '#13315C'; ctx.fillRect(cx - 244, top, 488, 64);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = PX(24); ctx.fillStyle = '#FFD166'; ctx.fillText('SEU PERSONAGEM', cx, top + 34);
    ctx.fillStyle = '#8ECAE6'; ctx.fillRect(cx - 100, top + 86, 200, 270);
    const prof = ['pescador', 'medico', 'salva-vidas', 'pedreiro'][Math.max(0, oi)];
    if (oi >= 0) {
      const pk = prog(t, B.outfits[oi], B.outfits[oi] + 0.12); const sc = lerp(1.15, 1, easeOut(pk));
      ctx.save(); ctx.translate(cx, top + 221); ctx.scale(sc, sc); ctx.translate(-cx, -(top + 221));
      drawAvatar(ctx, cx - 88, top + 89, 11, { u: 'voce-exemplo-' + (oi === 1 ? 'a' : 'b'), n: 'Você', p: prof, b: 'praia-do-morro' }); ctx.restore();
    } else { ctx.fillStyle = '#55525C'; ctx.fillRect(cx - 40, top + 120, 80, 80); ctx.fillRect(cx - 60, top + 210, 120, 120); ctx.font = PX(56); ctx.fillStyle = '#FFD166'; ctx.fillText('?', cx, top + 165); }
    ctx.font = F(44); ctx.fillStyle = '#FFFFFF'; ctx.fillText(oi >= 0 ? o.label : 'NOME + PROFISSÃO', cx, top + 405);
    ctx.restore();
  }

  function overlay(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
    const i = shotOf(t);
    // vinheta suave para destacar o centro
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,15,35,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    if (i === 0) {
      const k = prog(t, B.vanishAt, B.vanishAt + 0.8);
      const v = k <= 0 ? 124656 : lerp(124656, 0, easeOut(k));
      const shake = t > B.vanishAt + 0.8 && t < B.vanishAt + 1.1 ? prog(t, B.vanishAt + 0.8, B.vanishAt + 1.1) : 0;
      counter('GUARAPARI', fmtBR(v), 420, shake, k >= 1 ? '#FF5A4E' : '#FFFFFF');
    }
    if (i === 1) pill('PRAIA DO MORRO', W / 2, 380, prog(t, seg[1][0] + 0.05, seg[1][0] + 0.5), '#0B2545', '#FFFFFF', 42);
    if (i === 2) {
      const k = prog(t, B.logo, B.logo + 0.35), out = prog(t, B.logo + 1.9, B.logo + 2.3);
      if (k > 0 && out < 1) {
        ctx.save(); ctx.translate(W / 2, 470 - easeOut(out) * 160); const s = lerp(1.7, 1, back(k)) * lerp(1, 0.8, out); ctx.scale(s, s); ctx.rotate(lerp(-0.12, -0.035, k));
        ctx.globalAlpha = clamp01(k * 4) * (1 - out); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        outlined('GUARAPARI', 0, -62, PX(92), '#FFFFFF', '#0B1730', 22); outlined('PIXEL', 0, 62, PX(92), '#FFD166', '#0B1730', 22);
        ctx.restore();
      }
    }
    if (i === 3) {
      pill('SEGUIU = MORADOR', W / 2, 400, prog(t, seg[3][0] + 0.05, seg[3][0] + 0.4), '#FFD166', '#0B1730', 52);
      const k = prog(t, B.arrive, B.arrive + 0.3);
      if (k > 0) { ctx.save(); ctx.textAlign = 'center'; ctx.globalAlpha = clamp01(k * 3);
        outlined('MORADORES: 0 → 1', W / 2, 520, F(46), '#FFFFFF', '#0B1730', 10); outlined('(exemplo)', W / 2, 574, F(30, 600), '#B8E0D2', '#0B1730', 8); ctx.restore(); }
    }
    if (i === 4) { avatarCard(t); if (t > B.house) pill('+ CASA  + TRABALHO', W / 2, 860, prog(t, B.house, B.house + 0.3), '#FF8C42', '#0B1730', 44); }
    if (i === 5) pill(t < B.split ? 'PEDREIRO' : 'SALVA-VIDAS', W / 2, 380, t < B.split ? prog(t, seg[5][0], seg[5][0] + 0.3) : prog(t, B.split + 0.05, B.split + 0.35), '#0B2545', '#FFD166', 44);
    if (i === 6) pill('20 VAGAS', W / 2, 1420, prog(t, B.shimmer, B.shimmer + 0.35), '#FFD166', '#0B1730', 46);
    if (i === 7) {
      ['CÂMARA', 'ELEIÇÃO', 'PREFEITO'].forEach((w, j) => {
        const k = prog(t, B.words[j], B.words[j] + 0.25); if (k <= 0) return;
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.translate(W / 2, 330 + j * 120); const s = lerp(1.4, 1, back(k)); ctx.scale(s, s);
        ctx.globalAlpha = clamp01(k * 4); outlined(w, 0, 0, PX(60), j === 2 ? '#FFD166' : '#FFFFFF', '#0B1730', 16); ctx.restore();
      });
      const k = prog(t, B.mentirinha, B.mentirinha + 0.3);
      if (k > 0) { ctx.save(); ctx.globalAlpha = clamp01(k * 3); ctx.textAlign = 'center'; outlined('(tudo de mentirinha)', W / 2, 700, F(38, 700), '#B8E0D2', '#0B1730', 10); ctx.restore(); }
    }
    if (i >= 8) {
      const pulse = i === 9 ? 1 + Math.max(0, Math.sin((t - seg[9][0]) * 7)) * 0.04 : 1;
      ctx.save(); ctx.translate(W / 2, 420); ctx.scale(pulse, pulse); ctx.translate(-W / 2, -420);
      counter('POPULAÇÃO', '0', 420, 0, '#FFFFFF'); ctx.restore();
      if (i === 9) pill('COMENTE: NOME + PROFISSÃO', W / 2, 600, prog(t, seg[9][0] + 0.1, seg[9][0] + 0.5), '#FF8C42', '#0B1730', 38);
    }
    captions(t);
  }

  // ---------- um quadro ----------
  function frame(t) {
    const c = camera(t);
    live.scene.vanishAt = B.vanishAt; live.scene.vanishDur = B.vanishDur;
    GP.hour(c.i >= 8 ? lerp(16.4, 17.0, prog(t, seg[8][0], B.end)) : 10.5);
    GP.cameraRaw(c.x, c.y, c.z);
    GP.render(t);
    overlay(t);
  }
  window.EP = { frame, seg, B, chunks, end: B.end, fps: FPS };

  if (params.has('render')) {
    const n = Math.ceil(B.end * FPS);
    for (let f = 0; f < n; f++) {
      frame(f / FPS);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      await fetch(`/__save/frames/ep01/${String(f).padStart(5, '0')}.png`, { method: 'POST', body: blob });
      document.title = `render ${f + 1}/${n}`;
    }
    await fetch('/__save/frames/ep01/done.txt', { method: 'POST', body: String(n) });
    document.title = 'render ok';
    return;
  }
  // pré-visualização em tempo real (com áudio de referência opcional: &audio=video/ep01-preview.m4a)
  if (params.has('t')) { frame(Number(params.get('t'))); return; } // congela num instante (inspeção)
  const au = params.get('audio') ? new Audio(params.get('audio')) : null;
  let t0 = performance.now();
  if (au) { au.play().catch(() => {}); }
  const loop = now => {
    let t = au ? au.currentTime : (now - t0) / 1000;
    if (t > B.end) { t0 = now; t = 0; if (au) { au.currentTime = 0; au.play().catch(() => {}); } }
    frame(t); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
