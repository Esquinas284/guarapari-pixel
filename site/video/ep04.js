// Ep. 04 "Chamada geral" (quinta 03/12, 17h40). Corte rápido: nada fica parado mais de ~1 s.
// Abrir: /?video=manual&ep=ep04  (&t=5 congela; &render exporta quadros)
// Área segura do texto: y 260–1480, x 70–930. Pós-produção: bloom, vinheta, grão, punch nos impactos e "whip" nos cortes.
import { LANDMARKS, TS } from '../js/config.js';
import { paintStatic } from '../js/paint.js';
import { Gente } from '../js/gente.js';
import { desenharBonecoHD, lookPadrao, visualDoMorador, retrato } from '../js/boneco.js';
import { PATENTES, insignia, carroLado, luzes, ceuRua, asfalto, QG_PORTA } from '../js/policia.js';
import { drMare } from '../js/gotham.js';
import { FPS, estimateSegments, beats } from './ep04.timeline.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const prog = (t, a, b) => clamp01((t - a) / (b - a));
const back = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const easeIO = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const easeO = k => 1 - (1 - k) ** 3;
const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
// números do ranking na hora da montagem (conferir antes de renderizar a versão final)
const RANK = { um: { u: 'jdue_01ofc', nivel: 18, xp: 9232 }, dois: { u: 'godzilla_evolved_ofc', nivel: 16, xp: 7754 } };
const PEDIDO = { u: 'arthur7_09_', n: 'Heitor', c1: 'Heitor general do exército', c2: 'Dia 2 pedindo pra ser general so exercito de guarapari pixel' };

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  let seg = estimateSegments();
  try { const r = await fetch('video/ep04.segments.json', { cache: 'no-store' }); if (r.ok) seg = (await r.json()).seg; } catch {}
  const B = beats(seg);
  const { world, live, ctx, canvas, city, info, stats } = GP.state();
  try { await Promise.all([document.fonts.load('900 66px Montserrat'), document.fonts.load('800 40px Montserrat'), document.fonts.load('700 40px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}
  const W = canvas.width, H = canvas.height;
  const fund = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador).map(m => m.n);
  const hd = paintStatic(world, stats, city.populacao, fund, { fences: true, hd: 2 });
  const gente = new Gente(world, city, hd.info || info);
  live.extra = (c, t, P, v) => gente.draw(c, t, P, v);
  const look = m => m.look || visualDoMorador(m);
  const mor = u => city.moradores.find(m => m.u === u);
  const POL = city.moradores.filter(m => m.s === 'ativo' && m.p === 'policial').sort((a, b) => a.o - b.o);
  const PRESOS = city.moradores.filter(m => m.s === 'ilha_rasa');
  const EL = city.eleicao || { total: 0, candidatos: [] };
  const CANDS = [...(EL.candidatos || [])].sort((a, b) => b.votos - a.votos).slice(0, 2);
  const pct = v => EL.total ? Math.round(v / EL.total * 100) : 0;

  // ---------- texto ----------
  const F = (size, w = 900) => `${w} ${size}px Montserrat`;
  const PX = size => `${size}px "Press Start 2P"`;
  function outlined(text, x, y, font, fill, stroke = '#05070F', lw = 16, al = 'center') {
    ctx.font = font; ctx.lineJoin = 'round'; ctx.textAlign = al; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(text, x + 6, y + 9);
    ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y);
  }
  function fit(text, max, size, w = 900) { let s = size; ctx.font = F(s, w); while (ctx.measureText(text).width > max && s > 14) { s -= 2; ctx.font = F(s, w); } return F(s, w); }
  function titulo(txt, y, t0, t, cor = '#FFFFFF', size = 96) {
    const k = prog(t, t0, t0 + 0.2); if (k <= 0) return; ctx.save(); ctx.translate(W / 2, y); const s = back(k); ctx.scale(s, s);
    outlined(txt, 0, 0, fit(txt, 900, size), cor); ctx.restore();
  }
  function pill(text, cy, t0, t, bg = '#E63946', fg = '#FFFFFF', size = 44) {
    const k = prog(t, t0, t0 + 0.18); if (k <= 0) return; ctx.save(); ctx.translate(W / 2, cy); ctx.scale(back(k), back(k)); ctx.font = F(size, 800);
    const w = Math.min(960, ctx.measureText(text).width + 64), h = size + 38;
    ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(-w / 2 + 6, -h / 2 + 10, w, h, 18); ctx.fill();
    ctx.fillStyle = '#05070F'; rr(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 22); ctx.fill(); ctx.fillStyle = bg; rr(-w / 2, -h / 2, w, h, 18); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(-w / 2 + 6, -h / 2 + 5, w - 12, h * .38, 12); ctx.fill();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 3); ctx.restore();
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function linhas(txt, x, y, font, cor, max, lh, al = 'left', n = 1e9) {
    ctx.font = font; ctx.fillStyle = cor; ctx.textAlign = al; ctx.textBaseline = 'middle'; let l = '', yy = y, usados = 0;
    const ws = txt.split(' '); for (const w of ws) { const tt = l ? l + ' ' + w : w; if (ctx.measureText(tt).width > max && l) { ctx.fillText(l, x, yy); yy += lh; l = w; } else l = tt; }
    if (l) ctx.fillText(l, x, yy); return yy + lh;
  }
  function boneco(x, y, s, o, t, walk = false) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(x, y); ctx.scale(s, s); desenharBonecoHD(ctx, 0, 0, o, t, { walk }); ctx.restore(); }
  function estrela(x, y, r, cor, rot = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = cor; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); ctx.fill(); ctx.restore(); }

  // ---------- luz e fundo ----------
  function cidade(hora, z, tx, ty) {
    GP.setStatic(hd.canvas); GP.hour(hora); gente.update(hora * 3600, false, 3); GP.cameraRaw(tx, ty, z); GP.render(3);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
  }
  function grade(top, bot, a = 1) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  function faixas(a = .75) { // escurece em cima e embaixo pro texto saltar
    let g = ctx.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, `rgba(5,7,15,${a})`); g.addColorStop(1, 'rgba(5,7,15,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 640);
    g = ctx.createLinearGradient(0, H - 700, 0, H); g.addColorStop(0, 'rgba(5,7,15,0)'); g.addColorStop(1, `rgba(5,7,15,${a})`); ctx.fillStyle = g; ctx.fillRect(0, H - 700, W, 700);
  }
  function giroflex(t, forca = .5) { // a tela inteira lavada de vermelho e azul
    const f = Math.floor(t * 6) % 2; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const lados = [[0, '230,57,70', f], [W, '46,134,193', 1 - f]];
    for (const [x, cor, on] of lados) { const g = ctx.createRadialGradient(x, 200, 20, x, 200, 1300); g.addColorStop(0, `rgba(${cor},${on ? forca : forca * .18})`); g.addColorStop(1, `rgba(${cor},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
  function raios(cx, cy, t, cor = '255,214,120', a = .16, n = 14) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy); ctx.rotate(t * .35);
    for (let i = 0; i < n; i++) { ctx.rotate(Math.PI * 2 / n); ctx.fillStyle = `rgba(${cor},${a})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-90, -1500); ctx.lineTo(90, -1500); ctx.fill(); }
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 520); g.addColorStop(0, `rgba(${cor},${a * 2.6})`); g.addColorStop(1, `rgba(${cor},0)`); ctx.fillStyle = g; ctx.fillRect(-600, -600, 1200, 1200);
    ctx.restore();
  }
  function confete(t, t0, n = 70) {
    if (t < t0) return; const d = t - t0;
    for (let i = 0; i < n; i++) { const x = (i * 97 + Math.sin(i * 3.1 + d * 2) * 60) % W, y = -60 + ((i * 53) % 400) + d * (520 + (i % 7) * 60);
      if (y > H) continue; ctx.save(); ctx.translate(x, y); ctx.rotate(d * (3 + i % 5) + i); ctx.fillStyle = ['#FFD166', '#64E9D3', '#E63946', '#FFFFFF', '#27AE60'][i % 5]; ctx.fillRect(-9, -5, 18, 10); ctx.restore(); }
  }
  function brilhos(t, cor = '255,255,255', n = 26, y0 = 0, y1 = H) {
    for (let i = 0; i < n; i++) { const x = (i * 211) % W, y = y0 + ((i * 137 + t * 40 * (1 + i % 3)) % (y1 - y0)), a = .25 + .25 * Math.sin(t * 3 + i);
      ctx.fillStyle = `rgba(${cor},${a})`; ctx.fillRect(x, y, 4, 4); }
  }

  // ---------- pós-produção ----------
  const sm = document.createElement('canvas'); sm.width = W / 6; sm.height = H / 6; const smc = sm.getContext('2d');
  const fx = document.createElement('canvas'); fx.width = W; fx.height = H; const fxc = fx.getContext('2d');
  const vig = document.createElement('canvas'); vig.width = W; vig.height = H; { const c = vig.getContext('2d'); const g = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  const graos = [0, 1, 2].map(k => { const c = document.createElement('canvas'); c.width = W / 3; c.height = H / 3; const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
    let s = 1234 + k * 777; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); return c; });
  const CUTS = [], HITS = [];
  function post(t, f) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
    let whip = 0; for (const c of CUTS) if (t >= c && t < c + 0.12) whip = Math.max(whip, 1 - (t - c) / 0.12);
    let punch = 0; for (const c of HITS) if (t >= c && t < c + 0.22) punch = Math.max(punch, (1 - (t - c) / 0.22) * 0.07);
    if (whip > 0 || punch > 0) {
      fxc.drawImage(canvas, 0, 0);
      if (punch > 0) { const s = 1 + punch; ctx.drawImage(fx, W / 2 - W * s / 2, H / 2 - H * s / 2, W * s, H * s); fxc.drawImage(canvas, 0, 0); }
      if (whip > 0) { ctx.globalAlpha = .3; for (const k of [-3, -1.5, 1.5, 3]) ctx.drawImage(fx, k * whip * 36, 0); ctx.globalAlpha = 1; }
      if (punch > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = punch * 5; ctx.drawImage(fx, 8, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } // aberração no impacto
    }
    smc.filter = 'brightness(.62) contrast(2.4) blur(3px)'; smc.drawImage(canvas, 0, 0, sm.width, sm.height); smc.filter = 'none';
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .32; ctx.drawImage(sm, 0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(vig, 0, 0);
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .07; ctx.drawImage(graos[f % 3], 0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- cenas ----------
  const qg = L['qg-policia'], QX = QG_PORTA ? QG_PORTA.x / TS : qg.x + qg.w / 2, QY = QG_PORTA ? QG_PORTA.y / TS : qg.y + qg.h;
  const sub = (i, f) => seg[i][0] + (seg[i][1] - seg[i][0]) * f;

  function cena0(t) { // CHAMADA GERAL
    const z = 8.6 + easeO(clamp01(t / 1.6)) * 2.6;
    cidade(20.6, z, QX, QY - 1.5); grade('rgba(8,10,30,.55)', 'rgba(8,10,30,.35)'); giroflex(t, .55); faixas(.8);
    for (let i = 0; i < 3; i++) { const ph = ((t * 1.4 + i / 3) % 1); ctx.strokeStyle = `rgba(255,255,255,${(1 - ph) * .35})`; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(W / 2, 980, 80 + ph * 620, 0, 7); ctx.stroke(); }
    const pul = 1 + Math.sin(t * 12) * 0.015;
    ctx.save(); ctx.translate(W / 2, 360); ctx.scale(pul, pul); outlined('CHAMADA', 0, 0, F(124), '#FFFFFF'); ctx.restore();
    ctx.save(); ctx.translate(W / 2, 500); ctx.scale(pul, pul); outlined('GERAL', 0, 0, F(150), Math.floor(t * 6) % 2 ? '#FF5A66' : '#5AB0FF'); ctx.restore();
    pill('ATENÇÃO, GUARAPARI', 1360, 0.35, t, '#0B1730', '#FFD166', 46);
  }
  function cena1(t) { // 35 policiais → o QG abriu
    const a = seg[1][0];
    if (t < B.abriu) {
      grade('#0B1730', '#05070F'); raios(W / 2, 1000, t, '90,150,255', .07);
      const n = POL.length, sc = 1 + (t - a) * 0.03;
      ctx.save(); ctx.translate(W / 2, 1000); ctx.scale(sc, sc); ctx.translate(-W / 2, -1000);
      POL.forEach((m, i) => { const t0 = a + 0.08 + i * 0.045, k = prog(t, t0, t0 + 0.25); if (k <= 0) return;
        const c = i % 7, r = Math.floor(i / 7), x = 120 + c * 140, y = 700 + r * 150 - (1 - back(k)) * 90;
        ctx.globalAlpha = clamp01(k * 3); boneco(x, y + 20, 14, look(m), t + i, false); ctx.globalAlpha = 1; });
      ctx.restore();
      const cont = Math.min(n, Math.floor(prog(t, a + 0.08, a + 0.08 + n * 0.045) * n));
      ctx.save(); ctx.translate(W / 2, 340); const s = 1 + (cont === n ? Math.max(0, 0.12 - (t - (a + 0.08 + n * 0.045)) * 0.5) : 0); ctx.scale(s, s);
      outlined(String(cont), 0, 0, PX(150), '#FFD166', '#05070F', 22); ctx.restore();
      titulo('DE VOCÊS VIRARAM', 1390, a + 0.25, t, '#FFFFFF', 64); titulo('POLICIAIS', 1480, a + 0.4, t, '#5AB0FF', 84);
      return;
    }
    const k = (t - B.abriu) / (seg[1][1] - B.abriu);
    cidade(18.2, 11 + k * 2.2, QX, QY - 1.2); grade('rgba(255,170,80,.12)', 'rgba(10,10,40,.25)');
    const ab = easeO(clamp01(k * 2.2));
    raios(W / 2, H / 2 - 40, t, '255,230,160', .06 + ab * .07, 16);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 420 * ab + 40); g.addColorStop(0, `rgba(255,240,200,${.55 * (1 - k * .5)})`); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    faixas(.7); titulo('O QG', 340, B.abriu + 0.02, t, '#FFFFFF', 120); titulo('ABRIU', 470, B.abriu + 0.14, t, '#FFD166', 140);
    pill('QG DA POLÍCIA · AO LADO DA CÂMARA', 1380, B.abriu + 0.45, t, '#1F3A68', '#FFFFFF', 38);
  }
  function cena2(t) { // mural do efetivo
    const a = seg[2][0], d = seg[2][1] - a, k = (t - a) / d;
    grade('#2A1A12', '#140C08'); for (let x = 0; x < W; x += 54) { ctx.fillStyle = x % 108 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.12)'; ctx.fillRect(x, 0, 54, H); }
    const CW = 188, CH = 236, GX = 12, GY = 16, X0 = (W - (5 * CW + 4 * GX)) / 2, rows = Math.ceil(POL.length / 5), total = rows * (CH + GY);
    const top = 600 - easeIO(clamp01(k * 1.05)) * Math.max(0, total - 820);
    const lx = W / 2 + Math.sin(k * 5) * 260 * (1 - prog(k, .45, .6)), ly = 1000 + Math.cos(k * 4) * 120 * (1 - prog(k, .45, .6));
    let achado = -1;
    ctx.save(); ctx.translate(W / 2, 1000); ctx.rotate(-0.025); ctx.translate(-W / 2, -1000);
    POL.forEach((m, i) => { const c = i % 5, r = Math.floor(i / 5), x = X0 + c * (CW + GX), y = top + r * (CH + GY); if (y > H || y + CH < 0) return;
      const sob = lx > x && lx < x + CW && ly > y && ly < y + CH; if (sob && k > .45) achado = i;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x + 8, y + 10, CW, CH);
      ctx.fillStyle = '#F4EBD6'; ctx.fillRect(x, y, CW, CH); ctx.fillStyle = '#1F3A68'; ctx.fillRect(x + 10, y + 10, CW - 20, 160);
      retrato(ctx, x + 39, y + 12, 10, look(m), false);
      ctx.font = fit('@' + m.u, CW - 16, 22, 800); ctx.fillStyle = '#0B1730'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('@' + m.u, x + CW / 2, y + 196);
      ctx.fillStyle = '#C9A23A'; ctx.fillRect(x + CW / 2 - 30, y + 216, 60, 5);
      ctx.fillStyle = '#E63946'; ctx.beginPath(); ctx.arc(x + CW / 2, y + 6, 9, 0, 7); ctx.fill(); });
    ctx.restore();
    if (achado >= 0) { const c = achado % 5, r = Math.floor(achado / 5), x = X0 + c * (CW + GX), y = top + r * (CH + GY);
      ctx.save(); ctx.translate(W / 2, 1000); ctx.rotate(-0.025); ctx.translate(-W / 2, -1000); ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 12; ctx.strokeRect(x - 6, y - 6, CW + 12, CH + 12); ctx.restore(); }
    // lente
    ctx.save(); ctx.strokeStyle = '#E8E8E8'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(lx, ly, 120, 0, 7); ctx.stroke(); ctx.strokeStyle = '#5B4636'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(lx + 90, ly + 90); ctx.lineTo(lx + 210, ly + 210); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(lx, ly, 112, 0, 7); ctx.fill(); ctx.restore();
    faixas(.92); ctx.fillStyle = '#C9A23A'; ctx.fillRect(W / 2 - 300, 238, 600, 8);
    titulo('SEU NOME', 330, a + 0.02, t, '#FFFFFF', 112); titulo('TÁ AQUI?', 460, a + 0.12, t, '#FFD166', 124);
    pill(`MURAL DO EFETIVO · ${POL.length} POLICIAIS`, 1400, a + 0.5, t, '#1F3A68', '#FFFFFF', 38);
  }
  const copLook = { ...lookPadrao(), skin: '#C98E66', hair: '#1B1B1B', fantasia: 'policial' };
  const suspLook = { ...lookPadrao(), skin: '#E8B48F', hair: '#6B4423', hs: 'moicano', shirt: '#3B3A40', hatT: 'bone', hatColor: '#E63946', oculos: 'escuros' };
  function rua(t, vel, band) { // faixa de rua em 320 unidades, ampliada
    const K = W / 236, Y0 = 600, BH = 160 * K; ctx.save(); ctx.beginPath(); ctx.rect(0, Y0, W, BH); ctx.clip(); ctx.translate(0, Y0 - 40 * K); ctx.scale(K, K); ctx.translate(-38, 0);
    const off = (t * vel) % 320; ctx.save(); ctx.translate(-off, 0); ceuRua(ctx, t, 200); ctx.translate(320, 0); ceuRua(ctx, t, 200); ctx.translate(320, 0); ceuRua(ctx, t, 200); ctx.restore();
    ctx.save(); ctx.translate(-(t * vel * 1.8) % 32, 0); asfalto(ctx, 128, 200); ctx.translate(320, 0); asfalto(ctx, 128, 200); ctx.restore();
    band(ctx); ctx.restore();
    ctx.fillStyle = 'rgba(100,233,211,.85)'; ctx.fillRect(0, Y0 - 8, W, 8); ctx.fillRect(0, Y0 + BH, W, 8);
  }
  function cena3(t) { // perseguição → abordagem → 13 patentes
    const a = seg[3][0];
    if (t < B.aborda) {
      grade('#05070F', '#101A33');
      rua(t, 260, c => {
        const wob = Math.sin(t * 7) * 4; carroLado(c, 215 + wob, 172, '#C0392B', { t, roda: t * 30, placa: 'RTA4E21' });
        carroLado(c, 78 - wob * .5, 174, '#F4F6F8', { viatura: true, t, roda: t * 32 }); luzes(c, 83, 128, t, 120, .35);
        c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 14; i++) { const y = 60 + (i * 37) % 130, x = 320 - ((t * 900 + i * 97) % 380); c.fillRect(x, y, 30 + (i % 3) * 14, 1.2); }
      });
      faixas(.85); titulo('PERSEGUIÇÃO', 380, a + 0.02, t, '#FFFFFF', 104); pill('OCORRÊNCIA 190', 1430, a + 0.3, t, '#E63946', '#FFFFFF', 42);
      return;
    }
    if (t < B.patentes) {
      grade('#05070F', '#101A33');
      const kk = prog(t, B.aborda, B.aborda + 0.3);
      rua(t, 260 * (1 - easeO(kk)) + 0.01, c => {
        c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(150, 174, 40 * kk, 2); c.fillRect(150, 178, 40 * kk, 2);
        carroLado(c, 252, 172, '#C0392B', { t, placa: 'RTA4E21', farol: true }); carroLado(c, 90, 174, '#F4F6F8', { viatura: true, t }); luzes(c, 95, 128, t, 140, .4);
        c.save(); c.imageSmoothingEnabled = false; c.translate(160, 177); c.scale(4.6, 4.6); desenharBonecoHD(c, 0, 0, copLook, t, {}); c.restore();
        c.save(); c.imageSmoothingEnabled = false; c.translate(196, 177); c.scale(4.6, 4.6); desenharBonecoHD(c, 0, 0, suspLook, t, {}); c.restore();
      });
      faixas(.85); titulo('ABORDAGEM', 380, B.aborda, t, '#FFFFFF', 108);
      const st = B.aborda + 0.45, ks = prog(t, st, st + 0.16);
      if (ks > 0) { ctx.save(); ctx.translate(W / 2, 1420); ctx.rotate(-0.08); const s = 2.2 - 1.2 * easeO(ks); ctx.scale(s, s); ctx.globalAlpha = ks;
        ctx.strokeStyle = '#E63946'; ctx.lineWidth = 12; rr(-250, -70, 500, 140, 14); ctx.stroke(); outlined('PRESO!', -40, 0, F(92), '#E63946', '#FFFFFF', 10); [0, 1, 2].forEach(i => estrela(150 + i * 50, 0, 24, '#FFD166')); ctx.restore(); }
      return;
    }
    // patentes
    const k = prog(t, B.patentes, seg[3][1] - 0.35), idx = Math.min(12, Math.floor(k * 13)), fim = idx === 12;
    grade('#0B1730', '#05070F'); raios(W / 2, 900, t, fim ? '255,214,120' : '90,150,255', fim ? .14 : .06);
    const pul = fim ? 1 + Math.max(0, .15 - (t - (B.patentes + 13 * 0.11)) * .6) : 1 + (Math.floor(k * 13) % 2) * .03;
    insignia(ctx, W / 2, 900, idx, 13 * pul);
    outlined(PATENTES[idx].n.toUpperCase(), W / 2, 1180, fit(PATENTES[idx].n.toUpperCase(), 900, 76), fim ? '#FFD166' : '#FFFFFF');
    for (let i = 0; i < 13; i++) { ctx.globalAlpha = i <= idx ? 1 : .25; insignia(ctx, 156 + i * 64, 1320, i, 2.2); } ctx.globalAlpha = 1;
    titulo('13 PATENTES', 360, B.patentes, t, '#FFFFFF', 110); pill('DE RECRUTA A CORONEL', 1450, B.patentes + 0.3, t, '#1F3A68', '#FFD166', 40);
  }
  function bolha(x, y, w, nome, txt, k, label) {
    const vis = txt.slice(0, Math.ceil(txt.length * clamp01(k))); ctx.font = F(40, 700);
    const lh = 52, lin = []; let l = ''; for (const wd of txt.split(' ')) { const tt = l ? l + ' ' + wd : wd; if (ctx.measureText(tt).width > w - 190 && l) { lin.push(l); l = wd; } else l = tt; } lin.push(l);
    const h = 110 + lin.length * lh; ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(x + 8, y + 12, w, h, 34); ctx.fill(); ctx.fillStyle = '#FFFFFF'; rr(x, y, w, h, 34); ctx.fill();
    const m = mor(PEDIDO.u); ctx.save(); ctx.beginPath(); ctx.arc(x + 80, y + 80, 52, 0, 7); ctx.fillStyle = '#8ECAE6'; ctx.fill(); ctx.clip(); if (m) retrato(ctx, x + 44, y + 28, 6.6, look(m), false); ctx.restore();
    ctx.font = F(36, 900); ctx.fillStyle = '#0B1730'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('@' + nome, x + 156, y + 52);
    let n = vis.length; ctx.font = F(40, 700); ctx.fillStyle = '#26303F';
    lin.forEach((s, j) => { const parte = s.slice(0, Math.max(0, n)); n -= s.length + 1; ctx.fillText(parte, x + 156, y + 108 + j * lh); });
    ctx.font = F(28, 800); const lw2 = ctx.measureText(label).width + 36; ctx.fillStyle = '#E63946'; rr(x + w - lw2 - 20, y - 22, lw2, 50, 16); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.fillText(label, x + w - lw2 / 2 - 20, y + 4);
    return h;
  }
  const generalLook = () => { const m = mor(PEDIDO.u), o = m ? { ...look(m) } : { ...lookPadrao() }; return { ...o, shirt: '#556B2F', estampa: 'lisa', pants: '#3B4A2A', hatT: 'bone', hatColor: '#3B4A2A', fantasia: 'nenhuma', oculos: 'escuros', segura: 'nenhum', mao: null }; };
  function cena4(t) { // pedido atendido
    const a = seg[4][0], revela = B.atendido + 0.55;
    if (t < revela) {
      grade('#13315C', '#0B1730'); brilhos(t, '255,255,255', 20);
      const sc = 1 + (t - a) * 0.025; ctx.save(); ctx.translate(W / 2, 960); ctx.scale(sc, sc); ctx.translate(-W / 2, -960);
      const h1 = bolha(90, 640, 900, PEDIDO.u, PEDIDO.c1, prog(t, a + 0.05, a + 0.45), 'DIA 1');
      if (t > a + 0.55) bolha(90, 640 + h1 + 60, 900, PEDIDO.u, PEDIDO.c2, prog(t, a + 0.6, a + 1.5), 'DIA 2');
      ctx.restore();
      titulo('PEDIU 2 DIAS', 340, a + 0.02, t, '#FFFFFF', 108); titulo('SEGUIDOS', 465, a + 0.14, t, '#FFD166', 118);
      const ks = prog(t, B.atendido, B.atendido + 0.14);
      if (ks > 0) { ctx.save(); ctx.translate(W / 2, 1050); ctx.rotate(-0.12); const s = 2.4 - 1.4 * easeO(ks); ctx.scale(s, s); ctx.globalAlpha = ks;
        ctx.fillStyle = 'rgba(39,174,96,.18)'; rr(-420, -95, 840, 190, 22); ctx.fill(); ctx.strokeStyle = '#27AE60'; ctx.lineWidth = 16; rr(-420, -95, 840, 190, 22); ctx.stroke();
        outlined('PEDIDO ATENDIDO', 0, 0, F(84), '#27AE60', '#FFFFFF', 10); ctx.restore(); }
      return;
    }
    grade('#1B2A10', '#05070F'); raios(W / 2, 1000, t, '255,214,120', .14); confete(t, revela);
    const kb = prog(t, revela, revela + 0.3); boneco(W / 2, 1290 + (1 - back(kb)) * 300, 52, generalLook(), t);
    for (let i = 0; i < 4; i++) estrela(W / 2 - 150 + i * 100, 640 + Math.sin(t * 5 + i) * 10, 36, '#FFD166', t + i);
    titulo(PEDIDO.n.toUpperCase(), 340, revela, t, '#FFFFFF', 130); pill('GENERAL DO EXÉRCITO', 480, revela + 0.12, t, '#556B2F', '#FFD166', 50);
    pill('@' + PEDIDO.u, 1400, revela + 0.3, t, '#FFFFFF', '#0B1730', 40);
  }
  function cartao(x, y, w, h, m, pos, nivel, xp, brilho) {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(x + 10, y + 14, w, h, 28); ctx.fill();
    const g = ctx.createLinearGradient(x, y, x + w, y); g.addColorStop(0, brilho ? '#3A2C08' : '#13315C'); g.addColorStop(1, brilho ? '#6B5412' : '#0B2545'); ctx.fillStyle = g; rr(x, y, w, h, 28); ctx.fill();
    ctx.strokeStyle = brilho ? '#FFD166' : '#2E4A7A'; ctx.lineWidth = 6; rr(x, y, w, h, 28); ctx.stroke();
    ctx.font = PX(56); ctx.fillStyle = brilho ? '#FFD166' : '#8ECAE6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('#' + pos, x + 90, y + h / 2 + 4);
    ctx.fillStyle = '#8ECAE6'; ctx.fillRect(x + 170, y + 20, 110, 160); if (m) retrato(ctx, x + 170, y + 20, 10, look(m), false);
    ctx.textAlign = 'left'; ctx.font = fit('@' + (m?.u || ''), w - 330, 40); ctx.fillStyle = '#FFFFFF'; ctx.fillText('@' + (m?.u || ''), x + 306, y + 70);
    ctx.font = F(34, 800); ctx.fillStyle = brilho ? '#FFD166' : '#B8E0D2'; ctx.fillText(`NÍVEL ${nivel} · ${Math.round(xp).toLocaleString('pt-BR')} XP`, x + 306, y + 130);
  }
  function cena5(t) { // o ranking virou
    const a = seg[5][0], troca = easeIO(prog(t, B.virou + 0.1, B.virou + 0.45));
    if (t < B.numero1) {
      grade('#0B1730', '#05070F'); raios(W / 2, 900, t, '90,150,255', .05); brilhos(t);
      const xp1 = t < B.virou ? RANK.dois.xp - 380 + 360 * prog(t, a, B.virou) : RANK.dois.xp - 20 + (RANK.um.xp - RANK.dois.xp + 20) * easeO(prog(t, B.virou, B.virou + 0.4)), y1 = 1010 - troca * 270, y2 = 740 + troca * 270, x1 = 70 - Math.sin(troca * Math.PI) * 40;
      cartao(70, y2, 940, 200, mor(RANK.dois.u), troca > .5 ? 2 : 1, RANK.dois.nivel, RANK.dois.xp, troca <= .5);
      cartao(x1, y1, 940, 200, mor(RANK.um.u), troca > .5 ? 1 : 2, troca > .5 ? RANK.um.nivel : RANK.um.nivel - 1, xp1, troca > .5);
      titulo('O RANKING', 350, a + 0.02, t, '#FFFFFF', 110); titulo('VIROU!', 480, B.virou + 0.2, t, '#E63946', 140);
      pill('TOP DA CIDADE · AO VIVO', 1400, a + 0.25, t, '#0B2545', '#64E9D3', 38);
      return;
    }
    const m = mor(RANK.um.u); grade('#1A1405', '#05070F'); raios(W / 2, 1000, t, '255,214,120', .16);
    if (t > B.policial) giroflex(t, .35);
    const kb = prog(t, B.numero1, B.numero1 + 0.25); ctx.save(); ctx.translate(W / 2, 1000); ctx.scale(back(kb), back(kb)); ctx.translate(-W / 2, -1000);
    ctx.fillStyle = '#05070F'; ctx.fillRect(W / 2 - 236, 640, 472, 652); ctx.fillStyle = '#FFD166'; ctx.fillRect(W / 2 - 226, 650, 452, 632); ctx.fillStyle = '#13315C'; ctx.fillRect(W / 2 - 210, 666, 420, 600);
    if (m) retrato(ctx, W / 2 - 202, 680, 36.7, look(m), false);
    ctx.fillStyle = '#FFD166'; const cy = 600 - Math.abs(Math.sin(t * 3)) * 14; ctx.beginPath(); ctx.moveTo(W / 2 - 110, cy + 60); ctx.lineTo(W / 2 - 110, cy - 10); ctx.lineTo(W / 2 - 55, cy + 25); ctx.lineTo(W / 2, cy - 40); ctx.lineTo(W / 2 + 55, cy + 25); ctx.lineTo(W / 2 + 110, cy - 10); ctx.lineTo(W / 2 + 110, cy + 60); ctx.closePath(); ctx.fill();
    ctx.restore();
    titulo('#1 DA CIDADE', 340, B.numero1, t, '#FFD166', 112); outlined('@' + RANK.um.u, W / 2, 1360, fit('@' + RANK.um.u, 900, 64), '#FFFFFF');
    if (t > B.policial) pill('É POLICIAL · NÍVEL ' + RANK.um.nivel, 1470, B.policial, t, '#1F3A68', '#FFFFFF', 44);
    else pill('NÍVEL ' + RANK.um.nivel, 1470, B.numero1 + 0.3, t, '#0B1730', '#FFD166', 44);
  }
  function cena6(t) { // eleição
    const a = seg[6][0], d = seg[6][1] - a, cam = L.camara;
    cidade(17.4, 11 + (t - a) * 0.5, cam.x + cam.w / 2, cam.y + cam.h + 0.4); grade('rgba(10,15,40,.5)', 'rgba(5,7,15,.6)'); faixas(.85);
    ctx.fillStyle = 'rgba(5,7,15,.82)'; rr(70, 700, 940, 560, 34); ctx.fill(); ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 6; rr(70, 700, 940, 560, 34); ctx.stroke();
    CANDS.forEach((c, i) => { const y = 740 + i * 260, m = mor(c.u), p = pct(c.votos), cor = i ? '#E63946' : '#27AE60', k = easeO(prog(t, a + 0.25 + i * 0.12, a + 1.2));
      ctx.fillStyle = '#8ECAE6'; ctx.fillRect(110, y, 140, 200); if (m) retrato(ctx, 110, y, 12.6, look(m), false);
      ctx.font = F(44, 900); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(c.n.toUpperCase(), 280, y + 40);
      ctx.fillStyle = '#1B2238'; rr(280, y + 90, 680, 64, 20); ctx.fill(); ctx.fillStyle = cor; rr(280, y + 90, Math.max(40, 680 * p / 100 * k), 64, 20); ctx.fill();
      ctx.font = PX(34); ctx.fillStyle = '#FFFFFF'; ctx.fillText(`${Math.round(p * k)}%`, 300, y + 124); });
    titulo('ELEIÇÃO', 340, a + 0.02, t, '#FFFFFF', 120); titulo('PRA PREFEITO', 460, a + 0.12, t, '#FFD166', 96);
    pill('URNA FECHA AMANHÃ, 22H', 1400, a + d * 0.45, t, '#E63946', '#FFFFFF', 46);
  }
  function emblema(cx, cy, r, glow = 1) {
    if (glow > 0) { const g = ctx.createRadialGradient(cx, cy, r * .2, cx, cy, r * 2.6); g.addColorStop(0, `rgba(100,233,211,${.6 * glow})`); g.addColorStop(1, 'rgba(100,233,211,0)'); ctx.fillStyle = g; ctx.fillRect(cx - r * 2.7, cy - r * 2.7, r * 5.4, r * 5.4); }
    ctx.fillStyle = '#0B1730'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.lineWidth = r * .12; ctx.strokeStyle = '#64E9D3'; ctx.stroke();
    const s = r / 9, BAT = ['....X.....X....', '....XX...XX....', 'X...XXXXXXX...X', 'XX..XXXXXXX..XX', 'XXXXXXXXXXXXXXX', 'XXXXXXXXXXXXXXX', '.XXXXXXXXXXXXX.', '..XX..XXX..XX..', '.......X.......'];
    ctx.fillStyle = '#64E9D3'; BAT.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') ctx.fillRect(cx + (i - 7.5) * s, cy + (j - 6) * s, s + .5, s + .5); }));
    ctx.strokeStyle = '#FFD166'; ctx.lineWidth = s * 1.1; ctx.beginPath(); for (let i = 0; i <= 30; i++) ctx.lineTo(cx - r * .62 + i / 30 * r * 1.24, cy + r * .52 + Math.sin(i / 30 * Math.PI * 3) * s * 1.2); ctx.stroke();
  }
  function chuva(t, a = .35) { ctx.fillStyle = `rgba(150,170,210,${a})`; for (let i = 0; i < 90; i++) { const x = (i * 137 + t * 260) % (W + 40) - 20, y = (i * 211 + t * 1500) % H; ctx.fillRect(x, y, 3, 22); } }
  const PX2 = (ox, oy, k) => (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(ox + x * k, oy + y * k, Math.ceil(w * k), Math.ceil(h * k)); };
  function cena7(t) { // o Dr. Maré solta os presos → Gothampari
    const a = seg[7][0];
    if (t < B.gotham) {
      grade('#0A0F24', '#04060E'); chuva(t, .22);
      if (Math.sin(t * 11) > .93 || (t > B.fuga && t < B.fuga + 0.08)) { ctx.fillStyle = 'rgba(220,230,255,.4)'; ctx.fillRect(0, 0, W, H); }
      ctx.fillStyle = '#0B2A4A'; ctx.fillRect(0, 1240, W, H - 1240); for (let i = 0; i < 18; i++) { ctx.fillStyle = 'rgba(140,200,255,.25)'; ctx.fillRect(((i * 131 + t * 90) % (W + 100)) - 50, 1260 + (i * 47) % 300, 60, 4); }
      ctx.fillStyle = '#1B2430'; ctx.beginPath(); ctx.moveTo(40, 1260); ctx.quadraticCurveTo(200, 1130, 540, 1120); ctx.quadraticCurveTo(880, 1130, 1040, 1260); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4A5260'; ctx.fillRect(170, 640, 740, 500); ctx.fillStyle = '#3A4150'; ctx.fillRect(170, 640, 740, 40); ctx.fillStyle = '#FFD166'; ctx.font = F(40, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CADEIA DA ILHA RASA', W / 2, 662);
      ctx.fillStyle = '#121620'; ctx.fillRect(210, 720, 660, 400);
      const solto = easeO(prog(t, B.fuga, B.fuga + 0.5));
      PRESOS.slice(0, 5).forEach((m, i) => { const bx = 245 + i * 122, run = solto * (i - 2) * 38, y = 1100 + solto * 120;
        boneco(bx + run, y, 15, { ...look(m), fantasia: 'preso', mao: null }, t * (1 + solto * 2), solto > 0);
        if (solto > .3) { ctx.globalAlpha = prog(solto, .3, .6); outlined(m.n.toUpperCase(), bx + run, y - 190 - (i % 2) * 46, F(32, 900), '#FFD166', '#05070F', 8); ctx.globalAlpha = 1; } });
      ctx.save(); ctx.beginPath(); ctx.rect(210, 720, 660, 400); ctx.clip();
      for (let i = 0; i < 12; i++) { ctx.fillStyle = '#8D99AE'; ctx.fillRect(222 + i * 55, 720 - solto * 420, 14, 400); ctx.fillStyle = '#C0C8D2'; ctx.fillRect(224 + i * 55, 720 - solto * 420, 4, 400); }
      ctx.restore();
      if (t > a + 0.3) { const kd = easeO(prog(t, a + 0.3, B.fuga)); drMare(PX2(985, 1250 + (1 - kd) * 340, 7.5), 0, 0, t); }
      faixas(.75);
      titulo('O DR. MARÉ', 340, a + 0.02, t, '#64E9D3', 110); titulo(t < B.fuga ? 'VEM AÍ…' : 'SOLTA OS PRESOS', 465, t < B.fuga ? a + 0.2 : B.fuga, t, t < B.fuga ? '#FFFFFF' : '#E63946', 104);
      if (t > B.fuga) pill('HOJE · ÀS 19H', 1400, B.fuga + 0.3, t, '#E63946', '#FFFFFF', 46);
      return;
    }
    cidade(22.5, 10.4 + (t - B.gotham) * 0.3, L.radium.x + L.radium.w / 2, L.radium.y + L.radium.h - 0.3);
    ctx.fillStyle = 'rgba(22,8,44,.62)'; ctx.fillRect(0, 0, W, H); chuva(t, .2);
    const ke = prog(t, B.gotham, B.gotham + 0.25); emblema(W / 2, 1010, 150 * back(ke), .9);
    ctx.fillStyle = '#05070F'; ctx.fillRect(W / 2 - 300, 1250, 600, 170); ctx.fillStyle = '#0B1730'; ctx.fillRect(W / 2 - 294, 1256, 588, 158);
    ctx.font = PX(104); ctx.fillStyle = '#FFD166'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.sin(t * 6) > 0 ? '19:00' : '19 00', W / 2, 1340);
    titulo('E GOTHAMPARI', 340, B.gotham, t, '#FFFFFF', 104); titulo('ABRE HOJE', 465, B.gotham + 0.12, t, '#64E9D3', 120);
  }
  function cena8(t) { // CTA: o 1º Coronel
    const a = seg[8][0], d = seg[8][1] - a;
    grade('#0B1730', '#05070F'); raios(W / 2, 960, t, '255,214,120', .14); giroflex(t, .22); brilhos(t);
    ctx.save(); ctx.globalAlpha = .92; ctx.filter = 'brightness(0)'; boneco(W / 2, 1270, 50, copLook, t); ctx.restore(); ctx.filter = 'none';
    outlined('?', W / 2, 860 + Math.sin(t * 4) * 12, PX(150), '#FFD166', '#05070F', 20);
    insignia(ctx, W / 2 + 330, 720, 12, 5 * (1 + Math.sin(t * 4) * .04));
    titulo('QUEM VAI SER', 340, a + 0.02, t, '#FFFFFF', 104); titulo('O 1º CORONEL?', 465, a + 0.14, t, '#FFD166', 112);
    pill('COMENTA: NOME + POLICIAL', 1360, a + d * 0.35, t, '#E63946', '#FFFFFF', 48);
    pill('@guaraparipixel · link na bio', 1470, a + d * 0.5, t, '#FFD166', '#0B1730', 36);
  }

  // cortes com "whip" e impactos com "punch"
  for (let i = 1; i < seg.length; i++) CUTS.push(seg[i][0]);
  CUTS.push(B.abriu, B.aborda, B.patentes, B.atendido + 0.55, B.numero1, B.gotham);
  HITS.push(0.02, B.abriu, B.aborda + 0.45, B.patentes + 13 * 0.11, B.atendido, B.virou + 0.2, B.numero1, B.policial, B.fuga, B.gotham);

  const CENAS = [cena0, cena1, cena2, cena3, cena4, cena5, cena6, cena7, cena8];
  function frame(t, f = Math.round(t * FPS)) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (t >= B.end - 0.2) { cena0(0); post(0, f); return; } // emenda com o 1º quadro (loop)
    let i = 0; while (i < seg.length - 1 && t >= seg[i + 1][0]) i++;
    CENAS[i](t); post(t, f);
  }
  window.EP = { frame, seg, B, end: B.end, fps: FPS };
  if (params.has('render')) {
    const n = Math.ceil(B.end * FPS);
    for (let f = 0; f < n; f++) { frame(f / FPS, f); const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); await fetch(`/__save/frames/ep04/${String(f).padStart(5, '0')}.png`, { method: 'POST', body: blob }); document.title = `render ${f + 1}/${n}`; }
    await fetch('/__save/frames/ep04/done.txt', { method: 'POST', body: String(n) }); document.title = 'render ok'; return;
  }
  if (params.has('t')) { frame(Number(params.get('t'))); return; }
  let t0 = performance.now(); const loop = now => { let t = (now - t0) / 1000; if (t > B.end) { t0 = now; t = 0; } frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
