import { overlay, vib } from './minigames.js';
import { desenharBonecoHD } from './boneco.js';
import { request, scheduleSave, initialize } from './online.js';
import { gameNow } from './estabilidade55.js';
import { MAP_W, MAP_H } from './config.js';
import { RECIPES, INGREDIENTS, levelMozer, coverage, scoreMozer } from './mozer-rules.js';
import { outfitOf } from './gente.js';
import * as A from './mozer-cena.js';
import { sonsMozer } from './mozer-sons.js';

const sabores=RECIPES;
const marca = new Image(); marca.src = new URL('../img/pizzaria/logo.svg', import.meta.url).href;
let openingMozer=false;
const pendingKey=()=> 'mozer_pending_v3_'+String(accountLocal()||'guest');
function readPending(){try{return JSON.parse(localStorage.getItem(pendingKey())||'null');}catch{return null;}}
function savePending(v){try{if(v)localStorage.setItem('mozer_pending_v3_'+String(v.account||accountLocal()||'guest'),JSON.stringify(v));else localStorage.removeItem(pendingKey());}catch{}}
function accountLocal(){try{return JSON.parse(localStorage.getItem('gp_id')||'null');}catch{return null;}}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Twelve sauce zones: center, inner ring and outer ring. Unlike rolling, the task fills the surface.
export const SAUCE_ZONES=[{x:150,y:103},...Array.from({length:4},(_,i)=>({x:150+23*Math.cos(i*Math.PI/2),y:103+23*Math.sin(i*Math.PI/2)})),...Array.from({length:7},(_,i)=>({x:150+43*Math.cos((i+.5)*Math.PI*2/7),y:103+43*Math.sin((i+.5)*Math.PI*2/7)}))];
export function pontuarMozer({ pedido, escolhidos, massa, molho, forno, cortes, corteAlvo = 8, tempo, delivery, batidas = 0 }) {
  const certo = pedido.itens.every(i => escolhidos.includes(i)) && escolhidos.every(i => pedido.itens.includes(i));
  const pontos = Math.round((certo ? 35 : 5) + Math.min(12, massa) + Math.min(13, molho) + Math.max(0, 20 - Math.abs(forno - .6) * 35) + Math.min(10, cortes / corteAlvo * 10) + (delivery ? 5 : 0) + Math.max(0, 5 - Math.max(0, tempo - 75) / 12) - Math.min(15, batidas * 3));
  return { pontos: clamp(pontos, 0, 100), estrelas: clamp(Math.ceil(pontos / 20), 1, 5), certo };
}

// O desenho do turno usa o mesmo boneco do jogo, com uniforme temporário.
export function uniformeMozer(look = {}) {
  return { ...look, fantasia: 'mozer', supportSkin: null, skinPresente: 'normal', shirt: '#18191C', estampa: 'lisa', pants: '#202025', hatT: 'bandana', hatColor: '#D63838', acc: 'nenhum' };
}

const progresso=()=>{try{const p=JSON.parse(localStorage.getItem('gp_mozer')||'{}');return {xp:Math.max(0,Number(p.xp)||0),turnos:Math.max(0,Number(p.turnos)||0),receipts:Array.isArray(p.receipts)?p.receipts.filter(x=>typeof x==='string').slice(-250):[]};}catch{return {xp:0,turnos:0,receipts:[]};}};
export const nivelMozer=levelMozer;
function salvarTurno(result){const p=progresso();if(p.receipts.includes(result.id))return {...p,nivel:nivelMozer(p.xp),novo:false};p.xp=result.profile?.xp??p.xp;p.turnos=result.profile?.turnos??p.turnos+1;p.receipts.push(result.id);p.receipts=p.receipts.slice(-250);localStorage.setItem('gp_mozer',JSON.stringify(p));scheduleSave();return {...p,nivel:nivelMozer(p.xp),novo:true};}
export function rotaMozer(world,home,free=null){
  if(!world?.vias||!home)return [];
  const W=MAP_W,H=MAP_H,road=i=>world.vias[i]>0 && world.vias[i]!==4 && (!free||free((i%W)*8+4,Math.floor(i/W)*8+4));
  const nearest=(x,y)=>{let best=-1,dist=Infinity;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const xx=x+dx,yy=y+dy,i=yy*W+xx;if(xx<0||xx>=W||yy<0||yy>=H||!road(i))continue;const d=Math.abs(dx)+Math.abs(dy);if(d<dist){dist=d;best=i;}}return best;};
  const start=nearest(48,114),goal=nearest(home.x,home.y);if(start<0||goal<0)return [];
  const prev=new Int32Array(W*H).fill(-1),queue=new Int32Array(W*H);let head=0,tail=0;queue[tail++]=start;prev[start]=start;
  while(head<tail&&prev[goal]<0){const i=queue[head++],x=i%W,y=Math.floor(i/W);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,j=yy*W+xx;if(xx<0||xx>=W||yy<0||yy>=H||prev[j]>=0||!road(j))continue;prev[j]=i;queue[tail++]=j;}}
  if(prev[goal]<0)return [];
  const path=[];for(let i=goal;i!==start;i=prev[i])path.push({x:i%W,y:Math.floor(i/W)});path.push({x:start%W,y:Math.floor(start/W)});return path.reverse();
}

const NOMES = { queijo: 'Queijo', calabresa: 'Calabresa', tomate: 'Tomate', frango: 'Frango', catupiry: 'Catupiry', presunto: 'Presunto', ovo: 'Ovo', cebola: 'Cebola', manjericao: 'Manjericão', bacon: 'Bacon', parmesao: 'Parmesão', gorgonzola: 'Gorgonzola', cogumelo: 'Cogumelo', azeitona: 'Azeitona' };
const ETAPAS = ['PEDIDO', 'MASSA', 'MOLHO', 'COBERTURA', 'FORNO A LENHA', 'CORTE', 'EMBALAGEM', 'ENTREGA'];
const ICONES = ['🫓', '🥫', '🧀', '🔥', '🔪', '📦', '🛵'];
const PUNHADO = new Set(['queijo', 'parmesao']); // cai de três em três
const TAU = Math.PI * 2, CORES_CARRO = ['#3b82c4', '#e0a030', '#e9e6df', '#4a9a62', '#8357a8'];
const setor8 = p => (Math.floor((Math.atan2(p.y - A.CY, p.x - A.CX) + Math.PI) / TAU * 8) + 8) % 8;

export async function turnoMozer({ moradores = [], world = null, look = {}, som = () => {}, audio = () => null, recompensa = () => {}, entregaCidade = null, replayTurn = null, livreMoto = null, notify = () => {}, treino = false } = {}) {
  if (openingMozer || document.querySelector('#mg')) return false;
  openingMozer = true; let turn = null;
  try {
    if (!treino) await Promise.race([initialize(), new Promise(r => setTimeout(r, 7000))]); // internet lenta: espera a conta ficar pronta
    const pending = readPending();
    if (!treino && pending?.account && pending.account === accountLocal()) {
      try { const old = await request('/api/mozer/turno', { method: 'POST', body: JSON.stringify(pending.dados) }); const p = salvarTurno(old); if (p.novo) recompensa(old); savePending(null); }
      catch (e) { if (e.status === 404 || e.status === 400) savePending(null); else { notify('Pedido anterior aguardando conexão. Tente novamente.'); return false; } }
    }
    if (!treino) turn = await request('/api/mozer/start', { method: 'POST', body: '{}' });
    if (turn?.rules !== 3) turn = null;
  } catch {} finally { openingMozer = false; }
  if (document.querySelector('#mg')) return false;
  return new Promise(resolve => {
    const sons = sonsMozer(audio), logo = marca, fx = A.particulas();
    const nomes = moradores.filter(m => m?.u && (m.home || !world) && m?.s !== 'ilha_rasa');
    const cliente = nomes.length ? nomes[Math.floor(Math.random() * nomes.length)] : null;
    let roupa = {}; try { roupa = cliente ? cliente.look || outfitOf(cliente) || {} : {}; } catch {}
    const nivel = turn?.profile?.nivel ?? nivelMozer(progresso().xp);
    const disponiveis = sabores.filter(r => r.level <= nivel);
    const pedido = turn?.pedido || { ...disponiveis[Math.floor(Math.random() * disponiveis.length)], gigante: nivel >= 6 && Math.random() < .15 };
    const FATIAS = pedido.gigante ? 24 : 8, PRECISA = pedido.gigante ? 10 : 6;
    const ALVO = item => Math.max(PRECISA, PUNHADO.has(item) ? 12 : pedido.itens.length < 4 ? 8 : PRECISA); // enche a pizza; a nota do servidor já fica cheia antes disso
    const safeUser = cliente ? '@' + String(cliente.u).replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 30) : 'Cliente da orla';
    const demo = A.postosDemo(pedido.itens);
    const state = { etapa: 0, fim: false, inicio: 0, stages: [], massa: new Set(), abrir: Array(12).fill(0), molho: new Set(), postos: [], chegada: [], grupos: [], ativo: null, depois: null, forno: 0, fornoInicio: 0, cortes: new Set(), embalado: false, tampa: 0, fecha: 0, delivery: false, deliveryHits: 0, corrida: null, cityDelivery: false, hold: null, tocou: false, etapaDesde: 0, rolo: { giro: 0, ang: 0 }, treme: 0, score: null };

    // ---------- tela ----------
    const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const botao = (cls, txt, fn) => { const b = mk('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
    const icone = item => { const i = document.createElement('canvas'); i.width = i.height = 84; i.setAttribute('aria-hidden', 'true'); const k = i.getContext('2d'); k.scale(84 / 20, 84 / 20); A.ingrediente(k, item, 10, 10, 0, 1.12, 2); return i; };
    const passos = mk('div', 'mozerSteps'); passos.setAttribute('aria-hidden', 'true'); for (const x of ICONES) passos.append(mk('span', '', x));
    const progress = mk('div', 'mozerProgress'); progress.setAttribute('role', 'status');
    const ticket = mk('div', 'mozerTicket'); ticket.dataset.itens = pedido.itens.join(','); ticket.dataset.fatias = FATIAS;
    const tTopo = mk('div', 'mzTopo'), humor = mk('span', 'mzHumor', '😄'); humor.title = 'Paciência do cliente';
    tTopo.append(mk('b', '', pedido.nome + (pedido.gigante ? ' GIGANTE' : '')), mk('small', '', (turn ? 'para ' : 'treino · para ') + safeUser), humor);
    const tItens = mk('div', 'mzItens'), chips = new Map();
    for (const it of pedido.itens) { const ch = mk('span', 'mzChip'); ch.append(icone(it), mk('i', '', NOMES[it])); chips.set(it, ch); tItens.append(ch); }
    ticket.append(tTopo, tItens);
    const tools = mk('div', 'mozerTools');
    const undo = botao('mozerUndo', '↩ Desfazer', () => { if (ui.phase !== 'play' || state.etapa !== 3 || state.hold) return; const n = state.grupos.pop() || 0; if (n) { state.postos.splice(-n); state.chegada.splice(-n); interface_(); } });
    // bandeja enxuta: os do pedido e alguns que não são, para caber com a pizza grande na tela
    const sobram = INGREDIENTS.filter(k => !pedido.itens.includes(k) && sabores.some(r => r.level <= nivel && r.itens.includes(k))).sort(() => Math.random() - .5).slice(0, 7 - pedido.itens.length);
    for (const item of INGREDIENTS.filter(k => pedido.itens.includes(k) || sobram.includes(k))) {
      const b = botao('', null, () => { if (ui.phase === 'play' && !state.hold) { state.ativo = item; sons.toca('solta'); interface_(); } });
      b.dataset.ingrediente = item; b.append(icone(item), mk('span', '', NOMES[item])); tools.append(b);
    }
    tools.append(undo);
    const deliveryChoices = mk('div', 'mozerDeliveryChoices');
    const opcao = (emoji, t, sub, fn) => { const b = botao('', null, fn); b.append(mk('span', 'mzEmo', emoji), mk('b', '', t), mk('small', '', sub)); return b; };
    deliveryChoices.append(opcao('🍕', 'Servir no balcão', 'termina agora', () => chooseDelivery(false)), opcao('🛵', 'Levar ao cliente', 'pilote a moto', () => chooseDelivery(true)));
    if (!world) { deliveryChoices.lastChild.remove(); deliveryChoices.style.gridTemplateColumns = '1fr'; } // entrada rápida: a cidade ainda não existe para pilotar
    let ui, cv, c, msg, btn, v, olho;
    function montar(titulo, opts) {
      ui = overlay(titulo, 'COMEÇAR', opts); ui.el.classList.add('mozerGame'); cv = ui.cv; c = ui.c; msg = ui.el.querySelector('.mgmsg'); btn = ui.el.querySelector('.mgbtn');
      cv.before(passos, progress, ticket); msg.after(tools, deliveryChoices); cv.style.touchAction = 'none'; v = null;
      const ajusta = () => { const r = cv.getBoundingClientRect(), d = ui.light ? 1.25 : Math.min(2, devicePixelRatio || 1), W = Math.max(60, Math.round(r.width * d)), H = Math.max(60, Math.round(r.height * d)); if (cv.width !== W || cv.height !== H || !v) { cv.width = W; cv.height = H; v = A.view(cv); } pinta(gameNow()); };
      olho = new ResizeObserver(() => ajusta()); olho.observe(cv); ajusta();
    }
    const say = s => { if (msg.textContent !== s) msg.textContent = s; };
    const fechar = r => { sons.chiar(false); olho?.disconnect(); ui.close(); resolve(r); };

    // ---------- andamento ----------
    function comemora(txt, ms = 750, cor, depois = advance) { state.hold = { em: gameNow(), ms, txt, cor, depois }; solta(); if (txt) sons.toca(cor === 'ruim' ? 'ruim' : 'otimo'); vib(cor === 'ruim' ? 40 : 18); interface_(); }
    function advance() {
      const now = gameNow();
      if (state.etapa >= 1 && state.etapa <= 7) state.stages.push(Math.max(0, (now - state.inicio) / 1000));
      if (state.etapa === 6) state.embalado = true;
      state.etapa++; state.tocou = false; state.etapaDesde = now; solta();
      if (state.etapa === 3) state.ativo = pedido.itens[0];
      if (state.etapa === 4) { state.fornoInicio = now; sons.toca('forno'); }
      interface_();
    }
    const comecar = () => { if (state.etapa !== 0) return; state.inicio = gameNow(); advance(); };
    const info = item => { const l = state.postos.filter(p => p.item === item), set = new Set(l.map(setor8)); return { n: l.length, set, ok: l.length >= ALVO(item) && set.size >= Math.min(ALVO(item), 8), k: Math.min(1, l.length / ALVO(item), set.size / Math.min(ALVO(item), 8)) }; };
    const cobertura = () => pedido.itens.reduce((n, it) => n + info(it).k, 0) / pedido.itens.length;
    function tirarDoForno(sozinha = false) {
      if (state.etapa !== 4 || state.hold) return;
      state.forno = (gameNow() - state.fornoInicio) / 6000; sons.chiar(false); sons.toca('forno');
      const f = state.forno, d = Math.abs(f - .6);
      comemora(sozinha || f > .86 ? 'QUEIMOU!' : d <= .05 ? 'NO PONTO!' : f < .45 ? 'MEIO CRUA' : d <= .12 ? 'MUITO BOA!' : f > .6 ? 'TOSTADINHA' : 'CLARINHA', 800, d > .16 ? 'ruim' : undefined);
    }
    function interface_() { // tudo que é HTML; o canvas é desenhado em pinta()
      if (!ui.el.isConnected) return;
      const e = state.etapa, q = coverage(pedido, state.postos), hold = !!state.hold; ui.el.dataset.etapa = state.fim ? 'fim' : e;
      [...passos.children].forEach((x, i) => { x.dataset.state = state.fim || i + 1 < e ? 'done' : i + 1 === e ? 'current' : 'next'; });
      progress.textContent = state.fim ? 'Turno concluído' : `Etapa ${e + 1}/8 · ${ETAPAS[e]}`;
      tools.hidden = state.fim || e !== 3; deliveryChoices.hidden = state.fim || e !== 7 || !!state.corrida || state.cityDelivery; undo.disabled = !state.postos.length; passos.hidden = e === 0 || state.fim;
      for (const b of tools.querySelectorAll('[data-ingrediente]')) { const it = b.dataset.ingrediente; b.setAttribute('aria-pressed', String(it === state.ativo)); b.classList.toggle('mzFalta', nivel < 4 && pedido.itens.includes(it) && it !== state.ativo && !info(it).ok); }
      for (const [it, ch] of chips) { const i = info(it); ch.style.setProperty('--k', e < 3 ? 0 : e > 3 ? 1 : i.k); ch.classList.toggle('ok', e > 3 ? i.n > 0 : i.ok); }
      btn.hidden = !(state.fim || e === 4 || e === 6 || (e === 3 && state.postos.length)); btn.disabled = ui.phase === 'ready' || ui.phase === 'paused' || (hold && !state.fim); btn.classList.toggle('mzQuieto', !state.fim && e === 3 && cobertura() < .999);
      if (state.fim) return;
      const at = state.ativo && info(state.ativo);
      if (e === 3) btn.textContent = 'PÔR NO FORNO'; if (e === 4) btn.textContent = 'TIRAR DO FORNO'; if (e === 6) btn.textContent = 'FECHAR CAIXA';
      say(e === 0 ? 'Chegou pedido! Fica pronta em um minuto.' : e === 1 ? 'Passe o dedo em círculos para abrir a massa.' : e === 2 ? 'Espalhe o molho do centro até a borda.'
        : e === 3 ? (q.extras.length ? `${NOMES[q.extras[0]]} não é desse pedido. Toque em desfazer.` : cobertura() > .999 ? 'Ficou linda! Agora é forno.' : `${NOMES[state.ativo]}: toque onde os pontos brilham (${Math.floor(at.k * 100)}%)`)
        : e === 4 ? 'Tire quando o marcador chegar no dourado.' : e === 5 ? `Deslize de borda a borda: ${state.cortes.size / 2}/${FATIAS / 2} cortes.` : e === 6 ? 'Puxe a tampa para baixo.' : state.corrida ? 'Toque na esquerda ou direita para desviar.' : (world ? 'Pizza pronta! Como você quer entregar?' : 'Pizza pronta! Leve ao cliente.'));
    }

    // ---------- toque ----------
    let dedo = null, ponto = null, ultimo = null, inicioCorte = null, inicioTampa = null;
    function solta() { dedo = null; ponto = ultimo = inicioCorte = inicioTampa = null; }
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: v.x0 + (e.clientX - r.left) / r.width * v.w, y: v.y0 + (e.clientY - r.top) / r.height * v.h }; };
    const raio = p => Math.hypot(p.x - A.CX, p.y - A.CY);
    function abreMassa(p, passo) {
      const r = raio(p); if (r > 82 || state.hold) return;
      const k = ((Math.atan2(p.y - A.CY, p.x - A.CX) + Math.PI) / TAU * 12 - .5 + 12) % 12; let novo = false;
      for (let i = 0; i < 12; i++) {
        let d = Math.abs(i - k); d = Math.min(d, 12 - d); const f = r < 16 ? .35 : Math.max(0, 1 - d / 2.1); if (!f) continue;
        state.abrir[i] = Math.min(1, state.abrir[i] + f * passo / 58); if (state.abrir[i] >= 1 && !state.massa.has(i)) { state.massa.add(i); novo = true; }
      }
      if (Math.random() < .16) fx.solta(p.x, p.y, 2, 'rgba(255,255,255,.9)', { vel: 26, g: 10, vida: .5, tam: 1.5 });
      if (novo) { sons.toca('massa'); vib(8); if (state.massa.size >= 12) comemora('MASSA ABERTA!'); }
    }
    const molhoCv = document.createElement('canvas'); molhoCv.width = molhoCv.height = 480; const mc = molhoCv.getContext('2d'); mc.setTransform(4, 0, 0, 4, -(A.CX - 60) * 4, -(A.CY - 60) * 4);
    function passaMolho(p) {
      if (raio(p) > 66 || state.hold) return;
      mc.save(); mc.beginPath(); mc.arc(A.CX, A.CY, 54.5, 0, TAU); mc.clip();
      const g = mc.createRadialGradient(p.x - 3, p.y - 4, 1, p.x, p.y, 16); g.addColorStop(0, '#ee5a40'); g.addColorStop(.75, '#d23a29'); g.addColorStop(1, '#bd2c1e'); mc.fillStyle = g;
      mc.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, d = 14.5 + Math.random() * 2; mc.lineTo(p.x + d * Math.cos(a), p.y + d * Math.sin(a)); } mc.fill(); mc.restore();
      let novo = false; SAUCE_ZONES.forEach((z, i) => { if (!state.molho.has(i) && Math.hypot(z.x - p.x, z.y - p.y) <= 15) { state.molho.add(i); novo = true; } });
      if (novo) { sons.toca('molho'); fx.solta(p.x, p.y, 4, ['#e9523a', '#c4301f'], { vel: 40, g: 80, vida: .4, tam: 1.4 }); vib(6); if (state.molho.size >= 12) comemora('CAPRICHADO!'); }
    }
    function poeIngrediente(p, arrasta) {
      const it = state.ativo; if (!it || state.hold || raio(p) > 60 || state.postos.length >= 170) return;
      const livre = q => Math.hypot(q.x - A.CX, q.y - A.CY) <= 51.5 && !state.postos.some(o => o.item === it && Math.hypot(o.x - q.x, o.y - q.y) < 8.2);
      const r = raio(p), base = r > 50 ? { x: A.CX + (p.x - A.CX) * 50 / r, y: A.CY + (p.y - A.CY) * 50 / r } : p, giro = Math.random() * TAU, antes = info(it).ok; let n = 0;
      const cai = PUNHADO.has(it) ? [base, ...[0, 1].map(i => ({ x: base.x + 9.6 * Math.cos(giro + i * 2.3), y: base.y + 9.6 * Math.sin(giro + i * 2.3) }))] : [base];
      for (const q of cai) if (livre(q)) { state.postos.push({ x: q.x, y: q.y, item: it }); state.chegada.push(gameNow() + n * 35); n++; }
      if (!n) return; state.grupos.push(n); sons.toca('solta'); vib(5);
      if (info(it).ok && !antes) {
        fx.solta(A.CX, A.CY, 14, ['#ffe08a', '#fff6d0', '#8ed07a'], { vel: 90, g: 20, vida: .6, tam: 1.8 }); sons.toca('estrela');
        const falta = pedido.itens.find(k => !info(k).ok); if (falta && !arrasta) state.ativo = falta; else if (falta) state.depois = falta;
      }
      interface_();
    }
    function tentaCorte(fim) {
      const a = inicioCorte; if (!a || state.hold) return false;
      const dx = fim.x - a.x, dy = fim.y - a.y, len = Math.hypot(dx, dy); if (len < 72 || Math.abs(dx * (a.y - A.CY) - dy * (a.x - A.CX)) / len > 24) return false;
      const n = FATIAS, m = n / 2, idx = (Math.atan2(dy, dx) + Math.PI) / TAU * n; let melhor = -1, dist = 99;
      for (let i = 0; i < m; i++) { let d = ((idx - i) % m + m) % m; d = Math.min(d, m - d); if (d < dist && !state.cortes.has(i)) { dist = d; melhor = i; } }
      if (melhor < 0 || dist > .95) { say('Esse corte você já fez. Siga a linha que brilha.'); return true; }
      state.cortes.add(melhor); state.cortes.add(melhor + m); sons.toca('corte'); vib(10);
      const t = melhor * TAU / n - Math.PI; for (let i = -5; i <= 5; i++) fx.solta(A.CX + i * 11 * Math.cos(t), A.CY + i * 11 * Math.sin(t), 1, ['#f2c46b', '#fff0c0'], { vel: 26, g: 60, vida: .45, tam: 1.2 });
      interface_(); if (state.cortes.size >= n) comemora('FATIADA!', 850); return true;
    }
    function aoTocar(e) {
      if (dedo !== null || e.button > 0 || ui.phase !== 'play' || state.fim || state.etapa === 0 || state.hold) return; e.preventDefault();
      dedo = e.pointerId; try { cv.setPointerCapture(dedo); } catch {} const p = pos(e); ponto = ultimo = p; state.tocou = true;
      if (state.etapa === 1) abreMassa(p, 9); else if (state.etapa === 2) passaMolho(p); else if (state.etapa === 3) poeIngrediente(p, false); else if (state.etapa === 5) inicioCorte = p; else if (state.etapa === 6) inicioTampa = { y: p.y, k: state.tampa }; else if (state.corrida) desviar(p.x < A.CX ? -1 : 1);
    }
    function aoMover(e) {
      if (e.pointerId !== dedo || ui.phase !== 'play' || state.hold) return; e.preventDefault();
      const juntos = e.getCoalescedEvents?.() || [];
      for (const ev of juntos.length ? juntos : [e]) {
        if (dedo === null || state.hold) break;
        const p = pos(ev), a = ultimo || p, d = Math.hypot(p.x - a.x, p.y - a.y), et = state.etapa; if (!d) continue; const n = Math.min(30, Math.ceil(d / 5));
        if (et === 1) { state.rolo.giro += d * .7; const al = Math.atan2(p.y - a.y, p.x - a.x) + Math.PI / 2, dif = ((al - state.rolo.ang + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2; state.rolo.ang += dif * Math.min(1, d / 14); }
        for (let i = 1; i <= n && state.etapa === et && !state.hold; i++) {
          const q = { x: a.x + (p.x - a.x) * i / n, y: a.y + (p.y - a.y) * i / n };
          if (et === 1) abreMassa(q, d / n); else if (et === 2) passaMolho(q); else if (et === 3) { const u = state.postos.at(-1); if (!u || Math.hypot(u.x - q.x, u.y - q.y) > 15) poeIngrediente(q, true); }
        }
        if (et === 5 && inicioCorte && Math.hypot(p.x - inicioCorte.x, p.y - inicioCorte.y) > 116 && tentaCorte(p)) inicioCorte = null;
        if (et === 6 && inicioTampa) { state.tampa = clamp(inicioTampa.k + (p.y - inicioTampa.y) / 85, 0, 1); if (state.tampa >= .96) fecharCaixa(); }
        if (dedo !== null) ponto = ultimo = p;
      }
    }
    function aoSoltar(e) {
      if (e.pointerId !== dedo) return;
      if (state.etapa === 5 && inicioCorte && ui.phase === 'play' && e.type === 'pointerup') tentaCorte(pos(e));
      if (state.depois) { state.ativo = state.depois; state.depois = null; interface_(); } solta();
    }
    function fecharCaixa() { if (state.etapa !== 6 || state.hold || state.fecha) return; state.fecha = gameNow(); solta(); }
    function ligarToque() {
      cv.addEventListener('pointerdown', aoTocar); cv.addEventListener('pointermove', aoMover); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, aoSoltar);
      ui.el.addEventListener('gp:release', () => { solta(); sons.chiar(false); });
    }

    // ---------- entrega ----------
    function chooseDelivery(moto) {
      if (ui.phase !== 'play' || state.etapa !== 7 || state.fim || state.cityDelivery || state.corrida) return;
      if (!moto) return finish();
      const path = rotaMozer(world, cliente?.home, livreMoto); if (!path.length) return say('Não há rota disponível. Sirva no balcão.');
      if (entregaCidade) return startCityDelivery(path);
      const total = clamp(path.length, 35, 75) * 28, obs = []; let d = 260, antesLivre = 1;
      while (d < total - 120) { // sempre sobra uma faixa livre, vizinha da anterior
        const livre = clamp(antesLivre + Math.floor(Math.random() * 3) - 1, 0, 2);
        for (let f = 0; f < 3; f++) if (f !== livre && Math.random() < .68) obs.push({ d: d + Math.random() * 14, f, cor: CORES_CARRO[Math.floor(Math.random() * 5)] });
        antesLivre = livre; d += 118 + Math.random() * 46;
      }
      state.corrida = { faixa: 1, x: A.FAIXAS[1], dist: 0, total, obs, hits: 0, livreAte: 0 }; som('motor'); interface_();
    }
    function desviar(l) { const r = state.corrida; if (!r || ui.phase !== 'play') return; const f = clamp(r.faixa + l, 0, 2); if (f !== r.faixa) { r.faixa = f; sons.toca('desvia'); } }
    const tecla = e => { if (!ui.el.isConnected && !state.cityDelivery) return removeEventListener('keydown', tecla); if (state.corrida && !state.fim && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); desviar(e.key === 'ArrowLeft' ? -1 : 1); } };
    addEventListener('keydown', tecla);
    async function startCityDelivery(path) {
      if (state.cityDelivery) return; state.cityDelivery = true; interface_();
      if (turn) { say('Preparando a moto…'); try { await request('/api/mozer/delivery/start', { method: 'POST', body: JSON.stringify({ id: turn.id, path }) }); } catch { notify('Dá para entregar, mas o ranking de entregas pode não contar esta.'); } }
      if (!ui.el.isConnected) return resolve(false);
      removeEventListener('keydown', tecla); sons.chiar(false); olho.disconnect(); ui.close(); let delivery;
      try { delivery = await entregaCidade({ path, cliente, pedido }); } catch { delivery = { ok: false }; }
      if (!delivery?.ok) { notify('Entrega cancelada. Volte à pizzaria para tentar de novo.'); return resolve(false); }
      state.delivery = true; state.deliveryHits = Math.max(0, Math.round(delivery.hits || 0));
      montar('🍕 Entrega concluída'); ui.el.querySelector('.mgx').onclick = () => fechar(true); finish();
    }

    // ---------- resultado ----------
    function finish() {
      if (state.fim) return; state.fim = true; sons.chiar(false); solta();
      const dados = { rules: 3, id: turn?.id, massa: state.massa.size, molho: state.molho.size, forno: state.forno, cortes: state.cortes.size, tempo: Math.max(0, (gameNow() - state.inicio) / 1000), delivery: state.delivery, batidas: state.delivery ? state.deliveryHits || state.corrida?.hits || 0 : 0, postos: state.postos.map(p => ({ ...p })), stages: state.stages.slice(), embalado: state.embalado };
      dados.stages.push(dados.tempo);
      let result = scoreMozer({ ...dados, pedido, corteAlvo: FATIAS, tempo: dados.stages[5] });
      if (turn) savePending({ account: turn.account, dados });
      const sair = () => ui.el.querySelector('.mgx').click(); state.score = result; ui.result(sair); interface_(); btn.hidden = false; btn.textContent = state.cityDelivery ? 'Continuar na cidade' : 'Voltar ao salão';
      const placar = mk('div', 'mzPlacar'), estrelas = mk('div', 'mzEstrelas'), nota = mk('div', 'mzNota'), carreira = mk('div', 'mzCarreira'), detalhe = mk('details', 'mzDetalhe'), barras = mk('div', 'mzBarras');
      detalhe.append(mk('summary', '', 'Ver nota de cada etapa'), barras); placar.append(estrelas, nota); msg.before(placar); msg.after(carreira);
      const mostra = () => {
        estrelas.replaceChildren(...[0, 1, 2, 3, 4].map(i => { const s = mk('span', i < result.estrelas ? 'on' : '', '★'); s.style.animationDelay = i * .13 + 's'; return s; })); estrelas.setAttribute('role', 'img'); estrelas.setAttribute('aria-label', result.estrelas + ' de 5 estrelas');
        nota.textContent = `${result.pontos}/100`;
        barras.replaceChildren(...[['Receita', 'receita', 25], ['Cobertura', 'cobertura', 20], ['Massa', 'massa', 10], ['Molho', 'molho', 10], ['Forno', 'forno', 15], ['Corte', 'corte', 10], ['Embalagem', 'embalagem', 5], ['Rapidez', 'satisfacao', 5]].map(([n, k, m]) => { const l = mk('div'), b = mk('i'); b.style.setProperty('--k', result.detail[k] / m); l.append(mk('span', '', n), b, mk('b', '', result.detail[k] + '/' + m)); return l; }), ...(result.entrega != null ? [mk('p', '', `Entrega de moto: ${result.entrega}/100`)] : []));
      };
      const frase = () => !result.certo ? 'Faltou acertar a receita. Confira os ingredientes do pedido.' : state.forno > .86 ? 'Essa queimou! Na próxima, tire no dourado.' : result.pontos >= 95 ? `${safeUser} amou! Pizza perfeita.` : result.detail.forno < 10 ? 'Boa! Na próxima, tire do forno no dourado.' : result.pontos >= 80 ? `${safeUser} gostou muito!` : 'Bom trabalho! Dá para caprichar mais na cobertura.';
      const nivelar = p => {
        const prox = sabores.find(r => r.level > p.nivel), ini = 45 * (p.nivel - 1) ** 2, fimN = 45 * p.nivel ** 2, b = mk('i'); b.style.setProperty('--k', p.nivel >= 10 ? 1 : clamp((p.xp - ini) / (fimN - ini), 0, 1));
        carreira.replaceChildren(mk('span', '', p.nivel > nivel ? `🎉 Você subiu para o nível ${p.nivel}!` : `Pizzaiolo nível ${p.nivel}`), b, mk('small', '', prox ? `${prox.nome} libera no nível ${prox.level}` : 'Todas as receitas liberadas!'));
      };
      mostra(); say(frase()); sons.toca(result.pontos >= 60 ? 'fim' : 'ruim');
      if (!turn) carreira.replaceChildren(mk('small', '', treino ? 'Treino: não vale moedas nem ranking.' : 'Sem conexão: esta pizza não conta no ranking.'));
      const retry = botao('mgGate', 'Tentar salvar novamente', () => submit()); retry.hidden = true;
      const replay = botao('mgGate mzDeNovo', '🍕 Fazer outra pizza', () => { sair(); if (replayTurn) replayTurn(); else turnoMozer({ moradores, world, look, som, audio, recompensa, entregaCidade, replayTurn, livreMoto, notify, treino }); });
      const share = botao('mgGate', '📲 Compartilhar', async () => {
        const text = `Fiz ${result.pontos} pontos na Pizzaria Pixel 🍕 Faz a sua no Guarapari Pixel:`, url = new URL('./?pizzaria', location.href).href;
        if (navigator.share) { try { await navigator.share({ text, url }); } catch {} } else try { await navigator.clipboard.writeText(`${text} ${url}`); say('Resultado copiado. É só colar!'); } catch {}
      }); share.setAttribute('aria-label', 'Compartilhar resultado');
      const rankList = mk('ol', 'mozerRanking'); rankList.hidden = true;
      const rank = botao('mgGate', '🏆 Ranking', async () => {
        rank.disabled = true;
        try { const r = await request('/api/mozer/ranking?kind=best'); rankList.replaceChildren(...r.top.map(x => mk('li', x.eu ? 'eu' : '', `${x.nome} · ${x.recorde ?? x.pontos} pts${x.eu ? ' (você)' : ''}`))); rankList.hidden = false; rankList.scrollIntoView({ block: 'nearest' }); if (!r.top.length) say('Você pode ser o primeiro da semana!'); }
        catch { say('Ranking indisponível agora.'); } finally { rank.disabled = false; }
      });
      const linha = mk('div', 'mzLinha'); linha.append(share, rank); btn.before(replay, retry, linha, rankList, detalhe);
      let sending = false, confirmed = false;
      const submit = async () => {
        if (sending || confirmed || !turn) return; sending = true; retry.hidden = true; replay.disabled = btn.disabled = true; carreira.replaceChildren(mk('small', '', 'Salvando seu turno…'));
        try {
          result = await request('/api/mozer/turno', { method: 'POST', body: JSON.stringify(dados) }); if (accountLocal() !== turn.account) throw Error('Conta alterada; recibo preservado.');
          const p = salvarTurno(result); if (p.novo) recompensa(result); savePending(null); confirmed = true; ui.el.dataset.salvo = '1'; state.score = result; mostra(); nivelar(p); if (ui.el.isConnected) say(frase() + (dados.delivery && !result.deliveryVerified ? ' A entrega não contou no ranking.' : ''));
        } catch (e) { if (ui.el.isConnected) { carreira.replaceChildren(mk('small', '', 'Guardado neste celular: ' + e.message)); retry.hidden = false; } }
        finally { sending = false; replay.disabled = btn.disabled = false; }
      };
      if (turn) submit();
      const t0 = performance.now(); let ant = t0; if (result.pontos >= 60 && state.forno <= .86) fx.solta(A.CX, A.CY - 20, 60, ['#ffd25a', '#e8483a', '#3fae62', '#fff6da', '#5cc0e0'], { vel: 110, g: 90, vida: 2, tam: 2.4, sobe: 40 });
      const festa = n => { if (!ui.el.isConnected) return; fx.anda(Math.min(.05, Math.max(0, n - ant) / 1000)); ant = n; pinta(n); if (n - t0 < 2600) requestAnimationFrame(festa); }; requestAnimationFrame(festa);
    }

    // ---------- desenho ----------
    const pilula = (x, y, w, h, cor) => { c.fillStyle = cor; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, h / 2); else c.rect(x, y, w, h); c.fill(); };
    function barra(txt, k) { const y = v.y0 + 6; pilula(A.CX - 56, y, 112, 11, 'rgba(28,12,8,.78)'); if (k > 0) pilula(A.CX - 54.6, y + 1.4, Math.max(8, 109.2 * Math.min(1, k)), 8.2, k >= 1 ? '#6fbf5a' : '#f0a52e'); A.texto(c, txt, A.CX, y + 5.8, 6.2, '#fff', { borda: 'rgba(40,14,6,.75)' }); }
    const brilha = (x, y, t, r = 3.4) => { const k = .5 + .5 * Math.sin(t / 190 + x); c.globalAlpha = .45 + .5 * k; c.fillStyle = '#ffe38a'; c.strokeStyle = 'rgba(120,64,10,.8)'; c.lineWidth = .9; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.globalAlpha = 1; };
    function gesto(t, f, ciclo = 1900) { // mãozinha que ensina o movimento, some no primeiro toque
      if (state.tocou || state.hold || ui.phase !== 'play' || t - state.etapaDesde < 350) return;
      const k = ((t - state.etapaDesde - 350) % ciclo) / ciclo, p = f(Math.min(1, k * 1.2)); c.globalAlpha = k > .88 ? (1 - k) / .12 : 1; A.ferramenta(c, 'dedo', p[0], p[1], (k * 3) % 1); c.globalAlpha = 1;
    }
    function pessoa(t, feliz) {
      const b = v.y1 - v.h * .2, esc = Math.min(11, v.h * .42 / 8.5); c.save(); c.imageSmoothingEnabled = false; c.translate(A.CX, b + esc * 1.6 - (feliz ? Math.abs(Math.sin(t / 170)) * 4 : 0)); c.scale(esc, esc); desenharBonecoHD(c, 0, 0, roupa, 0); c.restore(); c.imageSmoothingEnabled = true; return { b, topo: b - esc * 7 };
    }
    function pintaSalao(t) {
      A.fundo(c, v, 'salao', logo); const q = pessoa(t, state.fim && state.score?.pontos >= 60 && state.forno <= .86); A.balcao(c, v);
      if (state.fim) { A.pizzaDeitada(c, state.postos, state.forno, A.CX, q.b + 2, Math.min(.5, v.h / 330)); if (state.score?.pontos >= 80 && state.score.detail.forno >= 8) for (const [dx, f] of [[-46, 0], [46, 1.6], [-58, 3]]) A.coracao(c, A.CX + dx, q.topo + 8 + Math.sin(t / 300 + f) * 4, 5.5); fx.pinta(c); return; }
      const w = Math.min(138, v.w - 14), hh = clamp(q.topo - v.y0 - 53, 46, 80), y = Math.max(v.y0 + 4, q.topo - hh - 13); A.balao(c, A.CX - w / 2, y, w, hh, A.CX + 4, y + hh + 11);
      const r = hh * .42 / 64; c.save(); c.translate(A.CX - w / 2 + hh * .5, y + hh / 2); c.scale(r, r); c.translate(-A.CX, -A.CY); A.pizza(c, demo, .6); c.restore();
      const tx = A.CX - w / 2 + hh + 2, lw = w - hh - 7, nome = pedido.nome.split(' '), linhas = nome.length > 1 ? [nome[0], nome.slice(1).join(' ')] : nome;
      A.texto(c, 'Quero uma', tx, y + hh * .24, 7.4, '#7a5a48', { al: 'left', peso: 700 }); linhas.forEach((l, i) => A.texto(c, l, tx, y + hh * .47 + i * 11, Math.min(12.5, lw / l.length * 1.55), '#b3261e', { al: 'left', peso: 900 })); if (pedido.gigante) A.texto(c, 'GIGANTE!', tx, y + hh * .88, 7.5, '#1c7a45', { al: 'left', peso: 900 });
    }
    function pintaCorrida(t) {
      const r = state.corrida, my = v.y1 - 34; A.usar(c, v); if (state.treme > t) c.translate(Math.sin(t / 14) * 2.2, Math.cos(t / 17) * 1.6); A.rua(c, v, r.dist, t);
      for (const o of r.obs) { const y = my - (o.d - r.dist); if (y > v.y0 - 30 && y < v.y1 + 30) A.carro(c, A.FAIXAS[o.f], y, o.cor); }
      c.globalAlpha = r.livreAte > t && Math.floor(t / 90) % 2 ? .45 : 1; A.moto(c, r.x, my, clamp((A.FAIXAS[r.faixa] - r.x) * .02, -.35, .35), t, logo); c.globalAlpha = 1; fx.pinta(c); barra(`ENTREGA ${Math.floor(r.dist / r.total * 100)}%`, r.dist / r.total);
    }
    function pintaForno(t, h) {
      const f = h ? state.forno : (t - state.fornoInicio) / 6000, ent = clamp((t - state.fornoInicio) / 480, 0, 1), sai = h ? clamp((t - h.em) / 420, 0, 1) : 0, k = (1 - (1 - ent) ** 3) * (1 - sai * sai), y = A.CY + 24 + (1 - k) * 58;
      A.fogo(c, t, 1 + Math.min(.25, f * .3), ui.light); if (k < .985) A.pa(c, y + 3); A.pizzaDeitada(c, state.postos, Math.min(1.1, f), A.CX, y, .6 + (1 - k) * .2);
      if (!h && Math.random() < .3) fx.solta(A.CX + (Math.random() < .5 ? -1 : 1) * 40, A.CY + 20, 1, ['#ffc04a', '#ff7a2a'], { vel: 14, g: -30, vida: 1, tam: 1, sobe: 22 });
      if (f > .78 && Math.random() < .35) fx.solta(A.CX + (Math.random() - .5) * 50, y - 12, 1, f > .95 ? 'rgba(30,24,24,.6)' : 'rgba(200,190,180,.4)', { vel: 7, g: -26, vida: 1.3, tam: 5, sobe: 14 });
      fx.pinta(c);
      const gx = A.CX - 64, gy = Math.min(v.y1 - 17, A.CY + 72), L = 128 / 1.1; pilula(gx - 5, gy - 5, 138, 18, 'rgba(24,10,6,.86)');
      for (const [a, b, cor] of [[0, .4, '#e9d9b4'], [.4, .52, '#f1c46f'], [.52, .68, '#58b457'], [.56, .64, '#ffd23f'], [.68, .82, '#d07a32'], [.82, 1.1, '#5c2416']]) { c.fillStyle = cor; c.fillRect(gx + a * L, gy, (b - a) * L, 8); }
      const mx = gx + Math.min(1.1, f) * L; c.fillStyle = '#fff'; c.strokeStyle = '#3a140a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(mx, gy + 2); c.lineTo(mx - 5, gy - 7); c.lineTo(mx + 5, gy - 7); c.closePath(); c.fill(); c.stroke(); c.fillRect(mx - .8, gy, 1.6, 8);
      if (!h) A.texto(c, f < .4 ? 'ASSANDO…' : f < .54 ? 'QUASE…' : f < .67 ? 'AGORA!' : f < .82 ? 'RÁPIDO!' : 'VAI QUEIMAR!', A.CX, Math.max(v.y0 + 11, A.CY - 84), f >= .54 && f < .67 ? 15 : 10, f < .54 ? '#fff1d0' : f < .67 ? '#ffe04a' : '#ff9b6b', { peso: 900, borda: '#2a0d06' });
    }
    function pintaCorte(t, h) {
      A.pizza(c, state.postos, state.forno, { fatias: FATIAS, cortes: state.cortes, abre: h ? clamp((t - h.em) / 350, 0, 1) * 4 : 0 }); let prox = -1;
      if (!h) for (let i = 0; i < FATIAS / 2; i++) if (!state.cortes.has(i)) {
        if (prox < 0) prox = i; const a = i * TAU / FATIAS - Math.PI, x = 72 * Math.cos(a), y = 72 * Math.sin(a), vez = i === prox;
        c.setLineDash([5, 4]); c.lineDashOffset = vez ? -t / 40 : 0; c.lineCap = 'butt'; c.beginPath(); c.moveTo(A.CX - x, A.CY - y); c.lineTo(A.CX + x, A.CY + y);
        c.strokeStyle = vez ? 'rgba(70,20,6,.7)' : 'rgba(70,20,6,.3)'; c.lineWidth = vez ? 4 : 2; c.stroke(); c.strokeStyle = vez ? '#fff3b8' : 'rgba(255,250,225,.55)'; c.lineWidth = vez ? 2.2 : 1; c.stroke(); c.setLineDash([]);
      }
      if (inicioCorte && ponto) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(inicioCorte.x, inicioCorte.y); c.lineTo(ponto.x, ponto.y); c.stroke(); }
      fx.pinta(c); if (ponto && !h) A.ferramenta(c, 'cortador', ponto.x, ponto.y, (ponto.x + ponto.y) / 9, inicioCorte ? Math.atan2(ponto.y - inicioCorte.y, ponto.x - inicioCorte.x) : 0);
      barra(`FATIAS ${state.cortes.size}/${FATIAS}`, state.cortes.size / FATIAS); if (prox >= 0) gesto(t, k => { const a = prox * TAU / FATIAS - Math.PI, d = 70 - 140 * k; return [A.CX + d * Math.cos(a), A.CY + d * Math.sin(a)]; });
    }
    function pinta(t) {
      if (!v || !ui.el.isConnected) return; const e = state.etapa, h = state.hold;
      if (e === 0 || state.fim) return pintaSalao(t);
      if (state.corrida) return pintaCorrida(t);
      A.fundo(c, v, e === 4 ? 'forno' : 'mesa', logo);
      if (e === 1) {
        A.massa(c, state.abrir); if (!h && state.massa.size > 5) { const falta = state.abrir.reduce((m, n, i) => n < state.abrir[m] ? i : m, 0), a = (falta + .5) * TAU / 12 - Math.PI; brilha(A.CX + 56 * Math.cos(a), A.CY + 56 * Math.sin(a), t); }
        fx.pinta(c); if (!h) A.ferramenta(c, 'rolo', ponto?.x ?? A.CX + 4, ponto?.y ?? A.CY, state.rolo.giro, state.tocou ? state.rolo.ang : -.3);
        barra('ABRIR MASSA', state.abrir.reduce((a, b) => a + b, 0) / 12); gesto(t, k => [A.CX + 40 * Math.cos(k * TAU - 1.6), A.CY + 40 * Math.sin(k * TAU - 1.6)]);
      } else if (e === 2) {
        A.massa(c, state.abrir); c.drawImage(molhoCv, A.CX - 60, A.CY - 60, 120, 120); if (h) { c.globalAlpha = clamp((t - h.em) / 260, 0, 1); A.molhoCompleto(c); c.globalAlpha = 1; } else SAUCE_ZONES.forEach((z, i) => state.molho.has(i) || brilha(z.x, z.y, t, 2.6));
        fx.pinta(c); if (ponto) A.ferramenta(c, 'concha', ponto.x, ponto.y); barra('ESPALHAR MOLHO', state.molho.size / 12); gesto(t, k => [A.CX + k * 42 * Math.cos(k * 13), A.CY + k * 42 * Math.sin(k * 13)], 2600);
      } else if (e === 3) {
        A.pizza(c, state.postos.filter((p, i) => t - state.chegada[i] > 150), 0);
        state.postos.forEach((p, i) => { const q = (t - state.chegada[i]) / 150; if (q >= 0 && q <= 1) { c.globalAlpha = .4 + q * .6; A.ingrediente(c, p.item, p.x, p.y - (1 - q) * 16, 0, 1.7 - q * .7, i); c.globalAlpha = 1; } });
        if (state.ativo && !h) { const i = info(state.ativo); if (!i.ok) for (let s = 0; s < 8; s++) if (!i.set.has(s)) { const a = (s + .5) * TAU / 8 - Math.PI; brilha(A.CX + 36 * Math.cos(a), A.CY + 36 * Math.sin(a), t, 3); } if (ponto) A.ingrediente(c, state.ativo, ponto.x, ponto.y - 9, 0, 1.5, 2); }
        fx.pinta(c); barra('COBERTURA', cobertura());
        gesto(t, k => { const a = (Math.floor((t - state.etapaDesde - 350) / 1300) % 8 + .5) * TAU / 8 - Math.PI; return [A.CX + 36 * Math.cos(a), A.CY + 36 * Math.sin(a) + (k < .3 ? (.3 - k) * 40 : 0)]; }, 1300);
      } else if (e === 4) pintaForno(t, h); else if (e === 5) pintaCorte(t, h);
      else { A.caixa(c, state.postos, state.forno, FATIAS, e === 7 ? 1 : state.tampa, logo); fx.pinta(c); if (e === 6 && !state.fecha) gesto(t, k => [A.CX, A.CY - 60 + k * 110]); }
      if (h?.txt) A.carimbo(c, v, h.txt, (t - h.em) / 1000, h.cor === 'ruim' ? '#ffb08a' : '#ffe27a');
    }
    function andaCorrida(now, dt) {
      const r = state.corrida; r.dist += dt * (112 + 46 * r.dist / r.total); r.x += (A.FAIXAS[r.faixa] - r.x) * Math.min(1, dt * 13);
      if (r.livreAte < now) for (const o of r.obs) if (!o.bateu && Math.abs(o.d - r.dist) < 34 && Math.abs(A.FAIXAS[o.f] - r.x) < 19) { o.bateu = true; r.hits++; r.livreAte = now + 1100; state.treme = now + 260; sons.toca('batida'); vib(60); fx.solta(r.x, v.y1 - 50, 14, ['#ffd25a', '#fff', '#e8483a'], { vel: 90, g: 60, vida: .5 }); say(r.hits === 1 ? 'Opa! Cuidado com a pizza.' : `${r.hits} batidas. Vai com calma!`); break; }
      if (r.dist >= r.total) { state.delivery = true; finish(); }
    }
    let antes = gameNow(), rosto = 0;
    const loop = now => {
      if (!ui.el.isConnected || state.fim) return; const dt = clamp((now - antes) / 1000, 0, .05); antes = now;
      if (ui.phase === 'play') {
        fx.anda(dt); if (state.hold && now - state.hold.em >= state.hold.ms) { const f = state.hold.depois; state.hold = null; f(); }
        sons.chiar(state.etapa === 4 && !state.hold);
        if (state.etapa === 4 && !state.hold && now - state.fornoInicio > 6600) tirarDoForno(true);
        if (state.etapa === 6 && state.fecha && !state.hold) { state.tampa = Math.min(1, state.tampa + dt * 3.2); if (state.tampa >= 1) { sons.toca('caixa'); fx.solta(A.CX, A.CY + 60, 16, ['#e9c592', '#fff6e4'], { vel: 70, g: 40, vida: .5 }); comemora('', 420); } }
        if (state.etapa > 0 && now - rosto > 500) { rosto = now; const s = (now - state.inicio) / 1000; humor.textContent = state.etapa > 6 || s < 90 ? '😄' : s < 130 ? '🙂' : s < 175 ? '😐' : '😟'; }
        if (state.corrida) { andaCorrida(now, dt); if (state.fim) return; }
      }
      pinta(now); ui.frame(loop);
    };
    montar('🍕 Pizzaria Pixel', { ready: true, pause: true }); ligarToque();
    ui.el.querySelector('.mgx').onclick = () => fechar(state.fim);
    btn.onclick = () => { if (state.fim || state.hold) return; if (state.etapa === 3 && state.postos.length) comemora('PRO FORNO!', 500); else if (state.etapa === 4) tirarDoForno(); else if (state.etapa === 6) fecharCaixa(); };
    const gate = ui.el.querySelector('.mgbox > .mgGate'); gate.textContent = 'Aceitar pedido'; gate.addEventListener('click', () => { comecar(); interface_(); });
    interface_(); ui.frame(loop);
  });
}
