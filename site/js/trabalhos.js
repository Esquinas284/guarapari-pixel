// Jogos de trabalho de Guarapari Pixel: cada profissão tem o seu. Ficam mais difíceis com o nível da profissão (nv 1–10).
// Todos devolvem { pontos, estrelas (0–3), max } ou null se a pessoa fechar. Toque no desenho (canvas) ou no botão.
import { overlay, entrada, particulas, estoura, vib, hd, caixa } from './minigames.js';
import { desenharBonecoHD } from './boneco.js';
let CTX = null; // canvas HD do jogo aberto (pros bonecos)

const rnd = (a, b) => a + Math.random() * (b - a);
const sorteia = arr => arr[Math.floor(Math.random() * arr.length)];
const embaralha = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dentro = (p, r) => p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
const estrelasDe = (pontos, max) => (pontos >= max * 0.85 ? 3 : pontos >= max * 0.6 ? 2 : pontos >= max * 0.3 ? 1 : 0);

// moldura comum: abre, roda o desenho, fecha com o resultado
function jogo(titulo, ajuda, som, criar) {
  return new Promise(resolve => {
    const ui = overlay(titulo, 'TOQUE NO DESENHO');
    const btn = ui.el.querySelector('.mgbtn'); btn.style.display = 'none';
    // desenho em alta: mesmas coordenadas 300 x 190, letra mais limpa (Pixelify) e bonecos HD
    const c = hd(ui); CTX = c;
    const escura = cor => { const m = /^#([0-9a-f]{6})$/i.exec(cor); if (!m) return false; const n = parseInt(m[1], 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) < 110; };
    ui.txt = (t, x, y, cor = '#FFFFFF', tam = 12, al = 'center') => { const e = escura(cor); c.save(); c.font = `bold ${Math.round(tam * 1.5)}px "Pixelify Sans",sans-serif`; c.textAlign = al; c.lineJoin = 'round';
      c.lineWidth = e ? 1.6 : Math.max(2.4, tam * .45); c.strokeStyle = e ? 'rgba(255,255,255,.85)' : '#0B1730'; c.strokeText(t, x, y); c.fillStyle = cor; c.fillText(t, x, y); c.restore(); };
    const st = { fim: false };
    let raf, last = performance.now(), off, finalTimer, closed=false;
    const sair = r => { if(closed)return;closed=true;clearTimeout(finalTimer);off?.();cancelAnimationFrame(raf);ui.close();resolve(r); };
    ui.el.querySelector('.mgx').onclick = () => sair(null);
    const acabar = (pontos, max, txt) => {
      if (st.fim) return; st.fim = true;
      const estrelas = estrelasDe(pontos, max); som(estrelas >= 2 ? 'missao' : estrelas ? 'concha' : 'erro'); vib(estrelas >= 2 ? [40, 40, 90] : 60);
      ui.msg(`${txt || 'Fim de turno!'} <b>${pontos}</b> pontos · ${'⭐'.repeat(estrelas)}${'☆'.repeat(3 - estrelas)}`);
      finalTimer=setTimeout(() => sair({ pontos, estrelas, max }), 2300);
    };
    ui.msg(ajuda);
    const g = criar(ui, st, acabar);
    off = entrada(ui, { toque: p => { if (!st.fim) g.toque?.(p); } });
    const loop = now => { if(closed)return;const dt = Math.min(0.05, (now - last) / 1000); last = now; c.setTransform(3, 0, 0, 3, 0, 0); c.textAlign = 'center'; g.draw(dt, now / 1000); particulas(ui.P, dt); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  });
}
// botão desenhado no canvas: arredondado, com degradê, brilho e sombra
const clarear = (hex, f) => { const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return hex; const n = parseInt(m[1], 16), k = v => Math.round(v + (255 - v) * f); return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`; };
function botao(ui, r, txt, cor = '#FFD166', tam = 7, sel = false) {
  const c = ui.c, base = sel ? '#FFFFFF' : cor;
  caixa(c, r.x, r.y + 2, r.w, r.h, 6, 'rgba(11,23,48,.35)');
  const g = c.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, clarear(base, .4)); g.addColorStop(1, base);
  c.fillStyle = g; c.beginPath(); if (c.roundRect) c.roundRect(r.x, r.y, r.w, r.h, 6); else c.rect(r.x, r.y, r.w, r.h); c.fill();
  c.strokeStyle = sel ? '#27AE60' : 'rgba(11,23,48,.6)'; c.lineWidth = sel ? 2 : 1; c.stroke();
  caixa(c, r.x + 3, r.y + 2, r.w - 6, r.h * .3, 4, 'rgba(255,255,255,.3)');
  c.fillStyle = '#0B1730';
  if (txt) ui.txt(txt, r.x + r.w / 2, r.y + r.h / 2 + tam * .6, '#0B1730', tam);
}
// bonequinho dos jogos: o mesmo boneco HD da cidade (x = centro, y = topo da cabeça, ~14 de altura)
function pessoa(P, x, y, { pele = '#E8B48F', camisa = '#2E86C1', cabelo = '#3B2A1E', calca = '#2C3E50', chapeu = null, oculos = false } = {}, mexe = 0) {
  if (!CTX) return;
  const o = { skin: pele, hair: cabelo, hs: 'curto', shirt: camisa, pants: calca, shoes: '#2C2C2C', hatT: chapeu ? 'bone' : 'nenhum', hatColor: chapeu || '#FFFFFF', oculos: oculos ? 'escuros' : 'nenhum', acc: 'nenhum', fantasia: 'nenhuma', estampa: 'lisa', barba: 'nenhuma' };
  CTX.save(); CTX.translate(x + .5, y + 14); CTX.scale(1.9, 1.9); desenharBonecoHD(CTX, 0, 0, o, mexe ? .1 : .4, { walk: true }); CTX.restore();
}

// ================= MÉDICO: consultório do Posto de Saúde =================
const CASOS = [
  { s: '🤒', txt: 'Febre alta', cura: 'Remédio', e: '💊' }, { s: '🩸', txt: 'Joelho ralado', cura: 'Curativo', e: '🩹' },
  { s: '😮‍💨', txt: 'Tosse sem parar', cura: 'Xarope', e: '🍯' }, { s: '🤧', txt: 'Alergia', cura: 'Antialérgico', e: '💉' },
  { s: '🦴', txt: 'Braço quebrado', cura: 'Gesso', e: '🦴' }, { s: '🥵', txt: 'Muito sol na praia', cura: 'Soro e sombra', e: '💧' },
  { s: '🦷', txt: 'Dor de dente', cura: 'Dentista', e: '🦷' }, { s: '🪼', txt: 'Queimadura de água-viva', cura: 'Vinagre', e: '🧴' },
];
export function consulta(som = () => {}, nv = 1) {
  return jogo('🩺 Consultório', 'Leia o que o paciente tem e toque no <b>tratamento certo</b>. Rápido dá bônus!', som, (ui, st, acabar) => {
    const N = 6, tempo = Math.max(2.6, 6 - nv * 0.32); let i = 0, pontos = 0, t0 = performance.now(), caso, ops, aviso = null, entra = 0;
    const novo = () => { caso = sorteia(CASOS); ops = embaralha([caso, ...embaralha(CASOS.filter(c => c !== caso)).slice(0, nv >= 5 ? 3 : 2)]); t0 = performance.now(); entra = 0; };
    novo();
    const rects = () => ops.map((o, k) => ({ x: 8 + k * (284 / ops.length), y: 146, w: 284 / ops.length - 6, h: 36, o }));
    return {
      toque(p) {
        const r = rects().find(r => dentro(p, r)); if (!r) return;
        const ok = r.o === caso, rapido = 1 - Math.min(1, (performance.now() - t0) / 1000 / tempo);
        if (ok) { const g = 10 + Math.round(rapido * 10); pontos += g; som('concha'); vib(20); estoura(150, 70, '#27AE60', 12); aviso = { t: performance.now(), txt: `+${g} curou!`, cor: '#27AE60' }; }
        else { som('erro'); vib(80); aviso = { t: performance.now(), txt: `era ${caso.cura}`, cor: '#E63946' }; }
        if (++i >= N) acabar(pontos, N * 20, 'Turno no Posto acabou!'); else novo();
      },
      draw(dt, t) {
        const { P, txt, c } = ui; entra = Math.min(1, entra + dt * 4);
        P(0, 0, 300, 190, '#EAF6F6'); P(0, 0, 300, 18, '#C0392B'); txt('POSTO DE SAÚDE · CONSULTÓRIO', 150, 12, '#FFFFFF', 6);
        P(0, 118, 300, 72, '#B8D8D8'); P(20, 96, 110, 10, '#FFFFFF'); P(20, 106, 110, 4, '#9AA3AD'); P(26, 110, 3, 10, '#555'); P(122, 110, 3, 10, '#555'); // maca
        P(240, 30, 30, 40, '#FFFFFF'); P(247, 38, 16, 4, '#E63946'); P(253, 32, 4, 16, '#E63946'); // armário
        pessoa(P, 60 - (1 - entra) * 80, 82, { camisa: '#8E6CCF' });
        if (st.fim) return;
        P(90, 34, 130, 40, '#FFFFFF'); P(90, 74, 10, 6, '#FFFFFF');
        c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillText(caso.s, 112, 64);
        txt(caso.txt, 170, 58, '#0B1730', 7);
        const k = Math.max(0, 1 - (performance.now() - t0) / 1000 / tempo); P(90, 128, 210 * k, 4, k < 0.3 ? '#E63946' : '#27AE60');
        if (k <= 0) { som('erro'); aviso = { t: performance.now(), txt: 'o paciente cansou de esperar', cor: '#E63946' }; if (++i >= N) acabar(pontos, N * 20, 'Turno no Posto acabou!'); else novo(); }
        for (const r of rects()) { botao(ui, r, '', '#FFD166'); c.font = '14px sans-serif'; c.fillText(r.o.e, r.x + 14, r.y + 23); txt(r.o.cura, r.x + r.w / 2 + 8, r.y + 22, '#0B1730', r.o.cura.length > 9 ? 5 : 6); }
        txt(`PACIENTE ${Math.min(i + 1, N)}/${N}`, 8, 30, '#0B1730', 6, 'left'); txt(String(pontos), 292, 30, '#0B1730', 9, 'right');
        if (aviso && performance.now() - aviso.t < 900) txt(aviso.txt, 150, 92 - (performance.now() - aviso.t) / 40, aviso.cor, 7);
      },
    };
  });
}

// ================= POLICIAL: ache o suspeito na multidão =================
const CAMISAS = [['vermelha', '#E63946'], ['azul', '#2E86C1'], ['verde', '#27AE60'], ['amarela', '#FFD166'], ['roxa', '#8E6CCF'], ['branca', '#F2F2F2']];
export function suspeito(som = () => {}, nv = 1) {
  return jogo('👮 Patrulha na orla', 'Leia a descrição do rádio e toque no <b>suspeito certo</b> antes que ele suma!', som, (ui, st, acabar) => {
    const N = 7; let i = 0, pontos = 0, t0, povo, alvo, desc, aviso = null; const tempo = Math.max(3, 7 - nv * 0.35);
    const novo = () => {
      const n = Math.min(12, 6 + nv); povo = [];
      for (let k = 0; k < n; k++) { const cam = sorteia(CAMISAS); povo.push({ cam, chapeu: Math.random() < 0.4 ? '#1B1B1B' : null, oculos: Math.random() < 0.35, x: 30 + (k % 6) * 46, y: 64 + Math.floor(k / 6) * 52, ph: Math.random() * 6 }); }
      alvo = sorteia(povo);
      // garante que só o alvo bate com a descrição
      for (const q of povo) if (q !== alvo && q.cam === alvo.cam && !!q.chapeu === !!alvo.chapeu && q.oculos === alvo.oculos) q.oculos = !q.oculos;
      desc = `Camisa ${alvo.cam[0]}${alvo.chapeu ? ', de boné' : ', sem boné'}${alvo.oculos ? ', de óculos' : ''}`; t0 = performance.now();
    };
    novo();
    return {
      toque(p) {
        const q = povo.find(q => Math.abs(p?.x - q.x) < 14 && p?.y > q.y - 8 && p?.y < q.y + 16); if (!q) return;
        if (q === alvo) { const g = 10 + Math.round(10 * Math.max(0, 1 - (performance.now() - t0) / 1000 / tempo)); pontos += g; som('missao'); vib(30); estoura(q.x, q.y, '#FFD166', 14); aviso = { t: performance.now(), txt: `PEGO! +${g}`, cor: '#27AE60' }; }
        else { som('erro'); vib(80); aviso = { t: performance.now(), txt: 'pessoa errada!', cor: '#E63946' }; }
        if (++i >= N) acabar(pontos, N * 20, 'Patrulha encerrada!'); else novo();
      },
      draw(dt, t) {
        const { P, txt } = ui;
        P(0, 0, 300, 190, '#F4E3B5'); P(0, 0, 300, 40, '#2EC4B6'); P(0, 40, 300, 3, '#FFFFFF');
        for (let x = 0; x < 300; x += 20) P(x, 170, 10, 20, '#D8C08A');
        if (st.fim) return;
        P(4, 4, 292, 22, '#0B1730'); txt('📻 ' + desc, 150, 18, '#FFD166', 6);
        for (const q of povo) pessoa(P, q.x + Math.sin(t * 1.5 + q.ph) * 3, q.y, { camisa: q.cam[1], chapeu: q.chapeu, oculos: q.oculos }, Math.sin(t * 8 + q.ph) > 0 ? 1 : 0);
        const k = Math.max(0, 1 - (performance.now() - t0) / 1000 / tempo); P(0, 28, 300 * k, 3, k < 0.3 ? '#E63946' : '#27AE60');
        if (k <= 0) { som('erro'); aviso = { t: performance.now(), txt: 'ele fugiu…', cor: '#E63946' }; if (++i >= N) acabar(pontos, N * 20, 'Patrulha encerrada!'); else novo(); }
        txt(String(pontos), 292, 38, '#0B1730', 8, 'right');
        if (aviso && performance.now() - aviso.t < 900) txt(aviso.txt, 150, 120 - (performance.now() - aviso.t) / 40, aviso.cor, 9);
      },
    };
  });
}

// ================= SALVA-VIDAS: resgate no mar =================
export function resgate(som = () => {}, nv = 1) {
  return jogo('🛟 Resgate no mar', 'Banhista acenando? Toque nele pra jogar a <b>boia</b>. Seja rápido!', som, (ui, st, acabar) => {
    const DUR = 25; let pontos = 0, perdidos = 0, nad = [], boias = [], prox = 0.6, t0 = performance.now(), aviso = null; const vida = Math.max(2.2, 4.8 - nv * 0.25);
    return {
      toque(p) {
        if (!p) return; const n = nad.find(n => !n.salvo && Math.hypot(n.x - p.x, n.y - p.y) < 18); if (!n) return;
        boias.push({ x: 150, y: 176, tx: n.x, ty: n.y, k: 0, n }); som('oi');
      },
      draw(dt, t) {
        const { P, txt } = ui, el = (performance.now() - t0) / 1000;
        P(0, 0, 300, 190, '#1A8FA0'); for (let i = 0; i < 16; i++) P((i * 37 + t * 20) % 300, 20 + (i * 23) % 140, 8, 1, 'rgba(255,255,255,.35)');
        P(0, 168, 300, 22, '#F4E3B5'); P(140, 160, 22, 10, '#E63946'); P(142, 152, 18, 8, '#FFFFFF'); txt('🛟', 151, 160, '#E63946', 6); // posto
        if (!st.fim) {
          prox -= dt; if (prox <= 0) { nad.push({ x: rnd(30, 270), y: rnd(30, 140), t: el, salvo: false }); prox = Math.max(0.5, 1.5 - nv * 0.08) * rnd(0.7, 1.3); }
          for (const n of nad) if (!n.salvo && el - n.t > vida) { n.salvo = 'perdeu'; perdidos++; som('erro'); aviso = { t: performance.now(), txt: 'a onda levou pra outra praia…', cor: '#FFD166' }; }
          nad = nad.filter(n => n.salvo !== 'perdeu' && !(n.salvo && el - n.salvoEm > 0.6));
          if (el >= DUR) acabar(pontos, Math.round(DUR / 1.1) * 10, `Plantão encerrado! ${perdidos ? perdidos + ' escaparam.' : 'Ninguém escapou!'}`);
        }
        for (const n of nad) {
          const pede = !n.salvo, k = Math.min(1, (el - n.t) / vida);
          P(n.x - 5, n.y + 2, 11, 2, 'rgba(255,255,255,.7)'); P(n.x - 2, n.y - 4, 5, 5, '#E8B48F'); P(n.x - 2, n.y - 5, 5, 1, '#3B2A1E');
          if (pede) { const w = Math.sin(t * 14) > 0 ? -2 : 2; P(n.x + 3, n.y - 8 + w, 2, 5, '#E8B48F'); P(n.x - 8, n.y - 12, 16, 2, '#0B1730'); P(n.x - 8, n.y - 12, 16 * (1 - k), 2, k > 0.7 ? '#E63946' : '#FFD166'); }
          else { P(n.x - 6, n.y - 1, 12, 4, '#E63946'); P(n.x - 3, n.y - 1, 6, 4, '#FFFFFF'); }
        }
        for (const b of boias) {
          b.k = Math.min(1, b.k + dt * 2.6); const x = 150 + (b.tx - 150) * b.k, y = 176 + (b.ty - 176) * b.k - Math.sin(b.k * Math.PI) * 30;
          P(x - 4, y - 4, 8, 8, '#E63946'); P(x - 2, y - 2, 4, 4, '#1A8FA0'); P(x - 4, y - 1, 8, 2, '#FFFFFF');
          if (b.k >= 1 && !b.n.salvo) { b.n.salvo = true; b.n.salvoEm = (performance.now() - t0) / 1000; pontos += 10; som('concha'); vib(25); estoura(b.tx, b.ty, '#FFFFFF', 10); }
        }
        boias = boias.filter(b => b.k < 1);
        txt(String(pontos), 12, 14, '#FFFFFF', 9, 'left'); txt(`${Math.max(0, Math.ceil(DUR - el))}s`, 288, 14, '#FFFFFF', 8, 'right');
        if (aviso && performance.now() - aviso.t < 1100) txt(aviso.txt, 150, 100, aviso.cor, 6);
      },
    };
  });
}

// ================= PROFESSOR: quiz da escola =================
const PERGUNTAS = [
  ['Qual praia de Guarapari tem a areia preta famosa?', 'Areia Preta', 'Setiba', 'Meaípe', 'Peracanga'],
  ['Guarapari fica em qual estado?', 'Espírito Santo', 'Bahia', 'Rio de Janeiro', 'Minas Gerais'],
  ['Qual peixe gigante é símbolo da Praia do Morro?', 'Marlim azul', 'Tubarão', 'Baleia', 'Polvo'],
  ['A Panela de Meaípe é famosa por qual comida?', 'Moqueca', 'Pizza', 'Sushi', 'Feijoada'],
  ['Quanto é 7 + 8?', '15', '13', '16', '14'],
  ['Quanto é 6 × 4?', '24', '20', '28', '18'],
  ['Qual destes é um mamífero?', 'Golfinho', 'Tubarão', 'Peixe-palhaço', 'Polvo'],
  ['A igreja histórica de Guarapari é de que ano?', '1677', '1977', '1500', '2001'],
  ['Qual o maior oceano da Terra?', 'Pacífico', 'Atlântico', 'Índico', 'Ártico'],
  ['Quantas patas tem uma aranha?', '8', '6', '10', '4'],
  ['O sol é uma…', 'Estrela', 'Planeta', 'Lua', 'Cometa'],
  ['Quanto é 100 − 37?', '63', '73', '67', '57'],
  ['Qual destes NÃO é fruta?', 'Batata', 'Caju', 'Acerola', 'Manga'],
  ['Moqueca capixaba leva…', 'Urucum', 'Leite de coco', 'Queijo', 'Chocolate'],
  ['Quantos minutos tem 1 hora?', '60', '100', '30', '90'],
  ['Tartaruga marinha nasce…', 'Na areia da praia', 'No mar', 'Na árvore', 'No rio'],
];
export function quiz(som = () => {}, nv = 1) {
  return jogo('📚 Aula na escola', 'Responda as perguntas da turma. <b>Rapidez</b> vale bônus!', som, (ui, st, acabar) => {
    const lista = embaralha(PERGUNTAS).slice(0, 6), tempo = Math.max(5, 11 - nv * 0.5); let i = 0, pontos = 0, t0 = performance.now(), ops = null, aviso = null;
    const prepara = () => { const q = lista[i]; ops = embaralha(q.slice(1)).map(o => ({ o, ok: o === q[1] })); t0 = performance.now(); };
    prepara();
    const rects = () => ops.map((o, k) => ({ x: 8 + (k % 2) * 146, y: 96 + Math.floor(k / 2) * 44, w: 138, h: 38, ...o }));
    const segue = () => { if (++i >= lista.length) acabar(pontos, lista.length * 20, 'A aula acabou!'); else prepara(); };
    return {
      toque(p) { const r = rects().find(r => dentro(p, r)); if (!r) return;
        if (r.ok) { const g = 10 + Math.round(10 * Math.max(0, 1 - (performance.now() - t0) / 1000 / tempo)); pontos += g; som('concha'); estoura(150, 60, '#FFD166', 10); aviso = { t: performance.now(), txt: `certo! +${g}`, cor: '#27AE60' }; }
        else { som('erro'); vib(60); aviso = { t: performance.now(), txt: `era: ${lista[i][1]}`, cor: '#E63946' }; }
        segue(); },
      draw() {
        const { P, txt, c } = ui;
        P(0, 0, 300, 190, '#1E4D2B'); P(0, 0, 300, 4, '#8A5A35'); P(0, 186, 300, 4, '#8A5A35');
        if (st.fim) return;
        txt(`PERGUNTA ${i + 1}/${lista.length}`, 8, 16, '#FFD166', 6, 'left'); txt(String(pontos), 292, 16, '#FFFFFF', 8, 'right');
        // quebra a pergunta em 2 linhas
        c.font = '7px "Press Start 2P", monospace'; const ws = lista[i][0].split(' '), ls = ['']; for (const w of ws) { const tt = (ls[ls.length - 1] + ' ' + w).trim(); if (c.measureText(tt).width > 280) ls.push(w); else ls[ls.length - 1] = tt; }
        ls.slice(0, 3).forEach((l, k) => txt(l, 150, 40 + k * 14, '#FFFFFF', 7));
        const k = Math.max(0, 1 - (performance.now() - t0) / 1000 / tempo); P(8, 84, 284 * k, 3, k < 0.3 ? '#E63946' : '#FFD166');
        if (k <= 0) { som('erro'); aviso = { t: performance.now(), txt: `era: ${lista[i][1]}`, cor: '#E63946' }; segue(); return; }
        for (const r of rects()) botao(ui, r, r.o, '#F2E2C4', r.o.length > 14 ? 5 : 6);
        if (aviso && performance.now() - aviso.t < 1000) txt(aviso.txt, 150, 80, aviso.cor, 6);
      },
    };
  });
}

// ================= COZINHEIRO: moqueca na ordem certa =================
const INGRED = [['🐟', 'peixe'], ['🍅', 'tomate'], ['🧅', 'cebola'], ['🌿', 'coentro'], ['🫑', 'pimentão'], ['🧄', 'alho'], ['🍋', 'limão'], ['🦐', 'camarão'], ['🫒', 'azeite']];
export function receita(som = () => {}, nv = 1) {
  return jogo('🍲 Cozinha da Panela', 'Decore a <b>ordem dos ingredientes</b> da moqueca e coloque na panela igualzinho!', som, (ui, st, acabar) => {
    const RODADAS = 4; let r = 0, pontos = 0, seq, pos = 0, fase = 'mostra', t0 = performance.now(), aviso = null, grade;
    const nova = () => { const n = Math.min(7, 3 + Math.floor(nv / 3) + r); grade = embaralha(INGRED).slice(0, 6); seq = Array.from({ length: n }, () => sorteia(grade)); pos = 0; fase = 'mostra'; t0 = performance.now(); };
    nova();
    const rects = () => grade.map((g, k) => ({ x: 18 + (k % 3) * 92, y: 92 + Math.floor(k / 3) * 46, w: 84, h: 40, g }));
    return {
      toque(p) {
        if (fase !== 'faz') return; const q = rects().find(q => dentro(p, q)); if (!q) return;
        if (q.g === seq[pos]) { pos++; pontos += 4; som('oi'); estoura(150, 50, '#FF8C42', 6); if (pos >= seq.length) { pontos += 10; som('missao'); aviso = { t: performance.now(), txt: 'moqueca perfeita!', cor: '#27AE60' }; if (++r >= RODADAS) acabar(pontos, RODADAS * 10 + seq.length * 4 * RODADAS, 'Fim do expediente na cozinha!'); else setTimeout(nova, 700); } }
        else { som('erro'); vib(80); aviso = { t: performance.now(), txt: `errou! era ${seq[pos][1]}`, cor: '#E63946' }; if (++r >= RODADAS) acabar(pontos, RODADAS * 10 + 20 * RODADAS, 'Fim do expediente na cozinha!'); else setTimeout(nova, 900); fase = 'espera'; }
      },
      draw(dt, t) {
        const { P, txt, c } = ui;
        P(0, 0, 300, 190, '#5A3A22'); P(0, 0, 300, 82, '#8A5A35'); P(110, 50, 80, 26, '#2B2B2B'); P(104, 50, 92, 4, '#3B3A40'); // panela de barro
        for (let k = 0; k < 4; k++) P(122 + k * 16, 40 - ((t * 20 + k * 7) % 14), 2, 3, 'rgba(255,255,255,.5)');
        if (st.fim) return;
        txt(`RODADA ${Math.min(r + 1, RODADAS)}/${RODADAS}`, 8, 14, '#FFD166', 6, 'left'); txt(String(pontos), 292, 14, '#FFFFFF', 8, 'right');
        c.textAlign = 'center';
        if (fase === 'mostra') {
          const k = (performance.now() - t0) / 1000, cada = Math.max(0.45, 0.9 - nv * 0.04), idx = Math.floor(k / cada);
          if (idx < seq.length) { c.font = '30px sans-serif'; c.fillText(seq[idx][0], 150, 72); txt(`${idx + 1}º: ${seq[idx][1]}`, 150, 30, '#FFFFFF', 7); }
          else { fase = 'faz'; }
          txt('DECORE A ORDEM…', 150, 120, '#FFD166', 8);
        } else {
          c.font = '12px sans-serif'; for (let k = 0; k < seq.length; k++) c.fillText(k < pos ? seq[k][0] : '❔', 150 - (seq.length - 1) * 9 + k * 18, 32);
          for (const q of rects()) { botao(ui, q, '', '#F2E2C4'); c.font = '18px sans-serif'; c.fillText(q.g[0], q.x + 20, q.y + 27); txt(q.g[1], q.x + 54, q.y + 24, '#0B1730', 5); }
        }
        if (aviso && performance.now() - aviso.t < 1000) txt(aviso.txt, 150, 86, aviso.cor, 7);
      },
    };
  });
}

// ================= BOMBEIRO: apague o fogo antes de espalhar =================
export function fogo(som = () => {}, nv = 1) {
  return jogo('🚒 Incêndio no prédio', 'Toque nas <b>janelas pegando fogo</b>. Se o fogo crescer muito, ele espalha!', som, (ui, st, acabar) => {
    const DUR = 25, jan = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) jan.push({ x: 66 + i * 44, y: 40 + j * 42, f: 0 });
    let pontos = 0, prox = 0.4, t0 = performance.now(), agua = [];
    return {
      toque(p) { const w = jan.find(w => dentro(p, { x: w.x - 4, y: w.y - 4, w: 36, h: 34 })); if (!w) return; agua.push({ x: p.x, y: p.y, t: 0 }); if (w.f > 0) { pontos += Math.ceil(w.f * 3) + 2; w.f = 0; som('concha'); vib(15); estoura(w.x + 14, w.y + 12, '#8ECAE6', 10); } },
      draw(dt, t) {
        const { P, txt } = ui, el = (performance.now() - t0) / 1000;
        P(0, 0, 300, 190, '#2B2B3A'); P(56, 30, 188, 140, '#B5651D'); P(56, 30, 188, 4, '#8A4A15'); P(0, 170, 300, 20, '#555');
        P(10, 150, 40, 20, '#E63946'); P(14, 142, 20, 8, '#E63946'); P(16, 144, 8, 4, '#8ECAE6'); // caminhão
        if (!st.fim) {
          prox -= dt; if (prox <= 0) { const w = sorteia(jan.filter(w => w.f === 0)) || sorteia(jan); w.f = Math.max(w.f, 0.2); prox = Math.max(0.35, 1.3 - nv * 0.08) * rnd(0.7, 1.2); }
          for (const w of jan) if (w.f > 0) { w.f += dt * (0.18 + nv * 0.02); if (w.f > 1) { w.f = 0.6; const viz = jan.filter(v => v !== w && Math.abs(v.x - w.x) <= 44 && Math.abs(v.y - w.y) <= 42 && v.f === 0); const v = sorteia(viz); if (v) v.f = 0.3; pontos = Math.max(0, pontos - 3); } }
          if (el >= DUR) acabar(pontos, Math.round(DUR * 9), 'Fogo controlado!');
        }
        for (const w of jan) {
          P(w.x, w.y, 28, 26, '#1B1B1B'); P(w.x + 2, w.y + 2, 24, 22, w.f > 0 ? '#3B1A0A' : '#8ECAE6');
          if (w.f > 0) { const h = 6 + w.f * 18; for (let k = 0; k < 4; k++) { const fx = w.x + 4 + k * 6, fh = h * (0.6 + 0.4 * Math.sin(t * 12 + k * 2)); P(fx, w.y + 24 - fh, 5, fh, k % 2 ? '#FF8C42' : '#FFD166'); P(fx + 1, w.y + 24 - fh * 0.5, 3, fh * 0.5, '#E63946'); } }
        }
        for (const a of agua) { a.t += dt; P(a.x - 3 - a.t * 10, a.y - a.t * 6, 3, 3, 'rgba(142,202,230,.8)'); P(a.x + a.t * 10, a.y - a.t * 8, 3, 3, 'rgba(142,202,230,.8)'); }
        agua = agua.filter(a => a.t < 0.4);
        txt(String(pontos), 12, 16, '#FFD166', 9, 'left'); txt(`${Math.max(0, Math.ceil(DUR - el))}s`, 288, 16, '#FFFFFF', 8, 'right');
      },
    };
  });
}

// ================= PEDREIRO: empilhe os andares do prédio =================
export function obra(som = () => {}, nv = 1) {
  return jogo('🧱 Obra do prédio', 'Toque pra <b>soltar o andar</b>. Quanto mais certinho em cima do outro, melhor!', som, (ui, st, acabar) => {
    const ANDARES = 12; let pilha = [{ x: 100, w: 100 }], mov = { x: 0, w: 100, dir: 1 }, vel = 70 + nv * 10, pontos = 0, cai = null;
    return {
      toque() {
        if (cai) return; const topo = pilha[pilha.length - 1];
        const a = Math.max(mov.x, topo.x), b = Math.min(mov.x + mov.w, topo.x + topo.w), w = b - a;
        if (w <= 2) { som('erro'); vib(120); acabar(pontos, ANDARES * 15, 'O andar caiu! A obra parou aqui.'); return; }
        const perfeito = Math.abs(mov.x - topo.x) < 3;
        pilha.push(perfeito ? { x: topo.x, w: topo.w } : { x: a, w });
        pontos += perfeito ? 15 : Math.round(10 * w / topo.w); som(perfeito ? 'missao' : 'oi'); vib(perfeito ? 30 : 15);
        if (perfeito) estoura(topo.x + topo.w / 2, 150, '#FFD166', 12);
        if (pilha.length > ANDARES) { acabar(pontos, ANDARES * 15, 'Prédio pronto! 🏢'); return; }
        const n = pilha[pilha.length - 1]; mov = { x: Math.random() < 0.5 ? -n.w : 300, w: n.w, dir: Math.random() < 0.5 ? 1 : -1 }; mov.dir = mov.x < 0 ? 1 : -1; vel += 6;
      },
      draw(dt) {
        const { P, txt } = ui;
        P(0, 0, 300, 190, '#8ECAE6'); P(0, 176, 300, 14, '#5AA832');
        const base = 168, h = 12, sobe = Math.max(0, pilha.length - 9) * h;
        pilha.forEach((b, k) => { const y = base - k * h + sobe; if (y > -h && y < 190) { P(b.x, y, b.w, h - 1, k === 0 ? '#9AA3AD' : '#E8A33D'); for (let wx = b.x + 4; wx < b.x + b.w - 6; wx += 12) P(wx, y + 3, 5, 5, '#8ECAE6'); } });
        if (!st.fim) { mov.x += mov.dir * vel * dt; if (mov.x < -mov.w * 0.3) mov.dir = 1; if (mov.x > 300 - mov.w * 0.7) mov.dir = -1;
          const y = base - pilha.length * h + sobe; P(mov.x, y, mov.w, h - 1, '#FFD166'); P(mov.x + mov.w / 2, 0, 1, y, '#555'); }
        txt(`${pilha.length - 1}/${ANDARES} andares`, 8, 14, '#0B1730', 6, 'left'); txt(String(pontos), 292, 14, '#0B1730', 9, 'right');
      },
    };
  });
}

// ================= VENDEDOR: dê o troco certo =================
const PRODUTOS = [['🥥', 'Água de coco', 6], ['🍦', 'Picolé', 4], ['🐟', 'Peixe', 23], ['🧀', 'Queijo coalho', 8], ['🌽', 'Milho', 7], ['🍤', 'Porção de camarão', 35], ['🧃', 'Suco', 9], ['🕶️', 'Óculos de sol', 27]];
const NOTAS = [1, 2, 5, 10, 20];
export function troco(som = () => {}, nv = 1) {
  return jogo('💰 Barraca do Mercado', 'O cliente pagou: monte o <b>troco certinho</b> e toque em ENTREGAR.', som, (ui, st, acabar) => {
    const N = 6; let i = 0, pontos = 0, pedido, dado, t0, aviso = null;
    const novo = () => { const p = sorteia(PRODUTOS), q = nv >= 4 ? 1 + Math.floor(Math.random() * 3) : 1, total = p[2] * q, pagos = [10, 20, 50, 100].filter(v => v > total), pago = pagos[Math.floor(Math.random() * Math.min(2, pagos.length))] || 100; pedido = { p, q, total, pago, troco: pago - total }; dado = 0; t0 = performance.now(); };
    novo();
    const rects = () => [...NOTAS.map((v, k) => ({ x: 8 + k * 58, y: 108, w: 52, h: 34, v })), { x: 8, y: 150, w: 140, h: 32, acao: 'limpar' }, { x: 154, y: 150, w: 138, h: 32, acao: 'entregar' }];
    const fecha = () => { if (++i >= N) acabar(pontos, N * 20, 'Caixa fechado!'); else novo(); };
    return {
      toque(p) { const r = rects().find(r => dentro(p, r)); if (!r) return;
        if (r.v) { dado += r.v; som('oi'); }
        else if (r.acao === 'limpar') dado = 0;
        else { if (dado === pedido.troco) { const g = 10 + Math.round(10 * Math.max(0, 1 - (performance.now() - t0) / 15000)); pontos += g; som('missao'); estoura(150, 60, '#27AE60', 12); aviso = { t: performance.now(), txt: `troco certo! +${g}`, cor: '#27AE60' }; }
          else { som('erro'); vib(80); aviso = { t: performance.now(), txt: `o troco era ${pedido.troco}`, cor: '#E63946' }; } fecha(); } },
      draw() {
        const { P, txt, c } = ui;
        P(0, 0, 300, 190, '#2EC4B6'); P(0, 60, 300, 130, '#F4E3B5'); P(0, 56, 300, 6, '#E63946');
        if (st.fim) return;
        c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillText(pedido.p[0], 30, 40);
        txt(`${pedido.q > 1 ? pedido.q + '× ' : ''}${pedido.p[1]}`, 170, 20, '#0B1730', 6); txt(`custa ${pedido.total} · pagou ${pedido.pago}`, 170, 36, '#0B1730', 6);
        txt(`TROCO: ${dado}`, 150, 84, dado > pedido.troco ? '#E63946' : '#0B1730', 10);
        for (const r of rects()) botao(ui, r, r.v ? `${r.v}` : r.acao === 'limpar' ? 'LIMPAR' : 'ENTREGAR', r.v ? '#FFD166' : r.acao === 'limpar' ? '#F7B2AD' : '#27AE60', 7);
        txt(`CLIENTE ${i + 1}/${N}`, 8, 52, '#0B1730', 5, 'left'); txt(String(pontos), 292, 52, '#0B1730', 7, 'right');
        if (aviso && performance.now() - aviso.t < 1000) txt(aviso.txt, 150, 100, aviso.cor, 6);
      },
    };
  });
}

// ================= DJ: ritmo na orla à noite =================
export function ritmo(som = () => {}, nv = 1) {
  return jogo('🎧 Som na orla', 'As notas descem: toque na <b>coluna certa</b> quando a nota passar na linha!', som, (ui, st, acabar) => {
    const TOTAL = 26, bpm = 96 + nv * 6, passo = 60 / bpm; let notas = [], criadas = 0, prox = 1, pontos = 0, combo = 0, t0 = performance.now(), aviso = null; const V = 90 + nv * 6, LINHA = 160;
    const cols = [60, 150, 240];
    return {
      toque(p) { if (!p) return; const col = cols.reduce((a, c, k) => (Math.abs(p.x - c) < Math.abs(p.x - cols[a]) ? k : a), 0);
        const n = notas.filter(n => n.col === col && !n.ok).sort((a, b) => Math.abs(a.y - LINHA) - Math.abs(b.y - LINHA))[0];
        if (n && Math.abs(n.y - LINHA) < 16) { n.ok = true; combo++; const g = (Math.abs(n.y - LINHA) < 6 ? 6 : 3) + Math.min(combo, 8); pontos += g; som('concha'); estoura(cols[col], LINHA, '#FF8C42', 6); aviso = { t: performance.now(), txt: Math.abs(n.y - LINHA) < 6 ? `PERFEITO x${combo}` : 'boa', cor: '#FFD166' }; }
        else { combo = 0; som('erro'); } },
      draw(dt, t) {
        const { P, txt } = ui;
        P(0, 0, 300, 190, '#0B1730'); for (let k = 0; k < 20; k++) P((k * 61) % 300, (k * 37) % 120, 1, 1, '#FFFFFF');
        for (const [k, x] of cols.entries()) { P(x - 22, 0, 44, 190, k === 1 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.03)'); }
        P(0, LINHA, 300, 2, '#FFD166');
        if (!st.fim) {
          prox -= dt; if (prox <= 0 && criadas < TOTAL) { notas.push({ col: Math.floor(Math.random() * 3), y: -10, ok: false }); criadas++; prox = passo * (Math.random() < 0.3 ? 0.5 : 1) * (nv < 3 ? 1.4 : 1); }
          for (const n of notas) { n.y += V * dt; if (!n.ok && n.y > LINHA + 18 && !n.perdeu) { n.perdeu = true; combo = 0; } }
          notas = notas.filter(n => n.y < 200 && !n.ok);
          if (criadas >= TOTAL && !notas.length) acabar(pontos, TOTAL * 12, 'A galera curtiu!');
        }
        for (const n of notas) { const x = cols[n.col]; P(x - 16, n.y - 6, 32, 12, ['#E63946', '#2EC4B6', '#8E6CCF'][n.col]); P(x - 14, n.y - 4, 28, 3, 'rgba(255,255,255,.4)'); }
        for (const [k, x] of cols.entries()) P(x - 18, LINHA + 6, 36, 18, ['#E63946', '#2EC4B6', '#8E6CCF'][k]);
        txt(String(pontos), 12, 16, '#FFD166', 9, 'left'); if (combo > 1) txt(`x${combo}`, 288, 16, '#FF8C42', 8, 'right');
        if (aviso && performance.now() - aviso.t < 500) txt(aviso.txt, 150, 120, aviso.cor, 8);
      },
    };
  });
}

export const JOGOS_TRABALHO = { consulta, suspeito, resgate, quiz, receita, fogo, obra, troco, ritmo };
