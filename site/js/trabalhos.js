import {gameNow,nearestTarget} from './estabilidade55.js';
import {suspectDescription} from './policia56.js';
import {gridMove,puzzleProgress,ROUTE_LAYOUTS} from './profissoes-extra.js';
// Jogos de trabalho de Guarapari Pixel: cada profissão tem o seu. Ficam mais difíceis com o nível da profissão (nv 1–10).
// Todos devolvem { pontos, estrelas (0–3), max } ou null se a pessoa fechar. Toque no desenho (canvas) ou no botão.
import { overlay, entrada, particulas, estoura, vib, hd, hdReset, caixa } from './minigames.js';
import { desenharBonecoHD } from './boneco.js';
import { fundo, painelVidro, balao, barraTempo, chama, fumaca, janela, nota, alvoNota, feixes, boia, banhista, andar } from './cenarios-hd.js';
let CTX = null; // canvas HD do jogo aberto (pros bonecos)

const rnd = (a, b) => a + Math.random() * (b - a);
const sorteia = arr => arr[Math.floor(Math.random() * arr.length)];
const embaralha = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dentro = (p, r) => p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
const estrelasDe = (pontos, max) => (pontos >= max * 0.85 ? 3 : pontos >= max * 0.6 ? 2 : pontos >= max * 0.3 ? 1 : 0);

// moldura comum: abre, roda o desenho, fecha com o resultado
function jogo(titulo, ajuda, som, criar) {
  return new Promise(resolve => {
    const ui = overlay(titulo, 'TOQUE NO DESENHO', { ready: true });
    const btn = ui.el.querySelector('.mgbtn'); btn.style.display = 'none';
    // desenho em alta: mesmas coordenadas 300 x 190, letra moderna (Montserrat) e bonecos HD
    const c = hd(ui); CTX = c;
    const escura = cor => { const m = /^#([0-9a-f]{6})$/i.exec(cor); if (!m) return false; const n = parseInt(m[1], 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) < 110; };
    ui.txt = (t, x, y, cor = '#FFFFFF', tam = 12, al = 'center') => { const e = escura(cor); c.save(); c.font = `800 ${Math.round(tam * 1.35)}px Montserrat,system-ui,sans-serif`; c.textAlign = al; c.lineJoin = 'round';
      c.lineWidth = e ? 1.6 : Math.max(2.4, tam * .45); c.strokeStyle = e ? 'rgba(255,255,255,.85)' : '#0B1730'; c.strokeText(t, x, y); c.fillStyle = cor; c.fillText(t, x, y); c.restore(); };
    const st = { fim: false };
    let last = gameNow(), off, closed = false, finalResult = null;
    const sair = r => { if(closed)return;closed=true;off?.();ui.close();resolve(r); };
    ui.el.querySelector('.mgx').onclick = () => sair(finalResult);
    const acabar = (pontos, max, txt) => {
      if (st.fim) return; st.fim = true;
      const estrelas = estrelasDe(pontos, max); som(estrelas >= 2 ? 'missao' : estrelas ? 'concha' : 'erro'); vib(estrelas >= 2 ? [40, 40, 90] : 60);
      ui.msg(`${txt || 'Fim de turno!'} <b>${pontos}</b> pontos · ${'⭐'.repeat(estrelas)}${'☆'.repeat(3 - estrelas)}`);
      finalResult={pontos,estrelas,max};ui.result(() => sair(finalResult));
    };
    ui.msg(ajuda);
    const g = criar(ui, st, acabar), cursor = { x: 150, y: 150 };
    let keyboard = false;
    ui.cv.setAttribute('aria-label', 'Use as setas para mover o cursor. Enter ou Espaço para escolher.');
    const moves = {ArrowUp:[0,-12],ArrowDown:[0,12],ArrowLeft:[-12,0],ArrowRight:[12,0]};
    off = entrada(ui, {
      tecla(key) {
        if (st.fim) return false;
        if (g.tecla?.(key)) return true;
        const step = moves[key];
        if (!step) return false;
        cursor.x=Math.max(6,Math.min(294,cursor.x+step[0]));
        cursor.y=Math.max(6,Math.min(184,cursor.y+step[1]));
        keyboard=true;
        return true;
      },
      toque(p) { if (!st.fim) g.toque?.(p || cursor); }
    });
    const loop = now => {
      if (closed || !ui.el.isConnected) { sair(finalResult); return; }
      const dt=Math.min(.05,(now-last)/1000);last=now;
      hdReset(c);c.textAlign='center';g.draw(dt,now/1000);particulas(ui.P,dt);
      if (keyboard && !st.fim) { c.strokeStyle='#fff';c.lineWidth=1.6;c.strokeRect(cursor.x-5,cursor.y-5,10,10); }
      ui.frame(loop);
    };
    ui.frame(loop);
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
  { s: '📅', txt: 'Veio marcar um horário', cura: 'Agenda', e: '📅' },
  { s: '🗂️', txt: 'Trouxe uma ficha antiga', cura: 'Arquivo', e: '🗂️' },
  { s: '🪪', txt: 'Primeira vez no posto', cura: 'Cadastro', e: '🪪' },
  { s: '🔔', txt: 'Já tem hora marcada', cura: 'Recepção', e: '🔔' },
  { s: '🏥', txt: 'Procura a sala de jogos', cura: 'Oficina', e: '🎨' },
  { s: '🗺️', txt: 'Quer conhecer o prédio', cura: 'Informações', e: '🗺️' },
];
export function consulta(som = () => {}, nv = 1) {
  return jogo('🩺 Consultório', 'Leia o pedido do visitante fictício e escolha o <b>setor do posto</b>. Rápido dá bônus!', som, (ui, st, acabar) => {
    const N = 6, tempo = Math.max(2.6, 6 - nv * 0.32); let i = 0, pontos = 0, t0 = gameNow(), caso, ops, aviso = null, entra = 0;
    const novo = () => { caso = sorteia(CASOS); ops = embaralha([caso, ...embaralha(CASOS.filter(c => c !== caso)).slice(0, nv >= 5 ? 3 : 2)]); t0 = gameNow(); entra = 0; };
    novo();
    const rects = () => ops.map((o, k) => ({ x: 8 + k * (284 / ops.length), y: 146, w: 284 / ops.length - 6, h: 36, o }));
    return {
      toque(p) {
        const r = rects().find(r => dentro(p, r)); if (!r) return;
        const ok = r.o === caso, rapido = 1 - Math.min(1, (gameNow() - t0) / 1000 / tempo);
        if (ok) { const g = 10 + Math.round(rapido * 10); pontos += g; som('concha'); vib(20); estoura(150, 70, '#27AE60', 12); aviso = { t: gameNow(), txt: `+${g} encaminhado`, cor: '#27AE60' }; }
        else { som('erro'); vib(80); aviso = { t: gameNow(), txt: `era ${caso.cura}`, cor: '#E63946' }; }
        if (++i >= N) acabar(pontos, N * 20, 'Turno no Posto acabou!'); else novo();
      },
      draw(dt, t) {
        const { P, txt, c } = ui; entra = Math.min(1, entra + dt * 4);
        fundo(c, 'consulta'); { const g = c.createLinearGradient(0, 0, 0, 18); g.addColorStop(0, '#E5484D'); g.addColorStop(1, '#AE2530'); c.fillStyle = g; c.fillRect(0, 0, 300, 18); } txt('POSTO DE SAÚDE · CONSULTÓRIO', 150, 12, '#FFFFFF', 6);
                        pessoa(P, 60 - (1 - entra) * 80, 82, { camisa: '#8E6CCF' });
        if (st.fim) return;
        balao(c, 90, 34, 130, 40);
        c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillText(caso.s, 112, 64);
        txt(caso.txt, 170, 58, '#0B1730', 7);
        const k = Math.max(0, 1 - (gameNow() - t0) / 1000 / tempo); barraTempo(c, 90, 127, 200, 5, k);
        if (k <= 0) { som('erro'); aviso = { t: gameNow(), txt: 'tempo de atendimento esgotado', cor: '#E63946' }; if (++i >= N) acabar(pontos, N * 20, 'Turno no Posto acabou!'); else novo(); }
        for (const r of rects()) { botao(ui, r, '', '#FFD166'); c.font = '14px sans-serif'; c.fillText(r.o.e, r.x + 14, r.y + 23); txt(r.o.cura, r.x + r.w / 2 + 8, r.y + 22, '#0B1730', r.o.cura.length > 9 ? 5 : 6); }
        txt(`PACIENTE ${Math.min(i + 1, N)}/${N}`, 8, 30, '#0B1730', 6, 'left'); txt(String(pontos), 292, 30, '#0B1730', 9, 'right');
        if (aviso && gameNow() - aviso.t < 900) txt(aviso.txt, 150, 92 - (gameNow() - aviso.t) / 40, aviso.cor, 7);
      },
    };
  });
}

// ================= POLICIAL: ache o suspeito na multidão =================
const CAMISAS = [['vermelha', '#E63946'], ['azul', '#2E86C1'], ['verde', '#27AE60'], ['amarela', '#FFD166'], ['roxa', '#8E6CCF'], ['branca', '#F2F2F2']];
export function suspeito(som = () => {}, nv = 1) {
  return jogo('👮 Patrulha na orla', 'Leia a descrição do rádio e toque no <b>suspeito certo</b> antes que ele suma!', som, (ui, st, acabar) => {
    const N = 7; let i = 0, pontos = 0, t0, povo, alvo, desc, aviso = null; const tempo=Math.max(5,10-nv*.35);
    const novo = () => {
      const n = Math.min(12, 6 + nv); povo = [];
      for (let k = 0; k < n; k++) { const cam = sorteia(CAMISAS); povo.push({ cam, chapeu: Math.random() < 0.4 ? '#1B1B1B' : null, oculos: Math.random() < 0.35, x: 30 + (k % 6) * 46, y: 64 + Math.floor(k / 6) * 52, ph: Math.random() * 6 }); }
      alvo = sorteia(povo);
      // garante que só o alvo bate com a descrição
      for (const q of povo) if (q !== alvo && q.cam === alvo.cam && !!q.chapeu === !!alvo.chapeu && q.oculos === alvo.oculos) q.oculos = !q.oculos;
      desc=suspectDescription(alvo); t0 = gameNow();
    };
    novo();
    return {
      toque(p) {
        if(!p)return;const q=nearestTarget(povo,p,20); if (!q) return;
        if (q === alvo) { const g = 10 + Math.round(10 * Math.max(0, 1 - (gameNow() - t0) / 1000 / tempo)); pontos += g; som('missao'); vib(30); estoura(q.x, q.y, '#FFD166', 14); aviso = { t: gameNow(), txt: `PEGO! +${g}`, cor: '#27AE60' }; }
        else { som('erro'); vib(80); aviso = { t: gameNow(), txt: 'pessoa errada!', cor: '#E63946' }; }
        if (++i >= N) acabar(pontos, N * 20, 'Patrulha encerrada!'); else novo();
      },
      draw(dt, t) {
        const { P, txt } = ui;
        fundo(ui.c, 'orla');
        if (st.fim) return;
        painelVidro(ui.c, 4, 4, 292, 22, 6, .85); txt('📻 ' + desc, 150, 18, '#FFD166', 6);
        for (const q of povo) pessoa(P, q.x + Math.sin(t * 1.5 + q.ph) * 3, q.y, { camisa: q.cam[1], chapeu: q.chapeu, oculos: q.oculos }, Math.sin(t * 8 + q.ph) > 0 ? 1 : 0);
        const k = Math.max(0, 1 - (gameNow() - t0) / 1000 / tempo); barraTempo(ui.c, 4, 28, 292, 3.4, k);
        if (k <= 0) { som('erro'); aviso = { t: gameNow(), txt: 'ele fugiu…', cor: '#E63946' }; if (++i >= N) acabar(pontos, N * 20, 'Patrulha encerrada!'); else novo(); }
        txt(String(pontos), 292, 38, '#0B1730', 8, 'right');
        if (aviso && gameNow() - aviso.t < 900) txt(aviso.txt, 150, 120 - (gameNow() - aviso.t) / 40, aviso.cor, 9);
      },
    };
  });
}

// ================= SALVA-VIDAS: resgate no mar =================
export function resgate(som = () => {}, nv = 1) {
  return jogo('🛟 Resgate no mar', 'Banhista acenando? Toque nele pra jogar a <b>boia</b>. Seja rápido!', som, (ui, st, acabar) => {
    const DUR = 25; let pontos = 0, perdidos = 0, nad = [], boias = [], prox = 0.6, t0 = gameNow(), aviso = null; const vida = Math.max(2.2, 4.8 - nv * 0.25);
    return {
      toque(p) {
        if (!p) return; const n=nearestTarget(nad,p,22,n=>!n.salvo&&!n.lancada);if(!n)return;n.lancada=true;
        boias.push({ x: 150, y: 176, tx: n.x, ty: n.y, k: 0, n }); som('oi');
      },
      draw(dt, t) {
        const { P, txt } = ui, el = (gameNow() - t0) / 1000;
        fundo(ui.c, 'mar'); ui.c.strokeStyle = 'rgba(255,255,255,.32)'; ui.c.lineWidth = .8; ui.c.lineCap = 'round'; for (let i = 0; i < 18; i++) { const x = (i * 37 + t * 14) % 320 - 10, y = 20 + (i * 23) % 140; ui.c.beginPath(); ui.c.moveTo(x, y); ui.c.quadraticCurveTo(x + 5, y - 1.6, x + 10, y); ui.c.stroke(); }
                if (!st.fim) {
          prox -= dt; if (prox <= 0) { nad.push({ x: rnd(30, 270), y: rnd(30, 140), t: el, salvo: false }); prox = Math.max(0.5, 1.5 - nv * 0.08) * rnd(0.7, 1.3); }
          for (const n of nad) if (!n.salvo && el - n.t > vida) { n.salvo = 'perdeu'; perdidos++; som('erro'); aviso = { t: gameNow(), txt: 'a onda levou pra outra praia…', cor: '#FFD166' }; }
          nad = nad.filter(n => n.salvo !== 'perdeu' && !(n.salvo && el - n.salvoEm > 0.6));
          if (el >= DUR) acabar(pontos, Math.round(DUR / 1.1) * 10, `Plantão encerrado! ${perdidos ? perdidos + ' escaparam.' : 'Ninguém escapou!'}`);
        }
        for (const n of nad) {
          const pede = !n.salvo, k = Math.min(1, (el - n.t) / vida);
          if (pede) banhista(ui.c, n.x, n.y, t, true, k); else { boia(ui.c, n.x, n.y + 4, 7.5); banhista(ui.c, n.x, n.y - 2, t, false); }
        }
        for (const b of boias) {
          b.k = Math.min(1, b.k + dt * 2.6); const x = 150 + (b.tx - 150) * b.k, y = 176 + (b.ty - 176) * b.k - Math.sin(b.k * Math.PI) * 30;
          boia(ui.c, x, y, 5.5, b.k * 9);
          if (b.k >= 1 && !b.n.salvo) { b.n.salvo = true; b.n.salvoEm = (gameNow() - t0) / 1000; pontos += 10; som('concha'); vib(25); estoura(b.tx, b.ty, '#FFFFFF', 10); }
        }
        boias = boias.filter(b => b.k < 1);
        txt(String(pontos), 12, 14, '#FFFFFF', 9, 'left'); txt(`${Math.max(0, Math.ceil(DUR - el))}s`, 288, 14, '#FFFFFF', 8, 'right');
        if (aviso && gameNow() - aviso.t < 1100) txt(aviso.txt, 150, 100, aviso.cor, 6);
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
    const lista=embaralha(PERGUNTAS).slice(0,6),tempo=Math.max(7,13-nv*.5); let i = 0, pontos = 0, t0 = gameNow(), ops = null, aviso = null;
    const prepara = () => { const q = lista[i]; ops = embaralha(q.slice(1)).map(o => ({ o, ok: o === q[1] })); t0 = gameNow(); };
    prepara();
    const rects = () => ops.map((o, k) => ({ x: 8 + (k % 2) * 146, y: 96 + Math.floor(k / 2) * 44, w: 138, h: 38, ...o }));
    const segue = () => { if (++i >= lista.length) acabar(pontos, lista.length * 20, 'A aula acabou!'); else prepara(); };
    return {
      toque(p) { const r = rects().find(r => dentro(p, r)); if (!r) return;
        if (r.ok) { const g = 10 + Math.round(10 * Math.max(0, 1 - (gameNow() - t0) / 1000 / tempo)); pontos += g; som('concha'); estoura(150, 60, '#FFD166', 10); aviso = { t: gameNow(), txt: `certo! +${g}`, cor: '#27AE60' }; }
        else { som('erro'); vib(60); aviso = { t: gameNow(), txt: `era: ${lista[i][1]}`, cor: '#E63946' }; }
        segue(); },
      draw() {
        const { P, txt, c } = ui;
        fundo(c, 'lousa');
        if (st.fim) return;
        txt(`PERGUNTA ${i + 1}/${lista.length}`, 8, 16, '#FFD166', 6, 'left'); txt(String(pontos), 292, 16, '#FFFFFF', 8, 'right');
        // quebra a pergunta em 2 linhas
        c.font = '700 8.5px Montserrat,system-ui,sans-serif'; const ws = lista[i][0].split(' '), ls = ['']; for (const w of ws) { const tt = (ls[ls.length - 1] + ' ' + w).trim(); if (c.measureText(tt).width > 280) ls.push(w); else ls[ls.length - 1] = tt; }
        ls.slice(0, 3).forEach((l, k) => txt(l, 150, 40 + k * 14, '#FFFFFF', 7));
        const k = Math.max(0, 1 - (gameNow() - t0) / 1000 / tempo); barraTempo(c, 8, 83, 284, 4, k);
        if (k <= 0) { som('erro'); aviso = { t: gameNow(), txt: `era: ${lista[i][1]}`, cor: '#E63946' }; segue(); return; }
        for (const r of rects()) botao(ui, r, r.o, '#F2E2C4', r.o.length > 14 ? 5 : 6);
        if (aviso && gameNow() - aviso.t < 1000) txt(aviso.txt, 150, 80, aviso.cor, 6);
      },
    };
  });
}

// ================= COZINHEIRO: moqueca na ordem certa =================
const INGRED = [['🐟', 'peixe'], ['🍅', 'tomate'], ['🧅', 'cebola'], ['🌿', 'coentro'], ['🫑', 'pimentão'], ['🧄', 'alho'], ['🍋', 'limão'], ['🦐', 'camarão'], ['🫒', 'azeite']];
export function receita(som = () => {}, nv = 1) {
  return jogo('🍲 Cozinha da Panela', 'Decore a <b>ordem dos ingredientes</b> da moqueca e coloque na panela igualzinho!', som, (ui, st, acabar) => {
    const RODADAS = 4;
    const sizes = Array.from({ length: RODADAS }, (_, round) => Math.min(7, 3 + Math.floor(nv / 3) + round));
    const max = sizes.reduce((sum, size) => sum + 10 + size * 4, 0);
    let r = 0, pontos = 0, seq, pos = 0, fase = 'mostra', t0 = gameNow(), aviso = null, grade;
    const nova = () => { const n = sizes[r]; grade = embaralha(INGRED).slice(0, 6); seq = Array.from({ length: n }, () => sorteia(grade)); pos = 0; fase = 'mostra'; t0 = gameNow(); };
    nova();
    const rects = () => grade.map((g, k) => ({ x: 18 + (k % 3) * 92, y: 92 + Math.floor(k / 3) * 46, w: 84, h: 40, g }));
    return {
      toque(p) {
        if (fase !== 'faz') return; const q = rects().find(q => dentro(p, q)); if (!q) return;
        const correct = q.g === seq[pos];
        if (correct) {
          pos++;
          pontos += 4;
          som('oi');
          estoura(150, 50, '#FF8C42', 6);
          if (pos < seq.length) return;
          pontos += 10;
          som('missao');
        } else {
          som('erro');
          vib(80);
        }
        const now = gameNow();
        aviso = { t: now, txt: correct ? 'Moqueca pronta!' : 'Era ' + seq[pos][1], cor: correct ? '#27AE60' : '#E63946' };
        fase = 'espera';
        if (++r >= RODADAS) acabar(pontos, max, aviso.txt);
      },
      draw(dt, t) {
        const { P, txt, c } = ui;
        fundo(c, 'cozinha'); // panela de barro com vapor
        for (let k = 0; k < 5; k++) { const e = (t * .7 + k / 5) % 1; c.fillStyle = `rgba(255,255,255,${.4 * (1 - e)})`; c.beginPath(); c.arc(126 + k * 12 + Math.sin(e * 6 + k) * 3, 46 - e * 34, 2 + e * 5, 0, 7); c.fill(); } c.fillStyle = '#FFFFFF'; // emoji herda a transparência do fillStyle
        if (st.fim) return;
        if (fase === 'espera' && gameNow() - aviso.t >= 850) nova();
        txt(`RODADA ${Math.min(r + 1, RODADAS)}/${RODADAS}`, 8, 14, '#FFD166', 6, 'left'); txt(String(pontos), 292, 14, '#FFFFFF', 8, 'right');
        c.textAlign = 'center';
        if (fase === 'mostra') {
          const k = (gameNow() - t0) / 1000, cada = Math.max(0.45, 0.9 - nv * 0.04), idx = Math.floor(k / cada);
          if (idx < seq.length) { c.font = '30px sans-serif'; c.fillText(seq[idx][0], 150, 72); txt(`${idx + 1}º: ${seq[idx][1]}`, 150, 30, '#FFFFFF', 7); }
          else { fase = 'faz'; }
          txt('DECORE A ORDEM…', 150, 120, '#FFD166', 8);
        } else {
          c.font = '12px sans-serif'; for (let k = 0; k < seq.length; k++) c.fillText(k < pos ? seq[k][0] : '❔', 150 - (seq.length - 1) * 9 + k * 18, 32);
          for (const q of rects()) { botao(ui, q, '', '#F2E2C4'); c.font = '18px sans-serif'; c.fillText(q.g[0], q.x + 20, q.y + 27); txt(q.g[1], q.x + 54, q.y + 24, '#0B1730', 5); }
        }
        if (aviso && gameNow() - aviso.t < 1000) txt(aviso.txt, 150, 86, aviso.cor, 7);
      },
    };
  });
}

// ================= BOMBEIRO: apague o fogo antes de espalhar =================
export function fogo(som = () => {}, nv = 1) {
  return jogo('🚒 Janelas em chamas', 'Toque nas <b>janelas acesas</b> assim que vir a brasa. Três acertos rápidos em sequência valem bônus.', som, (ui, st, acabar) => {
    const DUR = 25, jan = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) jan.push({ x: 66 + i * 44, y: 40 + j * 42, f: 0 });
    const alvo=10+Math.min(nv,6),max=alvo*9,agua=[];
    let pontos=0,prox=.5,t0=gameNow(),combo=0,apagadas=0;
    return {
      toque(p) {
        const w=jan.find(w=>dentro(p,{x:w.x-6,y:w.y-5,w:41,h:39}));
        if(!w)return;
        if(!w.f){
          combo=0;ui.msg('Procure a janela com a brasa.');return;
        }
        combo=w.f<.58?combo+1:0;
        pontos=Math.min(max,pontos+(w.f<.58?9:6)+(combo&&combo%3===0?3:0));
        w.f=0;apagadas++;som('concha');vib(15);
        if(agua.length<4)agua.push({x:w.x+14,y:w.y+12,t:0});
        if(!ui.light)estoura(w.x+14,w.y+12,'#8ECAE6',5);
        ui.msg(combo>=3?'Combo de '+combo+' janelas!':'Brasa apagada · '+apagadas+' de '+alvo+'.');
      },
      draw(dt, t) {
        const { P, txt } = ui, el = (gameNow() - t0) / 1000;
        const c = ui.c; fundo(c, 'predio'); if (Math.sin(t * 9) > 0) { c.fillStyle = '#4FC3F7'; c.beginPath(); c.arc(44, 136, 2.2, 0, 7); c.fill(); } else { c.fillStyle = '#FF3B47'; c.beginPath(); c.arc(48, 136, 2.2, 0, 7); c.fill(); } // giroflex
        if (!st.fim) {
          prox -= dt; if (prox <= 0) { const w = sorteia(jan.filter(w => w.f === 0)) || sorteia(jan); w.f = Math.max(w.f, 0.2); prox = Math.max(0.35, 1.3 - nv * 0.08) * rnd(0.7, 1.2); }
          for (const w of jan) if (w.f > 0) { w.f += dt * (0.18 + nv * 0.02); if (w.f > 1) { w.f = 0.6; const viz = jan.filter(v => v !== w && Math.abs(v.x - w.x) <= 44 && Math.abs(v.y - w.y) <= 42 && v.f === 0); const v = sorteia(viz); if (v) v.f = 0.3; pontos = Math.max(0, pontos - 3); } }
          if(apagadas>=alvo||el>=DUR)acabar(pontos,max,apagadas>=alvo?'Fogo controlado!':'Treino encerrado. Apague as brasas assim que surgirem.');
        }
        for (const w of jan) janela(c, w.x + 1, w.y + 1, 26, 24, w.f > 0);
        for (const w of jan) if (w.f > 0) {
          if(w.f>.45&&!ui.light)fumaca(c,w.x+14,w.y+2,t,w.x*.1);
          if(ui.light){P(w.x+7,w.y+15,15,11,'#e56345');P(w.x+12,w.y+10,7,15,'#ffd06c');}
          else chama(c,w.x+14,w.y+25,9,8+w.f*24,t,w.x);
        }
        for(let i=agua.length-1;i>=0;i--){
          const a=agua[i];a.t+=dt;
          if(a.t>=.36)agua.splice(i,1);
          else {P(a.x-6-a.t*12,a.y-2,5,2,'#a0e1ff');P(a.x+5+a.t*12,a.y+3,5,2,'#74cee9');}
        }
        txt(apagadas+'/'+alvo,12,16,'#FFD166',9,'left');txt(`${Math.max(0,Math.ceil(DUR-el))}s`,288,16,'#FFFFFF',8,'right');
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
        const c = ui.c; fundo(c, 'obra');
        const base = 168, h = 12, sobe = Math.max(0, pilha.length - 9) * h;
        pilha.forEach((b, k) => { const y = base - k * h + sobe; if (y > -h && y < 190) { andar(c, b.x, y, b.w, h, k === 0); } });
        if (!st.fim) { mov.x += mov.dir * vel * dt; if (mov.x < -mov.w * 0.3) mov.dir = 1; if (mov.x > 300 - mov.w * 0.7) mov.dir = -1;
          const y = base - pilha.length * h + sobe; c.strokeStyle = '#3A3F47'; c.lineWidth = .8; c.beginPath(); c.moveTo(mov.x + mov.w / 2, 8); c.lineTo(mov.x + mov.w / 2, y); c.stroke(); c.fillStyle = '#3A3F47'; c.fillRect(mov.x + mov.w / 2 - 2, 6, 4, 3); andar(c, mov.x, y, mov.w, h, false, true); }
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
    const novo = () => { const p = sorteia(PRODUTOS), q = nv >= 4 ? 1 + Math.floor(Math.random() * 3) : 1, total = p[2] * q, pagos = [10, 20, 50, 100, 120].filter(v => v > total), pago = pagos[Math.floor(Math.random() * Math.min(2, pagos.length))] || 100; pedido = { p, q, total, pago, troco: pago - total }; dado = 0; t0 = gameNow(); };
    novo();
    const rects = () => [...NOTAS.map((v, k) => ({ x: 8 + k * 58, y: 108, w: 52, h: 34, v })), { x: 8, y: 150, w: 140, h: 32, acao: 'limpar' }, { x: 154, y: 150, w: 138, h: 32, acao: 'entregar' }];
    const fecha = () => { if (++i >= N) acabar(pontos, N * 20, 'Caixa fechado!'); else novo(); };
    return {
      toque(p) { const r = rects().find(r => dentro(p, r)); if (!r) return;
        if (r.v) { dado += r.v; som('oi'); }
        else if (r.acao === 'limpar') dado = 0;
        else { if (dado === pedido.troco) { const g = 10 + Math.round(10 * Math.max(0, 1 - (gameNow() - t0) / 15000)); pontos += g; som('missao'); estoura(150, 60, '#27AE60', 12); aviso = { t: gameNow(), txt: `troco certo! +${g}`, cor: '#27AE60' }; }
          else { som('erro'); vib(80); aviso = { t: gameNow(), txt: `o troco era ${pedido.troco}`, cor: '#E63946' }; } fecha(); } },
      draw() {
        const { P, txt, c } = ui;
        fundo(c, 'mercado'); painelVidro(c, 56, 6, 236, 40, 8, .18);
        if (st.fim) return;
        c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#FFFFFF'; c.fillText(pedido.p[0], 30, 40);
        txt(`${pedido.q > 1 ? pedido.q + '× ' : ''}${pedido.p[1]}`, 170, 20, '#0B1730', 6); txt(`custa ${pedido.total} · pagou ${pedido.pago}`, 170, 36, '#0B1730', 6);
        txt(`TROCO: ${dado}`, 150, 84, dado > pedido.troco ? '#E63946' : '#0B1730', 10);
        for (const r of rects()) botao(ui, r, r.v ? `${r.v}` : r.acao === 'limpar' ? 'LIMPAR' : 'ENTREGAR', r.v ? '#FFD166' : r.acao === 'limpar' ? '#F7B2AD' : '#27AE60', 7);
        txt(`CLIENTE ${i + 1}/${N}`, 8, 52, '#0B1730', 5, 'left'); txt(String(pontos), 292, 52, '#0B1730', 7, 'right');
        if (aviso && gameNow() - aviso.t < 1000) txt(aviso.txt, 150, 100, aviso.cor, 6);
      },
    };
  });
}

// ================= DJ: ritmo na orla à noite =================
export function ritmo(som = () => {}, nv = 1) {
  return jogo('🎧 Som na orla', 'As notas descem: toque na <b>coluna certa</b> quando a nota passar na linha!', som, (ui, st, acabar) => {
    const total = 26, line = 152, travel = 1450;
    let beat = 60000 / (90 + nv * 6), windowMs = nv < 4 ? 165 : 135;
    const cols = [54, 150, 246], colors = ['#FF6681', '#2EE6D6', '#B88BFF'];
    const patterns = [[0,1,2,1],[2,0,1,2],[1,2,1,0],[0,2,0,1]];
    const start = gameNow() + 2500;
    let notes;
    const chart = (pattern = 0) => { notes = Array.from({ length: total }, (_, i) => ({
      lane: patterns[(pattern+Math.floor(i/4))%patterns.length][i%4], at: start+i*beat, judged:false
    })); };
    chart();
    ui.choose('Dificuldade', [['praia','Praia · assistido'],['normal','Orla · padrão'],['palco','Palco · avançado']], mode => {
      beat=60000/({praia:87,normal:90+nv*6,palco:145}[mode]);
      windowMs={praia:215,normal:nv<4?165:135,palco:110}[mode];
      chart(mode==='palco'?2:0);
    });
    let next = 0, cue = 0, score = 0, combo = 0, best = 0, hits = 0, perfect = 0, feedback = null;
    const lights = [-Infinity, -Infinity, -Infinity];
    const expire = now => {
      while (next < total && (notes[next].judged || now > notes[next].at + windowMs)) {
        if (!notes[next++].judged) {
          combo = 0;
          feedback = { text: 'Espere a nota chegar à linha.', at: now };
        }
      }
    };
    function play(lane) {
        const now = gameNow();
        expire(now);
        if (now < start - windowMs || next >= total) return;
        const current = notes[next];
        const delta = Math.abs(current.at - now);
        if (current.lane !== lane || delta > windowMs) {
          combo = 0;
          som('erro');
          feedback = { text: 'Fora do ritmo', at: now };
          return;
        }
        current.judged = true;
        lights[lane] = now;
        hits++;
        best = Math.max(best, ++combo);
        const precise = delta <= 60;
        if (precise) perfect++;
        score += (precise ? 6 : 3) + Math.min(combo, 8);
        som('concha');
        estoura(cols[lane], line, colors[lane], 6);
        feedback = { text: precise ? 'PERFEITO ×' + combo : 'No ritmo', at: now };
      }
    return {
      toque(p) { if (p) play(Math.max(0,Math.min(2,Math.floor(p.x/100)))); },
      tecla(key) { if (!['1','2','3'].includes(key)) return false; play(Number(key)-1); return true; },
      draw(dt, t) {
        const { P, txt, c } = ui, now = gameNow();
        fundo(c, 'palco');
        if (!ui.light) feixes(c, t);
        expire(now);
        if (cue < total && now >= notes[cue].at) {
          som('batidaDJ');
          cue = Math.min(total, Math.floor((now - start) / beat) + 1);
        }
        for (const [lane, x] of cols.entries()) {
          P(x - 43, 25, 86, 165, 'rgba(9,17,37,.56)');
          alvoNota(c, x, line + 17, colors[lane], now - lights[lane] < 150);
          txt(String(lane + 1), x, 177, '#FFFFFF', 6);
        }
        P(9, line, 282, 2, '#FFD166');
        for (let i = next; i < total; i++) {
          const n = notes[i];
          const wait = n.at - now;
          if (wait > travel) break;
          if (!n.judged) nota(c, cols[n.lane], line * (1 - wait / travel), colors[n.lane]);
        }
        txt(hits + '/' + total + ' notas', 10, 16, '#FFFFFF', 7, 'left');
        txt(combo > 1 ? 'Combo ×' + combo : score + ' pts', 290, 16, '#FFD166', 7, 'right');
        if (now < start - 500) txt(String(Math.ceil((start - now) / 1000)), 150, 95, '#FFFFFF', 17);
        if (feedback && now - feedback.at < 480) txt(feedback.text, 150, 113, '#FFD166', 7);
        if (next === total && now > notes[total - 1].at + windowMs) {
          const max = total * 6 + (total - 7) * 8 + 28;
          acabar(score, max, hits + ' acertos · ' + perfect + ' perfeitas · combo máximo ' + best + '.');
        }
      }
    };
  });
}

export function oficina(som=()=>{},nv=1){
 return jogo('🧰 Oficina Atlântico','Ajuste os quatro módulos para combinar com as cores de referência. Quebra-cabeça fictício.',som,(ui,st,acabar)=>{
 const colors=['#4FADDB','#F2BE60','#7BD3A4','#C78AE2'],N=5;let i=0,score=0,elapsed=0,goal=[],cur=[];const limit=Math.max(8,17-nv*.7);
 const next=()=>{goal=Array.from({length:4},()=>Math.floor(Math.random()*4));cur=goal.map(k=>(k+1+Math.floor(Math.random()*3))%4);elapsed=0;};next();
 const boxes=Array.from({length:4},(_,k)=>({x:25+k*65,y:105,w:55,h:45}));
 const finish=ok=>{if(ok){score+=12;som('concha');estoura(150,91,'#74D6B6',8);}else som('erro');if(++i>=N)acabar(score,N*12,'Serviço encerrado');else next();};
 return {toque(p){const k=boxes.findIndex(q=>dentro(p,q));if(k<0)return;cur[k]=(cur[k]+1)%4;if(puzzleProgress(cur,goal)===4)finish(true);},draw(dt){const {P,txt,c}=ui;P(0,0,300,190,'#172B3A');P(7,7,286,176,'#2E4352');txt('OFICINA ATLÂNTICO',150,19,'#D9F0F3',9);txt('Módulo '+Math.min(N,i+1)+'/'+N,18,34,'#FFFFFF',7,'left');txt(String(score),280,34,'#FFD166',9,'right');if(st.fim)return;P(19,45,262,47,'#12212E');for(let k=0;k<4;k++){P(28+k*65,52,49,30,colors[goal[k]]);txt(String(goal[k]+1),52+k*65,70,'#152537',8);botao(ui,boxes[k],String(cur[k]+1),colors[cur[k]],9);}txt('Toque para girar o seletor',150,166,'#DCE7E9',7);elapsed+=dt;barraTempo(c,20,176,260,5,Math.max(0,1-elapsed/limit));if(elapsed>=limit)finish(false);}};
 });
}
export function sucos(som = () => {}, nv = 1) {
  return jogo('🍹 Balcão tropical', 'Leia a comanda, dose as frutas e confira o copo antes de servir. Cada receita é um suco sem álcool.', som, (ui, st, acabar) => {
    const ingredients = [
      { name: 'Limão', color: '#B9E36A' }, { name: 'Morango', color: '#F47B87' },
      { name: 'Abacaxi', color: '#FFD26B' }, { name: 'Gelo', color: '#9FD9F1' }
    ];
    const menu = [
      { name: 'Limonada da orla', doses: [2, 0, 0, 1] },
      { name: 'Vermelho do verão', doses: [0, 2, 0, 1] },
      { name: 'Abacaxi gelado', doses: [0, 0, 2, 2] },
      { name: 'Brisa tropical', doses: [1, 0, 2, 1] },
      { name: 'Pôr do sol', doses: [0, 2, 1, 1] },
      { name: 'Mistura da casa', doses: [1, 1, 2, 2] }
    ];
    const orders = embaralha(nv < 4 ? menu.slice(0, 4) : menu).slice(0, nv < 4 ? 4 : 5);
    const limit = Math.max(13, 25 - nv);
    const buttons = ingredients.map((_, i) => ({ x: 7 + i * 73, y: 103, w: 67, h: 37 }));
    const clear = { x: 7, y: 147, w: 125, h: 35 }, serve = { x: 139, y: 147, w: 154, h: 35 };
    const mix = [0, 0, 0, 0];
    let index = 0, score = 0, elapsed = 0, feedback = '', nextAt = 0;
    const submit = () => {
      const ok = mix.every((dose, i) => dose === orders[index].doses[i]);
      if (ok) score += 12;
      som(ok ? 'concha' : 'erro');
      feedback = ok ? 'Comanda servida!' : 'Confira as quantidades antes de servir.';
      nextAt = gameNow() + 800;
    };
    return {
      toque(p) {
        if (nextAt) return;
        if (dentro(p, clear)) { mix.fill(0); return; }
        if (dentro(p, serve)) { submit(); return; }
        const i = buttons.findIndex(button => dentro(p, button));
        if (i >= 0 && mix[i] < 4) { mix[i]++; som('oi'); }
      },
      draw(dt) {
        const { P, txt, c } = ui;
        P(0, 0, 300, 190, '#164554');
        P(0, 95, 300, 95, '#6C4B3D');
        txt('SUCOS DA ORLA', 150, 17, '#FFF2CE', 9);
        if (nextAt && gameNow() >= nextAt) {
          if (++index === orders.length) return acabar(score, orders.length * 12, 'Pedidos finalizados.');
          mix.fill(0);
          elapsed = 0;
          nextAt = 0;
        }
        const order = orders[index];
        P(7, 26, 286, 63, '#0D3445');
        txt((index + 1) + '/' + orders.length + ' · ' + order.name, 15, 43, '#FFF2CE', 8, 'left');
        for (const [i, ingredient] of ingredients.entries()) {
          const x = 41 + i * 73;
          txt(ingredient.name, x, 62, ingredient.color, 6);
          txt(mix[i] + ' / ' + order.doses[i], x, 78, '#FFFFFF', 8);
          botao(ui, buttons[i], '+ ' + ingredient.name, ingredient.color, 6);
        }
        botao(ui, clear, 'ESVAZIAR', '#E1B996');
        botao(ui, serve, 'SERVIR SUCO', '#FFD166');
        if (nextAt) txt(feedback, 150, 99, '#FFD166', 7);
        else if ((elapsed += dt) >= limit) submit();
        barraTempo(c, 10, 91, 280, 3, Math.max(0, 1 - elapsed / limit));
      }
    };
  });
}
export function comandas(som = () => {}, nv = 1) {
  return jogo('🍲 Comandas de Meaípe', 'Escolha uma das duas mesas. Adicione os ingredientes que faltam. A mesa com menos tempo pode precisar ser atendida primeiro.', som, (ui, st, acabar) => {
    const menu = [
      ['Moqueca', [0,1,2]], ['Salada da orla',[1,2,3]], ['Peixe de panela',[0,2,3]], ['Legumes do dia',[1,3,2]]
    ];
    const ingredients = ['Peixe','Tomate','Coentro','Legumes'];
    const orders = embaralha(menu);
    const tables = [{ x:10,y:29,w:136,h:66 },{ x:154,y:29,w:136,h:66 }];
    const buttons = ingredients.map((_,i)=>({x:7+i*73,y:122,w:68,h:43}));
    const make = (i, now) => ({ dish:orders[i], got:new Set(), deadline:now+Math.max(5500,10500-nv*340)+(i%2?3600:0) });
    const now = gameNow();
    const active = [make(0,now),make(1,now)];
    let next=2, selected=0, served=0, mistakes=0, missed=0, note='';
    function clear(slot, at) {
      active[slot] = next < orders.length ? make(next++, at) : null;
      if (!active[selected]) selected = 1-selected;
      if (!active.some(Boolean)) acabar(Math.max(0,served*15-mistakes*2),60,served+' mesas servidas · '+missed+' expiradas · '+mistakes+' ingredientes trocados.');
    }
    return {
      toque(p) {
        const t=tables.findIndex(box=>dentro(p,box));
        if (t>=0) { if(active[t])selected=t;return; }
        const k=buttons.findIndex(box=>dentro(p,box)), order=active[selected];
        if (k<0||!order||order.got.has(k)) return;
        if (!order.dish[1].includes(k)) { mistakes++; note='Confira os ingredientes da mesa.';som('erro');return; }
        order.got.add(k);som('oi');note='';
        if (order.got.size===order.dish[1].length) { served++;note='Prato servido!';sound();clear(selected,gameNow()); }
      },
      draw(dt, t) {
        const time=gameNow(),{c,txt}=ui;
        fundo(c,'cozinha');
        txt('MESAS ATENDIDAS '+served+'/4',150,18,'#FFD166',8);
        for (let slot=0;slot<2;slot++) {
          const item=active[slot],box=tables[slot];
          if (item && item.deadline<=time) {missed++;note='A mesa encerrou o pedido.';clear(slot,time);}
          const order=active[slot];
          botao(ui,box,'',order?'#f4dbad':'#7c888b',6,selected===slot&&!!order);
          txt(order?.dish[0]||'Mesa livre',box.x+68,49,'#152437',7);
          if (!order) continue;
          txt(order.dish[1].map(n=>(order.got.has(n)?'✓ ':'')+ingredients[n]).join(' · '),box.x+68,68,'#152437',5);
          barraTempo(c,box.x+7,83,122,5,Math.min(1,(order.deadline-time)/11000));
        }
        for (let i=0;i<buttons.length;i++) botao(ui,buttons[i],ingredients[i],'#8edac9',7);
        txt(note||'Escolha a mesa e adicione os ingredientes',150,181,'#FFFFFF',7);
      }
    };
    function sound() { som('concha'); estoura(150,101,'#ffd166',8); }
  });
}

export function entregas(som=()=>{},nv=1){
 return jogo('📦 Rota de entregas','Toque nos blocos vizinhos para chegar ao destino, sem passar pelos bloqueios.',som,(ui,st,acabar)=>{
 const N=4,limit=Math.max(12,24-nv);let i=0,score=0,elapsed=0,route,pos,moves=0;const reset=()=>{route=ROUTE_LAYOUTS[i%ROUTE_LAYOUTS.length];pos=route.start;elapsed=0;moves=0;};reset();
 const rs=Array.from({length:15},(_,k)=>({x:32+(k%5)*48,y:49+Math.floor(k/5)*38,w:44,h:34}));
 const finish=ok=>{if(ok){score+=Math.max(8,15-Math.max(0,moves-6));som('concha');estoura(150,104,'#F8D576',8);}else som('erro');if(++i>=N)acabar(score,N*15,'Rotas concluídas');else reset();};
 return {toque(p){const k=rs.findIndex(q=>dentro(p,q));if(!gridMove(pos,k,route.blocked)){if(k>=0)som('erro');return;}pos=k;moves++;if(pos===route.end)finish(true);},draw(dt){const {P,txt,c}=ui;P(0,0,300,190,'#243D4F');txt('CENTRAL DE ENTREGAS',150,19,'#E7F4F2',9);txt('Rota '+Math.min(N,i+1)+'/'+N,13,35,'#FFFFFF',7,'left');txt('Pontos '+score,285,35,'#FFD166',7,'right');if(st.fim)return;for(let k=0;k<rs.length;k++){const q=rs[k],blocked=route.blocked.includes(k),col=blocked?'#66707B':k===pos?'#FFD166':k===route.end?'#63C6A3':'#385D6B';P(q.x,q.y,q.w,q.h,col);P(q.x,q.y,q.w,1,'#819DA5');if(blocked){for(let z=0;z<4;z++)P(q.x+4+z*10,q.y+14,6,4,'#D3A26A');}else if(k===pos)txt('VOCÊ',q.x+22,q.y+20,'#182E40',7);else if(k===route.end)txt('FIM',q.x+22,q.y+20,'#183E3D',7);else if(gridMove(pos,k,route.blocked))txt('•',q.x+22,q.y+20,'#B0D9D9',9);}elapsed+=dt;barraTempo(c,30,174,240,5,Math.max(0,1-elapsed/limit));if(elapsed>=limit)finish(false);}};
 });
}
export const JOGOS_TRABALHO = { consulta, suspeito, resgate, quiz, receita, fogo, obra, troco, ritmo,oficina,sucos,entregas,comandas };
