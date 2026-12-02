// Os moradores de verdade andando pela cidade.
// Cada um tem rotina pelo relógio real de Guarapari: casa -> trabalho -> almoço -> praia -> casa -> dormir.
// A posição é função só do horário (e do @), então todo mundo que abre o site vê a mesma pessoa no mesmo lugar.
import { TS, MAP_H, PROF, SETORES, BAIRRO, LANDMARKS } from './config.js';
import { rodoviaX, isRocky } from './world.js';
import { hashStr, hash2, rng, pick, pixelText } from './util.js';

const SKIN = ['#F5D0B5', '#E8B48F', '#C98E66', '#A56B45', '#7A4A2E'];
const L = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
const WALK = 0.6 * TS, CAR = 2.6 * TS;           // px por segundo
const wrap = (v, m) => ((v % m) + m) % m;
const pingpong = (v, m) => { const k = wrap(v, 2 * m); return k < m ? k : 2 * m - k; };
// praia de quem mora no interior
const PRAIA_DE = { itapebussu: 'praia-do-morro', ipiranga: 'praia-do-morro', muquicaba: 'praia-do-morro', 'bela-vista': 'centro',
  'sao-gabriel': 'enseada-azul', coroado: 'meaipe', 'village-do-sol': 'meaipe', outros: 'santa-monica' };
const TRABALHA_FDS = new Set(['mar', 'panela', 'turismo', 'ordem', 'saude', 'noite']);

export function outfitOf(m) {
  const r = rng(hashStr(m.u)), prof = PROF[m.p] || PROF['faz-tudo'], pt = (m.pt || '').toLowerCase();
  const o = { skin: pick(r, SKIN), shirt: SETORES[prof.setor].cor, pants: pick(r, ['#2C3E50', '#34495E', '#5D4037', '#1A5276']),
    hair: pick(r, ['#1B1B1B', '#3B2A1E', '#6B4423', '#E8C35A']), ph: r() * 6 };
  if (prof.setor === 'ordem' && m.p !== 'gari' && m.p !== 'advogado' && m.p !== 'servidor' || /pol[ií]c|coronel|delegad|militar/.test(pt)) { o.shirt = '#2C5FA8'; o.hat = '#1B2A4A'; }
  if (m.p === 'gari') { o.shirt = '#FF8C42'; o.hat = '#FF8C42'; }
  if (m.p === 'salva-vidas') { o.shirt = '#FF3C38'; o.hat = '#FFD166'; }
  if (m.p === 'pedreiro') { o.shirt = '#E8A33D'; o.hat = '#FFD166'; }
  if (m.p === 'medico' || m.p === 'enfermeiro' || m.p === 'dentista') o.shirt = '#F2F2F2';
  if (m.p === 'bombeiro') { o.shirt = '#C0392B'; o.hat = '#FFD166'; }
  if (/batman/.test(pt)) Object.assign(o, { shirt: '#2B2B3A', hat: '#1B1B1B', cape: '#1B1B1B', pants: '#1B1B1B', skin: '#C98E66' });
  if (/tartaruga/.test(pt)) Object.assign(o, { skin: '#4C9A2A', shirt: '#8A5A35', mask: '#FF8C42', hat: null, hair: '#4C9A2A' });
  if (/prefeit/.test(pt)) o.tie = '#C0392B';
  if (m.s === 'ilha_rasa') Object.assign(o, { shirt: '#FF8C42', pants: '#FF8C42', hat: null, stripes: true });
  return o;
}

// bonequinho 5x8 px
export function mini(P, x, y, o, t, walk = false) {
  const step = walk && Math.sin(t * 14 + (o.ph || 0)) > 0 ? 1 : 0;
  P(x, y + 7, 5, 1, 'rgba(0,0,0,.25)');
  P(x + 1, y + 5, 1, 2 - step, o.pants || '#2C3E50'); P(x + 3, y + 5, 1, 1 + step, o.pants || '#2C3E50');
  P(x, y + 2, 5, 3, o.shirt); P(x + 1, y, 3, 2, o.skin || '#C98E66');
  if (o.stripes) P(x, y + 3, 5, 1, '#1B1B1B');
  if (o.tie) P(x + 2, y + 2, 1, 2, o.tie);
  if (o.hat) P(x, y - 1, 5, 1, o.hat); else P(x + 1, y - 1, 3, 1, o.hair || '#1B1B1B');
  if (o.cape) { P(x - 1, y + 2, 1, 4, o.cape); P(x + 5, y + 2, 1, 4, o.cape); }
  if (o.mask) P(x + 1, y + 1, 3, 1, o.mask);
}

const FRASES = {
  praia: ['Água tá uma delícia!', 'Alguém viu meu chinelo?', 'Queijo coalho aqui!', 'Pôr do sol de respeito hoje', 'Mar de Guarapari é outro nível', 'Passa o protetor aí'],
  casa: ['E aí, vizinho!', 'Já comentou no vídeo de hoje?', 'Chama teu primo pra morar aqui', 'Bairro tá crescendo, hein', 'Tem café passado'],
  manha: ['Bom dia, Guarapari!', 'Bora trabalhar', 'Cadê o pão de sal?'],
  indo: ['Tô atrasado!', 'Rodovia do Sol parada de novo…', 'Já tô chegando!'],
  almoco: ['Moqueca capixaba, por favor', 'Prato feito com peixe', 'Hora do almoço!'],
  role: ['Bora pra orla?', 'Um açaí pra fechar o dia', 'Hoje tem som na orla'],
  mar: ['O peixe tá mordendo!', 'Mar tá calmo hoje', 'Olha o tamanho desse!'],
  panela: ['Moqueca saindo!', 'Sem dendê, hein', 'Água de coco geladinha!'],
  turismo: ['Bem-vindo a Guarapari!', 'Conhece a Areia Preta?', 'Passeio pras Três Ilhas!'],
  obra: ['Essa laje sai hoje', 'Passa o cimento', 'Obra entregue no prazo (talvez)'],
  saude: ['Próximo paciente!', 'Bebe água, hein', 'Tudo certo com você'],
  saber: ['Prova surpresa amanhã', 'Quem fez o dever?', 'Aula de pixel art hoje'],
  ordem: ['Tudo tranquilo por aqui', 'Circulando, circulando', 'Cidade segura'],
  noite: ['A noite tá só começando', 'Toca aquela!', 'Mais uma rodada?'],
  tech: ['Reunião que podia ser e-mail…', 'Home office com vista pro mar', 'Funciona na minha máquina'],
  prefeito: ['Vote em mim!', 'Aeroporto internacional já!', 'Prometo e cumpro (talvez)'],
  batman: ['Guarapari dorme tranquila.', 'Eu sou a noite da Praia do Morro.'],
  tartaruga: ['Pizza na orla, alguém?', 'Bora surfar!'],
  preso: ['Eu sou inocente!', 'Juro que era brincadeira', 'Quero meu advogado!'],
};

export class Gente {
  constructor(world, city, info, opts = {}) {
    this.w = world; this.city = city; this.info = info;
    this.cur = new Map();     // morador -> estado atual (posição, atividade)
    this.list = [];
    this.presos = city.moradores.filter(m => m.s === 'ilha_rasa');
    this.focus = null;
    this.novos = new Map(); // @ -> instante (s) em que chegou, para o brilho de boas-vindas
    const ativos = city.moradores.filter(m => m.s === 'ativo' && m.home);
    for (const [i, m] of ativos.entries()) {
      m.look = outfitOf(m);
      this.list.push({ m, i, places: this.placesOf(m), sched: null });
    }
    this.presos.forEach(m => (m.look = outfitOf(m)));
    this.jail = { x: 77 * TS + 4, y: 126 * TS + 2, w: 36, h: 22 };
  }

  // ---------- lugares ----------
  sandRows(bid) {
    const b = BAIRRO[PRAIA_DE[bid] || bid] || BAIRRO['praia-do-morro'];
    const rows = [];
    for (let y = b.y0; y <= b.y1; y++) if (this.w.sandW[y] > 0 && !isRocky(y)) rows.push(y);
    return rows.length ? rows : [118];
  }
  areia(m, k, f = 0.5) { const rows = this.sandRows(m.b), y = rows[Math.floor(hash2(hashStr(m.u), k, 5) * rows.length)];
    return { x: (this.w.coast[y] + 0.4 + f * 2) * TS, y: y * TS + 2, beachY: y }; }
  orla(y) { return { x: (this.w.coast[y] - 1) * TS + 2, y: y * TS + 1 }; }
  placesOf(m) {
    const u = hashStr(m.u), h = k => hash2(u, k, 31);
    const l = m.home, prof = PROF[m.p] || PROF['faz-tudo'], pt = (m.pt || '').toLowerCase();
    const casa = { x: l.x * TS + 4 + (l.moradores.indexOf(m) % 3) * 3, y: l.y * TS + 15, r: 4, nome: 'Em casa', emoji: '🏠' };
    const jit = (p, r = 6) => ({ ...p, x: p.x + (h(7) - 0.5) * r * 2, y: p.y + (h(8) - 0.5) * r });
    const praia = { ...this.areia(m, 1, h(2)), r: 5, nome: 'Na praia', emoji: '🏖️', act: 'praia' };
    const ay = praia.beachY;
    const almoco = { ...jit(this.orla(ay), 3), r: 3, nome: 'Almoçando na orla', emoji: '🍽️', act: 'almoco' };
    const rowsPM = this.sandRows('praia-do-morro');
    const role = { ...jit(this.orla(rowsPM[Math.floor(h(9) * rowsPM.length)]), 3), r: 4, nome: 'Curtindo a orla', emoji: '🌙', act: 'role' };
    const bairroAleat = () => { const ids = Object.keys(this.w.bairroLots).filter(id => this.w.bairroLots[id].length); return ids[Math.floor(h(10) * ids.length)]; };
    const lotePt = (bid) => { const ls = this.w.bairroLots[bid] || []; const lt = ls[Math.floor(h(11) * ls.length)] || l; return { x: lt.x * TS + 6, y: lt.y * TS + 15 }; };
    const front = (lm, dx = 0) => ({ x: (lm.x + lm.w / 2) * TS + dx, y: (lm.y + lm.h) * TS + 2 });
    let tr;
    const sp = prof.setor;
    if (/prefeit/.test(pt)) tr = { ...front(L.camara, (h(12) - 0.5) * 20), r: 3, nome: 'Em campanha na Câmara', emoji: '🗳️', act: 'prefeito', sign: true };
    else if (/batman/.test(pt)) tr = { x: (L.radium.x + 1) * TS, y: L.radium.y * TS - 1, r: 10, nome: 'Vigiando a cidade do alto do Radium', emoji: '🦇', act: 'batman' };
    else if (/tartaruga/.test(pt)) tr = { x: (this.w.coast[ay] + 5) * TS, y: ay * TS, r: 6, nome: 'Surfando', emoji: '🏄', act: 'tartaruga', water: true };
    else if (m.p === 'salva-vidas' && this.w.posto) tr = { x: this.w.posto.x + 2, y: this.w.posto.y + 18, r: 8, nome: 'De olho no mar, no posto', emoji: '🛟', act: 'mar' };
    else if (m.p === 'surfista') tr = { x: (this.w.coast[ay] + 5) * TS, y: ay * TS, r: 6, nome: 'Surfando', emoji: '🏄', act: 'mar', water: true };
    else if (sp === 'mar') tr = { x: (this.w.coast[ay] + 2.4) * TS, y: ay * TS + 2, r: 1, nome: 'Pescando na beira da praia', emoji: '🎣', act: 'mar', rod: true };
    else if (sp === 'panela') tr = { ...jit(this.orla(ay), 2), r: 2, nome: 'Trabalhando num quiosque da orla', emoji: '🥥', act: 'panela' };
    else if (m.p === 'motorista') tr = { x: rodoviaX(ay) * TS + 4, y: ay * TS, r: 0, nome: 'Rodando na Rodovia do Sol', emoji: '🚗', act: 'turismo', drive: true };
    else if (sp === 'turismo' && m.p !== 'corretor') tr = { ...front(L.radium, (h(12) - 0.5) * 30), r: 5, nome: 'Recebendo turista no Centro', emoji: '🛎️', act: 'turismo' };
    else if (m.p === 'policial' || /pol[ií]c|militar|delegad|coronel/.test(pt)) {
      const y0 = rowsPM[0], y1 = rowsPM[rowsPM.length - 1];
      tr = { ...this.orla(y0 + Math.floor(h(13) * (y1 - y0))), r: 0, nome: 'Patrulhando a orla', emoji: '👮', act: 'ordem', patrol: [y0, y1] };
    } else if (m.p === 'gari') { const rows = this.sandRows(m.b); tr = { ...this.orla(rows[0]), r: 0, nome: 'Varrendo a orla', emoji: '🧹', act: 'ordem', patrol: [rows[0], rows[rows.length - 1]] }; }
    else if (m.p === 'advogado' || m.p === 'servidor') tr = { ...front(L.camara, (h(12) - 0.5) * 24), r: 4, nome: 'Trabalhando na Câmara', emoji: '🏛️', act: 'ordem' };
    else if (sp === 'saude' || m.p === 'bombeiro') tr = { ...jit({ x: BAIRRO.centro.lx * TS, y: BAIRRO.centro.ly * TS + 4 }, 14), r: 4, nome: 'Atendendo no Centro', emoji: '🩺', act: 'saude' };
    else if (sp === 'saber') tr = { ...jit({ x: BAIRRO.ipiranga.lx * TS, y: BAIRRO.ipiranga.ly * TS + 4 }, 12), r: 4, nome: m.p === 'estudante' ? 'Na escola' : 'Dando aula na escola', emoji: '🎒', act: 'saber' };
    else if (sp === 'noite') tr = { ...role, nome: 'Trabalhando na noite da orla', emoji: '🎧', act: 'noite' };
    else if (sp === 'tech') tr = { ...casa, nome: 'Home office', emoji: '💻', act: 'tech' };
    else if (sp === 'obra') { const bid = m.p === 'pedreiro' ? bairroAleat() : m.b; tr = { ...lotePt(bid), r: 3, nome: `Numa obra em ${BAIRRO[bid]?.nome || 'Guarapari'}`, emoji: '🧱', act: 'obra' }; }
    else tr = { ...lotePt(m.b), r: 4, nome: 'Fazendo um bico no bairro', emoji: '🧰', act: 'obra' };
    if (!tr.act) tr.act = sp;
    return { casa, praia, almoco, role, trabalho: tr };
  }

  // ---------- rotina (horas do dia, cada pessoa com seu atraso) ----------
  schedule(m, fds) {
    const u = hashStr(m.u), o = (hash2(u, 1, 41) - 0.5) * 0.9, sai = hash2(u, 2, 41) < 0.4;
    const prof = PROF[m.p] || PROF['faz-tudo'], pt = (m.pt || '').toLowerCase();
    if (/batman/.test(pt)) return [[0, 'trabalho'], [5.5, 'dorme'], [13 + o, 'casa'], [16, 'praia'], [18.5, 'trabalho']];
    if (prof.setor === 'noite') return [[0, 'trabalho'], [2.8 + o, 'dorme'], [11 + o, 'casa'], [13.5, 'praia'], [17.5, 'casa'], [19.5 + o, 'trabalho']];
    if (fds && !TRABALHA_FDS.has(prof.setor) && !/prefeit/.test(pt))
      return [[0, 'dorme'], [8.4 + o, 'casa'], [9.3 + o, 'praia'], [12.4 + o / 2, 'almoco'], [13.8, 'praia'], [17.6 + o, 'casa'], [20 + o, sai ? 'role' : 'casa'], [23.4 + o, 'dorme']];
    const s = [[0, 'dorme'], [6.2 + o, 'casa'], [7.1 + o, 'trabalho'], [12 + o / 3, 'almoco'], [13.1 + o / 3, 'trabalho']];
    if (m.p === 'estudante') s.splice(3, 2, [12.3 + o / 3, 'casa'], [14.5 + o, 'praia'], [17.4 + o, 'casa']);
    else s.push([17.2 + o, 'praia'], [18.8 + o, 'casa']);
    s.push([20.4 + o, sai ? 'role' : 'casa'], [22.8 + o, 'dorme']);
    return s;
  }

  placeOf(p, k) { return k === 'dorme' ? p.places.casa : p.places[k]; }
  legs(a, b) { // caminho: a pé no bairro; longe = pega a Rodovia do Sol
    const ty = Math.abs(a.y - b.y) / TS;
    if (ty < 14) return [{ a, b, v: WALK }];
    const ra = { x: rodoviaX(Math.floor(a.y / TS)) * TS + 4, y: a.y }, rb = { x: rodoviaX(Math.floor(b.y / TS)) * TS + 4, y: b.y };
    return [{ a, b: ra, v: WALK }, { a: ra, b: rb, v: CAR, car: true }, { a: rb, b, v: WALK }];
  }

  // estado de uma pessoa no instante s (segundos do dia), t = tempo de animação
  stateOf(p, s, fds, t) {
    const sch = this.schedule(p.m, fds), h = s / 3600;
    let i = sch.length - 1; for (let j = 0; j < sch.length; j++) if (sch[j][0] <= h) i = j;
    const [h0, k] = sch[i], kPrev = sch[(i - 1 + sch.length) % sch.length][1];
    const to = this.placeOf(p, k), from = this.placeOf(p, kPrev);
    let dt = s - h0 * 3600; if (dt < 0) dt += 86400;
    const ph = p.m.look.ph;
    if (from !== to) {
      const legs = this.legs(from, to);
      for (const lg of legs) {
        const d = Math.hypot(lg.b.x - lg.a.x, lg.b.y - lg.a.y), dur = d / lg.v;
        if (dt < dur) {
          const f = dt / dur, y = lg.a.y + (lg.b.y - lg.a.y) * f;
          const x = lg.car ? rodoviaX(Math.floor(y / TS)) * TS + 4 + (lg.b.y > lg.a.y ? 0 : TS) : lg.a.x + (lg.b.x - lg.a.x) * f;
          const nomeK = { casa: 'casa', dorme: 'casa', praia: 'a praia', almoco: 'o almoço', role: 'a orla', trabalho: 'o trabalho' }[k];
          return { x, y, moving: true, car: !!lg.car, dir: Math.sign(lg.b.y - lg.a.y), k, act: 'indo', nome: `Indo pra ${nomeK}`, emoji: lg.car ? '🚗' : '🚶' };
        }
        dt -= dur;
      }
    }
    // chegou: fica por ali, andando um pouquinho
    const pl = to;
    let x = pl.x, y = pl.y, moving = false, car = false, dir = 1;
    if (pl.patrol && k === 'trabalho') {
      const [y0, y1] = pl.patrol, span = (y1 - y0) * TS, v = pingpong(dt * 3 + hash2(p.i, 3, 3) * span, span);
      y = y0 * TS + v; x = (this.w.coast[Math.floor(y / TS)] - 1) * TS + 2; moving = true;
    } else if (pl.drive && k === 'trabalho') {
      y = wrap(pl.y + dt * CAR * 0.8, MAP_H * TS); x = rodoviaX(Math.floor(y / TS)) * TS + 4; car = true; moving = true;
    } else if (pl.r) {
      const a = t * 0.35 + ph * 7, sx = Math.sin(a), sy = Math.sin(a * 0.7 + ph);
      x += sx * pl.r; y += sy * pl.r * 0.4; moving = Math.abs(Math.cos(a)) > 0.35;
    }
    if (pl.water) y += Math.round(Math.sin(t * 2 + ph));
    const sleeping = k === 'dorme';
    return { x, y, moving, car, dir, k, act: sleeping ? 'dorme' : pl.act || k, nome: sleeping ? 'Dormindo' : pl.nome, emoji: sleeping ? '😴' : pl.emoji,
      hidden: sleeping, water: !!pl.water && !sleeping, rod: !!pl.rod && k === 'trabalho', sign: !!pl.sign && k === 'trabalho' };
  }

  update(s, fds, t) {
    this.s = s; this.fds = fds; this.t = t;
    for (const p of this.list) this.cur.set(p.m, this.stateOf(p, s, fds, t));
    this.presos.forEach((m, j) => {
      const { x, y, w } = this.jail, k = pingpong(t * 3 + j * 9, w - 12);
      this.cur.set(m, { x: x + 3 + k, y: y + 9 + (j % 2) * 3, moving: true, act: 'preso', nome: 'Na cadeia da Ilha Rasa', emoji: '🚔' });
    });
  }

  // ---------- desenho (espaço do mundo) ----------
  draw(ctx, t, P, view) {
    const vis = (x, y) => x > view.x - 20 && x < view.x + view.w + 20 && y > view.y - 20 && y < view.y + view.h + 20;
    const ord = [...this.cur.entries()].filter(([, st]) => !st.hidden && vis(st.x, st.y)).sort((a, b) => a[1].y - b[1].y);
    const J = this.jail, jailVis = vis(J.x + 18, J.y + 10);
    if (jailVis) P(J.x + 1, J.y + 7, J.w - 2, J.h - 8, '#3A3A44');
    for (const [m, st] of ord) {
      const x = Math.round(st.x - 2), y = Math.round(st.y - 7);
      if (st.car) {
        P(x, y + 7, 5, 1, 'rgba(0,0,0,.25)'); P(x, y, 5, 8, m.look.shirt); P(x, y + (st.dir < 0 ? 1 : 4), 5, 2, '#8ECAE6'); P(x + 1, y + 3, 3, 1, m.look.skin);
        continue;
      }
      if (st.water) { P(x - 2, y + 6, 9, 2, '#F2F2F2'); P(x - 2, y + 7, 9, 1, '#FFD166'); }
      mini(P, x, st.water ? y - 1 : y, m.look, t, st.moving);
      if (st.rod) { P(x + 5, y - 3, 1, 6, '#6B4423'); P(x + 6, y - 4, 1, 1, '#6B4423'); P(x + 7, y - 3, 1, 9, 'rgba(255,255,255,.6)'); }
      if (st.sign) { P(x + 6, y - 9, 1, 10, '#555'); P(x + 7, y - 9, 18, 7, '#FFD166'); pixelText(ctx, 'VOTE', x + 9, y - 8, '#8E3B46'); }
    }
    if (jailVis) { // grades por cima de quem está preso
      P(J.x, J.y, J.w, 7, '#5A5560'); pixelText(ctx, 'CADEIA', J.x + 6, J.y + 1, '#FFD166');
      for (let bx = J.x + 1; bx < J.x + J.w; bx += 3) P(bx, J.y + 7, 1, J.h - 7, '#9A9AA6');
      P(J.x, J.y + 7, J.w, 1, '#9A9AA6'); P(J.x, J.y + J.h - 1, J.w, 1, '#9A9AA6');
    }
    // quem acabou de chegar: brilho dourado por 8 s
    for (const [m, st] of ord) {
      const t0 = this.novos.get(m.u); if (t0 == null) continue;
      const k = t - t0; if (k < 0 || k > 8) continue;
      for (let j = 0; j < 8; j++) { const a = j * 0.785 + t * 2, r = 6 + Math.sin(t * 5 + j) * 2;
        P(st.x + Math.cos(a) * r, st.y - 4 + Math.sin(a) * r, 1, 1, j % 2 ? '#FFD166' : '#FFFFFF'); }
    }
    // quem está sendo seguido: seta piscando
    const f = this.focus && this.cur.get(this.focus);
    if (f) {
      const hx = Math.round(f.x - 3), b = Math.round(Math.abs(Math.sin(t * 4)) * 3);
      if (f.hidden) { // dormindo: Zzz em cima da casa
        const zy = f.y - 26 - ((t * 6) % 8);
        pixelText(ctx, 'Z', hx + 8, zy, '#FFFFFF'); pixelText(ctx, 'z', hx + 12, zy - 5, '#FFFFFF');
      } else {
        const ay = Math.round(f.y) - 18 - b;
        P(hx + 1, ay, 5, 4, '#0B2545'); P(hx + 2, ay, 3, 3, '#FFD166'); P(hx, ay + 3, 7, 2, '#0B2545'); P(hx + 1, ay + 3, 5, 1, '#FFD166'); P(hx + 2, ay + 4, 3, 1, '#FFD166'); P(hx + 3, ay + 5, 1, 1, '#FFD166');
      }
    }
  }

  // ---------- @ e balões (espaço da tela) ----------
  labels(ctx, toScreen, z, W, H) {
    const boxes = [];
    const free = (x, y, w, h) => { for (const b of boxes) if (x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y) return false; boxes.push({ x, y, w, h }); return true; };
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const tag = (txt, sx, sy, size, color, sub) => {
      ctx.font = `600 ${size}px "Pixelify Sans", sans-serif`;
      const w = ctx.measureText(txt).width + 6, h = size + (sub ? size : 2);
      if (!free(sx - w / 2, sy - size / 2 - 1, w, h)) return false;
      ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(11,23,48,.95)'; ctx.strokeText(txt, sx, sy); ctx.fillStyle = color; ctx.fillText(txt, sx, sy);
      if (sub) { ctx.font = `${Math.round(size * 0.82)}px "Pixelify Sans", sans-serif`; ctx.strokeText(sub, sx, sy + size); ctx.fillStyle = '#B8E0D2'; ctx.fillText(sub, sx, sy + size); }
      return true;
    };
    const items = [];
    for (const [m, st] of this.cur) {
      const [sx, sy] = toScreen(st.x, st.y - (st.hidden ? 22 : 9));
      if (sx < -60 || sx > W + 60 || sy < -30 || sy > H + 30) continue;
      items.push({ m, st, sx, sy });
    }
    // primeiro quem está sendo seguido, depois fundadores, depois o resto
    const f = this.focus;
    items.sort((a, b) => (b.m === f) - (a.m === f) || (!!b.m.fundador - !!a.m.fundador) || a.sy - b.sy);
    const size = z >= 7 ? 12 : z >= 5 ? 11 : 10;
    for (const it of items) {
      const isF = it.m === f;
      if (it.st.hidden && !isF) continue;
      const sub = isF || z >= 6.5 ? `${it.st.emoji} ${profTxt(it.m)}` : null;
      const novo = this.novos.has(it.m.u) && this.t - this.novos.get(it.m.u) < 20;
      if (!isF && !novo && z < 4) continue;
      tag((novo ? '✨ NOVO · @' : '@') + it.m.u, it.sx, it.sy - 6, isF || novo ? 13 : size, isF || novo ? '#FFD166' : it.m.fundador ? '#FFE08A' : '#FFFFFF', sub);
    }
    // balões de fala: uns poucos por vez, sorteados a cada 6 s (iguais pra todo mundo)
    if (z < 4) return;
    const slot = Math.floor(this.s / 6), into = this.s / 6 - slot;
    if (into > 0.8) return;
    let n = 0;
    for (const it of items) {
      if (n >= 3 || it.st.hidden) continue;
      const idx = hashStr(it.m.u) % 9973;
      if (hash2(idx, slot, 91) > (it.m === f ? 0.5 : 0.05)) continue;
      const txt = this.frase(it.m, it.st, slot);
      ctx.font = `15px "Pixelify Sans", sans-serif`;
      const w = ctx.measureText(txt).width + 16, h = 24, bx = Math.max(4, Math.min(W - w - 4, it.sx - w / 2)), by = it.sy - 46;
      if (!free(bx, by, w, h)) continue;
      ctx.fillStyle = '#0B1730'; ctx.fillRect(bx - 2, by - 2, w + 4, h + 4);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(bx, by, w, h);
      ctx.fillRect(it.sx - 3, by + h, 6, 4); ctx.fillStyle = '#0B1730'; ctx.fillRect(it.sx - 3, by + h + 4, 6, 2);
      ctx.fillStyle = '#0B1730'; ctx.fillText(txt, bx + w / 2, by + h / 2 + 1);
      n++;
    }
  }

  frase(m, st, slot) {
    const pt = (m.pt || '').toLowerCase(), prof = PROF[m.p] || PROF['faz-tudo'];
    let key = st.act;
    if (m.s === 'ilha_rasa') key = 'preso';
    else if (/prefeit/.test(pt)) key = 'prefeito';
    else if (/batman/.test(pt) && st.act !== 'indo') key = 'batman';
    else if (/tartaruga/.test(pt)) key = 'tartaruga';
    else if (st.act === 'casa' || st.k === 'casa') key = this.s / 3600 < 9 ? 'manha' : 'casa';
    else if (st.k === 'trabalho' && !FRASES[key]) key = prof.setor;
    const arr = FRASES[key] || FRASES.casa;
    return arr[Math.floor(hash2(hashStr(m.u) % 9973, slot, 92) * arr.length)];
  }

  hit(wx, wy, r) {
    let best = null, bd = r;
    for (const [m, st] of this.cur) {
      if (st.hidden) continue;
      const d = Math.hypot(st.x - wx, st.y - 3 - wy);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }

  resumo() {
    const g = {};
    for (const [m, st] of this.cur) {
      const k = st.act === 'preso' ? 'cadeia' : st.hidden ? 'dormindo' : st.act === 'indo' ? 'indo' : st.k === 'praia' ? 'praia' : st.k === 'casa' ? 'casa' : st.k === 'role' ? 'orla' : st.k === 'almoco' ? 'almoco' : 'trabalho';
      (g[k] ||= []).push(m);
    }
    return g;
  }
}

export const profTxt = m => {
  if (m.s === 'ilha_rasa') return 'Preso(a) de mentirinha';
  const p = PROF[m.p] || PROF['faz-tudo'];
  return m.pt || p.nome;
};

// avatar grande com fantasia (Batman / tartaruga ninja / preso) por cima do avatar padrão
export function avatarFantasia(drawAvatar, ctx, x, y, s, m) {
  drawAvatar(ctx, x, y, s, m);
  const pt = (m.pt || '').toLowerCase();
  const px = (cx, cy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + cx * s, y + cy * s, w * s, h * s); };
  if (/batman/.test(pt)) {
    px(4, 1, 8, 6, '#1B1B1B'); px(4, 0, 2, 1, '#1B1B1B'); px(10, 0, 2, 1, '#1B1B1B');
    px(6, 5, 1, 1, '#FFFFFF'); px(9, 5, 1, 1, '#FFFFFF'); px(6, 7, 4, 2, '#C98E66'); px(7, 8, 2, 1, '#8E3B46');
    px(4, 10, 8, 7, '#2B2B3A'); px(3, 10, 1, 9, '#1B1B1B'); px(12, 10, 1, 9, '#1B1B1B'); px(2, 12, 1, 8, '#1B1B1B'); px(13, 12, 1, 8, '#1B1B1B');
    px(6, 12, 4, 1, '#FFD166'); px(7, 11, 2, 1, '#FFD166'); px(4, 16, 8, 1, '#FFD166');
  }
  if (/tartaruga/.test(pt)) {
    px(5, 3, 6, 7, '#4C9A2A'); px(5, 2, 6, 1, '#4C9A2A'); px(4, 5, 8, 2, '#FF8C42'); px(3, 6, 2, 1, '#FF8C42'); px(2, 7, 2, 1, '#FF8C42');
    px(6, 5, 1, 1, '#FFFFFF'); px(9, 5, 1, 1, '#FFFFFF'); px(7, 8, 2, 1, '#2F6B1F');
    px(4, 10, 8, 7, '#8A5A35'); px(5, 11, 6, 5, '#C9A15A'); px(3, 11, 1, 5, '#4C9A2A'); px(12, 11, 1, 5, '#4C9A2A');
    px(3, 16, 1, 1, '#4C9A2A'); px(12, 16, 1, 1, '#4C9A2A'); px(5, 17, 2, 5, '#4C9A2A'); px(9, 17, 2, 5, '#4C9A2A');
  }
  if (m.s === 'ilha_rasa') { px(4, 10, 8, 7, '#FF8C42'); px(4, 12, 8, 1, '#1B1B1B'); px(4, 15, 8, 1, '#1B1B1B'); }
}
