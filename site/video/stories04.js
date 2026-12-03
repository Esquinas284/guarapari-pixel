// Artes de quinta 03/12 (dia do Gothampari e do QG): Stories 1080x1920 e carrossel 1080x1350 (desenhado na faixa y 285–1635 e recortado depois).
// Abrir: /?video=manual&ep=stories04&render   (ou &i=N pra ver uma)
import { LANDMARKS, AREAS_INFO } from '../js/config.js';
import { paintStatic } from '../js/paint.js';
import { Gente } from '../js/gente.js';
import { retrato, lookPadrao, desenharBonecoHD, visualDoMorador } from '../js/boneco.js';

const L = Object.fromEntries([...AREAS_INFO, ...LANDMARKS].map(l => [l.id, l]));
// ranking de XP do servidor às 13h (só o apelido que a pessoa escolheu)
const TOP = [['@jdue_01ofc', 18], ['@godzilla_evolved_ofc', 16], ['@paulottauil', 12], ['Joao', 11], ['Yago', 10], ['@o.yagoporto', 10], ['@guilhermedavisoares', 10], ['Lanes_delanes', 9], ['Miguel.professor', 8], ['@gabi_gol107', 7]];
let SEGUIDORES = 660; const META = 1000;

export async function start(GP) {
  const params = new URLSearchParams(location.search);
  const { world, live, ctx, canvas, city, info, stats } = GP.state();
  try { await Promise.all([document.fonts.load('800 66px Montserrat'), document.fonts.load('900 66px Montserrat'), document.fonts.load('64px "Press Start 2P"')]); } catch {}
  const W = canvas.width, H = canvas.height;
  const fund = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador).map(m => m.n);
  const hd = paintStatic(world, stats, city.populacao, fund, { fences: true, hd: 2 });
  const gente = new Gente(world, city, hd.info || info);
  live.extra = (c, t, P, v) => gente.draw(c, t, P, v);
  const mor = u => city.moradores.find(m => '@' + m.u === u);
  const V = ['#FF8C42', '#2EC4B6', '#8E6CCF', '#E63946', '#27AE60'];
  const lookDe = (nome, i) => mor(nome)?.look || { ...lookPadrao(), shirt: V[i % V.length], hs: ['cacheado', 'curto', 'longo', 'moicano'][i % 4] };
  const policiais = city.moradores.filter(m => /polic/i.test(`${m.p} ${m.pt || ''}`));
  if (city.populacao) SEGUIDORES = city.populacao; // número ao vivo
  const API = params.has('api'); // versão pra publicar pela API: sem espaço de figurinha (a API não põe figurinha)
  const cands = (city.eleicao?.candidatos || []);
  const pctDe = u => { const el = city.eleicao, c = el?.candidatos?.find(x => x.u === u); return el?.total && c ? Math.round(c.votos / el.total * 100) : 0; }; // parcial ao vivo do cidade.json

  const OPC_QUIZ = ['A areia monazítica', 'A água do mar é termal', 'Tem o maior hospital do ES', 'O ar puro das montanhas'];
  function opcoes(y, certa) { OPC_QUIZ.forEach((o, i) => { const yy = y + i * 128; const ok = certa && i === 0;
    box(140, yy, 800, 104, ok ? '#27AE60' : '#13315C'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F(40, 900); ctx.fillStyle = ok ? '#FFFFFF' : '#FFD166'; ctx.fillText('ABCD'[i], 176, yy + 54);
    ctx.font = F(38, 800); ctx.fillStyle = '#FFFFFF'; ctx.fillText(o + (ok ? '  ✅' : ''), 240, yy + 54); ctx.globalAlpha = 1; });
    if (!certa) linhas('Resposta no story das 16h 👀', W / 2, y + 4 * 128 + 30, F(36, 800), '#FFD166', 900, 48); }
  // ---------- desenho 2D ----------
  const F = (size, w = 800) => `${w} ${size}px Montserrat`;
  const T = size => F(Math.round(size * 1.45), 900);
  const PX = size => `${size}px "Press Start 2P"`;
  const outlined = (text, x, y, font, fill, stroke = '#0B1730', lw = 14) => { ctx.font = font; ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y); };
  function pill(text, cx, cy, bg = '#0B2545', fg = '#FFFFFF', size = 44) {
    ctx.font = F(size); const w = ctx.measureText(text).width + 60, h = size + 38;
    ctx.fillStyle = '#000'; ctx.fillRect(cx - w / 2 - 6, cy - h / 2 - 6, w + 12, h + 12); ctx.fillStyle = bg; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, cx, cy + 3);
  }
  function box(x, y, w, h, bg = '#0B2545') { ctx.fillStyle = '#000'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12); ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); }
  function linhas(txt, cx, y, font, fill, maxW, lh, stroke = '#0B1730') {
    ctx.font = font; const ws = txt.split(' '), out = []; let l = '';
    for (const w of ws) { const t = l ? l + ' ' + w : w; if (ctx.measureText(t).width > maxW && l) { out.push(l); l = w; } else l = t; } out.push(l);
    out.forEach((s, i) => outlined(s, cx, y + i * lh, font, fill, stroke, 10)); return y + out.length * lh;
  }
  // área do adesivo do Instagram: tracejado discreto pra você saber onde colar (some atrás do adesivo)
  function adesivo(y, h = 300, txt = 'adesivo aqui', alt = null) { if (API) { if (alt) alt(y, h); return; } ctx.save(); ctx.setLineDash([18, 14]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.strokeRect(150, y, W - 300, h); ctx.restore(); ctx.font = F(26, 700); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, W / 2, y + h / 2); }
  function marca(y = 1610) { outlined('GUARAPARI PIXEL · link na bio', W / 2, y, T(22), '#FFD166', '#0B1730', 8); }
  function escurecer(a = 0.35, cor = '5,12,30') { ctx.fillStyle = `rgba(${cor},${a})`; ctx.fillRect(0, 0, W, H); }
  function vinheta() { const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,15,35,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  function cena({ x, y, z, hora = 10.5 }) { GP.setStatic(hd.canvas); GP.hour(hora); gente.update(hora * 3600, false, 3); GP.cameraRaw(x, y, z); GP.render(3); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; }
  // o emblema do Morcego das Ondas (nosso, não é o do Batman): morcego em pixel sobre uma onda, dentro de um anel turquesa
  function emblema(cx, cy, r, brilho = true) {
    if (brilho) { const g = ctx.createRadialGradient(cx, cy, r * .2, cx, cy, r * 2.4); g.addColorStop(0, 'rgba(100,233,211,.55)'); g.addColorStop(1, 'rgba(100,233,211,0)'); ctx.fillStyle = g; ctx.fillRect(cx - r * 2.5, cy - r * 2.5, r * 5, r * 5); }
    ctx.fillStyle = '#0B1730'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.lineWidth = r * .12; ctx.strokeStyle = '#64E9D3'; ctx.stroke();
    const s = r / 9, B = ['....X.....X....', '....XX...XX....', 'X...XXXXXXX...X', 'XX..XXXXXXX..XX', 'XXXXXXXXXXXXXXX', 'XXXXXXXXXXXXXXX', '.XXXXXXXXXXXXX.', '..XX..XXX..XX..', '.......X.......'];
    ctx.fillStyle = '#64E9D3'; B.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') ctx.fillRect(cx + (i - 7.5) * s, cy + (j - 6) * s, s + .5, s + .5); }));
    ctx.strokeStyle = '#FFD166'; ctx.lineWidth = s * 1.1; ctx.beginPath(); for (let i = 0; i <= 30; i++) { const x = cx - r * .62 + i / 30 * r * 1.24; ctx.lineTo(x, cy + r * .52 + Math.sin(i / 30 * Math.PI * 3) * s * 1.2); } ctx.stroke();
  }
  function noiteGotham(lugar, z = 10, alvo = 0.55) { cena({ x: lugar.x + lugar.w / 2, y: lugar.y + lugar.h - 0.3, z, hora: 22.5 }); escurecer(alvo, '20,8,40'); vinheta(); }
  function barraMeta(y) {
    const x = 120, w = W - 240, k = SEGUIDORES / META;
    box(x, y, w, 70, '#0B1730'); const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#27AE60'); g.addColorStop(1, '#FFD166'); ctx.fillStyle = g; ctx.fillRect(x + 6, y + 6, (w - 12) * k, 58);
    ctx.font = F(36, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#0B1730'; ctx.fillText(`${SEGUIDORES}`, x + (w - 12) * k / 2, y + 37); ctx.fillStyle = '#FFFFFF'; ctx.fillText('1000', x + w - 70, y + 37);
  }
  const orla = { x: (world.coast[121] || 60) + 2, y: 121, w: 1, h: 1 };

  const ARTES = [
    // ===================== STORIES =====================
    { id: 'story04-01-meta', f() {
      cena({ x: orla.x, y: orla.y, z: 9, hora: 13.5 }); escurecer(0.3); vinheta();
      outlined('BOA TARDE,', W / 2, 270, T(54), '#FFFFFF'); outlined('GUARAPARI ☀️', W / 2, 360, T(54), '#FFD166');
      pill('META DE HOJE: 1000 MORADORES', W / 2, 500, '#E63946', '#FFFFFF', 40); barraMeta(590);
      linhas('Cada seguidor vira morador da cidade. Bora bater 1000 hoje?', W / 2, 760, F(40, 800), '#FFFFFF', 900, 54);
      adesivo(1050, 260, 'adesivo SLIDER 🔥 aqui', (y, h) => { pill('MANDA PRA 3 AMIGOS 👇', W / 2, y + h / 2, '#FFD166', '#0B1730', 46); }); marca(); } },
    { id: 'story04-02-quiz', f() {
      const ap = L['areia-preta']; cena({ x: ap.x + ap.w / 2, y: ap.y + ap.h / 2, z: 10, hora: 14 }); escurecer(0.45); vinheta();
      outlined('QUIZ DE', W / 2, 270, T(54), '#FFFFFF'); outlined('GUARAPARI 🧠', W / 2, 360, T(54), '#FFD166');
      linhas('Guarapari é chamada de CIDADE SAÚDE. Por quê?', W / 2, 500, F(46, 800), '#FFFFFF', 920, 60);
      adesivo(720, 520, 'adesivo QUIZ aqui', (y) => opcoes(y, false)); linhas('Duvido você acertar 😏 Os enigmas de Gothampari são assim. Hoje 19h 🦇', W / 2, 1380, F(36, 800), '#B8E0D2', 920, 48); marca(); } },
    { id: 'story04-02b-resposta', f() {
      const ap = L['areia-preta']; cena({ x: ap.x + ap.w / 2, y: ap.y + ap.h / 2, z: 11, hora: 15.5 }); escurecer(0.5); vinheta();
      outlined('RESPOSTA', W / 2, 270, T(58), '#FFD166'); linhas('Por que CIDADE SAÚDE?', W / 2, 380, F(46, 800), '#FFFFFF', 920, 60);
      opcoes(470, true);
      linhas('As areias monazíticas de Guarapari, levemente radioativas, ficaram famosas pelos banhos de areia que diziam fazer bem à saúde. Daí o apelido.', W / 2, 1060, F(36, 800), '#FFFFFF', 900, 50);
      linhas('Acertou? Os enigmas de Gothampari são assim. Hoje 19h 🦇', W / 2, 1400, F(36, 800), '#B8E0D2', 920, 48); marca(); } },
    { id: 'story04-03-vilao', f() {
      noiteGotham(L.radium, 10, 0.5); emblema(W / 2, 760, 170);
      outlined('HOJE À NOITE,', W / 2, 270, T(52), '#FFFFFF'); outlined('GUARAPARI', W / 2, 360, T(52), '#FFFFFF'); outlined('VIRA GOTHAMPARI', W / 2, 450, T(52), '#64E9D3');
      linhas('Um vilão roubou a luz do farol da Escalvada. Trailer às 15h30 👀', W / 2, 1000, F(40, 800), '#FFFFFF', 900, 54); pill('💸 1º QUE ZERAR = R$10 NO PIX', W / 2, 1125, '#FFD166', '#0B1730', 44);
      adesivo(1200, 260, 'adesivo CONTAGEM (Trailer 15h30)', (y, h) => { pill('TRAILER HOJE · 15H30', W / 2, y + h / 2 - 50, '#64E9D3', '#05070F', 50); linhas('Ativa o sininho do perfil 🔔', W / 2, y + h / 2 + 70, F(36, 800), '#FFFFFF', 900, 48); }); marca(); } },
    { id: 'story04-04-adicione', f() {
      cena({ x: orla.x, y: orla.y, z: 12, hora: 15.5 }); escurecer(0.35); vinheta();
      outlined('MOSTRA SEU', W / 2, 260, T(56), '#FFFFFF'); outlined('BONECO 👇', W / 2, 355, T(56), '#FFD166');
      box(240, 470, 600, 600, '#13315C'); retrato(ctx, 300, 500, 34, { ...lookPadrao(), shirt: '#2EC4B6', hs: 'cacheado', hatT: 'bone', hatColor: '#FFD166' }, false);
      ctx.save(); ctx.setLineDash([22, 16]); ctx.lineWidth = 6; ctx.strokeStyle = '#FFD166'; ctx.strokeRect(240, 470, 600, 600); ctx.restore();
      pill('MEU BONECO EM GUARAPARI PIXEL', W / 2, 1130, '#FFD166', '#0B1730', 34);
      adesivo(1230, 230, 'adesivo ADICIONE O SEU aqui', (y, h) => { pill('EU REPOSTO OS MELHORES 🔁', W / 2, y + h / 2, '#E63946', '#FFFFFF', 44); }); linhas('Print do seu boneco no jogo · marca @guaraparipixel', W / 2, 1520, F(32, 800), '#FFFFFF', 920, 44); marca(1640); } },
    { id: 'story04-05-contagem', f() {
      noiteGotham(L.radium, 11, 0.55); emblema(W / 2, 700, 150);
      outlined('GOTHAMPARI', W / 2, 280, T(62), '#64E9D3'); outlined('ABRE 19H', W / 2, 390, T(62), '#FFFFFF');
      linhas('5 fases · 1 vilão · o 1º que zerar aparece no próximo episódio + R$10 no Pix', W / 2, 950, F(38, 800), '#FFFFFF', 920, 52);
      adesivo(1130, 260, 'adesivo CONTAGEM (19h)', (y, h) => { box(W / 2 - 260, y + 20, 520, 200, '#0B1730'); outlined('19:00', W / 2, y + 122, T(96), '#FFD166'); }); linhas(API ? 'Ativa o sininho do perfil pra não perder a largada 🔔' : 'Toca em LEMBRAR que eu te aviso na largada', W / 2, 1460, F(32, 800), '#B8E0D2', 920, 44); marca(); } },
    { id: 'story04-05b-quase', f() {
      noiteGotham(L.radium, 11, 0.5); emblema(W / 2, 760, 175);
      pill('⏰ FALTAM 10 MINUTOS', W / 2, 230, '#E63946', '#FFFFFF', 46);
      outlined('GOTHAMPARI', W / 2, 360, T(70), '#64E9D3'); outlined('VAI ABRIR', W / 2, 465, T(70), '#FFFFFF');
      pill('💸 R$10 NO PIX', W / 2, 1010, '#FFD166', '#0B1730', 66);
      linhas('pro 1º que concluir os 5 desafios do Batman', W / 2, 1120, F(40, 800), '#FFFFFF', 900, 54);
      linhas('Enigmas · Beco · Telhados · Cofre · Dr. Maré', W / 2, 1250, F(32, 700), '#8ECAE6', 900, 44);
      pill('Entra com teu @ pra valer ✅', W / 2, 1380, '#0B2545', '#FFFFFF', 40);
      linhas('Prêmio vai pra um adulto responsável por você', W / 2, 1480, F(26, 700), '#FFFFFF', 900, 36);
      linhas('guaraparipixel.vercel.app', W / 2, 1585, F(36, 800), '#FFD166', 900, 46); } },
    { id: 'story04-06-abriu', f() {
      noiteGotham(L.radium, 12, 0.4); emblema(W / 2, 640, 165);
      outlined('ABRIU 🦇', W / 2, 270, T(80), '#FFD166'); outlined('CORRE!', W / 2, 390, T(80), '#FFFFFF'); pill('💸 1º QUE ZERAR LEVA R$10 NO PIX', W / 2, 865, '#FFD166', '#0B1730', 42);
      linhas('Entra no jogo → vai até o Radium → desce no porão', W / 2, 950, F(40, 800), '#FFFFFF', 900, 54);
      adesivo(1110, 220, 'adesivo LINK aqui', (y, h) => { pill('LINK NA BIO 👆', W / 2, y + 60, '#FFD166', '#0B1730', 52); linhas('guaraparipixel.vercel.app', W / 2, y + 170, F(40, 900), '#FFFFFF', 900, 50); }); linhas('Zerou? Salva a foto e posta marcando @guaraparipixel', W / 2, 1430, F(34, 800), '#64E9D3', 920, 46); marca(); } },
    { id: 'story04-07-qg', f() {
      const q = L['qg-policia']; cena({ x: q.x + q.w / 2, y: q.y + q.h + 0.4, z: 12, hora: 18 }); vinheta();
      ctx.fillStyle = 'rgba(230,57,70,.16)'; ctx.fillRect(0, 0, W / 2, H); ctx.fillStyle = 'rgba(46,134,193,.18)'; ctx.fillRect(W / 2, 0, W / 2, H);
      pill('🚨 CHAMADA GERAL', W / 2, 240, '#E63946', '#FFFFFF', 46);
      outlined(`${policiais.length} DE VOCÊS`, W / 2, 380, T(56), '#FFFFFF'); outlined('SÃO POLICIAIS.', W / 2, 470, T(56), '#FFFFFF'); outlined('O QG ABRIU.', W / 2, 570, T(56), '#FFD166');
      linhas('Ao lado da Câmara: perseguição, abordagem, investigação e 13 patentes até CORONEL', W / 2, 1260, F(36, 800), '#FFFFFF', 920, 48);
      pill('Seu nome tá no mural? 👮', W / 2, 1450, '#0B2545', '#FFFFFF', 40); marca(); } },
    { id: 'story04-08-eleicao', f() {
      const cam = L.camara; cena({ x: cam.x + cam.w / 2, y: cam.y + cam.h + 0.4, z: 12, hora: 20.5 }); escurecer(0.6);
      outlined('URNA FECHA', W / 2, 260, T(56), '#FFFFFF'); outlined('AMANHÃ 22H', W / 2, 350, T(56), '#FFD166');
      const p = [['Paulo', '@paulottauil', pctDe('paulottauil'), '#27AE60'], ['Godzilla', '@godzilla_evolved_ofc', pctDe('godzilla_evolved_ofc'), '#E63946'], ['Dav', '@davxz_h4', pctDe('davxz_h4'), '#8E6CCF'], ['Pedro', '@joaopedrolopes2024', pctDe('joaopedrolopes2024'), '#2E86C1']];
      p.forEach(([n, u, v, c], i) => { const y = 470 + i * 150; box(110, y, 860, 120); ctx.fillStyle = c; ctx.fillRect(110, y, 860 * v / 100, 120);
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F(42, 900); ctx.fillStyle = '#FFFFFF'; ctx.fillText(n, 140, y + 44); ctx.font = F(26, 700); ctx.fillText(u, 140, y + 88);
        ctx.textAlign = 'right'; ctx.font = F(52, 900); ctx.fillText(v + '%', 940, y + 62); });
      adesivo(1100, 280, 'adesivo ENQUETE "Quem leva?"', (y, h) => { pill('QUEM LEVA? 👇', W / 2, y + h / 2, '#FFD166', '#0B1730', 56); }); linhas('Só morador vota · comenta VOTO + número no post da eleição', W / 2, 1460, F(32, 800), '#FFFFFF', 920, 44); marca(); } },
    { id: 'story04-09-faltam', f() {
      cena({ x: orla.x, y: orla.y, z: 9, hora: 22.8 }); escurecer(0.35); vinheta();
      outlined('FALTAM', W / 2, 330, T(70), '#FFFFFF'); box(290, 430, 500, 230, '#FFD166'); if (params.has('modelo')) {} /* o robô escreve o número na hora (ffmpeg) */ else if (API) outlined(String(Math.max(0, META - SEGUIDORES)), W / 2, 548, T(120), '#0B1730', '#FFFFFF', 10); else { ctx.font = F(26, 700); ctx.fillStyle = '#0B1730'; ctx.textAlign = 'center'; ctx.fillText('(escreve o número aqui)', W / 2, 545); }
      outlined('PRA 1000!', W / 2, 760, T(70), '#FFD166');
      linhas('Marca 1 amigo que ainda não segue. Se bater 1000 hoje, todo mundo que jogou ganha o título FUNDADOR 1K 🏅', W / 2, 920, F(38, 800), '#FFFFFF', 920, 52);
      adesivo(1250, 220, 'adesivo MENÇÃO / LINK'); marca(); } },
    { id: 'story04-10-premio', f() {
      noiteGotham(L.radium, 11, 0.5);
      outlined('QUEM VAI SER', W / 2, 270, T(58), '#FFFFFF'); outlined('O 1º?', W / 2, 380, T(96), '#FFD166');
      box(140, 500, 800, 330, '#0B1730'); outlined('R$10', W / 2, 640, T(150), '#64E9D3', '#05070F', 12); outlined('NO PIX', W / 2, 770, T(60), '#FFFFFF');
      linhas('Pro 1º que zerar as 5 fases do Gothampari. Quem chegar logo depois aparece no próximo episódio 🎬', W / 2, 950, F(38, 800), '#FFFFFF', 900, 52);
      linhas('O servidor marca a hora exata de quem zera. Sem empate, sem jeitinho.', W / 2, 1150, F(32, 700), '#FFD166', 900, 44);
      pill('Entra com teu @ pra valer ✅', W / 2, 1330, '#E63946', '#FFFFFF', 42);
      linhas('Prêmio vai pra um adulto responsável por você', W / 2, 1450, F(26, 700), '#FFFFFF', 900, 36); marca(); } },
    { id: 'story04-11-campeao', f() {
      const u = (params.get('u') || 'fulano').replace(/^@/, ''), tempo = params.get('tempo') || '', m = city.moradores.find(x => x.u === u);
      noiteGotham(L.radium, 12, 0.45); emblema(W / 2, 880, 250);
      pill('🏆 TEMOS CAMPEÃO', W / 2, 250, '#FFD166', '#0B1730', 52);
      outlined('1º A ZERAR', W / 2, 390, T(64), '#FFFFFF'); outlined('GOTHAMPARI', W / 2, 480, T(64), '#64E9D3');
      const modelo = params.has('modelo'); // base pro robô: ele escreve o @ e o tempo com o ffmpeg
      if (m && !modelo) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(W / 2, 1185); ctx.scale(46, 46); desenharBonecoHD(ctx, 0, 0, visualDoMorador(m), 0, {}); ctx.restore(); }
      if (!modelo) outlined('@' + u, W / 2, 1250, T(u.length > 16 ? 44 : 56), '#FFD166');
      if (tempo && !modelo) linhas('zerou em ' + tempo, W / 2, 1335, F(36, 800), '#FFFFFF', 900, 48);
      pill('💸 R$10 NO PIX GARANTIDO', W / 2, 1450, '#27AE60', '#FFFFFF', 44);
      linhas('Quem vem depois ainda aparece no próximo episódio. Bora!', W / 2, 1550, F(30, 700), '#FFFFFF', 900, 40); } },
    // pódio dos 3 primeiros a zerar: &u1=@&t1=6:19&u2=…&t2=…&u3=…&t3=… (boneco do morador; quem não é morador ganha um pelo @)
    { id: 'story04-12-podio', f() {
      const P3 = [1, 2, 3].map(k => { const u = (params.get('u' + k) || '').replace(/^@/, ''); return u ? { u, t: params.get('t' + k) || '', m: city.moradores.find(x => x.u === u) } : null; });
      noiteGotham(L.radium, 12, 0.55); emblema(W / 2, 640, 130);
      pill('🦇 GOTHAMPARI · NOITE 1', W / 2, 230, '#64E9D3', '#0B1730', 44);
      outlined('PÓDIO', W / 2, 370, T(86), '#FFD166'); outlined('os 3 primeiros a zerar', W / 2, 470, F(44, 900), '#FFFFFF', '#0B1730', 10);
      const base = 1480, cores = { 1: ['#FFD166', '#C99A2E'], 2: ['#DDE6EE', '#9AA9B8'], 3: ['#E0915A', '#A65F2E'] };
      const blocos = [{ k: 2, x: 70, w: 310, topo: 1235, esc: 25 }, { k: 1, x: 385, w: 310, topo: 1110, esc: 29 }, { k: 3, x: 700, w: 310, topo: 1300, esc: 25 }];
      for (const b of blocos) {
        const p = P3[b.k - 1], cx = b.x + b.w / 2, [c1, c2] = cores[b.k];
        if (b.k === 1) { const g = ctx.createRadialGradient(cx, b.topo - 200, 20, cx, b.topo - 200, 330); g.addColorStop(0, 'rgba(255,209,102,.5)'); g.addColorStop(1, 'rgba(255,209,102,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 340, b.topo - 540, 680, 680); }
        // degrau com tampo claro e frente em degradê
        ctx.fillStyle = '#000'; ctx.fillRect(b.x - 6, b.topo - 6, b.w + 12, base - b.topo + 12);
        const g = ctx.createLinearGradient(0, b.topo, 0, base); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(b.x, b.topo, b.w, base - b.topo);
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(b.x, b.topo, b.w, 14);
        const baixo = base - b.topo < 250, yNum = b.topo + (baixo ? 55 : 85), yNome = b.topo + (baixo ? 122 : 170);
        outlined(b.k + 'º', cx, yNum, T(b.k === 1 ? 70 : baixo ? 46 : 56), '#FFFFFF', '#0B1730', 12);
        if (!p) { outlined('?', cx, b.topo - 150, T(90), 'rgba(255,255,255,.5)'); continue; }
        if (b.k === 1) outlined('👑', cx + 8, b.topo - b.esc * 8.4, F(70, 900), '#FFD166', '#0B1730', 0);
        ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(cx, b.topo - 4); ctx.scale(b.esc, b.esc); desenharBonecoHD(ctx, 0, 0, visualDoMorador(p.m || { u: p.u, p: 'faz-tudo' }), 0, {}); ctx.restore();
        const nome = '@' + p.u; let fs = 34; ctx.font = F(fs, 900); while (ctx.measureText(nome).width > b.w - 24 && fs > 18) { fs -= 2; ctx.font = F(fs, 900); }
        outlined(nome, cx, yNome, F(fs, 900), '#FFFFFF', '#0B1730', 8);
        if (p.t) outlined('⏱️ ' + p.t, cx, yNome + 50, F(30, 800), '#0B1730', 'rgba(255,255,255,.7)', 6);
      }
      pill('💸 R$10 NO PIX PRO 1º', W / 2, 1585, '#27AE60', '#FFFFFF', 40);
      linhas('Os 3 aparecem no próximo episódio 🎬 Valeu a todos que encararam o Dr. Maré!', W / 2, 1700, F(32, 800), '#FFFFFF', 900, 44);
      marca(1810); } },
    // ===================== CARROSSEL (faixa central 1080x1350: y 285 a 1635) =====================
    { id: 'car04-1-capa', f() {
      cena({ x: orla.x, y: orla.y, z: 8, hora: 21.5 }); escurecer(0.45); vinheta();
      outlined('OS 10 MAIS', W / 2, 430, T(74), '#FFFFFF'); outlined('PODEROSOS', W / 2, 545, T(74), '#FFD166'); outlined('DE GUARAPARI PIXEL', W / 2, 650, T(46), '#FFFFFF');
      TOP.forEach(([n], i) => retrato(ctx, 60 + i * 97, 860 + (i % 2) * 40, 7.6, lookDe(n, i), false));
      pill('VOCÊ TÁ AQUI? →', W / 2, 1450, '#E63946', '#FFFFFF', 48); } },
    { id: 'car04-2-primeiro', f() {
      cena({ x: L.radium.x + 3, y: L.radium.y + 5, z: 9, hora: 17 }); escurecer(0.55);
      outlined('#1', W / 2, 420, T(110), '#FFD166');
      const n = TOP[0][0], c = cands.find(c => '@' + c.u === n);
      box(290, 520, 500, 560, '#13315C'); retrato(ctx, 320, 545, 32, lookDe(n, 0), false);
      outlined(n, W / 2, 1160, F(50, 900), '#FFFFFF'); outlined(`NÍVEL ${TOP[0][1]} · o mais forte da cidade`, W / 2, 1240, F(38, 800), '#FFD166');
      if (c) pill(`Candidato a prefeito: ${c.promessa.replace(/"/g, '')}`, W / 2, 1400, '#E63946', '#FFFFFF', 32); } },
    { id: 'car04-3-podio', f() {
      cena({ x: L.radium.x + 3, y: L.radium.y + 5, z: 9, hora: 17 }); escurecer(0.6);
      outlined('O PÓDIO', W / 2, 400, T(70), '#FFFFFF');
      [[1, 0, 560, '#E8E8E8'], [2, 1, 640, '#E8A33D']].forEach(([i, k, y, cor]) => { const x = k ? 570 : 90; const [n, nv] = TOP[i];
        box(x, y, 420, 640, '#13315C'); ctx.fillStyle = cor; ctx.fillRect(x, y, 420, 90); ctx.font = T(46); ctx.fillStyle = '#0B1730'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(`#${i + 1}`, x + 210, y + 48);
        retrato(ctx, x + 80, y + 120, 20, lookDe(n, i), false); outlined(n, x + 210, y + 520, F(n.length > 13 ? 32 : 40, 900), '#FFFFFF', '#0B1730', 8); outlined(`nível ${nv}`, x + 210, y + 585, F(34, 800), '#FFD166', '#0B1730', 8); }); } },
    { id: 'car04-4-top10', f() {
      cena({ x: L.radium.x + 3, y: L.radium.y + 5, z: 9, hora: 17 }); escurecer(0.7);
      outlined('#4 AO #10', W / 2, 380, T(60), '#FFFFFF');
      TOP.slice(3).forEach(([n, nv], j) => { const y = 470 + j * 160; box(110, y, 860, 140, j % 2 ? '#0B2545' : '#13315C'); retrato(ctx, 124, y + 8, 8.2, lookDe(n, j + 3));
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = T(40); ctx.fillStyle = '#FFD166'; ctx.fillText(`#${j + 4}`, 240, y + 70); ctx.font = F(38, 900); ctx.fillStyle = '#FFFFFF'; ctx.fillText(n, 360, y + 52); ctx.font = F(30, 700); ctx.fillStyle = '#8ECAE6'; ctx.fillText(`nível ${nv}`, 360, y + 98); }); } },
    { id: 'car04-5-eleicao', f() {
      const cam = L.camara; cena({ x: cam.x + cam.w / 2, y: cam.y + cam.h + 0.4, z: 12, hora: 16 }); escurecer(0.6);
      outlined('A ELEIÇÃO', W / 2, 400, T(66), '#FFFFFF'); outlined('TÁ PEGANDO FOGO', W / 2, 500, T(50), '#FFD166');
      [['Paulo', pctDe('paulottauil'), '#27AE60', '@paulottauil'], ['Godzilla', pctDe('godzilla_evolved_ofc'), '#E63946', '@godzilla_evolved_ofc']].forEach(([n, v, c, u], i) => { const y = 620 + i * 300; box(110, y, 860, 250);
        const cd = cands.find(x => '@' + x.u === u); const m = mor(u); if (m) retrato(ctx, 130, y + 20, 13, m.look);
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F(52, 900); ctx.fillStyle = '#FFFFFF'; ctx.fillText(n, 330, y + 70); ctx.font = F(80, 900); ctx.fillStyle = c; ctx.fillText(v + '%', 330, y + 160);
        ctx.font = F(26, 700); ctx.fillStyle = '#B8E0D2'; if (cd) { let pr = cd.promessa.replace(/"/g, ''); while (ctx.measureText(pr).width > 600) pr = pr.replace(/\s+\S+$/, '') + '…'; ctx.fillText(pr.replace(/…+$/, '…'), 330, y + 222); } });
      pill('Urna fecha AMANHÃ 22h', W / 2, 1300, '#FFD166', '#0B1730', 44); } },
    { id: 'car04-6-policia', f() {
      const q = L['qg-policia']; cena({ x: q.x + q.w / 2, y: q.y + q.h + 0.4, z: 11, hora: 18.5 }); vinheta(); escurecer(0.25);
      ctx.fillStyle = 'rgba(230,57,70,.18)'; ctx.fillRect(0, 0, W / 2, H); ctx.fillStyle = 'rgba(46,134,193,.2)'; ctx.fillRect(W / 2, 0, W / 2, H);
      outlined('A MAIOR', W / 2, 400, T(60), '#FFFFFF'); outlined('CORPORAÇÃO', W / 2, 490, T(60), '#FFFFFF');
      outlined(`${policiais.length}`, W / 2, 700, T(190), '#FFD166'); outlined('POLICIAIS', W / 2, 870, T(60), '#FFFFFF');
      pill('O QG da Polícia abriu ao lado da Câmara 🚨', W / 2, 1380, '#0B2545', '#FFFFFF', 34); } },
    { id: 'car04-7-faztudo', f() {
      cena({ x: orla.x - 6, y: orla.y - 4, z: 10, hora: 15 }); escurecer(0.5);
      const ft = city.moradores.filter(m => m.p === 'faz-tudo').length;
      outlined('A PROFISSÃO', W / 2, 420, T(56), '#FFFFFF'); outlined('Nº 1 DA CIDADE', W / 2, 510, T(56), '#FFFFFF');
      outlined(`${ft}`, W / 2, 720, T(190), '#FFD166'); outlined('FAZ-TUDO', W / 2, 890, T(70), '#FFFFFF');
      linhas('Guarapari é oficialmente a cidade do faz-tudo 😂 Marca o faz-tudo da sua família', W / 2, 1150, F(40, 800), '#FFFFFF', 900, 54); } },
    { id: 'car04-8-tesouro', f() {
      cena({ x: orla.x, y: orla.y + 6, z: 12, hora: 21 }); escurecer(0.6);
      outlined('QUEM ACHOU', W / 2, 420, T(62), '#FFFFFF'); outlined('O TESOURO', W / 2, 515, T(62), '#FFD166'); outlined('DE 1677?', W / 2, 610, T(62), '#FFD166');
      const s = 30, cx = W / 2, top = 720, px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(cx + x * s, top + y * s, w * s, h * s); };
      px(-7, 3, 14, 9, '#8A5A35'); px(-7, 0, 14, 4, '#A86B3C'); px(-7, 3, 14, 1, '#5A3A22'); px(-1, 3, 2, 3, '#FFD166'); px(-7, 0, 1, 12, '#5A3A22'); px(6, 0, 1, 12, '#5A3A22');
      linhas('A resposta sai no próximo episódio. Segue pra não perder 👀', W / 2, 1200, F(42, 800), '#FFFFFF', 900, 56); } },
    { id: 'car04-9-cta', f() {
      cena({ x: L.radium.x + 3, y: L.radium.y + 5, z: 9, hora: 17 }); escurecer(0.55);
      outlined('O PRÓXIMO', W / 2, 420, T(70), '#FFFFFF'); outlined('PODE SER', W / 2, 520, T(70), '#FFFFFF'); outlined('VOCÊ', W / 2, 630, T(90), '#FFD166');
      box(340, 730, 400, 330, '#13315C'); ctx.font = T(150); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', W / 2, 900);
      pill('Comenta NOME + PROFISSÃO', W / 2, 1200, '#E63946', '#FFFFFF', 44);
      linhas('e vira morador da cidade · segue pra não perder o próximo episódio', W / 2, 1330, F(36, 800), '#FFFFFF', 900, 48); } },
  ];

  window.STORIES = { ids: ARTES.map(a => a.id), draw: i => ARTES[i].f() };
  if (params.has('render')) {
    for (const a of ARTES) { a.f(); const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); await fetch(`/__save/${a.id}${API ? '-api' : ''}.png`, { method: 'POST', body: blob }); document.title = 'arte ' + a.id; }
    document.title = 'stories ok'; return;
  }
  const a = ARTES[Number(params.get('i') || 0)]; a.f();
  if (params.has('salvar')) { const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); await fetch(`/__save/${a.id}${API ? '-api' : ''}.png`, { method: 'POST', body: blob }); document.title = 'stories ok'; }
}
