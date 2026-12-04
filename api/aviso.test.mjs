// Aviso oficial no chat: só com a chave, só de dentro da máquina (sem proxy), chega pra todos e não pode ser apagado por denúncia.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';

test('aviso oficial no chat', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gp-aviso-')), CHAVE = 'chave-de-teste-1234567890abcdef';
  writeFileSync(path.join(dir, 'admin-chat.token'), CHAVE + '\n');
  const cidade = path.join(dir, 'cidade.json'); writeFileSync(cidade, JSON.stringify({ moradores: [] }));
  // A faixa fica fora das portas bloqueadas pelo fetch, como 6000 e 6566.
  const port = 6300 + Math.floor(Math.random() * 250), base = `http://127.0.0.1:${port}`;
  const srv = spawn(process.execPath, ['multiplayer.mjs'], { env: { ...process.env, PORT: String(port), DATA_DIR: dir, CIDADE_FILE: cidade, ORIGINS: 'http://teste.local' }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(base + '/api/saude'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const aviso = (h, texto = '🦇 Teste de aviso') => fetch(base + '/api/admin/aviso', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify({ texto }) });
  const espera = ms => new Promise(r => setTimeout(r, ms));
  try {
    const s = await (await fetch(base + '/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).json();
    const ws = await new Promise(ok => { const w = new WebSocket(`ws://127.0.0.1:${port}/api/live`, { headers: { origin: 'http://teste.local' } }); w.msgs = []; w.on('message', d => w.msgs.push(JSON.parse(d))); w.on('open', () => { w.send(JSON.stringify({ type: 'auth', token: s.token })); setTimeout(() => ok(w), 300); }); });
    assert.equal((await aviso({})).status, 403, 'sem chave');
    assert.equal((await aviso({ 'x-admin-token': 'errada' })).status, 403, 'chave errada');
    assert.equal((await aviso({ 'x-admin-token': CHAVE, 'x-forwarded-for': '1.2.3.4' })).status, 404, 'vindo pelo proxy');
    assert.equal((await aviso({ 'x-admin-token': CHAVE }, '   ')).status, 400, 'vazio');
    const r = await aviso({ 'x-admin-token': CHAVE }); assert.equal(r.status, 200); const m = await r.json();
    assert.equal(m.nome, '📢 Guarapari Pixel'); assert.equal(m.admin, true); assert.equal(m.de, 'admin');
    await espera(200); assert.ok(ws.msgs.some(x => x.type === 'chat' && x.id === m.id && x.admin), 'chegou pelo ao vivo');
    ws.send(JSON.stringify({ type: 'denunciar', de: 'admin' })); await espera(200);
    const h = await (await fetch(base + '/api/chat', { headers: { authorization: 'Bearer ' + s.token } })).json();
    assert.ok(h.messages.some(x => x.id === m.id && x.admin), 'continua no histórico');
    ws.close();
  } finally { srv.kill(); }
});
