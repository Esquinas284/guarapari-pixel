import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { initConquistas,observarTesouro,resumoTesouro,candidatos,achouTesouro } from './conquistas.mjs';
test('migração preserva saves e não inventa data histórica; registros são idempotentes',()=>{
 const db=new DatabaseSync(':memory:');db.exec("CREATE TABLE accounts(id TEXT PRIMARY KEY,state TEXT,saved INTEGER);CREATE TABLE handles(u TEXT,account TEXT);");
 const add=db.prepare('INSERT INTO accounts VALUES(?,?,?)');add.run('a','{"gp_tesouro":"true"}',100);add.run('b','{"gp_tesouro":"false"}',200);db.prepare('INSERT INTO handles VALUES(?,?)').run('teste','a');
 initConquistas(db);initConquistas(db);assert.equal(resumoTesouro(db,'a').total,1);assert.equal(resumoTesouro(db,'a').voce.observado,null);assert.equal(resumoTesouro(db,'a').ordemHistoricaVerificada,false);assert.equal(observarTesouro(db,'b',{gp_tesouro:'false'},400),false);assert.equal(observarTesouro(db,'b',{gp_tesouro:'true'},400),true);assert.equal(observarTesouro(db,'b',{gp_tesouro:'true'},900),false);assert.equal(resumoTesouro(db,'b').voce.observado,400);assert.equal(candidatos(db).length,2);assert.equal(achouTesouro('bad'),false);assert.equal(achouTesouro({gp_tesouro:'"true"'}),false);assert.equal(candidatos(db).find(r=>r.arroba==='@teste').primeiroRegistro,null);db.close();
});
