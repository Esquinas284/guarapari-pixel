// Praça: trio que tomba, guerra de bexiga, frases prontas, moradores figurantes e presença na festa.
// O servidor decide tudo que vale ponto ou item. Só trabalha quando há alguém de verdade na sala.
import { SALA, DECK, noDeck, livre, rota, LIMITE, torque, SEGURA, CAIDO, pouso, BEXIGA, mira, FRASES, FESTA, festaEm } from './praca-regras.mjs';

const dia = t => new Date(t - 3 * 36e5).toISOString().slice(0, 10);
const escolhe = a => a[Math.floor(Math.random() * a.length)], entre = (a, b) => a + Math.random() * (b - a);

export function criarPraca({ db, peers, send, now, limit, carregaMoradores, handleOf, festa = festaEm, presenca: minimo = FESTA.presenca }) {
  db.exec(`CREATE TABLE IF NOT EXISTS praca_total(k TEXT PRIMARY KEY, v INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS praca_visitas(account TEXT NOT NULL, dia TEXT NOT NULL, segundos REAL NOT NULL DEFAULT 0, acertos INTEGER NOT NULL DEFAULT 0, tombos INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(dia,account));
  CREATE TABLE IF NOT EXISTS praca_pico(dia TEXT PRIMARY KEY, pico INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS praca_passos(dia TEXT NOT NULL, account TEXT NOT NULL, passo TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(dia,account,passo));
  CREATE TABLE IF NOT EXISTS festa_presenca(account TEXT NOT NULL, festa TEXT NOT NULL, segundos REAL NOT NULL DEFAULT 0, ganhou INTEGER, PRIMARY KEY(account,festa));`);
  const q = {}; const st = sql => q[sql] ||= db.prepare(sql);
  const total = () => st("SELECT v FROM praca_total WHERE k='tombos'").get()?.v || 0;
  const itens = id => st('SELECT festa FROM festa_presenca WHERE account=? AND ganhou IS NOT NULL ORDER BY festa').all(id).map(r => r.festa);
  const cacheItens = new Map();
  const temItem = (id, f) => { if (!cacheItens.has(id)) { if (cacheItens.size > 2000) cacheItens.clear(); cacheItens.set(id, new Set(itens(id))); } return cacheItens.get(id).has(f); };

  let npcs = [], npcVez = '', ultimo = 0, placarSujo = true, gravar = 0, carregando = false;
  const trio = { fase: 'ok', ang: 0, forca: 0, seguro: 0, ate: 0 }, dentro = new Set(), tempo = new Map();
  const naSala = () => [...peers.entries()].filter(([, p]) => p.state?.room === SALA);
  const paraTodos = m => { for (const [, p] of naSala()) send(p.ws, m); };
  const aberto = () => trio.fase === 'ok';

  // ---- moradores de verdade da cidade fazem figuração (aparecem marcados como morador, nunca contam como jogador)
  async function escalar(t, fest) {
    const vez = Math.floor(t / 18e5) + (fest ? 'f' : ''); if (carregando || (npcs.length && vez === npcVez)) return;
    carregando = true;
    try {
      const todos = await carregaMoradores(), lista = [...todos.values()].filter(m => m.s !== 'ilha_rasa' && m.s !== 'saiu'), online = new Set([...peers.keys()].map(id => handleOf(id)?.u).filter(Boolean));
      const livres = lista.filter(m => !online.has(String(m.u).toLowerCase())), sorte = [];
      // na festa o prefeito eleito da cidade vem sempre; se ele estiver jogando de verdade, o figurante não aparece
      const pref = fest ? livres.findIndex(m => String(m.u).toLowerCase() === String(todos.prefeito || '').toLowerCase()) : -1; if (pref >= 0) sorte.push({ ...livres.splice(pref, 1)[0], prefeito: true });
      while (sorte.length < 10 && livres.length) sorte.push(livres.splice(Math.floor(Math.random() * livres.length), 1)[0]);
      npcs = sorte.map((m, i) => {
        const tr = i < 6, x = tr ? entre(60, 116) : entre(20, 156), y = tr ? entre(68, 76) : entre(104, 110);
        return { id: 'n' + i, m: { u: m.u, n: m.n, p: m.p, pt: m.pt, v: m.v, s: m.s, ...(m.prefeito ? { prefeito: true } : {}) }, tr, x, y, rota: [], espera: t + entre(500, 4000), gesto: null, ate: 0, molhado: 0, troco: 0, alvo: null };
      });
      npcVez = vez; paraTodos(elenco());
    } catch (e) { console.warn('praça: sem figurantes', e.message); } finally { carregando = false; }
  }
  const elenco = () => ({ type: 'praca_npcs', npcs: npcs.map(n => ({ id: n.id, m: n.m })) });
  function pensar(n, t, reais, fest) {
    n.gesto = null;
    if (n.tr && aberto()) {
      const emCima = reais.filter(noDeck), media = emCima.length ? emCima.reduce((s, p) => s + p.x - DECK.cx, 0) / emCima.length : 0;
      const lado = Math.abs(media) > 8 && Math.random() < .88 ? Math.sign(media) * (Math.random() < .12 ? -1 : 1) : 0;
      const x = lado ? DECK.cx + lado * entre(22, 35) : DECK.cx + entre(-26, 26);
      n.rota = rota(n, { x, y: entre(67, 77) }, true); n.espera = t + entre(2200, 5200);
    } else {
      const x = entre(10, 166), y = entre(104, 170); n.rota = livre(x, y) ? rota(n, { x, y }, aberto()) : [];
      n.espera = t + entre(3500, 9000);
    }
    if (Math.random() < (fest ? .6 : .25)) { n.gesto = escolhe(fest ? ['dance', 'dance', 'cheer', 'clap'] : ['wave', 'laugh', 'dance']); n.ate = 0; }
    if (Math.random() < .04) paraTodos({ type: 'praca_fala', de: n.id, i: escolhe(n.tr ? [1, 5, 11, 15] : [0, 12, 13, 14, 15, 17]) });
  }
  function mover(n, dt, t) {
    const a = n.rota[0]; n.mov = !!a; if (!a) return;
    const d = Math.hypot(a.x - n.x, a.y - n.y), p = 26 * dt;
    if (d <= p) { n.x = a.x; n.y = a.y; n.rota.shift(); if (!n.rota.length) n.ate = t + 6000; } else { n.x += (a.x - n.x) / d * p; n.y += (a.y - n.y) / d * p; }
  }

  // ---- bexiga: sai de onde o servidor sabe que a pessoa está; o acerto é conferido quando ela cai
  function lancar(de, x, y, t) {
    const b = mira(de, x, y);
    paraTodos({ type: 'praca_bexiga', de: de.id, x0: de.x, y0: de.y, x1: b.x, y1: b.y });
    setTimeout(() => {
      const ps = naSala(); if (!ps.length) return;
      const alvos = [];
      for (const [id, p] of ps) if (id !== de.id && Math.hypot(p.state.x - b.x, p.state.y - b.y) < BEXIGA.raio) alvos.push(id);
      for (const n of npcs) if (n.id !== de.id && Math.hypot(n.x - b.x, n.y - b.y) < BEXIGA.raio) { alvos.push(n.id); if (!n.troco && peers.has(de.id)) { n.troco = now() + entre(900, 2400); n.alvo = de.id; } }
      paraTodos({ type: 'praca_splash', de: de.id, x: b.x, y: b.y, alvos });
      if (alvos.length && peers.has(de.id)) {
        st('INSERT INTO praca_visitas(account,dia,acertos) VALUES(?,?,?) ON CONFLICT(dia,account) DO UPDATE SET acertos=acertos+excluded.acertos').run(de.id, dia(now()), alvos.length); placarSujo = true;
      }
    }, BEXIGA.voo).unref();
  }
  function placar(t) {
    const nome = id => { const u = handleOf(id)?.u; return u ? '@' + u : peers.get(id)?.state?.nome || 'Visitante'; };
    return { type: 'praca_placar', top: st('SELECT account,acertos FROM praca_visitas WHERE dia=? AND acertos>0 ORDER BY acertos DESC LIMIT 5').all(dia(t)).map(r => ({ id: r.account, nome: nome(r.account), n: r.acertos })) };
  }

  function entrou(id, p, t) {
    const u = handleOf(id)?.u;
    const manda = m => send(p.ws, { type: 'praca_oi', festa: festa(t), tombos: total(), itens: itens(id), eu: m ? { u: m.u, n: m.n, p: m.p, pt: m.pt, v: m.v, s: m.s, bt: m.bt, o: m.o } : null });
    if (u) carregaMoradores().then(l => manda(l.get(u))).catch(() => manda(null)); else manda(null);
    if (npcs.length) send(p.ws, elenco()); send(p.ws, placar(t));
  }
  function tombar(reais, t) {
    const lado = Math.sign(trio.ang) || 1, foi = reais.filter(noDeck).map(p => p.id);
    trio.fase = 'caido'; trio.ate = t + CAIDO; trio.lado = lado;
    st("INSERT INTO praca_total(k,v) VALUES('tombos',1) ON CONFLICT(k) DO UPDATE SET v=v+1").run();
    for (const id of foi) st('INSERT INTO praca_visitas(account,dia,tombos) VALUES(?,?,1) ON CONFLICT(dia,account) DO UPDATE SET tombos=tombos+1').run(id, dia(t));
    for (const n of npcs) if (noDeck(n) || n.y < 101 && n.x > 83 && n.x < 93) { Object.assign(n, pouso(n.id, lado)); n.rota = []; n.gesto = escolhe(['laugh', 'cheer']); n.ate = t + 4000; n.espera = t + entre(3000, 7000); }
    paraTodos({ type: 'praca_tombou', lado, foi, total: total() });
  }
  function presenca(ids, dt, t) {
    const f = festa(t);
    for (const id of ids) { const v = tempo.get(id) || { s: 0, f: 0, id: null }; v.s += dt; if (f.ativa) { if (v.id !== f.id) { v.f = 0; v.id = f.id; } v.f += dt; } tempo.set(id, v); }
    if (t < gravar) return; gravar = t + 5000;
    for (const [id, v] of tempo) {
      if (v.s) st('INSERT INTO praca_visitas(account,dia,segundos) VALUES(?,?,?) ON CONFLICT(dia,account) DO UPDATE SET segundos=segundos+excluded.segundos').run(id, dia(t), v.s);
      if (v.f) {
        st('INSERT INTO festa_presenca(account,festa,segundos) VALUES(?,?,?) ON CONFLICT(account,festa) DO UPDATE SET segundos=segundos+excluded.segundos').run(id, v.id, v.f);
        const r = st('SELECT segundos,ganhou FROM festa_presenca WHERE account=? AND festa=?').get(id, v.id);
        if (!r.ganhou && r.segundos >= minimo) { st('UPDATE festa_presenca SET ganhou=? WHERE account=? AND festa=?').run(t, id, v.id); cacheItens.delete(id); if (peers.has(id)) send(peers.get(id).ws, { type: 'praca_item', festa: v.id }); }
        else if (!r.ganhou && peers.has(id)) send(peers.get(id).ws, { type: 'praca_falta', s: Math.ceil(minimo - r.segundos) });
      }
      tempo.delete(id);
    }
    st('INSERT INTO praca_pico(dia,pico) VALUES(?,?) ON CONFLICT(dia) DO UPDATE SET pico=MAX(pico,excluded.pico)').run(dia(t), ids.length);
  }

  function tick() {
    const t = now(), sala = naSala(), ids = new Set(sala.map(([id]) => id));
    for (const id of dentro) if (!ids.has(id)) dentro.delete(id);
    if (!sala.length) { ultimo = 0; return; }
    const dt = ultimo ? Math.min(.3, (t - ultimo) / 1000) : .1; ultimo = t;
    for (const [id, p] of sala) if (!dentro.has(id)) { dentro.add(id); anotar(id, 'praca'); entrou(id, p, t); }
    const reais = sala.map(([, p]) => p.state), fest = festa(t).ativa;
    void escalar(t, fest);
    for (const n of npcs) {
      if (n.troco && t > n.troco) { const a = peers.get(n.alvo)?.state; n.troco = 0; if (a?.room === SALA && noDeck(a) === noDeck(n)) lancar(n, a.x + entre(-7, 7), a.y + entre(-5, 5), t); }
      if (!n.rota.length && t > n.espera) pensar(n, t, reais, fest);
      mover(n, dt, t);
    }
    if (trio.fase === 'caido') { trio.ang += (trio.lado * 1.8 - trio.ang) * Math.min(1, dt * 9); if (t > trio.ate) { trio.fase = 'ok'; trio.seguro = 0; } }
    else {
      const alvo = torque([...reais, ...npcs].filter(noDeck).map(p => p.x)) / LIMITE(reais.length);
      trio.ang += (Math.max(-1.15, Math.min(1.15, alvo)) - trio.ang) * Math.min(1, dt * 1.6);
      trio.seguro = Math.abs(trio.ang) >= .97 ? trio.seguro + dt : Math.max(0, trio.seguro - dt * 2);
      if (trio.seguro >= SEGURA && reais.some(noDeck)) tombar(reais, t);
    }
    presenca([...ids], dt, t);
    if (placarSujo) { placarSujo = false; paraTodos(placar(t)); }
    const r1 = v => Math.round(v * 10) / 10;
    paraTodos({ type: 'praca', ang: Math.round(trio.ang * 1000) / 1000, fase: trio.fase, seguro: r1(trio.seguro / SEGURA), n: npcs.map(n => [r1(n.x), r1(n.y), n.mov ? 1 : 0, n.mov || (n.ate && t > n.ate) ? null : n.gesto]) });
  }
  function mensagem(id, b) {
    const p = peers.get(id); if (p?.state?.room !== SALA) return;
    if (b.type === 'praca_frase') { if (Number.isInteger(b.i) && b.i >= 0 && b.i < FRASES.length && limit('frase:' + id, 1, 1500)) paraTodos({ type: 'praca_fala', de: id, i: b.i }); return; }
    if (b.type === 'praca_bexiga' && Number.isFinite(b.x) && Number.isFinite(b.y) && limit('bexiga:' + id, 1, BEXIGA.espera - 60)) lancar(p.state, b.x, b.y, now());
  }
  const timer = setInterval(() => { try { tick(); } catch (e) { console.error('praça', e); } }, 120); timer.unref();
  const PASSOS = new Set(['abriu', 'jogar', 'andou', 'trio', 'brincou', 'min1', 'min5', 'roupas', 'casa', 'pizza', 'convite', 'cidade']);
  const anotar = (id, p) => st('INSERT OR IGNORE INTO praca_passos(dia,account,passo,at) VALUES(?,?,?,?)').run(dia(now()), id, p, now());
  const passo = (id, p) => { if (!PASSOS.has(p)) return false; anotar(id, p); return true; };
  return { mensagem, passo, temItem, itens, resumo: () => ({ pessoas: naSala().length, tombos: total(), festa: festa(now()) }), parar: () => clearInterval(timer) };
}
