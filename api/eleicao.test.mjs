import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { initEleicao, resumoEleicao, candidatar, votar } from './eleicao.mjs';
const at = s => Date.parse(s);
function db() { const d=new DatabaseSync(':memory:');d.exec('CREATE TABLE accounts(id TEXT PRIMARY KEY); CREATE TABLE handles(u TEXT PRIMARY KEY, account TEXT UNIQUE)');for(let i=1;i<=15;i++)d.prepare('INSERT INTO accounts VALUES(?)').run('p'+i);initEleicao(d);return d; }
test('candidatura e voto únicos, prazo e resultado no servidor',()=>{
 const d=db(),inscricao=at('2026-12-06T12:00:00Z'),urna=at('2026-12-12T12:00:00Z');
 assert.equal(candidatar(d,'p1',{nome:'Ana',promessa:'Mais festa na praça'},inscricao).status,201);
 assert.equal(candidatar(d,'p1',{nome:'Ana',promessa:'Outra'},inscricao).status,409);
 assert.equal(candidatar(d,'p2',{nome:'Bia',promessa:'Ônibus grátis'},inscricao).status,201);
 assert.equal(candidatar(d,'p3',{nome:'C',promessa:'X'},inscricao).status,400);
 assert.equal(candidatar(d,'p3',{nome:'Caio',promessa:'Votem no Lula'},inscricao).status,400);
 assert.equal(candidatar(d,'p3',{nome:'Caio',promessa:'Ok'},at('2026-12-11T12:00:00Z')).status,403);
 assert.equal(votar(d,'p3','p1',inscricao).status,403);
 assert.equal(votar(d,'p3','inexistente',urna).status,400);
 assert.equal(votar(d,'p3','p1',urna).status,201);
 assert.equal(votar(d,'p3','p2',urna).status,409);
 assert.equal(resumoEleicao(d,'p3',urna).voce.votou,true);
 assert.equal(resumoEleicao(d,null,urna).vencedor,null);
 assert.equal(resumoEleicao(d,null,at('2026-12-13T12:00:00Z')).vencedor.nome,'Ana');
 assert.equal(votar(d,'p4','p1',at('2026-12-13T12:00:00Z')).status,403);
});
test('mais de 12 inscrições suspendem urna até a lista dos finalistas',()=>{
 const d=db(),t=at('2026-12-06T12:00:00Z');for(let i=1;i<=13;i++)assert.equal(candidatar(d,'p'+i,{nome:'Pessoa '+i,promessa:'Uma praça melhor'},t+i).status,201);
 assert.equal(resumoEleicao(d,null,at('2026-12-12T12:00:00Z')).apuracaoPendente,true);
 assert.equal(votar(d,'p14','p1',at('2026-12-12T12:00:00Z')).status,503);
});
