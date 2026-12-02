// Modo JOGAR: um bonequinho controlável passeando por Guarapari Pixel.
// Anda (teclado, joystick ou toque no mapa), conversa com os moradores, acha conchas, cumpre missões do dia e tira foto.
import { TS, MAP_W, MAP_H, LANDMARKS, AREAS_INFO, BAIRROS, BAIRRO, PROF } from './config.js';
import { T, isRocky } from './world.js';
import { hash2, hashStr, rng, pick } from './util.js';
import { mini, outfitOf, profTxt } from './gente.js';

const SPEED = 30, RUN = 64;                 // px/s
const NEAR = 14;                            // distância para conversar (px)
const N_CONCHAS = 24;
const SKIN = ['#F5D0B5', '#E8B48F', '#C98E66', '#A56B45', '#7A4A2E'];
const SHIRTS = ['#FF3C38', '#FFD166', '#2EC4B6', '#F7B2AD', '#8E6CCF', '#2E86C1', '#FFFFFF', '#FF8C42', '#27AE60'];
const LUGARES = [...LANDMARKS, ...AREAS_INFO].filter(l => !['rodovia', 'tres-ilhas', 'ilha-rasa'].includes(l.id));
const BLOQUEIA = new Set(['radium', 'igreja', 'camara', 'fundadores', 'caixa', 'panela']); // prédios: não dá pra atravessar

const MISSOES = [
  { id: 'falar3', txt: 'Converse com 3 moradores', meta: 3, ev: 'falar' },
  { id: 'falar6', txt: 'Converse com 6 moradores', meta: 6, ev: 'falar' },
  { id: 'fundador', txt: 'Converse com um fundador', meta: 1, ev: 'falar:fundador' },
  { id: 'ordem', txt: 'Dê um oi pra um policial', meta: 1, ev: 'falar:ordem' },
  { id: 'conchas3', txt: 'Ache 3 conchas na areia', meta: 3, ev: 'concha' },
  { id: 'conchas5', txt: 'Ache 5 conchas na areia', meta: 5, ev: 'concha' },
  { id: 'banho', txt: 'Tome um banho de mar', meta: 1, ev: 'banho' },
  { id: 'marlim', txt: 'Tire uma foto no Marlim', meta: 1, ev: 'foto:marlim' },
  { id: 'radium', txt: 'Visite o Radium Hotel', meta: 1, ev: 'visita:radium' },
  { id: 'igreja', txt: 'Visite a igreja de 1677', meta: 1, ev: 'visita:igreja' },
  { id: 'panela', txt: 'Vá até a Panela de Meaípe', meta: 1, ev: 'visita:panela' },
  { id: 'placa', txt: 'Leia a Placa dos Fundadores', meta: 1, ev: 'visita:fundadores' },
  { id: 'camara', txt: 'Passe na Câmara Municipal', meta: 1, ev: 'visita:camara' },
  { id: 'monazito', txt: 'Ache o Monazito na Areia Preta', meta: 1, ev: 'monazito' },
  { id: 'foto', txt: 'Tire uma foto da cidade', meta: 1, ev: 'foto' },
  { id: 'bairros3', txt: 'Passe por 3 bairros diferentes', meta: 3, ev: 'bairro' },
];
const DICAS = [
  'Dizem que tem conchas escondidas na areia… procura brilho!',
  'Já foi ver o Monazito na Areia Preta? Ele brilha!',
  'Comenta teu nome e profissão no Instagram da @guaraparipixel que tu ganha casa aqui.',
  'O Radium Hotel tá fechado desde 1992. Mas de madrugada uma janela acende…',
  'A placa dos fundadores fica lá no norte, na entrada da cidade.',
  'Se o bairro juntar 20 moradores, ele é fundado e sai do loteamento.',
  'Moqueca boa mesmo é em Meaípe. Sem dendê!',
  'Tira uma foto no Marlim e posta nos Stories marcando a @guaraparipixel!',
];

const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const hojeKey = () => { const d = new Date(Date.now() - 3 * 3600e3); return d.toISOString().slice(0, 10); };

export class Jogo {
  constructor(refs, ui) {
    this.ui = ui; this.setRefs(refs);
    this.on = false; this.p = null; this.alvo = null; this.keys = new Set(); this.joy = { x: 0, y: 0 }; this.run = false;
    this.album = new Set(ls.get('gp_album', []));
    this.conchasPegas = new Set(ls.get('gp_conchas', []));
    this.dia = ls.get('gp_missoes', null);
    if (!this.dia || this.dia.d !== hojeKey()) this.novoDia();
    this.bairrosHoje = new Set(this.dia.bairros || []);
    this.visto = new Set();      // lugares já anunciados nesta sessão
    this.fx = [];                // efeitos (brilhos de pegar concha)
    this.audio = null;
  }
  setRefs({ world, gente, live, city }) { this.w = world; this.gente = gente; this.live = live; this.city = city; this.conchas = this.gerarConchas(); }

  // ---------- missões do dia (3, iguais pra todo mundo no mesmo dia) ----------
  novoDia() {
    const r = rng(hashStr('missoes' + hojeKey())), pool = [...MISSOES], esc = [];
    // 3 missões de tipos diferentes (não sai "converse com 3" e "converse com 6" no mesmo dia)
    while (esc.length < 3 && pool.length) { const m = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (!esc.some(e => e.ev.split(':')[0] === m.ev.split(':')[0])) esc.push(m); }
    this.dia = { d: hojeKey(), ids: esc.map(m => m.id), prog: {}, feitas: [], bairros: [] }; ls.set('gp_missoes', this.dia);
  }
  missoes() { return this.dia.ids.map(id => MISSOES.find(m => m.id === id)).filter(Boolean).map(m => ({ ...m, n: Math.min(m.meta, this.dia.prog[m.id] || 0), ok: this.dia.feitas.includes(m.id) })); }
  evento(ev) {
    for (const m of this.missoes()) {
      if (m.ok) continue;
      const [tipo, det] = m.ev.split(':'), [et, ed] = ev.split(':');
      if (tipo !== et || (det && det !== ed && !(ed || '').split('|').includes(det))) continue;
      this.dia.prog[m.id] = (this.dia.prog[m.id] || 0) + 1;
      if (this.dia.prog[m.id] >= m.meta) {
        this.dia.feitas.push(m.id); this.som('missao');
        const todas = this.dia.feitas.length === this.dia.ids.length;
        this.ui.banner(todas ? '🏆 Todas as missões de hoje!' : '✅ Missão cumprida!', m.txt);
      }
    }
    ls.set('gp_missoes', this.dia); this.ui.hud();
  }

  // ---------- conchas escondidas na areia ----------
  gerarConchas() {
    const rows = []; for (let y = 2; y < MAP_H - 2; y++) if (this.w.sandW[y] > 0 && !isRocky(y)) rows.push(y);
    const out = [], r = rng(777);
    for (let i = 0; i < N_CONCHAS; i++) {
      const y = rows[Math.floor(r() * rows.length)];
      out.push({ id: i, x: (this.w.coast[y] + 0.4 + r() * 2.2) * TS, y: y * TS + 2 + r() * 4, c: pick(r, ['#F7B2AD', '#FFE8D6', '#FFD166', '#FFFFFF']) });
    }
    return out;
  }

  // ---------- quem é o jogador ----------
  start(eu) {
    this.eu = eu; ls.set('gp_eu', eu);
    let look, x, y, nome;
    const m = eu.u && this.city.moradores.find(mm => mm.u === eu.u);
    if (m) {
      look = m.look || outfitOf(m); nome = '@' + m.u; this.morador = m;
      if (m.home) { x = m.home.x * TS + 8; y = m.home.y * TS + 18; }
    } else {
      this.morador = null; const r = rng(hashStr(eu.nome || 'visitante') + (eu.v || 0));
      look = { skin: pick(r, SKIN), shirt: pick(r, SHIRTS), pants: pick(r, ['#2C3E50', '#34495E', '#5D4037', '#1A5276']), hair: pick(r, ['#1B1B1B', '#3B2A1E', '#6B4423', '#E8C35A']), ph: 0 };
      if (r() < 0.4) look.hat = pick(r, ['#FFD166', '#FF3C38', '#FFFFFF']);
      nome = eu.nome || 'Visitante';
    }
    if (x == null || !this.livre(x, y)) { const yy = 123; x = (this.w.coast[yy] - 1) * TS + 4; y = yy * TS + 4; } // perto do Marlim
    this.p = { x, y, look, nome, moving: false, nadando: false };
    this.on = true; this.alvo = null; this.ui.hud();
  }
  stop() { this.on = false; this.alvo = null; this.keys.clear(); this.joy = { x: 0, y: 0 }; }

  // ---------- colisão ----------
  tile(x, y) { return this.w.get(Math.floor(x / TS), Math.floor(y / TS)); }
  livre(x, y) {
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return false;
    const v = this.w.get(tx, ty);
    if (v === T.DEEP || v === T.WATER || v === T.LAGOON || v === T.RIVER || v === T.ROCK) return false;
    const id = this.w.lotMap[ty * MAP_W + tx];
    if (id >= 0 && this.w.lots[id].moradores?.length) { const ly = y - this.w.lots[id].y * TS; if (ly < 14) return false; } // casa (deixa a calçada da frente livre)
    for (const l of LANDMARKS) if (BLOQUEIA.has(l.id) && x >= l.x * TS && x < (l.x + l.w) * TS && y >= l.y * TS && y < (l.y + l.h) * TS - 3) return false;
    return true;
  }

  // ---------- passo ----------
  update(dt, t) {
    if (!this.on) return;
    dt = Math.min(dt, 0.05);
    let dx = 0, dy = 0;
    const k = this.keys;
    if (k.has('ArrowLeft') || k.has('a')) dx -= 1; if (k.has('ArrowRight') || k.has('d')) dx += 1;
    if (k.has('ArrowUp') || k.has('w')) dy -= 1; if (k.has('ArrowDown') || k.has('s')) dy += 1;
    if (this.joy.x || this.joy.y) { dx = this.joy.x; dy = this.joy.y; }
    if (dx || dy) this.alvo = null;
    else if (this.alvo) {
      const ax = this.alvo.x - this.p.x, ay = this.alvo.y - this.p.y, d = Math.hypot(ax, ay);
      if (d < 2) this.alvo = null; else { dx = ax / d; dy = ay / d; }
    }
    const len = Math.hypot(dx, dy);
    const p = this.p;
    p.moving = len > 0.05;
    if (p.moving) {
      const v = (this.run || k.has('Shift') || Math.hypot(this.joy.x, this.joy.y) > 0.92 ? RUN : SPEED) * (p.nadando ? 0.55 : 1) * Math.min(1, len) / Math.max(len, 1e-6);
      const nx = p.x + dx * v * dt, ny = p.y + dy * v * dt;
      let moved = false;
      if (this.livre(nx, p.y)) { p.x = nx; moved = true; }
      if (this.livre(p.x, ny)) { p.y = ny; moved = true; }
      if (!moved && this.alvo) this.alvo = null; // bateu: desiste do destino
    }
    p.nadando = this.tile(p.x, p.y) === T.SHALLOW;
    if (p.nadando && !this.banhou) { this.banhou = true; this.evento('banho'); this.ui.toast('🌊 Que água boa! Banho de mar tomado.'); }
    // conchas
    for (const c of this.conchas) {
      if (this.conchasPegas.has(c.id) || Math.abs(c.x - p.x) > 7 || Math.abs(c.y - p.y) > 7) continue;
      this.conchasPegas.add(c.id); ls.set('gp_conchas', [...this.conchasPegas]); this.som('concha');
      this.fx.push({ x: c.x, y: c.y, t0: t });
      this.evento('concha');
      const n = this.conchasPegas.size;
      this.ui.toast(n >= N_CONCHAS ? `🐚 TODAS as ${N_CONCHAS} conchas! Você é lenda da orla.` : `🐚 Concha ${n}/${N_CONCHAS}!`);
    }
    // lugares e bairros
    const tx = p.x / TS, ty = p.y / TS;
    for (const l of LUGARES) {
      if (tx < l.x - 1.5 || tx > l.x + l.w + 1.5 || ty < l.y - 1.5 || ty > l.y + l.h + 1.5) continue;
      if (!this.visto.has(l.id)) { this.visto.add(l.id); this.evento('visita:' + l.id); this.ui.lugar(l); }
    }
    const b = this.bairroAqui();
    if (b && !this.bairrosHoje.has(b.id)) { this.bairrosHoje.add(b.id); this.dia.bairros = [...this.bairrosHoje]; this.evento('bairro'); this.ui.toast(`📍 Você chegou em ${b.nome}`); }
    const cr = this.live.crab;
    if (cr && Math.hypot(cr.x - p.x, cr.y - p.y) < 12 && !this.achouMonazito) { this.achouMonazito = true; this.evento('monazito'); }
    this.ui.prompt(this.perto());
  }

  bairroAqui() {
    const tx = this.p.x / TS, ty = this.p.y / TS;
    return BAIRROS.find(b => b.id !== 'outros' && b.bx0 != null && tx >= b.bx0 - 1 && tx <= b.bx1 + 1 && ty >= b.by0 - 1 && ty <= b.by1 + 1) || null;
  }
  ondeEstou() {
    const tx = this.p.x / TS, ty = this.p.y / TS;
    const l = LUGARES.find(l => tx >= l.x - 2 && tx <= l.x + l.w + 2 && ty >= l.y - 2 && ty <= l.y + l.h + 2);
    if (l) return { nome: l.nome, id: l.id };
    const b = this.bairroAqui();
    const areia = [T.SAND, T.BLACK, T.SHALLOW].includes(this.tile(this.p.x, this.p.y));
    const perto = b || BAIRROS.filter(x => x.lado === 'leste').find(x => ty >= x.y0 - 4 && ty <= x.y1 + 4);
    if (areia) return { nome: `Praia ${perto ? 'de ' + perto.nome : 'de Guarapari'}`, id: 'praia' };
    return { nome: perto ? perto.nome : 'Guarapari Pixel', id: perto?.id || '' };
  }

  // o que dá pra fazer aqui: conversar com alguém ou olhar um lugar
  perto() {
    if (!this.on) return null;
    let best = null, bd = NEAR;
    for (const [m, st] of this.gente.cur) {
      if (st.hidden || st.car || st.act === 'preso' || m === this.morador) continue;
      const d = Math.hypot(st.x - this.p.x, st.y - this.p.y);
      if (d < bd) { bd = d; best = m; }
    }
    if (best) return { tipo: 'npc', m: best };
    const cr = this.live.crab;
    if (cr && Math.hypot(cr.x - this.p.x, cr.y - this.p.y) < 14) return { tipo: 'monazito' };
    return null;
  }

  conversar(m) {
    const st = this.gente.cur.get(m), prof = profTxt(m), b = BAIRRO[m.b];
    const novo = !this.album.has(m.u);
    if (novo) { this.album.add(m.u); ls.set('gp_album', [...this.album]); this.som('oi'); }
    const tags = [PROF[m.p]?.setor, m.fundador ? 'fundador' : ''].filter(Boolean).join('|');
    if (novo) this.evento('falar:' + tags);
    const slot = Math.floor((this.gente.s || 0) / 6);
    const linhas = [`Oi! Eu sou ${m.n}, ${prof.toLowerCase()}${b && m.b !== 'outros' ? ' de ' + b.nome : ''}.`];
    if (m.fundador) linhas.push(`Sabia que eu sou o fundador nº ${m.fundador}? Meu nome tá cravado na placa lá na entrada da cidade!`);
    if (st && !st.hidden) linhas.push(`${st.emoji} ${this.gente.frase(m, st, slot)}`);
    linhas.push(DICAS[hashStr(m.u + slot) % DICAS.length]);
    return { m, linhas, novo, total: this.album.size };
  }

  tap(wx, wy) { if (this.on) this.alvo = { x: wx, y: wy }; }

  // ---------- desenho ----------
  draw(ctx, t, P, view) {
    // conchas (só as que faltam), com brilho
    for (const c of this.conchas) {
      if (this.conchasPegas.has(c.id)) continue;
      if (c.x < view.x - 10 || c.x > view.x + view.w + 10 || c.y < view.y - 10 || c.y > view.y + view.h + 10) continue;
      P(c.x - 1, c.y, 3, 2, c.c); P(c.x, c.y - 1, 1, 1, c.c); P(c.x - 1, c.y + 2, 3, 1, 'rgba(0,0,0,.15)');
      if (Math.sin(t * 4 + c.id) > 0.75) { P(c.x + 2, c.y - 3, 1, 1, '#FFFFFF'); P(c.x + 1, c.y - 4, 3, 1, 'rgba(255,255,255,.6)'); }
    }
    this.fx = this.fx.filter(f => t - f.t0 < 0.8);
    for (const f of this.fx) { const k = (t - f.t0) / 0.8; for (let j = 0; j < 8; j++) { const a = j * 0.785, r = 2 + k * 10; P(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r - k * 6, 1, 1, j % 2 ? '#FFD166' : '#FFFFFF'); } }
    if (!this.on) return;
    const p = this.p, x = Math.round(p.x - 2), y = Math.round(p.y - 7);
    if (this.alvo) { const b = Math.sin(t * 8) > 0; P(this.alvo.x - 2, this.alvo.y, 5, 1, b ? '#FFD166' : '#FFFFFF'); P(this.alvo.x, this.alvo.y - 2, 1, 5, b ? '#FFD166' : '#FFFFFF'); }
    // anel de "você"
    P(x - 1, y + 8, 7, 1, 'rgba(255,209,102,.8)');
    if (p.nadando) {
      mini((xx, yy, w, h, c) => { if (yy < y + 4) P(xx, yy, w, h, c); }, x, y + 3, p.look, t, false);
      P(x - 2, y + 7, 9, 1, 'rgba(255,255,255,.8)'); if (Math.sin(t * 6) > 0) P(x - 3, y + 6, 2, 1, 'rgba(255,255,255,.6)');
    } else mini(P, x, y, p.look, t, p.moving);
  }
  labels(ctx, toScreen) {
    if (!this.on) return;
    const [sx, sy] = toScreen(this.p.x, this.p.y - 12);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = '600 13px "Pixelify Sans", sans-serif';
    const txt = '▼ ' + this.p.nome;
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(11,23,48,.95)'; ctx.strokeText(txt, sx, sy - 6); ctx.fillStyle = '#FFD166'; ctx.fillText(txt, sx, sy - 6);
  }

  // ---------- sons curtinhos (gerados na hora, sem arquivo) ----------
  som(tipo) {
    try {
      if (this.mudo) return;
      this.audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const a = this.audio, t0 = a.currentTime;
      const notas = { concha: [988, 1319], missao: [784, 988, 1175, 1568], oi: [660] }[tipo] || [660];
      notas.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + i * 0.09); g.gain.exponentialRampToValueAtTime(0.06, t0 + i * 0.09 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 0.12);
        o.connect(g).connect(a.destination); o.start(t0 + i * 0.09); o.stop(t0 + i * 0.09 + 0.14);
      });
    } catch {}
  }
}

export { MISSOES, N_CONCHAS };
