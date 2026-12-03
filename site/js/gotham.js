// GOTHAMPARI: a noite em que Guarapari virou outra cidade.
// Entrada pelo porão do Radium Hotel. 5 fases (enigmas, briga no beco, telhados, cofre, chefão) e troféu no final.
// O progresso fica salvo por fase (gp_gotham). O servidor registra a hora em que viu cada um zerar: é ele quem diz quem foi o 1º.
import { overlay, particulas, estoura, vib } from './minigames.js';
import { retrato } from './boneco.js';

export const GOTHAM = { abre: Date.parse('2026-12-03T19:00:00-03:00'), nome: 'GOTHAMPARI' };
const LS = 'gp_gotham';
export function estadoGotham() { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch { return {}; } }
const salvar = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch {} };
export const gothamAberto = () => Date.now() >= GOTHAM.abre || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /gotham=teste/.test(location.search);

const rnd = (a, b) => a + Math.random() * (b - a);
const embaralha = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dentro = (p, r) => p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
// desenha um sprite ampliado k vezes a partir do pé (ox, oy)
const amplia = (P, ox, oy, k) => (x, y, w, h, c) => P(ox + (x - ox) * k, oy + (y - oy) * k, w * k, h * k, c);
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

const ENIGMAS = [
  ['Sou praia de areia escura e dizem que até curo. Quem sou?', 'Areia Preta', 'Praia do Morro', 'Meaípe', 'Setiba'],
  ['Quanto mais eu seco, mais molhada eu fico.', 'Toalha', 'Esponja', 'Chuva', 'Areia'],
  ['Hotel famoso do Centro com nome de elemento radioativo.', 'Radium', 'Urânio', 'Netuno', 'Plutão'],
  ['Tenho dentes, mas não mordo ninguém.', 'Pente', 'Tubarão', 'Serrote', 'Siri'],
  ['Na moqueca capixaba de verdade NÃO vai…', 'Leite de coco', 'Peixe', 'Tomate', 'Coentro'],
  ['Sobe e desce a ladeira e não sai do lugar.', 'A rua', 'O ônibus', 'A maré', 'O sol'],
  ['Na Ilha Escalvada, o que pisca a noite inteira?', 'O farol', 'A lua', 'Um barco', 'Vaga-lume'],
  ['O que fica MAIOR quanto mais você tira?', 'O buraco', 'O mar', 'A fila', 'O cabelo'],
  ['Pedra que deixa a areia de Guarapari preta e brilhante:', 'Monazita', 'Diamante', 'Carvão', 'Granito'],
];
const FASES = ['Os enigmas do Dr. Maré', 'Briga no beco', 'Os telhados do Centro', 'O cofre do farol', 'Dr. Maré'];

// ---------- desenho ----------
function ceu(P, t, chuva = true) {
  const bandas = ['#05070F', '#080C1A', '#0B1226', '#101A33', '#16223F'];
  bandas.forEach((c, i) => P(0, i * 24, 300, 24, c)); P(0, 120, 300, 70, '#16223F');
  if (chuva) { P(238, 18, 18, 18, '#E8E4C9'); P(242, 16, 10, 2, '#E8E4C9'); P(236, 22, 2, 10, '#E8E4C9'); P(244, 22, 4, 4, '#CFCBB0'); }
  for (let i = 0; i < 26; i++) { const x = (i * 53) % 300, y = (i * 29) % 70; if ((i + Math.floor(t * 2)) % 7) P(x, y, 1, 1, '#9AA8C7'); }
  if (chuva) { for (let i = 0; i < 40; i++) { const x = (i * 37 + t * 60) % 320 - 10, y = (i * 61 + t * 260) % 200; P(x, y, 1, 4, 'rgba(150,170,210,.35)'); } }
}
function skyline(P, t, off = 0, base = 150) {
  const W = [[0, 40, 22], [24, 60, 18], [44, 34, 26], [72, 72, 20], [94, 46, 30], [126, 84, 16], [144, 52, 24], [170, 64, 20], [192, 38, 28], [222, 76, 18], [242, 48, 26], [270, 58, 30]];
  for (const [x0, h, w] of W) {
    const x = ((x0 - off) % 300 + 300) % 300 - 10;
    P(x, base - h, w, h, '#0A0F1F'); P(x, base - h, w, 2, '#141C33');
    for (let yy = base - h + 6; yy < base - 4; yy += 7) for (let xx = x + 3; xx < x + w - 3; xx += 5) if ((xx * 7 + yy * 3 + Math.floor(t / 3)) % 5 === 0) P(xx, yy, 2, 3, '#F2C14E');
  }
}
function heroi(P, x, y, { soco = 0, lado = 1, pulo = false, dano = false, t = 0 } = {}) {
  if (dano && Math.floor(t * 20) % 2) return;
  const capa = '#1A2140', roupa = '#2B3150', pele = '#E8B48F', em = '#2EC4B6';
  const balanço = Math.sin(t * 8) * 1.5;
  P(x - 6 - lado * 2, y - 13, 12, 13 + balanço, capa); // capa
  P(x - 4, y - 12, 8, 8, roupa); P(x - 3, y - 4, 2, 4, '#11162B'); P(x + 1, y - 4, 2, pulo ? 2 : 4, '#11162B');
  P(x - 1, y - 10, 2, 2, em); P(x - 2, y - 9, 4, 1, em); // emblema de onda
  P(x - 4, y - 5, 8, 1, '#3A4170'); // cinto
  P(x - 3, y - 19, 6, 7, roupa); P(x - 3, y - 21, 2, 3, roupa); P(x + 1, y - 21, 2, 3, roupa); // capuz com orelhas
  P(x - 2, y - 14, 4, 2, pele); P(x - 2 + (lado > 0 ? 2 : 0), y - 17, 2, 1, '#FFFFFF');
  if (soco) { const sx = lado > 0 ? x + 4 : x - 4 - 8 * soco; P(sx, y - 11, 8 * soco, 3, roupa); P(lado > 0 ? sx + 8 * soco - 2 : sx, y - 12, 3, 4, '#3A4170'); }
  else { P(x - 6, y - 11, 2, 5, roupa); P(x + 4, y - 11, 2, 5, roupa); }
}
function capanga(P, x, y, { lado = 1, brutao = false, prepara = 0, cai = 0, t = 0, preso = false } = {}) {
  const s = brutao ? 1.25 : 1, camisa = preso ? '#E8772E' : brutao ? '#7A1F2B' : '#3E5C76';
  const yy = y - cai * 6, xx = x + cai * 30 * -lado;
  P(xx - 5 * s, yy - 4, 4, 4, '#1B1B1B'); P(xx + 1 * s, yy - 4, 4, 4, '#1B1B1B');
  P(xx - 5 * s, yy - 13 * s, 10 * s, 9 * s, camisa); if (preso) { P(xx - 5 * s, yy - 4, 10 * s, 1, '#B85A1E'); P(xx - 1, yy - 12 * s, 2, 3, '#FFFFFF'); } else for (let i = 0; i < 3; i++) P(xx - 5 * s, yy - 12 * s + i * 3, 10 * s, 1, '#C9D1D9');
  P(xx - 3 * s, yy - 19 * s, 7 * s, 6 * s, '#C48A63'); P(xx - 4 * s, yy - 20 * s, 9 * s, 2, '#111');
  P(xx + (lado < 0 ? 1 : -2) * s, yy - 17 * s, 1, 1, '#111');
  const braço = prepara ? -lado * 4 : lado * 2;
  P(xx + (lado < 0 ? -9 : 5) * s + braço * (prepara ? -1 : 0), yy - 12 * s, 4 * s, 3, '#C48A63');
}
function drMare(P, x, y, t, dano = 0) {
  const tremor = dano > 0 ? Math.sin(t * 60) * 2 : 0; x += tremor;
  P(x - 9, y - 22, 18, 22, '#2D6A4F'); P(x - 9, y - 22, 18, 2, '#40916C'); P(x - 2, y - 20, 4, 18, '#D8F3DC');
  P(x - 7, y - 34, 14, 13, '#B7C9C9'); P(x - 5, y - 32, 10, 9, '#0F3D3E'); P(x - 3, y - 30, 6, 5, dano > 0 ? '#E63946' : '#52B788');
  P(x - 8, y - 35, 16, 2, '#8D99AE'); P(x + 8, y - 30, 3, 6, '#8D99AE');
  P(x - 12, y - 18, 4, 10, '#2D6A4F'); P(x + 9, y - 18, 4, 10, '#2D6A4F'); P(x + 12, y - 22, 2, 14, '#ADB5BD'); P(x + 10, y - 24, 6, 3, '#2EC4B6');
  P(x - 6, y, 5, 3, '#1B1B1B'); P(x + 1, y, 5, 3, '#1B1B1B');
}
function coracoes(ui, n) { for (let i = 0; i < 3; i++) ui.txt(i < n ? '♥' : '♡', 294 - i * 12, 14, i < n ? '#E63946' : '#5C677D', 8, 'right'); }
function painel(ui, linhas, y0 = 40, cor = '#FFFFFF', tam = 6, max = 270) {
  const { c, txt } = ui; c.font = `${tam}px "Press Start 2P", monospace`; let y = y0;
  for (const l of linhas) { const ws = String(l).split(' '), ls = ['']; for (const w of ws) { const tt = (ls[ls.length - 1] + ' ' + w).trim(); if (c.measureText(tt).width > max) ls.push(w); else ls[ls.length - 1] = tt; } for (const x of ls) { txt(x, 150, y, cor, tam); y += tam + 6; } y += 4; }
  return y;
}

export function gothampari({ som = () => {}, look = null, nome = 'Você', arroba = null, online = null, fugitivos = [] } = {}) {
  return new Promise(resolve => {
    const ui = overlay('🦇 GOTHAMPARI', 'TOCA AQUI');
    const btn = ui.el.querySelector('.mgbtn'); ui.el.classList.add('gotham');
    const st = estadoGotham(); st.fase = Math.min(st.fase || 0, 6); st.tempo ||= 0; st.inicio ||= Date.now(); salvar(st);
    let cena = null, raf, last = performance.now(), closed = false, emJogo = false;
    const sair = r => { if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); salvar(st); ui.close(); resolve(r); };
    ui.el.querySelector('.mgx').onclick = () => sair(st.fim ? { zerou: true } : null);
    const kd = e => {
      const k = e.key, mapa = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
      if (k in mapa) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) cena?.lado?.(mapa[k]); return; }
      const sim = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (cena?.simbolo && k in sim) { e.preventDefault(); e.stopPropagation(); cena.simbolo(sim[k]); return; }
      if ([' ', 'Enter', 'e', 'E', 'w', 'W', 'ArrowUp'].includes(k)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) cena?.toque?.(null); }
    };
    addEventListener('keydown', kd, true);
    const pos = e => { const r = ui.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 300, y: (e.clientY - r.top) / r.height * 190 }; };
    ui.cv.addEventListener('pointerdown', e => { e.preventDefault(); cena?.toque?.(pos(e)); });
    btn.addEventListener('pointerdown', e => { e.preventDefault(); cena?.toque?.(null); });
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__gc = () => cena; // só pra teste local
    const setBtn = t => { btn.style.display = t ? '' : 'none'; if (t) btn.textContent = t; };

    // ---------- cartão entre fases ----------
    function cartao(titulo, linhas, botao, prox, { heroiOn = true } = {}) {
      emJogo = false; setBtn(botao); ui.msg(''); let pode = performance.now() + 500;
      cena = {
        toque() { if (performance.now() < pode) return; som('oi'); prox(); },
        draw(dt, t) { const { P, txt } = ui; ceu(P, t); skyline(P, t, t * 4); P(0, 150, 300, 40, '#070A14');
          P(14, 22, 272, 116, 'rgba(5,8,18,.82)'); P(14, 22, 272, 2, '#2EC4B6');
          txt(titulo, 150, 40, '#FFD166', 8); painel(ui, linhas, 60, '#E8ECF5', 6);
          if (heroiOn) heroi(P, 150, 178, { t }); },
      };
    }
    function perdeu(retentar) { som('erro'); vib([60, 40, 60]); cartao('ACABOU A ENERGIA', ['O Dr. Maré riu da tua cara…', 'Respira e tenta de novo: o progresso das fases anteriores tá salvo.'], 'TENTAR DE NOVO', retentar); }
    function venceuFase() { st.fase++; salvar(st); som('missao'); vib([40, 40, 90]); proxima(); }
    const tituloFase = () => `FASE ${st.fase}/5`;

    // ---------- FASE 1: enigmas ----------
    function enigmas() {
      emJogo = true; setBtn(null); ui.msg('Responde rápido: errar ou demorar tira <b>1 coração</b>.');
      const lista = embaralha(ENIGMAS).slice(0, 5), lim = 15; let i = 0, vidas = 3, t0 = performance.now(), ops, aviso = null;
      const prepara = () => { const q = lista[i]; ops = embaralha(q.slice(1)).map(o => ({ o, ok: o === q[1] })); t0 = performance.now(); };
      const rects = () => ops.map((o, k) => ({ x: 10 + (k % 2) * 142, y: 104 + Math.floor(k / 2) * 40, w: 136, h: 34, ...o }));
      const erra = () => { vidas--; som('erro'); vib(60); aviso = { t: performance.now(), txt: 'ERROU! era: ' + lista[i][1], cor: '#E63946' }; if (vidas <= 0) return perdeu(enigmas); segue(); };
      const segue = () => { if (++i >= lista.length) return venceuFase(); prepara(); };
      prepara();
      cena = {
        get estado() { return { enigma: true, rects: rects() }; },
        toque(p) { const r = rects().find(r => dentro(p, r)); if (!r) return;
          if (r.ok) { som('concha'); estoura(150, 70, '#2EC4B6', 12); aviso = { t: performance.now(), txt: 'CERTO!', cor: '#52B788' }; segue(); } else erra(); },
        draw(dt, t) { const { P, txt } = ui; ceu(P, t, false); P(0, 0, 300, 190, 'rgba(5,8,18,.55)');
          txt(`ENIGMA ${i + 1}/${lista.length}`, 8, 14, '#2EC4B6', 6, 'left'); coracoes(ui, vidas);
          drMare(amplia(P, 24, 92, 1.4), 24, 92, t);
          ui.c.save(); painel(ui, [lista[i]?.[0] || ''], 32, '#FFFFFF', 6, 230); ui.c.restore();
          const k = Math.max(0, 1 - (performance.now() - t0) / 1000 / lim); P(10, 96, 280 * k, 3, k < 0.3 ? '#E63946' : '#2EC4B6');
          if (k <= 0) { erra(); return; }
          for (const r of rects()) { P(r.x, r.y, r.w, r.h, '#0B1730'); P(r.x + 2, r.y + 2, r.w - 4, r.h - 4, '#1E2A4A'); txt(r.o, r.x + r.w / 2, r.y + r.h / 2 + 3, '#FFFFFF', r.o.length > 13 ? 5 : 6); }
          if (aviso && performance.now() - aviso.t < 1100) txt(aviso.txt, 150, 90, aviso.cor, 6);
        },
      };
    }

    // ---------- FASE 2: briga no beco ----------
    function beco() {
      emJogo = true; setBtn(null);
      ui.msg('Toque do <b>lado</b> de quem vem (ou ← →). Quando aparecer <b>!</b> bata antes que ele bata!');
      const META = 14, CHAO = 160; let vidas = 3, derrub = 0, inim = [], prox = 0.8, soco = 0, lado = 1, esfria = 0, dano = 0, tt = 0, fug = 0;
      cena = {
        get estado() { return { inim, vidas, derrub }; },
        lado(d) {
          if (esfria > 0) return; lado = d; soco = 0.18; som('oi');
          const alvo = inim.filter(e => e.lado === d && e.fase !== 'cai' && Math.abs(e.x - 150) < 50).sort((a, b) => Math.abs(a.x - 150) - Math.abs(b.x - 150))[0];
          if (!alvo) { esfria = 0.35; return; }
          alvo.hp--; estoura(alvo.x, CHAO - 14, '#FFD166', 8); vib(25);
          if (alvo.hp <= 0) { alvo.fase = 'cai'; alvo.t = 0; derrub++; som('concha'); if (alvo.nome) ui.msg(`🚔 <b>${alvo.nome}</b> foi pego! Depois ele volta pra cidade como morador.`); if (derrub >= META) setTimeout(venceuFase, 700); }
          else { alvo.x += d * 20; alvo.fase = 'anda'; alvo.t = 0; }
        },
        toque(p) { if (p) return this.lado(p.x < 150 ? -1 : 1); const e = inim.filter(e => e.fase !== 'cai').sort((a, b) => Math.abs(a.x - 150) - Math.abs(b.x - 150))[0]; this.lado(e ? e.lado : lado); },
        draw(dt, t) {
          const { P, txt } = ui; tt += dt; soco = Math.max(0, soco - dt); esfria = Math.max(0, esfria - dt); dano = Math.max(0, dano - dt);
          ceu(P, t); skyline(P, t, 0, 120);
          P(0, 120, 300, 70, '#121829'); for (let x = 0; x < 300; x += 20) P(x, 120, 1, 40, '#0B1020');
          P(18, 70, 34, 50, '#1A2238'); P(24, 78, 22, 8, '#E63946'); txt('BAR', 35, 85, '#FFD166', 5); // placa
          P(250, 96, 10, 24, '#2A3350'); P(246, 92, 18, 6, '#3B4566'); // lixeira
          P(0, CHAO, 300, 30, '#0D1220'); P(0, CHAO, 300, 1, '#2A3350');
          if (derrub < META && (prox -= dt) <= 0) {
            const vivos = inim.filter(e => e.fase !== 'cai').length;
            if (vivos < 3) { const temFug = fug < fugitivos.length && derrub >= 2 && Math.random() < 0.45, br = temFug || (derrub >= 5 && Math.random() < 0.28), l = Math.random() < 0.5 ? -1 : 1, nm = temFug ? fugitivos[fug++] : null; inim.push({ lado: l, x: 150 + l * 180, hp: br ? 2 : 1, br, nome: nm, fase: 'anda', t: 0, v: rnd(34, 46) + derrub * 1.6 }); }
            prox = Math.max(0.55, 1.5 - derrub * 0.07);
          }
          for (const e of inim) {
            e.t += dt;
            if (e.fase === 'anda') { e.x -= e.lado * e.v * dt; if (Math.abs(e.x - 150) < 36) { e.fase = 'prepara'; e.t = 0; } }
            else if (e.fase === 'prepara' && e.t > Math.max(0.42, 0.8 - derrub * 0.025)) {
              e.fase = 'anda'; e.t = 0; e.x += e.lado * 44;
              if (dano <= 0) { vidas--; dano = 0.9; som('erro'); vib(80); estoura(150, CHAO - 16, '#E63946', 10); if (vidas <= 0) { cena = null; return perdeu(beco); } }
            }
          }
          inim = inim.filter(e => !(e.fase === 'cai' && e.t > 0.8));
          for (const e of inim) { capanga(amplia(P, e.x, CHAO, 2), e.x, CHAO, { lado: e.lado, brutao: e.br, preso: !!e.nome, prepara: e.fase === 'prepara', cai: e.fase === 'cai' ? Math.min(1, e.t * 2) : 0, t }); if (e.nome && e.fase !== 'cai') txt(e.nome.toUpperCase(), e.x, CHAO - 76, '#FFB066', 5); if (e.fase === 'prepara') txt('!', e.x, CHAO - 52, '#E63946', 12); }
          heroi(amplia(P, 150, CHAO, 2), 150, CHAO, { soco: soco > 0 ? 1 : 0, lado, dano: dano > 0, t });
          txt(`${tituloFase()} · ${derrub}/${META}`, 8, 14, '#2EC4B6', 6, 'left'); coracoes(ui, vidas);
          if (esfria > 0.2) txt('ERROU O SOCO', 150, 110, '#8D99AE', 5);
        },
      };
    }

    // ---------- FASE 3: telhados ----------
    function telhados() {
      emJogo = true; setBtn('PULAR');
      ui.msg('Toque pra <b>pular</b> os vãos e as antenas. Chegue no farol!');
      const META = 3000, G = 640; let vidas = 3, dist = 0, v = 100, y = 0, vy = 0, chao = true, dano = 0, blocos = [], fimX = 0;
      let x0 = 0, hAnt = 60; while (x0 < META + 400) { const w = x0 ? rnd(80, 175) : 220, h = x0 < 150 ? 60 : Math.max(46, Math.min(82, hAnt + rnd(-22, 14))); hAnt = h; const ant = x0 > 200 && w >= 150 && Math.random() < 0.7 ? rnd(50, w - 100) : null; blocos.push({ x: x0, w, h, ant }); x0 += w + rnd(22, 44); }
      fimX = blocos[blocos.length - 1].x;
      const HX = 70, topo = wx => { const b = blocos.find(b => wx >= b.x && wx <= b.x + b.w); return b ? 190 - b.h : null; };
      y = 190 - blocos[0].h;
      const cair = () => {
        vidas--; dano = 1.2; som('erro'); vib(80);
        if (vidas <= 0) { cena = null; return perdeu(telhados); }
        const b = blocos.find(b => b.x > dist + HX) || blocos[blocos.length - 1]; dist = b.x - HX + 6; y = 190 - b.h; vy = 0; chao = true;
      };
      cena = {
        get estado() { const b = blocos.find(b => b.x > dist + HX); const cur = blocos.find(b => dist + HX >= b.x && dist + HX <= b.x + b.w); return { vidas, dist, chao, fimBloco: cur ? cur.x + cur.w - dist - HX : null, ant: cur?.ant != null ? cur.x + cur.ant - dist - HX : null, prox: b ? b.x - dist - HX : null }; },
        toque() { if (chao) { vy = -215; chao = false; som('oi'); } },
        draw(dt, t) {
          const { P, txt } = ui; dano = Math.max(0, dano - dt);
          v = Math.min(135, 100 + dist / 90); dist += v * dt;
          ceu(P, t); skyline(P, t, dist * 0.2, 130);
          const fx = fimX - dist + 40; if (fx < 340) { P(fx, 40, 10, 90, '#D9D9D9'); P(fx - 2, 34, 14, 8, '#E63946'); P(fx + 2, 30, 6, 4, '#FFD166'); }
          for (const b of blocos) { const bx = b.x - dist; if (bx > 310 || bx + b.w < -10) continue;
            P(bx, 190 - b.h, b.w, b.h, '#1A2238'); P(bx, 190 - b.h, b.w, 3, '#3B4566');
            for (let yy = 190 - b.h + 10; yy < 186; yy += 9) for (let xx = bx + 5; xx < bx + b.w - 5; xx += 9) if (((xx + dist) | 0) % 3 === 0) P(xx, yy, 3, 4, '#F2C14E');
            if (b.ant) { P(bx + b.ant, 190 - b.h - 12, 2, 12, '#8D99AE'); P(bx + b.ant - 3, 190 - b.h - 12, 8, 1, '#8D99AE'); } }
          // física
          vy += G * dt; const ny = y + vy * dt, tp = topo(dist + HX);
          if (tp != null && y <= tp + 1 && ny >= tp) { y = tp; vy = 0; chao = true; }
          else { y = ny; if (tp == null || y > tp + 1) chao = false; }
          if (tp != null && y > tp + 1 && !chao && vy >= 0) { if (y - tp <= 18) { y = tp; vy = 0; chao = true; } /* degrau pequeno: sobe */ else if (dano <= 0) { cair(); return; } }
          if (y > 200) { cair(); return; }
          const b = blocos.find(b => dist + HX >= b.x && dist + HX <= b.x + b.w);
          if (b?.ant && dano <= 0 && Math.abs(b.x + b.ant - (dist + HX)) < 4 && y > 190 - b.h - 10) { vidas--; dano = 1.2; som('erro'); vib(60); if (vidas <= 0) { cena = null; return perdeu(telhados); } }
          heroi(amplia(P, HX, y, 1.6), HX, y, { pulo: !chao, dano: dano > 0, t });
          const k = Math.min(1, dist / (fimX - HX)); P(8, 22, 200, 4, '#0B1730'); P(8, 22, 200 * k, 4, '#2EC4B6'); txt('🗼', 212, 28, '#FFFFFF', 7, 'left');
          txt(tituloFase(), 8, 14, '#2EC4B6', 6, 'left'); coracoes(ui, vidas);
          if (dist + HX >= fimX + 10) { cena = null; venceuFase(); }
        },
      };
    }

    // ---------- FASE 4: cofre (memória) ----------
    function cofre() {
      emJogo = true; setBtn(null);
      ui.msg('Decore a <b>ordem</b> que acende e repita. (teclas 1 2 3 4)');
      const S = [['🦀', '#E63946'], ['🐟', '#3A86FF'], ['🐢', '#52B788'], ['⚓', '#FFD166']];
      const RECT = [{ x: 60, y: 40, w: 86, h: 62 }, { x: 154, y: 40, w: 86, h: 62 }, { x: 60, y: 110, w: 86, h: 62 }, { x: 154, y: 110, w: 86, h: 62 }];
      const RODADAS = [3, 4, 5, 6]; let r = 0, vidas = 3, seq = [], i = 0, modo = 'mostra', tm = 0, aceso = -1, acesoAte = 0;
      const nova = () => { seq = Array.from({ length: RODADAS[r] }, () => Math.floor(Math.random() * 4)); i = 0; modo = 'mostra'; tm = -0.6; };
      nova();
      const escolhe = k => {
        if (modo !== 'vez') return; aceso = k; acesoAte = performance.now() + 220; som('concha');
        if (k !== seq[i]) { vidas--; som('erro'); vib(70); if (vidas <= 0) { cena = null; return perdeu(cofre); } modo = 'mostra'; tm = -0.8; i = 0; return; }
        if (++i >= seq.length) { estoura(150, 100, '#FFD166', 14); if (++r >= RODADAS.length) { cena = null; return setTimeout(venceuFase, 500); } setTimeout(nova, 600); modo = 'espera'; }
      };
      cena = {
        simbolo: escolhe,
        get estado() { return { modo, seq, i, vidas, r }; },
        toque(p) { const k = RECT.findIndex(q => dentro(p, q)); if (k >= 0) escolhe(k); },
        draw(dt, t) {
          const { P, txt } = ui; ceu(P, t, false); P(0, 0, 300, 190, '#0C1324');
          P(48, 30, 204, 152, '#2A3350'); P(52, 34, 196, 144, '#151C30');
          if (modo === 'mostra') { tm += dt; const passo = Math.max(0.38, 0.62 - r * 0.06), k = Math.floor(tm / passo); aceso = tm >= 0 && k < seq.length && (tm % passo) < passo * 0.7 ? seq[k] : -1; if (k >= seq.length) { modo = 'vez'; aceso = -1; } }
          else if (performance.now() > acesoAte) aceso = -1;
          RECT.forEach((q, k) => { const on = aceso === k; P(q.x, q.y, q.w, q.h, on ? S[k][1] : '#0B1730'); P(q.x + 3, q.y + 3, q.w - 6, q.h - 6, on ? '#FFFFFF' : '#1E2A4A'); txt(S[k][0], q.x + q.w / 2, q.y + q.h / 2 + 8, '#FFFFFF', on ? 22 : 18); txt(String(k + 1), q.x + 8, q.y + 12, '#5C677D', 5); });
          txt(`${tituloFase()} · senha ${r + 1}/${RODADAS.length}`, 8, 14, '#2EC4B6', 6, 'left'); coracoes(ui, vidas);
          txt(modo === 'vez' ? `SUA VEZ ${i}/${seq.length}` : modo === 'mostra' ? 'OLHA BEM…' : 'BOA!', 150, 27, modo === 'vez' ? '#FFD166' : '#8D99AE', 5);
        },
      };
    }

    // ---------- FASE 5: chefão ----------
    function chefe() {
      emJogo = true; setBtn('TOCA!');
      ui.msg('<b>Ataque:</b> toque quando a barra estiver no <b>verde</b>. <b>Defesa:</b> pule as ondas!');
      const HPMAX = 8, CHAO = 165, HX = 80; let hp = HPMAX, vidas = 3, modo = 'ataque', cur = 0, dir = 1, zona = rnd(40, 160), larg = 40, golpes = 0, dano = 0, danoBoss = 0, ondas = [], y = CHAO, vy = 0, chao = true, espera = 0, soco = 0;
      const novaZona = () => { larg = Math.max(18, 40 - (HPMAX - hp) * 3); zona = rnd(10, 200 - larg); };
      const leva = () => { vidas--; dano = 1; som('erro'); vib(80); if (vidas <= 0) { cena = null; perdeu(chefe); return true; } return false; };
      cena = {
        get estado() { return { modo, cur, zona, larg, hp, vidas, ondas, chao }; },
        toque() {
          if (espera > 0) return;
          if (modo === 'ataque') {
            if (cur >= zona && cur <= zona + larg) { hp--; danoBoss = 0.5; soco = 0.25; som('concha'); vib(30); estoura(220, CHAO - 40, '#FFD166', 14); golpes++;
              if (hp <= 0) { cena = null; espera = 9; som('missao'); return setTimeout(venceuFase, 900); }
              if (golpes % 2 === 0) { modo = 'defesa'; ondas = Array.from({ length: 2 + Math.floor((HPMAX - hp) / 3) }, (_, k) => ({ x: 230 + k * rnd(70, 95) })); } else novaZona(); }
            else { if (leva()) return; novaZona(); espera = 0.4; }
          } else if (chao) { vy = -200; chao = false; som('oi'); }
        },
        draw(dt, t) {
          const { P, txt } = ui; dano = Math.max(0, dano - dt); danoBoss = Math.max(0, danoBoss - dt); espera = Math.max(0, espera - dt); soco = Math.max(0, soco - dt);
          ceu(P, t); P(0, 120, 300, 70, '#0F1A2E');
          P(250, 30, 12, 100, '#D9D9D9'); P(246, 24, 20, 8, '#E63946'); P(252, 18, 8, 6, Math.floor(t * 3) % 2 ? '#FFD166' : '#7A6A2E'); // farol
          for (let x = 0; x < 300; x += 6) P(x, 172 + Math.sin(x / 18 + t * 2) * 2, 6, 20, '#13315C');
          P(0, CHAO, 300, 6, '#2A3350');
          drMare(amplia(P, 220, CHAO, 1.7), 220, CHAO, t, danoBoss);
          // vida do chefe
          P(150, 8, 120, 6, '#0B1730'); P(151, 9, 118 * hp / HPMAX, 4, '#52B788'); txt('DR. MARÉ', 150, 22, '#52B788', 5, 'left');
          if (modo === 'ataque') {
            cur += dir * (120 + (HPMAX - hp) * 14) * dt; if (cur > 200) { cur = 200; dir = -1; } if (cur < 0) { cur = 0; dir = 1; }
            P(50, 40, 200, 12, '#0B1730'); P(50 + zona, 40, larg, 12, '#52B788'); P(50 + cur - 1, 36, 3, 20, '#FFFFFF');
            txt('ATACA NO VERDE!', 150, 66, '#FFD166', 6);
          } else {
            vy += 600 * dt; y += vy * dt; if (y >= CHAO) { y = CHAO; vy = 0; chao = true; }
            for (const o of ondas) { o.x -= (150 + (HPMAX - hp) * 8) * dt; P(o.x - 8, CHAO - 10, 16, 10, '#3A86FF'); P(o.x - 6, CHAO - 13, 10, 3, '#8ECAE6'); P(o.x - 2, CHAO - 15, 5, 2, '#FFFFFF');
              if (!o.passou && Math.abs(o.x - HX) < 11 && y > CHAO - 9 && dano <= 0) { o.passou = true; if (leva()) return; } if (o.x < HX - 10) o.passou = true; }
            ondas = ondas.filter(o => o.x > -20); if (!ondas.length) { modo = 'ataque'; novaZona(); }
            txt('PULA AS ONDAS!', 150, 66, '#8ECAE6', 6);
          }
          heroi(amplia(P, modo === 'ataque' && soco > 0 ? 190 : HX, modo === 'ataque' ? CHAO : y, 1.8), modo === 'ataque' && soco > 0 ? 190 : HX, modo === 'ataque' ? CHAO : y, { soco: soco > 0 ? 1 : 0, lado: 1, pulo: !chao, dano: dano > 0, t });
          txt(tituloFase(), 8, 14, '#2EC4B6', 6, 'left'); coracoes(ui, vidas);
        },
      };
    }

    // ---------- final: troféu e foto ----------
    let posicao = null, codigo = null, total = null;
    async function registrar() {
      if (!online) return;
      // tenta algumas vezes: o save pode estar ocupado (salvamento automático) ou a rede oscilar
      for (let i = 0; i < 6 && !posicao; i++) {
        try { await online.save?.(true); const r = await online.request('/api/conquistas/gothampari'); posicao = r.voce?.pos || null; codigo = r.voce?.codigo || null; total = r.total ?? null; } catch {}
        if (!posicao) await new Promise(ok => setTimeout(ok, 2000));
      }
    }
    function trofeu(P, c, x, y, s = 1) { const o = '#FFD166', e = '#C99A2E';
      P(x - 6 * s, y, 12 * s, 2 * s, '#5C3A21'); P(x - 4 * s, y - 2 * s, 8 * s, 2 * s, '#7A4E2D'); P(x - 1 * s, y - 6 * s, 2 * s, 4 * s, e);
      P(x - 5 * s, y - 13 * s, 10 * s, 7 * s, o); P(x - 7 * s, y - 12 * s, 2 * s, 4 * s, o); P(x + 5 * s, y - 12 * s, 2 * s, 4 * s, o); P(x - 3 * s, y - 12 * s, 2 * s, 4 * s, '#FFF3C4'); }
    function cenaFinal(P, c, txt, t, W = 300, H = 190, k = 1) {
      // fundo: céu limpo, fogos e o farol aceso
      const b = ['#0B1226', '#13315C', '#1F4E79']; b.forEach((cc, i) => P(0, i * H / 3, W, H / 3 + 1, cc));
      for (let i = 0; i < 6; i++) { const fx = (i * 97 + 40) % W, fy = 30 * k + (i * 37) % (60 * k), r = ((t * 1.3 + i * 0.37) % 1) * 22 * k, cor = ['#FFD166', '#E63946', '#2EC4B6', '#FFFFFF'][i % 4]; for (let a = 0; a < 10; a++) P(fx + Math.cos(a * 0.63) * r, fy + Math.sin(a * 0.63) * r, 2 * k, 2 * k, cor); }
      P(W * 0.86, 40 * k, 10 * k, H * 0.5, '#D9D9D9'); P(W * 0.86 - 2 * k, 34 * k, 14 * k, 8 * k, '#E63946');
      P(0, H * 0.78, W, H * 0.22, '#0A0F1F'); P(W / 2 - 34 * k * (W > 600 ? 1.6 : 1), H * 0.7, 68 * k * (W > 600 ? 1.6 : 1), H * 0.08 + 2, '#FFD166'); P(W / 2 - 34 * k * (W > 600 ? 1.6 : 1), H * 0.7, 68 * k * (W > 600 ? 1.6 : 1), 2 * k, '#FFF3C4'); txt(posicao ? posicao + 'º' : '🏆', W / 2, H * 0.76 + 2 * k, '#0B1730', 8 * k);
      // o boneco da pessoa, de capa, segurando o troféu
      const s = 5 * k * (W > 600 ? 1.9 : 1), bx = W / 2 - 5.5 * s, by = H * 0.7 - 14.6 * s;
      // luz de holofote atrás do campeão
      c.save(); c.globalAlpha = 0.18 + Math.sin(t * 3) * 0.05; P(W / 2 - 30 * k, 0, 60 * k, H * 0.7, '#FFF3C4'); c.restore();
      if (look) { P(W / 2 - 4 * s, by + 5 * s, 8 * s, 9.5 * s, '#1A2140'); P(W / 2 - 4.5 * s, by + 5 * s, 9 * s, 1 * s, '#2EC4B6'); retrato(c, bx, by, s, look, false); } // capa do Morcego das Ondas + o boneco da pessoa
      else heroi(amplia(P, W / 2, H * 0.7, 3.4 * k), W / 2, H * 0.7, { t });
      const bt = Math.sin(t * 4) * 1.5 * k; trofeu(P, c, W / 2 + 5.2 * s, by + 8.5 * s + bt, 1.9 * k * (W > 600 ? 1.9 : 1)); // troféu erguido
      P(W / 2 + 3.6 * s, by + 8.6 * s, 1.2 * s, 2.4 * s, '#E8B48F'); // mão segurando
    }
    async function final() {
      emJogo = false; st.fase = 6; if (!st.fim) { st.fim = Date.now(); } salvar(st); setBtn('📸 SALVAR FOTO PRO STORY');
      som('missao'); vib([60, 60, 120]); estoura(150, 80, '#FFD166', 20); estoura(150, 80, '#2EC4B6', 20);
      ui.msg('Registrando tua vitória no servidor…');
      await registrar();
      const regra = !arroba ? '⚠️ Entra com teu @ (menu Conta) pra tua vitória valer no ranking e no prêmio.'
        : posicao === 1 ? '🏆 <b>VOCÊ FOI O 1º A ZERAR!</b> Posta essa foto no Story marcando <b>@guaraparipixel</b> e manda DM: o Pix de <b>R$10</b> vai pra um adulto responsável por você.'
        : `Você foi o <b>${posicao ? posicao + 'º' : 'mais novo'}</b> a zerar! Posta no Story marcando <b>@guaraparipixel</b>: os mais rápidos aparecem no próximo episódio 🎬`;
      const falhou = arroba && !posicao ? ' ⚠️ <b>Não confirmou no servidor.</b> Recarrega a página (tua vitória fica salva) e abre o Gothampari de novo pra registrar.' : '';
      ui.msg(regra + falhou + (codigo ? ` <small>código ${codigo}</small>` : ''));
      cena = {
        toque() { foto(); },
        draw(dt, t) { const { P, c, txt } = ui; cenaFinal(P, c, txt, t);
          txt('ZEREI GOTHAMPARI', 150, 18, '#FFD166', 8); txt(`${arroba ? '@' + arroba : nome} · ${mmss(st.tempo)}`, 150, 32, '#FFFFFF', 6);
          if (posicao) txt(`${posicao}º A ZERAR`, 150, 46, '#2EC4B6', 6); },
      };
    }
    async function foto() {
      const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
      const P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
      const txt = (t, x, y, cor = '#FFFFFF', tam = 40) => { c.font = `${tam}px "Press Start 2P", monospace`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = tam / 4; c.strokeStyle = '#0B1730'; c.strokeText(t, x, y); c.fillStyle = cor; c.fillText(t, x, y); };
      try { await document.fonts.load('40px "Press Start 2P"'); } catch {}
      cenaFinal(P, c, txt, performance.now() / 1000, W, H, 3.6);
      txt('ZEREI', W / 2, 190, '#FFFFFF', 64); txt('GOTHAMPARI', W / 2, 290, '#FFD166', 74);
      txt(arroba ? '@' + arroba : nome, W / 2, 400, '#FFFFFF', 44);
      txt(`${posicao ? posicao + 'º a zerar · ' : ''}${mmss(st.tempo)}`, W / 2, 470, '#2EC4B6', 36);
      txt('SEGUE E MARCA', W / 2, H - 250, '#FFFFFF', 34); txt('@guaraparipixel', W / 2, H - 190, '#FFD166', 44); txt('guaraparipixel.vercel.app', W / 2, H - 125, '#8ECAE6', 26);
      if (codigo) txt(`código ${codigo}`, W / 2, H - 70, '#8D99AE', 22);
      const blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) return;
      const arq = new File([blob], 'zerei-gothampari.png', { type: 'image/png' });
      try { if (navigator.canShare?.({ files: [arq] })) { await navigator.share({ files: [arq], title: 'Zerei Gothampari', text: 'Zerei Gothampari em Guarapari Pixel 🦇 @guaraparipixel' }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'zerei-gothampari.png'; document.body.appendChild(a); a.click(); a.remove();
      ui.msg('📸 Foto salva! Agora posta no Story marcando <b>@guaraparipixel</b>.');
    }

    // ---------- roteiro ----------
    function proxima() {
      const f = st.fase;
      if (f >= 6 || st.fim) return final();
      if (f === 0) return cartao('GOTHAMPARI', ['Você desceu pelo porão do Radium… e saiu numa Guarapari que ninguém conhece.', 'O Dr. Maré roubou a luz do farol: à meia-noite a maré vai engolir a cidade.', 'Só o Morcego das Ondas pode impedir. Hoje, o Morcego é VOCÊ.'], 'COMEÇAR', () => { st.fase = 1; salvar(st); proxima(); });
      const intros = [null,
        ['Na porta do Radium, o Dr. Maré deixou 5 enigmas.', 'Cada erro custa 1 coração. São 3 corações.'],
        fugitivos.length ? ['O Dr. Maré soltou os presos da Ilha Rasa! Eles e os capangas fecharam o beco.', `Derrube 14. Os de laranja (${fugitivos.slice(0, 5).join(', ')}) e os de vermelho aguentam 2 socos.`] : ['Os capangas do Dr. Maré fecharam o beco.', 'Derrube 14. Os de camisa vermelha aguentam 2 socos.'],
        ['O Dr. Maré fugiu pelos telhados do Centro.', 'Pule os vãos e as antenas até o farol.'],
        ['A luz do farol tá trancada num cofre.', 'Decore as senhas de bicho e repita: 4 senhas.'],
        ['Ele tá no farol. É agora ou nunca.', 'Ataque no verde, pule as ondas. 8 golpes e Guarapari tá salva.'],
      ];
      const jogos = [null, enigmas, beco, telhados, cofre, chefe];
      cartao(`FASE ${f}/5 · ${FASES[f - 1].toUpperCase()}`, intros[f], 'BORA', jogos[f], { heroiOn: f !== 1 });
    }

    if (!gothamAberto() && !st.fim) {
      const falta = GOTHAM.abre - Date.now(), h = Math.floor(falta / 3600e3), m = Math.floor(falta / 60e3) % 60;
      cartao('GOTHAMPARI ABRE ÀS 19H', ['O porão do Radium tá trancado… por enquanto.', `Abre em ${h ? h + 'h ' : ''}${m}min. O 1º a zerar ganha troféu e aparece no próximo episódio.`, 'Fica de olho nos Stories da @guaraparipixel.'], 'OK', () => sair(null));
    } else proxima();

    const loop = now => { if (closed) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (emJogo && !st.fim) st.tempo += dt * 1000;
      try { cena?.draw(dt, now / 1000); } catch (e) { console.error(e); }
      particulas(ui.P, dt); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    setInterval(() => !closed && salvar(st), 5000);
  });
}

// pro trailer (site/video/ep36.js)
export { ceu, skyline, heroi, capanga, drMare, ENIGMAS, FASES };
