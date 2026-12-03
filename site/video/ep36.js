// Reel "Guarapari vai virar Gothampari" (trailer de quinta 03/12, abre 19h).
// Abrir: /?video=manual&ep=ep36  (&t=5 congela; &render exporta quadros)
// Área segura do texto: y 260–1480, x 70–930. Faixa do jogo (pixel 300x190 ampliado 3,6x): y 560–1244.
import { LANDMARKS } from '../js/config.js';
import { paintStatic } from '../js/paint.js';
import { Gente } from '../js/gente.js';
import { desenharBonecoHD, lookPadrao } from '../js/boneco.js';
import { ceu, skyline, heroi, capanga, drMare, ENIGMAS } from '../js/gotham.js';
import { FPS, estimateSegments, beats } from './ep36.timeline.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const prog = (t, a, b) => clamp01((t - a) / (b - a));
const back = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  let seg = estimateSegments();
  try { const r = await fetch('video/ep36.segments.json', { cache: 'no-store' }); if (r.ok) seg = (await r.json()).seg; } catch {}
  const B = beats(seg);
  const { world, live, ctx, canvas, city, info, stats } = GP.state();
  try { await Promise.all([document.fonts.load('900 66px Montserrat'), document.fonts.load('800 40px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}
  const W = canvas.width, H = canvas.height;
  const fund = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador).map(m => m.n);
  const hd = paintStatic(world, stats, city.populacao, fund, { fences: true, hd: 2 });
  const gente = new Gente(world, city, hd.info || info);
  live.extra = (c, t, P, v) => gente.draw(c, t, P, v);
  const rad = L.radium, RX = rad.x + rad.w / 2, RY = rad.y + rad.h - 0.3;

  // ---------- texto ----------
  const F = (size, w = 900) => `${w} ${size}px Montserrat`;
  const PX = size => `${size}px "Press Start 2P"`;
  function outlined(text, x, y, font, fill, stroke = '#05070F', lw = 16) { ctx.font = font; ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y); }
  function titulo(txt, y, t0, t, cor = '#FFFFFF', size = 96) { const k = prog(t, t0, t0 + 0.22); if (k <= 0) return; ctx.save(); ctx.translate(W / 2, y); const s = back(k); ctx.scale(s, s); outlined(txt, 0, 0, F(size), cor); ctx.restore(); }
  function pill(text, cy, t0, t, bg = '#E63946', fg = '#FFFFFF', size = 44) {
    const k = prog(t, t0, t0 + 0.2); if (k <= 0) return; ctx.save(); ctx.translate(W / 2, cy); ctx.scale(back(k), back(k)); ctx.font = F(size, 800);
    const w = ctx.measureText(text).width + 60, h = size + 36; ctx.fillStyle = '#000'; ctx.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12); ctx.fillStyle = bg; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 3); ctx.restore();
  }
  // emblema do Morcego das Ondas (nosso): morcego em pixel sobre uma onda, num anel turquesa
  function emblema(cx, cy, r, glow = 1) {
    if (glow > 0) { const g = ctx.createRadialGradient(cx, cy, r * .2, cx, cy, r * 2.6); g.addColorStop(0, `rgba(100,233,211,${.6 * glow})`); g.addColorStop(1, 'rgba(100,233,211,0)'); ctx.fillStyle = g; ctx.fillRect(cx - r * 2.7, cy - r * 2.7, r * 5.4, r * 5.4); }
    ctx.fillStyle = '#0B1730'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.lineWidth = r * .12; ctx.strokeStyle = '#64E9D3'; ctx.stroke();
    const s = r / 9, BAT = ['....X.....X....', '....XX...XX....', 'X...XXXXXXX...X', 'XX..XXXXXXX..XX', 'XXXXXXXXXXXXXXX', 'XXXXXXXXXXXXXXX', '.XXXXXXXXXXXXX.', '..XX..XXX..XX..', '.......X.......'];
    ctx.fillStyle = '#64E9D3'; BAT.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') ctx.fillRect(cx + (i - 7.5) * s, cy + (j - 6) * s, s + .5, s + .5); }));
    ctx.strokeStyle = '#FFD166'; ctx.lineWidth = s * 1.1; ctx.beginPath(); for (let i = 0; i <= 30; i++) ctx.lineTo(cx - r * .62 + i / 30 * r * 1.24, cy + r * .52 + Math.sin(i / 30 * Math.PI * 3) * s * 1.2); ctx.stroke();
  }
  // ---------- faixa do jogo Gothampari (pixel 300x190 ampliado) ----------
  const K = 3.6, OY = 560;
  let shake = 0;
  const P = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x * K + shake), Math.round(OY + y * K), Math.ceil(w * K), Math.ceil(h * K)); };
  const amplia = (ox, oy, k) => (x, y, w, h, c) => P(ox + (x - ox) * k, oy + (y - oy) * k, w * k, h * k, c);
  function fundoNoite() { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05070F'); g.addColorStop(.5, '#101A33'); g.addColorStop(1, '#05070F'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function moldura() { ctx.fillStyle = 'rgba(100,233,211,.85)'; ctx.fillRect(0, OY - 8, W, 8); ctx.fillRect(0, OY + 190 * K, W, 8); }
  function cidade(hora, z, roxo = 0) {
    GP.setStatic(hd.canvas); GP.hour(hora); gente.update(hora * 3600, false, 3); GP.cameraRaw(RX, RY, z); GP.render(3);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
    if (roxo) { ctx.fillStyle = `rgba(22,8,44,${roxo})`; ctx.fillRect(0, 0, W, H); const g = ctx.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,5,20,.6)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  }
  function chuva(t, a = .35) { ctx.fillStyle = `rgba(150,170,210,${a})`; for (let i = 0; i < 90; i++) { const x = (i * 137 + t * 260) % (W + 40) - 20, y = (i * 211 + t * 1500) % H; ctx.fillRect(x, y, 3, 22); } }

  // ---------- cenas ----------
  function cena0(t) { // Guarapari de dia → apagão → GOTHAMPARI
    const ap = B.apagao;
    if (t < ap) { cidade(14, 9 + t * 0.4); titulo('GUARAPARI', 380, 0.05, t, '#FFFFFF', 120); return; }
    cidade(22.5, 9.3 + (t - ap) * 0.25, 0.55); chuva(t, .25);
    const k = prog(t, ap + 0.1, ap + 0.9); emblema(W / 2, 1060 - k * 160, 120 + k * 60, k);
    titulo('VAI VIRAR', 330, ap + 0.15, t, '#FFFFFF', 92); titulo('GOTHAMPARI', 450, ap + 0.35, t, '#64E9D3', 110);
    const f = prog(t, ap - 0.02, ap + 0.18); if (f < 1) { ctx.fillStyle = `rgba(0,0,0,${(1 - f) * .95})`; ctx.fillRect(0, 0, W, H); }
  }
  function cena1(t) { // o farol apaga, a maré sobe, aparece o Dr. Maré
    const a = seg[1][0], d = seg[1][1] - a, k = (t - a) / d, rouba = k > 0.45, e = prog(k, 0.45, 0.8);
    fundoNoite(); shake = rouba && k < 0.55 ? Math.sin(t * 90) * 10 : 0; ceu(P, t, true);
    const mar = 130 - e * 34;
    P(196, 112, 70, 22, '#1F3B2D'); P(206, 106, 50, 8, '#2D5240');
    P(226, 80, 8, 28, '#E8E8E8'); P(226, 86, 8, 4, '#E63946'); P(226, 96, 8, 4, '#E63946'); P(224, 74, 12, 6, '#2B3150');
    if (!rouba) { P(227, 75, 6, 4, '#FFE08A'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,230,140,.25)'; const lx = 230 * K, ly = OY + 77 * K, an = Math.sin(t * 2) * .25;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - 900, ly - 220 + an * 300); ctx.lineTo(lx - 900, ly + 120 + an * 300); ctx.fill(); ctx.restore(); }
    else P(227, 75, 6, 4, '#20263A');
    P(0, mar, 300, 190 - mar, '#0B2A4A'); for (let i = 0; i < 16; i++) P(((i * 41 + t * 40) % 320) - 10, mar + 4 + (i * 13) % (186 - mar), 10, 1, 'rgba(140,200,255,.35)'); P(0, mar, 300, 2, '#64B5D8');
    if (rouba) drMare(amplia(120, mar, 2.2), 120, mar + (1 - e) * 30, t);
    moldura(); shake = 0;
    titulo(rouba ? 'ELE ROUBOU' : 'O FAROL DA', 330, rouba ? a + d * 0.45 : a + 0.05, t, '#FFFFFF', 92);
    titulo(rouba ? 'O FAROL' : 'ESCALVADA', 450, rouba ? a + d * 0.5 : a + 0.15, t, rouba ? '#E63946' : '#FFD166', 104);
    if (rouba) pill('DR. MARÉ', 1340, a + d * 0.6, t, '#2D6A4F', '#D8F3DC', 50);
    if (rouba && k < 0.5) { ctx.fillStyle = `rgba(255,255,255,${(1 - (k - .45) / .05) * .7})`; ctx.fillRect(0, 0, W, H); }
  }
  const NOMES = ['ENIGMAS', 'BRIGA NO BECO', 'OS TELHADOS', 'O COFRE', 'DR. MARÉ'];
  function cena2(t) { // 5 cortes de fase
    const a = seg[2][0], d = (seg[2][1] - a) / 5, i = Math.min(4, Math.floor((t - a) / d)), k = (t - a - i * d) / d, tl = t - a - i * d;
    fundoNoite(); ceu(P, t, i !== 3);
    if (i === 0) { // enigma
      P(20, 30, 260, 140, '#05070F'); P(22, 32, 256, 136, '#0B2545'); const [q, ...ops] = ENIGMAS[8];
      ctx.font = F(40, 800); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const ws = q.split(' '); let l = '', ly = OY + 62 * K; const ls = []; for (const w of ws) { const tt = l ? l + ' ' + w : w; if (ctx.measureText(tt).width > 860 && l) { ls.push(l); l = w; } else l = tt; } ls.push(l);
      ls.forEach((s, j) => ctx.fillText(s, W / 2, ly + j * 52));
      ops.forEach((o, j) => { const x = 34 + (j % 2) * 120, y = 104 + Math.floor(j / 2) * 30, ok = j === 0 && k > 0.55; P(x, y, 112, 24, ok ? '#27AE60' : '#13315C'); ctx.font = F(36, 800); ctx.fillStyle = '#FFFFFF'; ctx.fillText(o, (x + 56) * K, OY + (y + 12.5) * K); });
    }
    if (i === 1) { // beco
      P(0, 40, 300, 150, '#2A1E22'); for (let y = 44; y < 160; y += 8) for (let x = (y / 8) % 2 * 8; x < 300; x += 16) P(x, y, 14, 6, '#3A2A2E');
      P(0, 160, 300, 30, '#1A1418'); const soco = Math.max(0, Math.sin(tl * 22)), cai = prog(k, 0.35, 0.8);
      heroi(amplia(105, 160, 2.8), 105, 160, { soco, lado: 1, t }); capanga(amplia(165, 160, 2.8), 165, 160, { lado: -1, cai, t }); capanga(amplia(232, 160, 2.8), 232, 160, { lado: -1, brutao: true, prepara: k > 0.5 ? 1 : 0, t });
      if (soco > 0.8) { shake = 8; outlined('POW!', 170 * K, OY + 70 * K, F(90), '#FFD166', '#E63946', 14); shake = 0; }
    }
    if (i === 2) { // telhados
      skyline(P, t, tl * 160, 170); P(0, 150, 300, 40, '#0A0F1F');
      for (let j = 0; j < 4; j++) { const x = ((j * 90 - tl * 220) % 360 + 360) % 360 - 40; P(x, 140, 70, 50, '#141C33'); P(x, 138, 70, 3, '#2B3150'); }
      const py = 138 - Math.abs(Math.sin(tl * 5)) * 40; heroi(amplia(110, py, 2.8), 110, py, { pulo: py < 130, lado: 1, t });
    }
    if (i === 3) { // cofre
      const cx = W / 2, cy = OY + 72 * K; ctx.fillStyle = '#3A4170'; ctx.beginPath(); ctx.arc(cx, cy, 220, 0, 7); ctx.fill(); ctx.fillStyle = '#2B3150'; ctx.beginPath(); ctx.arc(cx, cy, 180, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(tl * 3); ctx.strokeStyle = '#8D99AE'; ctx.lineWidth = 18; for (let j = 0; j < 3; j++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -150); ctx.stroke(); } ctx.restore();
      const cod = ['7', '1', '3', '9']; cod.forEach((c, j) => { const ok = k > 0.2 + j * 0.18, x = cx - 300 + j * 160 + 20; ctx.fillStyle = '#000'; ctx.fillRect(x - 6, cy + 244, 132, 152); ctx.fillStyle = ok ? '#27AE60' : '#0B2545'; ctx.fillRect(x, cy + 250, 120, 140);
        ctx.font = PX(70); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ok ? c : String(Math.floor(t * 30 + j * 3) % 10), x + 60, cy + 322); });
    }
    if (i === 4) { // chefão
      if (Math.sin(t * 13) > 0.92) { ctx.fillStyle = 'rgba(220,230,255,.35)'; ctx.fillRect(0, OY, W, 190 * K); }
      P(0, 160, 300, 30, '#0B2A4A'); shake = Math.sin(t * 70) * 6 * prog(k, .3, .5);
      drMare(amplia(190, 162, 3.2), 190, 162, t, k > 0.4 ? 1 : 0); heroi(amplia(80, 162, 2.8), 80, 162, { soco: Math.max(0, Math.sin(tl * 18)), lado: 1, t }); shake = 0;
    }
    moldura();
    pill('5 FASES', 300, a, t, '#64E9D3', '#05070F', 44);
    ctx.save(); ctx.translate(W / 2, 440); const s = back(clamp01(tl / 0.18)); ctx.scale(s, s); outlined(NOMES[i], 0, 0, F(i === 4 ? 112 : 92), i === 4 ? '#E63946' : '#FFFFFF'); ctx.restore();
    const flash = prog(tl, 0, 0.08); if (flash < 1) { ctx.fillStyle = `rgba(255,255,255,${(1 - flash) * .5})`; ctx.fillRect(0, 0, W, H); }
    pill(`FASE ${i + 1}/5`, 1340, a + i * d, t, '#0B2545', '#FFD166', 40);
  }
  const heroiLook = { ...lookPadrao(), skin: '#C98E66', hair: '#1B1B1B', hs: 'cacheado', shirt: '#1A2140', pants: '#2B3150', shoes: '#11162B', hatT: 'nenhum', oculos: 'escuros', estampa: 'lisa' };
  function cena3(t) { // pódio
    const a = seg[3][0], d = seg[3][1] - a, k = (t - a) / d;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1B0B33'); g.addColorStop(1, '#05070F'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,214,120,.10)'; ctx.beginPath(); ctx.moveTo(W / 2 - 60, 500); ctx.lineTo(W / 2 - 330, 1300); ctx.lineTo(W / 2 + 330, 1300); ctx.lineTo(W / 2 + 60, 500); ctx.fill(); ctx.restore();
    for (let j = 0; j < 4; j++) { const tt = (t - a - j * 0.55); if (tt < 0) continue; const ph = tt % 1.6, cx = [260, 820, 380, 700][j], cy = [700, 640, 560, 600][j], r = ph * 260;
      for (let q = 0; q < 18; q++) { const an = q / 18 * Math.PI * 2; ctx.fillStyle = ['#FFD166', '#64E9D3', '#E63946', '#FFFFFF'][(q + j) % 4]; ctx.globalAlpha = clamp01(1 - ph / 1.6); ctx.fillRect(cx + Math.cos(an) * r, cy + Math.sin(an) * r + ph * ph * 60, 12, 12); } ctx.globalAlpha = 1; }
    ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - 186, 1086, 372, 214); ctx.fillStyle = '#FFD166'; ctx.fillRect(W / 2 - 180, 1092, 360, 202); ctx.font = PX(90); ctx.fillStyle = '#0B1730'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1', W / 2, 1200);
    [[-1, '#C0C0C0', 1170, '2'], [1, '#E8A33D', 1200, '3']].forEach(([sd, c, y, n]) => { ctx.fillStyle = '#000'; ctx.fillRect(W / 2 + sd * 370 - 136, y - 6, 272, 1306 - y); ctx.fillStyle = c; ctx.fillRect(W / 2 + sd * 370 - 130, y, 260, 1300 - y); ctx.font = PX(60); ctx.fillStyle = '#0B1730'; ctx.fillText(n, W / 2 + sd * 370, y + 70); });
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(W / 2, 1090); ctx.scale(30, 30); desenharBonecoHD(ctx, 0, 0, heroiLook, t, {}); ctx.restore();
    const ty = 760 - Math.abs(Math.sin(t * 3)) * 16; ctx.fillStyle = '#000'; ctx.fillRect(W / 2 + 88, ty - 6, 132, 132); ctx.fillStyle = '#FFD166'; ctx.fillRect(W / 2 + 94, ty, 120, 70); ctx.fillRect(W / 2 + 140, ty + 70, 28, 30); ctx.fillRect(W / 2 + 116, ty + 100, 76, 20); ctx.fillStyle = '#FFF4C2'; ctx.fillRect(W / 2 + 106, ty + 10, 20, 40);
    const f = k < 0.34 ? 0 : k < 0.67 ? 1 : 2;
    if (f === 0) { titulo('O 1º QUE', 330, a, t, '#FFFFFF', 100); titulo('ZERAR…', 450, a + 0.15, t, '#FFD166', 110); }
    if (f === 1) { titulo('APARECE NO', 330, a + d * .34, t, '#FFFFFF', 96); titulo('PRÓXIMO EP.', 450, a + d * .34 + .12, t, '#64E9D3', 110); }
    if (f === 2) { titulo('+ R$10', 330, a + d * .67, t, '#27AE60', 130); titulo('NO PIX', 460, a + d * .67 + .12, t, '#FFFFFF', 100); pill('(pago a um adulto responsável)', 1400, a + d * .7, t, '#0B2545', '#B8E0D2', 30); }
  }
  function cena4(t) { // CTA: 19h
    const a = seg[4][0], d = seg[4][1] - a;
    cidade(22.5, 10.2, 0.62); chuva(t, .2); emblema(W / 2, 1040, 120, .8);
    ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - 336, 616, 672, 228); ctx.fillStyle = '#0B1730'; ctx.fillRect(W / 2 - 330, 622, 660, 216);
    ctx.font = PX(130); ctx.fillStyle = '#FFD166'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.sin(t * 6) > 0 ? '19:00' : '19 00', W / 2, 736);
    titulo('ABRE HOJE', 330, a, t, '#FFFFFF', 100); titulo('ÀS 19H', 450, a + 0.12, t, '#64E9D3', 120);
    pill('SEGUE PRA NÃO PERDER', 1300, a + d * 0.45, t, '#E63946', '#FFFFFF', 48); pill('@guaraparipixel · link na bio', 1420, a + d * 0.55, t, '#FFD166', '#0B1730', 38);
  }
  function frame(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (t >= B.end - 0.2) { cidade(14, 9); titulo('GUARAPARI', 380, -1, 1, '#FFFFFF', 120); return; } // emenda com o 1º quadro (loop)
    if (t < seg[1][0]) cena0(t); else if (t < seg[2][0]) cena1(t); else if (t < seg[3][0]) cena2(t); else if (t < seg[4][0]) cena3(t); else cena4(t);
  }
  window.EP = { frame, seg, B, end: B.end, fps: FPS };
  if (params.has('render')) {
    const n = Math.ceil(B.end * FPS);
    for (let f = 0; f < n; f++) { frame(f / FPS); const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); await fetch(`/__save/frames/ep36/${String(f).padStart(5, '0')}.png`, { method: 'POST', body: blob }); document.title = `render ${f + 1}/${n}`; }
    await fetch('/__save/frames/ep36/done.txt', { method: 'POST', body: String(n) }); document.title = 'render ok'; return;
  }
  if (params.has('t')) { frame(Number(params.get('t'))); return; }
  let t0 = performance.now(); const loop = now => { let t = (now - t0) / 1000; if (t > B.end) { t0 = now; t = 0; } frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
