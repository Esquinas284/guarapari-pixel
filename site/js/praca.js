// Praça: sala leve, separada da cidade. Toque pra andar, suba no trio, jogue bexiga e fale com frases prontas.
import * as rede from './online.js';
import { PW, PH, DECK, noDeck, livre, livrePerto, rota, pouso, BEXIGA, mira, FRASES, FESTA, festaEm } from './praca-regras.js';
import { pintarFundo, pintarTrio, giro, noTrio, desenharTrio, desenharVivo, desenharLuzes, bexigaCor } from './praca-arte.js';
import { desenharBonecoHD, lookPadrao, visualDoMorador } from './boneco.js';
import { normalizarLook } from './avatar.js';
import { GESTOS, gestoAtual, desenharGesto } from './social.js';
import { cleanSupport, restoreCatGift } from './apoiadores.js';
import { restaurarPresente } from './kiss.js';
import { somPraca } from './praca-som.js';
import { Progresso } from './progresso.js';
import { menuPraca } from './praca-menu.js';
import { esc } from './util.js';

export const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); rede.scheduleSave(); } catch {} } };
const VEL = 36;
// passos do caminho da pessoa (uma vez por visita), pra saber onde o jogo perde gente; vai só o nome do passo
const passos = new Set(); export function marcar(p) { if (passos.has(p)) return; passos.add(p); rede.initialize().then(() => rede.request('/api/passo', { method: 'POST', body: JSON.stringify({ p }) })).catch(() => {}); }
export const ehNoite = (d = new Date(Date.now() - 3 * 36e5)) => d.getUTCHours() >= 18 || d.getUTCHours() < 5;
export function quando(f, agora = Date.now()) {
  if (f.ativa) return 'Festa agora!';
  const h = (f.ini - agora) / 36e5; if (h < 1) return `Festa em ${Math.max(1, Math.ceil(h * 60))} min`;
  const dia = x => Math.floor((x - 3 * 36e5) / 864e5), d = dia(f.ini) - dia(agora);
  return d === 0 ? 'Festa hoje, 20h' : d === 1 ? 'Festa amanhã, 20h' : 'Festa sexta, 20h';
}
export function quemSou() {
  const a = ls.get('gp_arroba', null), eu = ls.get('gp_eu', null), salvos = ls.get('gp_looks', {});
  const nome = a?.u ? '@' + a.u : eu?.nome || 'Visitante', salvo = salvos?.[a?.u ? '@' + a.u : 'visitante'];
  let look = normalizarLook(salvo);
  if (!look) { // visitante novo: um visual sorteado que fica guardado
    const p = l => l[Math.floor(Math.random() * l.length)];
    look = { ...lookPadrao(), skin: p(['#F6D3B3', '#E8B48F', '#C68863', '#8D5A3B', '#5E3A26']), shirt: p(['#E63946', '#2EC4B6', '#FF8C42', '#8E6CCF', '#3DA35D', '#F7B2AD']), hair: p(['#1B1B1B', '#3B2A1E', '#6B4423', '#E8C35A']), hs: p(['curto', 'longo', 'coque', 'cacheado', 'blackpower']) };
    if (!a?.u) ls.set('gp_looks', { ...salvos, visitante: look });
  }
  return { u: a?.u || null, nome, salvo: !!salvo, look: restoreCatGift(a?.u, cleanSupport(a?.u, restaurarPresente(a?.u, look))) };
}

// abre a praça; devolve uma promessa com o destino quando a pessoa sai. `premiar(xp, moedas, motivo)` paga na hora.
export async function abrirPraca({ look = null, prog = null, voltar = null } = {}) {
  if (document.querySelector('#praca')) return null;
  const eu = quemSou(); if (look) eu.look = look;
  const el = document.createElement('section'); el.id = 'praca'; el.setAttribute('aria-label', 'Praça do Encontro');
  el.innerHTML = `<canvas id="pcTela"></canvas>
    <div class="pcTopo"><div class="pcPlaca"><b>PRAÇA</b><span id="pcGente">Entrando…</span></div><div class="pcDir"><button id="pcSom" aria-label="Ligar ou desligar o som">🔊</button>${voltar ? `<button id="pcSair">${voltar}</button>` : ''}</div></div>
    <button id="pcFesta" hidden></button>
    <div id="pcTrio" hidden><span id="pcTrioT"></span><div class="pcBarra"><i></i><b></b></div></div>
    <div id="pcAviso" role="status" aria-live="polite" hidden></div>
    <ol id="pcPlacar" hidden aria-label="Mira do dia"></ol>
    <div id="pcPainel" hidden></div>
    <div class="pcAcoes"><button id="pcGesto"><span>👋</span>Gestos</button><button id="pcFala"><span>💬</span>Falar</button><button id="pcBexiga" aria-pressed="false"><span>🎈</span>Bexiga</button></div>
    <nav class="pcDock" aria-label="Menu">${[['mapa', '🗺️', 'Mapa'], ['amigos', '👥', 'Amigos'], ['roupas', '👕', 'Roupas'], ['casa', '🏠', 'Casa'], ['novidades', '📰', 'Novidades']].map(([id, e, n]) => `<button data-aba="${id}"><span>${e}</span>${n}</button>`).join('')}</nav>`;
  document.body.append(el); document.body.classList.add('na-praca');
  const $ = s => el.querySelector(s), cv = $('#pcTela'), c = cv.getContext('2d'), som = somPraca();
  const p = { x: 70 + Math.random() * 36, y: 112 + Math.random() * 12, rota: [], moving: false, gesto: null, gestoAte: 0, gestoSeq: 0, gestoInicio: 0, molhado: 0, voo: null };
  let W = 1, H = 1, S = 4, cam = { x: 0, y: 0 }, fim = false, t0 = performance.now(), ultimo = t0, armado = false, proximo = 0, festa = festaEm(Date.now()), noite = ehNoite(), fundo = pintarFundo(noite), trioImg = pintarTrio();
  let est = { ang: 0, fase: 'ok', seguro: 0 }, angTela = 0, npcs = [], bexigas = [], gotas = [], falas = new Map(), molhados = new Map(), voos = new Map(), confete = [], falta = null, conectado = false, tremor = 0, toque = null, mostraTrio = 0;
  const teclas = new Set(), leve = (navigator.hardwareConcurrency || 8) <= 4; let teto = leve ? 1.5 : 2, soma = 0, quadros = 0;
  prog ||= new Progresso({ hud() {}, ganho() {}, subiu: (n, t, b) => setTimeout(() => fim || aviso(`⭐ Nível ${n}: ${t}! +${b} 🪙`, 4200, true), 2600) });
  const ganhar = (xp, m, txt) => prog.ganhar(xp, m, txt);
  // moedas da praça com teto por dia, pra ninguém viver de jogar bexiga
  const hoje = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  function pagar(tipo, max, xp, m, txt) { let d = ls.get('gp_praca', {}); if (d.d !== hoje()) d = { d: hoje() }; if ((d[tipo] || 0) >= max) return ''; d[tipo] = (d[tipo] || 0) + 1; ls.set('gp_praca', d); ganhar(xp, m, txt); return ` +${m} 🪙`; }

  let tAviso; function aviso(txt, ms = 3200, forte = false) { const a = $('#pcAviso'); a.textContent = txt; a.className = forte ? 'forte' : ''; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => (a.hidden = true), ms); }
  const aberto = () => est.fase === 'ok';
  function medir() {
    W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight; const d = Math.min(teto, devicePixelRatio || 1);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.dpr = d; S = Math.max(W / PW, H / PH); if (W / S > 130) S = Math.max(S, W / 150);
  }
  const tela = (x, y) => [(x - cam.x) * S, (y - cam.y) * S], mundo = (sx, sy) => ({ x: sx / S + cam.x, y: sy / S + cam.y });

  // ---------- rede ----------
  const pacote = () => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, ang: 0, moving: p.moving, gesto: gestoAtual(p), gestoSeq: p.gestoSeq, look: eu.look, nome: eu.nome.replace(/^@/, '') });
  const quemE = id => (rede.souEu(id) ? { x: p.x, y: p.y, eu: true } : (n => n && { x: n.dx, y: n.dy, npc: true, nome: '@' + n.m.u })(npcs.find(n => n.id === id)) || (o => o && { x: o.dx, y: o.dy, nome: o.nome })(rede.pracaPeers().find(o => o.id === id)));
  function ouvir(m) {
    const agora = performance.now();
    if (m.type === 'praca') {
      est = m; m.n?.forEach((v, i) => { const n = npcs[i]; if (!n) return; [n.x, n.y, n.mov] = v; if (n.dx == null) { n.dx = n.x; n.dy = n.y; } if (v[3] !== n.gesto) { n.gesto = v[3]; n.gIni = Date.now(); } });
    } else if (m.type === 'praca_npcs') npcs = m.npcs.map(n => ({ ...n, look: visualDoMorador(n.m) }));
    else if (m.type === 'praca_oi') {
      festa = m.festa; ls.set('gp_festas', m.itens);
      eu.m = m.eu; if (m.eu && !eu.salvo && !look) { eu.look = visualDoMorador(m.eu); }
      if (eu.look.festa && !m.itens.includes(eu.look.festa)) delete eu.look.festa;
      eu.tombos = m.tombos; chip();
      if (m.eu && !voltar && ls.get('gp_boasvindas', null) !== m.eu.u) { ls.set('gp_boasvindas', m.eu.u); menu.abrir('bemvindo'); }
    } else if (m.type === 'praca_fala') { falas.set(rede.souEu(m.de) ? 'eu' : m.de, { txt: FRASES[m.i], em: agora }); if (!rede.souEu(m.de)) som.tique(); }
    else if (m.type === 'praca_bexiga') { bexigas.push({ ...m, t: agora, cor: bexigaCor(Math.round(m.x1 * 3 + m.y1)) }); som.joga(); }
    else if (m.type === 'praca_splash') {
      for (let i = 0; i < 16; i++) gotas.push({ x: m.x, y: m.y, vx: (Math.random() - .5) * 34, vy: -12 - Math.random() * 26, t: 0 }); som.splash();
      for (const a of m.alvos) { molhados.set(rede.souEu(a) ? 'eu' : a, agora + 3200); if (rede.souEu(a)) { tremor = agora + 260; const q = quemE(m.de); aviso(`💦 ${q?.nome || 'Alguém'} te molhou!`); try { navigator.vibrate?.(40); } catch {} } }
      if (rede.souEu(m.de) && m.alvos.length) { const g = pagar('bexiga', 30, 2, 1, '🎈 Na mosca'); const q = quemE(m.alvos[0]); aviso(m.alvos.length > 1 ? `🎯 Molhou ${m.alvos.length} de uma vez!${g}` : `🎯 Acertou ${q?.nome || ''}!${g}`, 1800); }
    } else if (m.type === 'praca_tombou') {
      eu.tombos = m.total; tremor = agora + 900; mostraTrio = agora + 2200; som.tombo(); falas.clear();
      for (let i = 0; i < (leve ? 40 : 90); i++) confete.push({ x: 88 + (Math.random() - .5) * 80, y: 60 + Math.random() * 20, vx: (Math.random() - .5) * 50 + m.lado * 18, vy: -30 - Math.random() * 40, t: 0, cor: ['#FFE066', '#FF6B8A', '#57ECA0', '#6BD3FF'][i % 4] });
      if (noDeck(p) || m.foi.some(id => rede.souEu(id))) { const a = pouso(rede.meuId_() || 'eu', m.lado); p.voo = { x0: p.x, y0: p.y, ...a, t: agora }; p.rota = []; const g = pagar('tombo', 5, 25, 15, '🚚 Tombou o trio'); aviso(`🚚💥 TOMBOU! Você estava lá!${g}`, 5200, true); }
      else aviso(`🚚💥 TOMBOU!${m.total > 1 ? ` Já são ${m.total} tombos!` : ' Foi o primeiro tombo!'}`, 4200, true);
      for (const q of rede.pracaPeers()) if (m.foi.includes(q.id)) voos.set(q.id, agora); for (const n of npcs) if (noDeck({ x: n.dx, y: n.dy })) voos.set(n.id, agora);
      try { navigator.vibrate?.([60, 40, 120]); } catch {}
    } else if (m.type === 'praca_placar') { const o = $('#pcPlacar'); o.innerHTML = '<li class="t">🎯 Mira do dia</li>' + m.top.slice(0, 3).map(r => `<li class="${rede.souEu(r.id) ? 'eu' : ''}"><span>${esc(rede.souEu(r.id) ? 'Você' : r.nome)}</span><b>${r.n}</b></li>`).join(''); o.hidden = !m.top.length; }
    else if (m.type === 'praca_falta') { falta = m.s; chip(); }
    else if (m.type === 'praca_item') { falta = 0; const l = new Set(ls.get('gp_festas', [])); l.add(m.festa); ls.set('gp_festas', [...l]); vestir(m.festa); som.premio(); aviso('🎉 O chapéu da festa é seu! Só quem veio tem.', 6000, true); chip(); }
  }
  function vestir(f) {
    const l = { ...eu.look }; if (f) l.festa = f; else delete l.festa; usar(l);
  }
  function usar(l) {
    eu.look = l;
    const s = ls.get('gp_looks', {}); s[eu.u ? '@' + eu.u : 'visitante'] = eu.look; ls.set('gp_looks', s); eu.salvo = true;
  }
  function chip() {
    const b = $('#pcFesta'), meus = ls.get('gp_festas', []), tem = meus.includes(festa.id); b.hidden = false; b.classList.toggle('on', festa.ativa);
    b.textContent = festa.ativa ? (tem ? (eu.look.festa ? '🎉 Festa! Guardar chapéu' : '🎉 Festa! Usar chapéu') : falta > 0 ? `🎁 Chapéu grátis em ${Math.floor(falta / 60)}:${String(Math.floor(falta % 60)).padStart(2, '0')}` : '🎁 Fique 3 min e ganhe o chapéu') : `🎉 ${quando(festa)}`;
  }
  $('#pcFesta').onclick = () => {
    const meus = ls.get('gp_festas', []);
    if (meus.length && (festa.ativa ? meus.includes(festa.id) : true)) { vestir(eu.look.festa ? null : meus.at(-1)); chip(); return aviso(eu.look.festa ? '🎉 Chapéu no lugar!' : 'Chapéu guardado. Toque de novo pra usar.'); }
    aviso(festa.ativa ? 'Fique 3 minutos na festa e o chapéu é seu!' : 'Toda sexta, das 20h às 22h. Quem vem ganha um chapéu que não vende na loja.', 5000);
  };

  // ---------- controles ----------
  function andar(x, y) { if (p.voo) return; p.gesto = null; const r = rota(p, livrePerto(x, y, aberto()), aberto()); p.rota = r; marcar('andou'); const f = r.at(-1); toque = f && { ...f, t: performance.now() }; }
  function armar(v = !armado) { armado = v; $('#pcBexiga').setAttribute('aria-pressed', String(v)); el.classList.toggle('mirando', v); painel(null); if (v && !ls.get('gp_praca_dica2', 0)) { ls.set('gp_praca_dica2', 1); aviso('🎈 Agora toque em quem você quer molhar!'); } }
  function jogar(x, y) {
    const agora = performance.now(); if (agora < proximo) return; if (!rede.enviarPraca({ type: 'praca_bexiga', ...mira(p, x, y) })) return aviso('Sem conexão. Tentando de novo…'); marcar('brincou');
    proximo = agora + BEXIGA.espera; const b = $('#pcBexiga'); b.classList.remove('carga'); void b.offsetWidth; b.classList.add('carga');
  }
  const ponto = e => { const r = cv.getBoundingClientRect(); const q = mundo(e.clientX - r.left, e.clientY - r.top); if (aberto() && q.x > 50 && q.x < 126 && q.y > 50 && q.y < 82) { const g = giro(angTela); q.y -= Math.sin(g) * (q.x - 88); } return q; };
  // tocar em qualquer parte do trio leva pra cima dele
  const noPalco = q => { if (aberto() && q.x > 46 && q.x < 130 && q.y > 36 && q.y < 99 && !noDeck(q)) q.y = q.y < 66 ? 68 : 76; return q; };
  let arrasta = false, tArr = 0;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); som.ligar(); painel(null); const q = ponto(e); if (armado) { // mira no corpo: o pé fica mais embaixo
    let alvo = null; for (const a of [...npcs, ...rede.pracaPeers()]) { const [ax, ay] = posTela(a.dx, a.dy), d = Math.hypot(ax - q.x, ay - 3.5 - q.y); if (d < 7 && (!alvo || d < alvo.d)) alvo = { d, x: a.dx, y: a.dy }; } return jogar(alvo?.x ?? q.x, alvo?.y ?? q.y); }
    arrasta = true; try { cv.setPointerCapture(e.pointerId); } catch {} noPalco(q); andar(q.x, q.y); });
  cv.addEventListener('pointermove', e => { if (!arrasta || performance.now() - tArr < 140) return; tArr = performance.now(); const q = noPalco(ponto(e)); andar(q.x, q.y); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => (arrasta = false));
  const MAPA = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'b', s: 'b' };
  const tecla = e => { if (document.querySelector('#mg')) return; const k = e.key.toLowerCase(); if (menu.aberta()) { if (k === 'escape' && e.type === 'keydown') { e.stopPropagation(); menu.fechar(); } return; } if (e.type === 'keydown' && k === 'escape') { e.stopPropagation(); if (!$('#pcPainel').hidden) painel(null); else if (armado) armar(false); return; } if (e.target.closest?.('button') && (k === ' ' || k === 'enter')) return; if (k === ' ' && e.type === 'keydown' && !e.repeat) { e.preventDefault(); e.stopPropagation(); return armar(); } const m = MAPA[k]; if (!m) return; e.preventDefault(); e.stopPropagation(); if (e.type === 'keydown') { teclas.add(m); p.rota = []; p.gesto = null; } else teclas.delete(m); };
  addEventListener('keydown', tecla, true); addEventListener('keyup', tecla, true); const solta = () => teclas.clear(); addEventListener('blur', solta);
  function painel(tipo) {
    const b = $('#pcPainel'); if (!tipo || b.dataset.t === tipo && !b.hidden) { b.hidden = true; return; } b.dataset.t = tipo; b.hidden = false;
    b.innerHTML = tipo === 'fala' ? FRASES.map((f, i) => `<button data-i="${i}">${esc(f)}</button>`).join('') : Object.entries(GESTOS).filter(([id]) => !['sit', 'starburst', 'victoryspin'].includes(id)).map(([id, g]) => `<button data-g="${id}">${g.emoji} ${g.nome}</button>`).join('');
    b.scrollTop = 0;
    b.querySelectorAll('[data-i]').forEach(x => x.onclick = () => { if (!rede.enviarPraca({ type: 'praca_frase', i: +x.dataset.i })) aviso('Sem conexão. Tentando de novo…'); else marcar('brincou'); painel(null); });
    b.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { const id = x.dataset.g; p.rota = []; p.moving = false; p.gesto = id; p.gestoInicio = Date.now(); p.gestoAte = Date.now() + GESTOS[id].ms; p.gestoSeq++; painel(null); });
  }
  $('#pcFala').onclick = () => { armar(false); painel('fala'); }; $('#pcGesto').onclick = () => { armar(false); painel('gesto'); }; $('#pcBexiga').onclick = () => { som.ligar(); armar(); };
  const iconeSom = () => { $('#pcSom').textContent = som.mudo() ? '🔇' : '🔊'; }; $('#pcSom').onclick = () => { som.alternar(); iconeSom(); }; iconeSom();

  // ---------- passo e desenho ----------
  function posTela(x, y) { if (y > 81 || x < 48 || x > 128 || y < 60) return [x, y]; const q = noTrio(x, y, giro(angTela)); return [q.x, q.y]; }
  function passo(dt, agora) {
    if (p.voo) { const k = Math.min(1, (agora - p.voo.t) / 900); p.x = p.voo.x0 + (p.voo.x - p.voo.x0) * k; p.y = p.voo.y0 + (p.voo.y - p.voo.y0) * k; if (k >= 1) p.voo = null; return; }
    let vx = (teclas.has('r') ? 1 : 0) - (teclas.has('l') ? 1 : 0), vy = (teclas.has('b') ? 1 : 0) - (teclas.has('u') ? 1 : 0); const v = VEL * dt;
    if (vx || vy) { const n = Math.hypot(vx, vy); vx *= v / n; vy *= v / n; const a = p.x, b = p.y; if (livre(p.x + vx, p.y, aberto())) p.x += vx; if (livre(p.x, p.y + vy, aberto())) p.y += vy; p.moving = a !== p.x || b !== p.y; }
    else if (p.rota.length) { let r = v; while (r > 0 && p.rota.length) { const a = p.rota[0], d = Math.hypot(a.x - p.x, a.y - p.y); if (d <= r) { p.x = a.x; p.y = a.y; p.rota.shift(); r -= d; } else { p.x += (a.x - p.x) / d * r; p.y += (a.y - p.y) / d * r; r = 0; } } p.moving = true; }
    else p.moving = false;
    if (!livre(p.x, p.y, aberto())) { const a = livrePerto(p.x, p.y, aberto()); p.x = a.x; p.y = a.y; p.rota = []; }
  }
  function boneco(a, t, agora) {
    const [x, y0] = posTela(a.x, a.y), y = y0 - (a.salto || 0), m = molhados.get(a.id) > agora;
    c.save(); if (a.noDeck) { c.translate(x, y); c.rotate(giro(angTela)); c.translate(-x, -y); } if (a.roda) { c.translate(x, y - 4); c.rotate(a.roda); c.translate(-x, -y + 4); }
    if (a.eu) { c.strokeStyle = '#FFD166'; c.lineWidth = .6; c.beginPath(); c.ellipse(x, y + .2, 4, 1.7, 0, 0, 7); c.stroke(); } else if (!a.npc) { c.strokeStyle = '#57ECA0'; c.lineWidth = .6; c.beginPath(); c.ellipse(x, y + .2, 4, 1.7, 0, 0, 7); c.stroke(); }
    desenharGesto(c, (dx, dy, pose) => desenharBonecoHD(c, dx, dy, a.look || {}, t, { walk: !!a.mov, pose }), x, y, a.look, t, a.gesto, a.gIni || 0);
    if (m) { c.fillStyle = 'rgba(96,180,255,.35)'; c.fillRect(x - 2.6, y - 7, 5.2, 6.6); for (let i = 0; i < 5; i++) { const k = (t * 1.8 + i * .23) % 1; c.fillStyle = '#A9E4FF'; c.fillRect(x - 2.6 + i * 1.2, y - 6 + k * 6.5, .7, 1.1); } }
    c.restore(); a.sx = x; a.sy = y;
  }
  function quadro(agora) {
    if (fim) return; requestAnimationFrame(quadro); if (document.hidden || cozinhando) { ultimo = agora; return; } if (leve && agora - ultimo < 30) return;
    // celular que não acompanha: baixa a nitidez um degrau por vez em vez de travar
    if (agora - t0 > 1500 && agora - ultimo < 400) { soma += agora - ultimo; if (++quadros >= 40) { if (soma / quadros > 42 && teto > 1) { teto = teto > 1.5 ? 1.5 : 1; medir(); } soma = quadros = 0; } }
    const dt = Math.min(.1, (agora - ultimo) / 1000), t = (agora - t0) / 1000; ultimo = agora; passo(dt, agora);
    const f = 1 - Math.exp(-dt * 12); angTela += ((est.ang || 0) - angTela) * Math.min(1, dt * 10);
    const peers = rede.pracaPeers(); for (const o of [...peers, ...npcs]) { if (o.x == null) continue; if (o.dx == null) { o.dx = o.x; o.dy = o.y; } const k = voos.has(o.id) ? 1 - Math.exp(-dt * 5) : f; o.dx += (o.x - o.dx) * k; o.dy += (o.y - o.dy) * k; }
    const vw = W / S, vh = H / S, foco = agora < mostraTrio ? { x: 88, y: 88 } : p, ax = Math.max(0, Math.min(PW - vw, foco.x - vw / 2)), ay = Math.max(0, Math.min(PH - vh, foco.y - vh * .55)); if (quadro.n == null) { cam.x = ax; cam.y = ay; quadro.n = 1; } cam.x += (ax - cam.x) * Math.min(1, dt * 5); cam.y += (ay - cam.y) * Math.min(1, dt * 5);
    const d = cv.dpr, tr = agora < tremor ? (Math.random() - .5) * 1.4 : 0; c.setTransform(S * d, 0, 0, S * d, Math.round(-(cam.x + tr) * S * d), Math.round(-(cam.y + tr) * S * d)); c.imageSmoothingEnabled = false;
    c.drawImage(fundo, 0, 0, PW, PH); desenharVivo(c, t, noite, festa.ativa); if (!festa.ativa || !noite) desenharLuzes(c, t, noite, festa.ativa);
    if (toque && agora - toque.t < 500 && !noDeck(toque)) { const k = (agora - toque.t) / 500; c.globalAlpha = 1 - k; c.strokeStyle = '#FFD166'; c.lineWidth = .7; c.beginPath(); c.ellipse(toque.x, toque.y, 2 + k * 4, 1 + k * 2, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
    const salto = id => { const v = voos.get(id); if (!v) return {}; const k = (agora - v) / 900; if (k >= 1) { voos.delete(id); return {}; } return { salto: Math.sin(k * Math.PI) * 34, roda: k * Math.PI * 4 }; };
    const gente = [{ id: 'eu', eu: true, x: p.x, y: p.y, mov: p.moving, look: eu.look, nome: eu.nome, gesto: gestoAtual(p), gIni: p.gestoInicio, ...(p.voo ? { salto: Math.sin(Math.min(1, (agora - p.voo.t) / 900) * Math.PI) * 34, roda: (agora - p.voo.t) / 900 * Math.PI * 4 } : {}) },
      ...peers.map(o => ({ id: o.id, x: o.dx, y: o.dy, mov: o.moving, look: o.look, nome: o.nome, gesto: gestoAtual(o), gIni: o.gestoInicio, ...salto(o.id) })),
      ...npcs.filter(n => n.dx != null).map(n => ({ id: n.id, npc: true, pref: n.m.prefeito, x: n.dx, y: n.dy, mov: n.mov, look: n.look, nome: n.m.prefeito ? '🏛️ Prefeito ' + n.m.n : '@' + n.m.u, gesto: n.gesto, gIni: n.gIni, ...salto(n.id) }))];
    for (const a of gente) a.noDeck = aberto() && a.y <= 81 && a.x > 48 && a.x < 128; gente.sort((a, b) => a.y - b.y);
    const visto = a => a.x > cam.x - 12 && a.x < cam.x + vw + 12 && a.y > cam.y - 4 && a.y < cam.y + vh + 20;
    let fez = false; for (const a of gente) { if (!fez && (a.noDeck || a.y > 101)) { desenharTrio(c, trioImg, giro(angTela), festa.ativa, t, est.fase === 'caido'); fez = true; } if (visto(a) || a.noDeck || a.salto) boneco(a, t, agora); else { a.sx = a.x; a.sy = a.y; a.fora = true; } } if (!fez) desenharTrio(c, trioImg, giro(angTela), festa.ativa, t, est.fase === 'caido');
    bexigas = bexigas.filter(b => { const k = (agora - b.t) / BEXIGA.voo; if (k >= 1) return false; const [x0, y0] = posTela(b.x0, b.y0), [x1, y1] = posTela(b.x1, b.y1), x = x0 + (x1 - x0) * k, y = y0 - 4 + (y1 - y0 + 2) * k - Math.sin(k * Math.PI) * 18; c.fillStyle = 'rgba(10,14,30,.22)'; c.fillRect(x - 1.2, y0 + (y1 - y0) * k, 2.4, .8); c.fillStyle = b.cor; c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fill(); c.fillStyle = '#FFFFFF'; c.fillRect(x - 1, y - 1.2, .8, .8); return true; });
    gotas = gotas.filter(g => { g.t += dt; if (g.t > .6) return false; const y = g.y + g.vy * g.t + 70 * g.t * g.t, x = g.x + g.vx * g.t; c.fillStyle = g.t < .3 ? '#D6F4FF' : '#7CCBF5'; c.fillRect(x, y, 1.2, 1.2); return true; });
    confete = confete.filter(g => { g.t += dt; if (g.t > 2.6) return false; c.fillStyle = g.cor; c.fillRect(g.x + g.vx * g.t, g.y + g.vy * g.t + 38 * g.t * g.t, 1.4, .7 + Math.abs(Math.sin(g.t * 9 + g.x))); return true; });
    if (festa.ativa && noite) desenharLuzes(c, t, noite, true);
    if (armado) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.setLineDash([2, 2]); c.lineWidth = .4; c.beginPath(); c.arc(p.x, p.y, BEXIGA.alcance, 0, 7); c.stroke(); c.setLineDash([]); }
    // nomes e balões nítidos, fora da escala da sala
    c.setTransform(d, 0, 0, d, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const a of gente) { if (a.roda || a.fora) continue; const [x, y] = tela(a.sx, a.sy + 2.6); c.font = `600 ${a.npc && !a.pref ? 10 : 12}px "Pixelify Sans", sans-serif`; const n = a.eu ? 'Você' : (a.npc ? '' : '● ') + a.nome; c.lineWidth = 3; c.strokeStyle = 'rgba(11,23,48,.9)'; c.globalAlpha = a.npc && !a.pref ? .82 : 1; c.strokeText(n, x, y); c.fillStyle = a.eu ? '#FFD166' : a.pref ? '#FFB86B' : a.npc ? '#DCE4F2' : '#7BF0B4'; c.fillText(n, x, y); c.globalAlpha = 1; }
    for (const a of gente) { const v = falas.get(a.id); if (!v) continue; const k = (agora - v.em) / 4600; if (k >= 1) { falas.delete(a.id); continue; } const [x, y] = tela(a.sx, a.sy - 10.5); c.font = '600 14px "Pixelify Sans", sans-serif'; const w = c.measureText(v.txt).width + 18, bx = Math.max(6 + w / 2, Math.min(W - 6 - w / 2, x)); c.globalAlpha = k > .9 ? (1 - k) * 10 : 1; c.fillStyle = '#FFFFFF'; c.strokeStyle = '#0B1730'; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(bx - w / 2, y - 26, w, 25, 7) : c.rect(bx - w / 2, y - 26, w, 25); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x - 5, y - 2); c.lineTo(x + 5, y - 2); c.lineTo(x, y + 4); c.fill(); c.fillStyle = '#0B1730'; c.fillText(v.txt, bx, y - 13); c.globalAlpha = 1; }
    if (npcs.length && !p.dica && agora - t0 > 900) { const [x, y] = tela(88, 34); if (!ls.get('gp_praca_dica', 0) && aberto() && !noDeck(p)) { c.font = '600 13px "Pixelify Sans", sans-serif'; c.fillStyle = '#FFE28A'; c.strokeStyle = 'rgba(11,23,48,.9)'; c.lineWidth = 4; const b = y + Math.sin(t * 4) * 3; c.strokeText('▼ suba no trio', x, b); c.fillText('▼ suba no trio', x, b); } }
  }
  const relogio = setInterval(() => {
    const on = rede.liveStatus().connected && rede.pracaSuporta(), peers = rede.pracaPeers(), ativa = Date.now() >= festa.ini && Date.now() < festa.fim;
    if (Date.now() >= festa.fim) { festa = festaEm(Date.now()); falta = null; } else festa = { ...festa, ativa };
    if (on !== conectado) { conectado = on; if (on) { som.ligar(); } } $('#pcGente').textContent = on ? (peers.length ? `🟢 ${peers.length + 1} jogando` : '🟢 Só você agora') : '⚪ Reconectando…';
    if (falta > 0 && festa.ativa) falta = Math.max(0, falta - .5); chip(); som.musica(festa.ativa);
    if (ehNoite() !== noite) { noite = ehNoite(); fundo = pintarFundo(noite); }
    const seg = (performance.now() - t0) / 1000; if (seg > 60) marcar('min1'); if (seg > 300) marcar('min5');
    if (!eu.u && !voltar && seg > 75 && !menu.aberta() && !cozinhando && !ls.get('gp_praca_casa', 0)) { ls.set('gp_praca_casa', 1); aviso('🏠 Quer uma casa com seu nome? Toque em Casa.', 6000); }
    const no = noDeck(p) && aberto(), q = $('#pcTrio'); q.hidden = !no; if (no) { marcar('trio'); ls.get('gp_praca_dica', 0) || ls.set('gp_praca_dica', 1); const a = est.ang || 0, perto = Math.abs(a) > .6; q.classList.toggle('perigo', perto); $('#pcTrioT').textContent = est.seguro > 0 ? `VAI TOMBAR PRA ${a < 0 ? 'ESQUERDA' : 'DIREITA'}!` : perto ? `Mais gente pra ${a < 0 ? 'esquerda' : 'direita'}!` : 'Vá pra uma ponta e espere o povo'; q.querySelector('i').style.left = `${50 + Math.max(-1, Math.min(1, a)) * 46}%`; q.querySelector('b').style.width = `${Math.min(1, est.seguro || 0) * 100}%`; }
  }, 500);

  // ---------- cinco botões ----------
  let cozinhando = false, sair = () => {};
  const bolinha = v => $('[data-aba=novidades]').classList.toggle('nova', v);
  const menu = menuPraca({ eu, ls, prog, marcar, som, festa: () => festa, quando: () => quando(festa), tombos: () => eu.tombos || 0, ponto: bolinha, vestir: l => { usar(l); chip(); }, ir: (d, txt) => sair(d, txt), pizza });
  bolinha(menu.temNova()); el.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { som.ligar(); armar(false); painel(null); menu.abrir(b.dataset.aba); });
  // a cozinha abre por cima da praça; a pessoa continua na sala
  async function pizza() {
    if (cozinhando) return; cozinhando = true; marcar('pizza'); aviso('🍕 Acendendo o forno…'); let ganho = '', outra = true, audio = null;
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      const [{ turnoMozer }, { loadCity }] = await Promise.all([import('./mozer.js'), import('./data.js')]), { moradores } = await loadCity().catch(() => ({ moradores: [] })); som.musica(false);
      while (outra && !fim) {
        outra = false;
        await turnoMozer({ moradores, world: null, look: eu.look, audio: () => (som.mudo() ? null : audio), replayTurn: () => { outra = true; }, recompensa: r => { ganho = pagar('pizza', 8, 20, Math.max(5, Math.round((Number(r.pontos) || 0) / 5)), '🍕 Pizza'); } });
        await new Promise(r => setTimeout(r, 30));
      }
      if (ganho) aviso(`🍕 Pizza pronta!${ganho}`, 3600, true);
    } catch (e) { console.warn('cozinha', e); aviso('A cozinha não abriu. Tente de novo.'); } finally { cozinhando = false; audio?.close?.().catch(() => {}); }
  }

  medir(); const ro = new ResizeObserver(medir); ro.observe(el); requestAnimationFrame(quadro); chip();
  rede.entrarPraca({ pacote, ouvir });
  if (!ls.get('gp_praca_dica', 0)) aviso('Toque no chão pra andar. Pra molhar alguém, use a bexiga!', 5200);
  void rede.initialize(); rede.esperarConta().then(ok => { if (!fim && !ok) aviso('A praça está sem conexão. Vou continuar tentando…', 6000); else if (!fim && !rede.pracaSuporta()) aviso('A praça ainda está sendo montada. Volte daqui a pouco!', 6000); });
  return new Promise(resolve => {
    sair = (destino = 'cidade', txt) => {
      if (fim) return; if (destino !== 'voltar') marcar('cidade'); menu.remover(); fim = true; clearInterval(relogio); ro.disconnect(); som.parar(); rede.sairPraca(); void rede.save(); removeEventListener('keydown', tecla, true); removeEventListener('keyup', tecla, true); removeEventListener('blur', solta);
      document.body.classList.remove('na-praca'); el.remove(); resolve({ destino, txt, look: eu.look });
    }; $('#pcSair')?.addEventListener('click', () => sair('voltar'));
  });
}
