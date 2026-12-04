// Entrar com o @: primeira vez, outro aparelho, PIN, @ que não mora, nome no ranking.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('login com @ e PIN', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'gp-login-'));
  const cidade = path.join(dir, 'cidade.json');
  writeFileSync(cidade, JSON.stringify({ moradores: [{ u: 'ana.teste', n: 'Ana', p: 'medico', pt: 'Médica', b: 'centro' }, { u: 'bruno_x', n: 'Bruno', p: 'policial', b: 'setiba' }] }));
  const port = 5600 + Math.floor(Math.random() * 300);
  const srv = spawn(process.execPath, ['multiplayer.mjs'], { env: { ...process.env, PORT: String(port), DATA_DIR: dir, CIDADE_FILE: cidade }, stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { try { await fetch(base + '/api/saude'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const req = async (p, body, token, method = 'POST') => { const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, b: await r.json() }; };
  try {
    // @ que não mora
    let r = await req('/api/login', { u: '@ninguem' });
    assert.equal(r.status, 404); assert.equal(r.b.naoMora, true);
    // primeira vez: entra direto, com o @ em maiúsculas e com @ na frente
    r = await req('/api/login', { u: '@Ana.Teste' });
    assert.equal(r.status, 200); assert.equal(r.b.u, 'ana.teste'); assert.equal(r.b.morador.n, 'Ana');
    const t1 = r.b.token, conta = r.b.id;
    const code = r.b.recovery;
    assert.ok(typeof code === 'string' && code.length >= 32);
    const recovery = await req('/api/session', { recovery: code });
    assert.equal(recovery.status, 200);
    assert.equal(recovery.b.id, conta);
    // salva progresso
    const st = await req('/api/state', null, t1, 'GET'); assert.equal(st.b.u, 'ana.teste');
    const put = await req('/api/state', { version: st.b.version, state: { gp_xp: '120' } }, t1, 'PUT'); assert.equal(put.status, 200);
    // outro aparelho, sem PIN: mesma conta, mesmo progresso
    r = await req('/api/login', { u: 'ana.teste' });
    assert.equal(r.status, 200); assert.equal(r.b.id, conta); assert.equal(r.b.state.gp_xp, '120'); assert.equal(r.b.recovery, undefined);
    // protege com PIN
    assert.equal((await req('/api/pin', { pin: '12a4' }, t1)).status, 400);
    assert.equal((await req('/api/pin', { pin: '2468' }, t1)).status, 200);
    r = await req('/api/login', { u: 'ana.teste' }); assert.equal(r.status, 401); assert.equal(r.b.precisaPin, true);
    r = await req('/api/login', { u: 'ana.teste', pin: '0000' }); assert.equal(r.status, 401);
    r = await req('/api/login', { u: 'ana.teste', pin: '2468' }); assert.equal(r.status, 200); assert.equal(r.b.id, conta);
    // conta de visitante que entra com outro @ ganha esse @ e mantém o progresso dela
    const v = await req('/api/session', {}); const tv = v.b.token;
    const sv = await req('/api/state', null, tv, 'GET');
    await req('/api/state', { version: sv.b.version, state: { gp_xp: '50' } }, tv, 'PUT');
    r = await req('/api/login', { u: 'bruno_x' }, tv);
    assert.equal(r.status, 200); assert.equal(r.b.id, v.b.id); assert.equal(r.b.state.gp_xp, '50');
    // ranking mostra o @
    await req('/api/placar', { nome: 'Qualquer', xp: 40 }, r.b.token);
    const rk = await req('/api/ranking?cat=xp', null, null, 'GET');
    assert.ok(rk.b.top.some(j => j.nome === '@bruno_x'));
  } finally { srv.kill(); }
});
