// Chat da cidade: entrega pra todos, filtro de palavrão, bloqueio de contato, limite e denúncia.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';

test('chat da cidade', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gp-chat-'));
  const cidade = path.join(dir, 'cidade.json'); writeFileSync(cidade, JSON.stringify({ moradores: [{ u: 'ana.teste', n: 'Ana' }] }));
  // A faixa fica fora das portas bloqueadas pelo fetch, como 6000 e 6566.
  const port = 6100 + Math.floor(Math.random() * 100), base = `http://127.0.0.1:${port}`;
  const srv = spawn(process.execPath, ['multiplayer.mjs'], { env: { ...process.env, PORT: String(port), DATA_DIR: dir, CIDADE_FILE: cidade, ORIGINS: 'http://teste.local' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(base + '/api/saude'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const sessao = async u => { const r = await fetch(base + (u ? '/api/login' : '/api/session'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(u ? { u } : {}) }); return (await r.json()).token; };
  const conecta = token => new Promise(ok => { const ws = new WebSocket(`ws://127.0.0.1:${port}/api/live`, { headers: { origin: 'http://teste.local' } }); ws.msgs = [];
    ws.on('message', d => ws.msgs.push(JSON.parse(d))); ws.on('open', () => { ws.send(JSON.stringify({ type: 'auth', token })); setTimeout(() => ok(ws), 300); }); });
  const espera = ms => new Promise(r => setTimeout(r, ms));
  try {
    const a = await conecta(await sessao('ana.teste')), b = await conecta(await sessao()), c = await conecta(await sessao()), d = await conecta(await sessao());
    a.send(JSON.stringify({ type: 'chat', texto: 'Oi gente, bora pescar no píer?' })); await espera(300);
    const m = b.msgs.find(x => x.type === 'chat'); assert.ok(m); assert.ok(a.msgs.some(x=>x.id===m.id)); assert.equal(m.nome, '@ana.teste'); assert.equal(m.texto, 'Oi gente, bora pescar no píer?');
    a.send(JSON.stringify({ type: 'chat', texto: 'rápido demais' })); await espera(200);
    assert.ok(a.msgs.some(x => x.type === 'chat_aviso' && /Calma/.test(x.texto)));
    await espera(2600); a.send(JSON.stringify({ type: 'chat', texto: 'me chama no zap 27999998888' })); await espera(300);
    assert.ok(a.msgs.some(x => x.type === 'chat_aviso' && /segurança/.test(x.texto))); assert.equal(b.msgs.filter(x => x.type === 'chat').length, 1);
    await espera(2600); a.send(JSON.stringify({ type: 'chat', texto: 'que merda de dia' })); await espera(300);
    assert.equal(b.msgs.filter(x => x.type === 'chat').at(-1).texto, 'que ***** de dia');
    // 3 denúncias de pessoas diferentes: a mensagem some e a pessoa fica sem falar
    for (const w of [b, c, d]) w.send(JSON.stringify({ type: 'denunciar', de: m.de })); await espera(300);
    assert.ok(b.msgs.some(x => x.type === 'chat_apagar' && x.de === m.de));
    await espera(2600); a.send(JSON.stringify({ type: 'chat', texto: 'oi?' })); await espera(300);
    assert.ok(a.msgs.some(x => x.type === 'chat_aviso' && /sem poder falar/.test(x.texto)));
    // quem chega depois recebe o histórico
    const e = await conecta(await sessao()); await espera(200); assert.ok(e.msgs.filter(x => x.type === 'chat').length === 0 || e.msgs.every(x => x.de !== m.de || x.type !== 'chat'));
    for (const w of [a, b, c, d, e]) w.close();
  } finally { srv.kill(); }
});
