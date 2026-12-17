// Praça: trio que tomba, bexiga, frases prontas, chapéu da festa e isolamento da cidade.
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';
import { limparTexto } from './filtro.mjs';
import { festaEm, rota, livre, pouso, noDeck, DECK } from './praca-regras.mjs';
const espera = ms => new Promise(r => setTimeout(r, ms)), origin = 'http://127.0.0.1:5178', base = 'http://127.0.0.1:15260';

test('regras: calendário, caminhos e pouso', async () => {
  assert.equal(await readFile(new URL('./praca-regras.mjs', import.meta.url), 'utf8'), await readFile(new URL('../site/js/praca-regras.js', import.meta.url), 'utf8'));
  const em = s => festaEm(Date.parse(s + '-03:00'), '2026-12-18');
  assert.equal(em('2026-12-18T19:59:59').ativa, false); assert.equal(em('2026-12-18T20:00:00').ativa, true); assert.equal(em('2026-12-18T21:59:59').id, '2026-12-18');
  assert.equal(em('2026-12-18T22:00:00').id, '2026-12-25'); assert.equal(em('2026-12-01T10:00:00').id, '2026-12-18');
  for (let i = 0; i < 300; i++) {
    const de = { x: 5 + (i * 37) % 166, y: 60 + (i * 53) % 110 }, para = { x: 5 + (i * 71) % 166, y: 60 + (i * 29) % 110 }; if (!livre(de.x, de.y)) continue;
    let p = de; const r = rota(de, para); assert.ok(r.length, JSON.stringify([de, para]));
    for (const a of r) { const n = Math.ceil(Math.hypot(a.x - p.x, a.y - p.y)); for (let k = 0; k <= n; k++) if (n && !(p === de && k < 4)) assert.ok(livre(p.x + (a.x - p.x) * k / n, p.y + (a.y - p.y) * k / n), JSON.stringify([de, para, p, a])); p = a; }
  }
  for (let i = 0; i < 50; i++) for (const l of [-1, 1]) { const p = pouso('p' + i, l); assert.ok(livre(p.x, p.y, false) && !noDeck(p)); }
});
test('filtro do chat livre', () => {
  const t = s => limparTexto(s).texto;
  for (const s of ['p o r r a', 'm3rd4', 'caaaralho', 'viadão']) assert.match(t(s), /^\*+$/);
  for (const s of ['bora pra praia', 'computador novo', 'disputa boa', 'custa 1500 reais', 'macaxeira boa', 'descubra o cupim', 'Zapata chegou']) assert.equal(t(s), s);
  for (const s of ['meu zap é esse', '27 9 9999-8888', 'me chama no insta', 'nove nove oito sete seis cinco quatro dois']) assert.ok(limparTexto(s).bloqueado, s);
});
test('praça ao vivo', { timeout: 90000 }, async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'gp-praca-')), socks = [];
  await writeFile(path.join(dir, 'cidade.json'), JSON.stringify({ prefeito: 'prefs', moradores: [{ u: 'ana', n: 'Ana', p: 'medico' }, { u: 'prefs', n: 'Prefs', p: 'advogado' }, ...Array.from({ length: 12 }, (_, i) => ({ u: 'morador' + i, n: 'M' + i, p: 'pescador' }))] }));
  const srv = spawn(process.execPath, ['multiplayer.mjs'], { cwd: import.meta.dirname, env: { ...process.env, TEST_MODE: '1', PRACA_FESTA: String(Date.now() - 1000), PRACA_PRESENCA: '8', PORT: '15260', DATA_DIR: dir, CIDADE_FILE: path.join(dir, 'cidade.json'), ORIGINS: origin }, stdio: 'ignore' });
  const req = async (p, b, token) => (await fetch(base + p, { method: b ? 'POST' : 'GET', headers: { Origin: origin, 'content-type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, ...(b ? { body: JSON.stringify(b) } : {}) })).json();
  async function entra(u) {
    const conta = await req(u ? '/api/login' : '/api/session', u ? { u } : {}), ws = new WebSocket(base.replace('http', 'ws') + '/api/live', { origin }); socks.push(ws);
    const j = { id: conta.id, token: conta.token, ws, msgs: [], vistos: new Map(), pos: null, manda: m => ws.send(JSON.stringify(m)), de: t => j.msgs.filter(m => m.type === t) };
    ws.on('message', d => { const m = JSON.parse(d); if (m.type === 'world') { for (const i of m.removed) j.vistos.delete(i); for (const p of m.players) j.vistos.set(p.id, p); } else if (m.type === 'praca') j.estado = m; else j.msgs.push(m); });
    await new Promise((ok, no) => { ws.on('open', () => { j.manda({ type: 'auth', token: conta.token }); setTimeout(ok, 200); }); ws.on('error', no); });
    const t = setInterval(() => { if (j.pos && ws.readyState === 1) j.manda({ type: 'move', room: 'place:praca', roomV: 1, modo: 'pe', nome: j.nome || 'Teste', look: j.look || {}, ...j.pos }); }, 150); ws.on('close', () => clearInterval(t));
    return j;
  }
  const ate = async (f, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return; await espera(60); } assert.ok(f(), 'não aconteceu a tempo: ' + f); };
  try {
    for (let i = 0; i < 60; i++) { try { await req('/health'); break; } catch { await espera(80); } }
    const a = await entra('ana'), b = await entra(), c = await entra();
    a.pos = { x: 70, y: 106 }; a.look = { festa: '2026-01-02' }; b.pos = { x: 84, y: 106 }; c.manda({ type: 'move', room: 'city', x: 70, y: 106, modo: 'pe', nome: 'Fora' });
    await ate(() => b.vistos.has(a.id) && [a, b].every(j => j.de('praca_oi').length && j.de('praca_npcs').length));
    assert.equal(b.vistos.get(a.id).nome, '@ana'); assert.equal(b.vistos.get(a.id).look.festa, undefined, 'chapéu sem presença não vale'); assert.equal(c.vistos.size, 0);
    assert.equal(a.de('praca_oi')[0].eu.u, 'ana'); assert.ok(a.de('praca_npcs')[0].npcs.every(n => n.m.u !== 'ana')); assert.deepEqual(a.de('praca_npcs')[0].npcs.filter(n => n.m.prefeito).map(n => n.m.u), ['prefs']); assert.equal((await req('/api/praca')).pessoas, 2);
    // nome impróprio de visitante não aparece pra ninguém; nome comum passa
    b.nome = 'p o r r a'; await ate(() => a.vistos.get(b.id)?.nome === 'Visitante'); b.nome = 'Caju Turbo'; await ate(() => a.vistos.get(b.id)?.nome === 'Caju Turbo');
    // passos: só os da lista, uma vez por dia
    assert.equal((await req('/api/passo', { p: 'abriu' }, b.token)).ok, true); assert.equal((await req('/api/passo', { p: 'abriu' }, b.token)).ok, true);
    for (const p of ['inventado', null, { x: 1 }]) assert.ok((await req('/api/passo', { p }, b.token)).erro); assert.ok((await req('/api/passo', { p: 'abriu' })).erro);
    const db = new DatabaseSync(path.join(dir, 'city.sqlite'), { readOnly: true }); assert.equal(db.prepare("SELECT COUNT(*) n FROM praca_passos WHERE passo='abriu'").get().n, 1); assert.equal(db.prepare("SELECT COUNT(*) n FROM praca_passos WHERE passo='praca'").get().n, 2); db.close();
    // frases: só número válido, nunca texto
    b.manda({ type: 'praca_frase', i: 'oi', texto: 'texto livre' }); b.manda({ type: 'praca_frase', i: 999 }); b.manda({ type: 'praca_frase', i: 3 });
    await ate(() => a.de('praca_fala').some(m => m.de === b.id)); assert.deepEqual(a.de('praca_fala').filter(m => m.de === b.id).map(m => m.i), [3]); assert.equal(c.de('praca_fala').length, 0);
    // bexiga: acerta quem está perto; alcance e ritmo são do servidor
    b.manda({ type: 'praca_bexiga', x: 70, y: 106 }); b.manda({ type: 'praca_bexiga', x: 70, y: 106 });
    await ate(() => b.de('praca_splash').some(m => m.de === b.id)); assert.ok(b.de('praca_splash').find(m => m.de === b.id).alvos.includes(a.id)); await espera(700); assert.equal(b.de('praca_bexiga').filter(m => m.de === b.id).length, 1);
    await ate(() => b.de('praca_placar').some(m => m.top.some(r => r.id === b.id && r.n >= 1)));
    await espera(300); b.manda({ type: 'praca_bexiga', x: 9999, y: 106 }); await ate(() => b.de('praca_bexiga').filter(m => m.de === b.id).length === 2); assert.ok(b.de('praca_bexiga').filter(m => m.de === b.id)[1].x1 <= 84 + 80.01);
    c.manda({ type: 'praca_bexiga', x: 70, y: 106 }); await espera(300); assert.ok(!a.de('praca_bexiga').some(m => m.de === c.id), 'de fora não joga');
    // chapéu depois do tempo mínimo
    await ate(() => a.de('praca_item').length, 16000); await espera(400); await ate(() => b.vistos.get(a.id)?.look.festa === '2026-01-02');
    // uma pessoa só na ponta consegue tombar com a ajuda dos moradores
    b.pos = null; b.manda({ type: 'leave' }); a.pos = { x: DECK.x1 - 2, y: 72 }; const t = Date.now();
    await ate(() => a.de('praca_tombou').length, 45000); assert.ok(a.de('praca_tombou')[0].foi.includes(a.id)); assert.equal(a.de('praca_tombou')[0].lado, 1); console.log('tombou sozinho em', Math.round((Date.now() - t) / 1000), 's');
    assert.equal((await req('/api/praca')).tombos, 1);
  } finally { socks.forEach(w => w.close()); srv.kill(); }
});
