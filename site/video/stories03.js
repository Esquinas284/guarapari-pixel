// Artes dos Stories do dia do Ep. 03 (1080x1920). Abrir: /?video=manual&ep=stories03&render
// Cada arte deixa espaço livre para o adesivo do Instagram (enquete, quiz, slider, caixinha, contagem).
import { TS, LANDMARKS, PROF } from '../js/config.js';
import { paintStatic } from '../js/paint.js';
import { Gente } from '../js/gente.js';
import { retrato } from '../js/boneco.js';

const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  const { world, live, ctx, canvas, city, info, stats } = GP.state();
  try { await Promise.all([document.fonts.load('800 66px Montserrat'), document.fonts.load('700 18px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}
  const W = canvas.width, H = canvas.height;
  const fund = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador).map(m => m.n);
  const hd = paintStatic(world, stats, city.populacao, fund, { fences: true, hd: 2 });
  const gente = new Gente(world, city, hd.info || info);
  live.extra = (c, t, P, v) => { gente.draw(c, t, P, v); extra?.(c, t, P); };
  let extra = null;

  const ativos = city.moradores.filter(m => m.s === 'ativo' && m.home);
  const saude = ativos.filter(m => PROF[m.p]?.setor === 'saude');
  const batman = ativos.find(m => /batman/i.test(m.pt || ''));
  const cands = (city.eleicao?.candidatos || []).map(c => ({ ...c, m: city.moradores.find(m => m.u === c.u) })).filter(c => c.m);
  const candU = new Set(cands.map(c => c.u));
  const posto = L['posto-saude'], camara = L.camara;
  const vazio = world.lots.filter(l => !l.moradores?.length).sort((a, b) => Math.hypot(a.x - 50, a.y - 132) - Math.hypot(b.x - 50, b.y - 132))[0];

  // ---------- desenho 2D ----------
  const F = (size, w = 800) => `${w} ${size}px Montserrat`;
  const PX = size => `${size}px "Press Start 2P"`;
  const T = size => F(Math.round(size * 1.45), 900); // títulos com acento
  const outlined = (text, x, y, font, fill, stroke = '#0B1730', lw = 14) => { ctx.font = font; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y); };
  function pill(text, cx, cy, bg = '#0B2545', fg = '#FFFFFF', size = 44) {
    ctx.font = F(size); const w = ctx.measureText(text).width + 60, h = size + 38;
    ctx.fillStyle = '#000'; ctx.fillRect(cx - w / 2 - 6, cy - h / 2 - 6, w + 12, h + 12); ctx.fillStyle = bg; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, cx, cy + 3);
  }
  function box(x, y, w, h, bg = '#0B2545') { ctx.fillStyle = '#000'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12); ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); }
  function linhas(txt, cx, y, font, fill, maxW, lh, stroke = '#0B1730') { // quebra em linhas e centraliza
    ctx.font = font; const ws = txt.split(' '), out = []; let l = '';
    for (const w of ws) { const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > maxW && l) { out.push(l); l = w; } else l = t; } out.push(l);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; out.forEach((s, i) => outlined(s, cx, y + i * lh, font, fill, stroke)); return y + out.length * lh;
  }
  function marca() { // assinatura discreta no rodapé (acima da barra de resposta do Instagram)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; outlined('GUARAPARI PIXEL · link na bio', W / 2, 1610, T(22), '#FFD166', '#0B1730', 8);
  }
  function escurecer(a = 0.35) { ctx.fillStyle = `rgba(5,12,30,${a})`; ctx.fillRect(0, 0, W, H); }
  function vinheta() { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,15,35,.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  const toScreen = (x, y) => { const v = GP.view(), s = v.s; return [x * s - Math.round(v.cam.x * s), y * s - Math.round(v.cam.y * s)]; };
  function etiquetas(pred, max = 8) {
    const placed = []; let n = 0; ctx.font = F(28, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [m, st] of gente.cur) {
      if (n >= max || st.hidden || !pred(m)) continue;
      const [sx, sy] = toScreen(st.x, st.y - 9); if (sx < 80 || sx > W - 80 || sy < 600 || sy > 1450) continue;
      const w = ctx.measureText('@' + m.u).width + 20, r = { x: sx - w / 2, y: sy - 40, w, h: 40 };
      if (placed.some(q => r.x < q.x + q.w + 4 && r.x + r.w + 4 > q.x && r.y < q.y + q.h + 2 && r.y + r.h + 2 > q.y)) continue;
      placed.push(r); n++; ctx.fillStyle = 'rgba(11,23,48,.88)'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = '#FFFFFF'; ctx.fillText('@' + m.u, sx, r.y + 21);
    }
  }
  function cena({ x, y, z, hora = 10.5, patch }) {
    GP.setStatic(hd.canvas); GP.hour(hora);
    gente.update(hora * 3600, false, 3);
    patch?.();
    GP.cameraRaw(x, y, z); GP.render(3);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
  }
  const semCampanha = () => { for (const [m, st] of gente.cur) if (st.sign && !candU.has(m.u)) st.hidden = true; };

  const ARTES = [
    { id: 'story03-00-saiu', f() { // saiu episódio novo (quando não dá pra repostar o Reels)
      cena({ x: camara.x + camara.w / 2, y: camara.y + camara.h - 0.4, z: 12, patch() { for (const [m, st] of gente.cur) if (st.sign && !candU.has(m.u)) st.hidden = true; } });
      escurecer(0.3); vinheta();
      pill('NOVO EPISÓDIO', W / 2, 250, '#E63946', '#FFFFFF', 46);
      outlined('EP. 03', W / 2, 400, T(90), '#FFD166');
      outlined('ESSA CIDADE', W / 2, 540, T(52), '#FFFFFF'); outlined('NÃO TEM PREFEITO.', W / 2, 630, T(52), '#FFFFFF');
      linhas('5 candidatos · só morador vota · urna fecha sexta 22h', W / 2, 1180, F(36, 800), '#FFFFFF', 940, 50);
      pill('Assiste no perfil 👆', W / 2, 1320, '#FFD166', '#0B1730', 46);
      marca(); } },
    { id: 'story03-01-posto', f() { // vocês pediram, tá pronto
      cena({ x: posto.x + posto.w / 2, y: posto.y + posto.h - 0.6, z: 11 }); vinheta();
      etiquetas(m => PROF[m.p]?.setor === 'saude', 5);
      outlined('VOCÊS PEDIRAM.', W / 2, 300, T(58), '#FFFFFF'); outlined('TÁ PRONTO.', W / 2, 400, T(58), '#FFD166');
      pill('O Posto de Saúde foi votado aqui nos Stories', W / 2, 520, '#E63946', '#FFFFFF', 34);
      marca(); } },
    { id: 'story03-02-equipe', f() { // a equipe de verdade
      cena({ x: posto.x + posto.w / 2, y: posto.y + 1, z: 6 }); escurecer(0.72);
      outlined('QUEM TRABALHA', W / 2, 260, T(50), '#FFFFFF'); outlined('NO POSTO', W / 2, 340, T(50), '#FFD166');
      ctx.textAlign = 'center'; outlined(`${saude.length} moradores de verdade 👩‍⚕️`, W / 2, 430, F(44), '#B8E0D2');
      const lista = saude.slice(0, 8), top = 500, rh = 112;
      lista.forEach((m, i) => {
        const y = top + i * rh; box(110, y, 860, rh - 14, i % 2 ? '#0B2545' : '#13315C');
        retrato(ctx, 124, y + 6, 5.4, m.look);
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F(36, 800); ctx.fillStyle = '#FFFFFF'; ctx.fillText('@' + m.u, 210, y + 32);
        ctx.font = F(30, 700); ctx.fillStyle = '#FFD166'; ctx.fillText(`${m.pt || PROF[m.p]?.nome || ''}${m.bt ? ' · ' + m.bt : ''}`.slice(0, 40), 210, y + 72);
      });
      linhas('É da saúde? Comenta NOME + PROFISSÃO no último post e vem trabalhar aqui.', W / 2, 1440, F(38, 800), '#FFFFFF', 900, 52);
      marca(); } },
    { id: 'story03-03-vago', f() { // o suspense das 12h
      cena({ x: camara.x + camara.w / 2, y: camara.y + camara.h - 0.6, z: 12, patch() { for (const [m, st] of gente.cur) if (st.sign) st.hidden = true; } });
      escurecer(0.45); vinheta();
      const s = 26, cx = W / 2, top = 520, px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(cx + x * s, top + y * s, w * s, h * s); };
      px(-6, 2, 12, 12, '#8E3B46'); px(-5, 3, 10, 10, '#B04A5A'); px(-7, 14, 14, 3, '#6B2E38'); px(-6, 17, 2, 8, '#4A1F27'); px(4, 17, 2, 8, '#4A1F27'); px(-8, 9, 2, 7, '#6B2E38'); px(6, 9, 2, 7, '#6B2E38');
      ctx.fillStyle = '#000'; ctx.fillRect(cx - 5.5 * s, top + 8 * s, 11 * s, 5 * s); ctx.fillStyle = '#E63946'; ctx.fillRect(cx - 5 * s, top + 8.5 * s, 10 * s, 4 * s);
      ctx.font = PX(62); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('VAGO', cx, top + 10.6 * s);
      outlined('ESSA CIDADE', W / 2, 280, T(52), '#FFFFFF'); outlined('TEM UM PROBLEMA.', W / 2, 370, T(52), '#FFD166');
      pill('Saiu o Ep. 03: assiste até o final', W / 2, 1300, '#0B2545', '#FFFFFF', 40);
      marca(); } },
    { id: 'story03-04-quiz-promessas', f() { // fundo do quiz
      cena({ x: camara.x + camara.w / 2, y: camara.y + camara.h + 0.6, z: 11, patch: semCampanha }); escurecer(0.55);
      outlined('5 CANDIDATOS.', W / 2, 270, T(54), '#FFFFFF'); outlined('UMA PROMESSA', W / 2, 360, T(54), '#FFD166'); outlined('ABSURDA.', W / 2, 450, T(54), '#FFD166');
      const cw = 196, x0 = W / 2 - (cands.length * cw) / 2;
      cands.forEach((c, j) => { const x = x0 + j * cw + 8, y = 540; box(x, y, cw - 16, 290);
        retrato(ctx, x + (cw - 16) / 2 - 55, y + 10, 10, c.m.look);
        ctx.fillStyle = '#FFD166'; ctx.fillRect(x, y + 176, cw - 16, 56); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = PX(34); ctx.fillStyle = '#0B1730'; ctx.fillText(String(c.num), x + (cw - 16) / 2, y + 206);
        ctx.font = F(28, 800); ctx.fillStyle = '#FFFFFF'; ctx.fillText(c.n.length > 9 ? c.n.slice(0, 8) + '…' : c.n, x + (cw - 16) / 2, y + 262); });
      linhas('Qual dessas é promessa REAL? 👇', W / 2, 920, F(46, 800), '#FFFFFF', 940, 60);
      linhas('A resposta tá no episódio novo 👀', W / 2, 1500, F(34, 700), '#B8E0D2', 940, 46);
      marca(); } },
    { id: 'story03-06-candidatos', f() { // quem é quem
      cena({ x: camara.x + camara.w / 2, y: camara.y + camara.h + 0.4, z: 13, patch: semCampanha }); escurecer(0.6);
      outlined('ELEIÇÃO PRA', W / 2, 230, T(50), '#FFFFFF'); outlined('PREFEITO', W / 2, 310, T(50), '#FFD166');
      const top = 380, rh = 196;
      cands.forEach((c, i) => { const y = top + i * rh; box(90, y, 900, rh - 20, i % 2 ? '#0B2545' : '#13315C');
        retrato(ctx, 104, y + 10, 9.6, c.m.look);
        ctx.fillStyle = '#FFD166'; ctx.fillRect(230, y + 18, 110, 64); ctx.font = PX(34); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#0B1730'; ctx.fillText(String(c.num), 285, y + 52);
        ctx.textAlign = 'left'; ctx.font = F(40, 800); ctx.fillStyle = '#FFFFFF'; ctx.fillText(c.n, 360, y + 44);
        ctx.font = F(26, 700); ctx.fillStyle = '#8ECAE6'; ctx.fillText('@' + c.u, 360, y + 82);
        ctx.font = F(27, 700); ctx.fillStyle = '#FFD166';
        const ws = ('Promessa: ' + c.promessa.replace(/^"|"$/g, '')).split(' '), ls = []; let l = '';
        for (const w of ws) { const tt = l ? l + ' ' + w : w; if (ctx.measureText(tt).width > 600 && l) { ls.push(l); l = w; } else l = tt; } ls.push(l);
        ls.slice(0, 2).forEach((t2, k) => ctx.fillText(t2, 360, y + 122 + k * 32)); });
      pill('Comenta VOTO + número no post', W / 2, 1400, '#E63946', '#FFFFFF', 40);
      linhas('Só morador vota · urna fecha sexta 22h', W / 2, 1500, F(34, 800), '#FFFFFF', 940, 46);
      marca(); } },
    { id: 'story03-08-decreto', f() { // caixinha: o primeiro decreto (Câmara à noite)
      cena({ x: camara.x + camara.w / 2, y: camara.y + camara.h - 0.2, z: 12, hora: 21.2, patch() { for (const [m, st] of gente.cur) if (st.sign) st.hidden = true; } });
      vinheta();
      outlined('O NOVO PREFEITO', W / 2, 280, T(48), '#FFFFFF'); outlined('VAI ASSINAR', W / 2, 360, T(48), '#FFFFFF'); outlined('UM DECRETO.', W / 2, 440, T(48), '#FFD166');
      linhas('Qual deve ser o PRIMEIRO? As melhores respostas aparecem no próximo episódio 👇', W / 2, 1380, F(38, 800), '#FFFFFF', 920, 52);
      marca(); } },
    { id: 'story03-09-proxima-obra', f() { // enquete: o próximo prédio
      const lx = vazio.x + 1, ly = vazio.y + 1;
      extra = (c, t, P) => { // placa de obra no lote vazio
        const x = vazio.x * TS, y = vazio.y * TS;
        P(x, y, 16, 16, '#C9A66B'); for (let k = 0; k < 16; k += 4) { P(x + k, y, 2, 1, '#E8A33D'); P(x + k + 2, y, 2, 1, '#1B1B1B'); P(x + k, y + 15, 2, 1, '#E8A33D'); P(x + k + 2, y + 15, 2, 1, '#1B1B1B'); }
        P(x + 3, y + 2, 10, 7, '#FFFFFF'); P(x + 3, y + 2, 10, 2, '#E63946'); P(x + 5, y + 5, 6, 1, '#555'); P(x + 5, y + 7, 4, 1, '#555'); P(x + 7, y + 9, 1, 5, '#5A3A22');
        P(x + 11, y + 10, 3, 3, '#E8A33D'); P(x + 2, y + 11, 4, 2, '#9AA3AD');
      };
      cena({ x: lx, y: ly, z: 12 }); extra = null; vinheta();
      outlined('DEPOIS DO POSTO,', W / 2, 280, T(48), '#FFFFFF'); outlined('A CIDADE', W / 2, 360, T(48), '#FFFFFF'); outlined('CONSTRÓI…', W / 2, 440, T(48), '#FFD166');
      pill('Vocês decidem 👇', W / 2, 1400, '#FF8C42', '#0B1730', 44);
      marca(); } },
    { id: 'story03-10-batman', f() { // quiz: onde mora o Batman
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0B1730'; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { const x = (i * 197) % W, y = (i * 331) % 1300; ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.5)' : '#FFD166'; ctx.fillRect(x, y, 6, 6); }
      ctx.fillStyle = 'rgba(255,209,102,.15)'; ctx.beginPath(); ctx.moveTo(W / 2 - 40, 1700); ctx.lineTo(W / 2 - 420, 300); ctx.lineTo(W / 2 + 420, 300); ctx.lineTo(W / 2 + 40, 1700); ctx.fill();
      if (batman) retrato(ctx, W / 2 - 220, 560, 40, batman.look, false);
      outlined('VOCÊ VIU ELE', W / 2, 260, T(52), '#FFFFFF'); outlined('NO VÍDEO.', W / 2, 345, T(52), '#FFFFFF'); outlined('ONDE ELE MORA?', W / 2, 440, T(52), '#FFD166');
      if (batman) { ctx.textAlign = 'center'; outlined('@' + batman.u, W / 2, 1250, F(44), '#FFFFFF'); }
      marca(); } },
  ];

  window.STORIES = { ids: ARTES.map(a => a.id), draw: i => ARTES[i].f() };
  if (params.has('render')) {
    for (const a of ARTES) {
      a.f();
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      await fetch(`/__save/${a.id}.png`, { method: 'POST', body: blob });
      document.title = 'arte ' + a.id;
    }
    document.title = 'stories ok'; return;
  }
  ARTES[Number(params.get('i') || 0)].f();
}
