import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {WebSocket} from 'ws';
const origin='http://127.0.0.1:5178',base='http://127.0.0.1:15192';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let child,dir;
async function start(){child=spawn(process.execPath,['multiplayer.mjs'],{cwd:import.meta.dirname,env:{...process.env,PORT:'15192',DATA_DIR:dir,ORIGINS:origin,TEST_MODE:'1'},stdio:['ignore','pipe','pipe']});let errors='';child.stderr.on('data',d=>errors+=d);for(let i=0;i<100;i++){try{if((await fetch(base+'/health')).ok)return;}catch{}await sleep(50);}throw new Error('Server failed '+errors);}
async function stop(){if(child.exitCode!==null)return;child.kill();await new Promise(r=>child.once('exit',r));}
async function req(p,token,body,method){const r=await fetch(base+p,{method:method||(body?'POST':'GET'),headers:{Origin:origin,'content-type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()};}
async function account(){const r=await req('/api/session',null,{});assert.equal(r.status,200);return r.body;}
async function socket(a){return await new Promise((resolve,reject)=>{const ws=new WebSocket(base.replace('http','ws')+'/api/live',{origin});ws.on('error',reject);ws.on('open',()=>ws.send(JSON.stringify({type:'auth',token:a.token})));ws.on('message',d=>{if(JSON.parse(d).type==='ready')resolve(ws);});});}
test('identity, atomic save, ranking, recovery, transfer, restart and isolated multiplayer load',async(t)=>{
  dir=await mkdtemp(path.join(tmpdir(),'gp-online-'));await start();
  try{
    const a=await account(),b=await account();
    assert.notEqual(a.id,b.id);assert.ok(a.recovery.length>=40);
    assert.equal((await req('/api/state')).status,401);
    assert.equal((await req('/api/session',null,{recovery:'wrong'})).status,401);
    const state={gp_xp:'60',gp_moedas:'125',gp_inv:'{"sardinha":2}',gp_looks:'{"visitante":{"shirt":"#2EC4B6"}}',gp_missoes:'{"d":"2026-12-02"}'};
    assert.equal((await req('/api/state',a.token,{version:0,state},'PUT')).status,200);
    assert.equal((await req('/api/state',a.token,{version:0,state},'PUT')).status,409);
    assert.equal((await req('/api/state',b.token)).body.version,0);
    const recovered=await req('/api/session',null,{recovery:a.recovery});assert.equal(recovered.body.id,a.id);assert.deepEqual(recovered.body.state,state);
    assert.equal((await req('/api/placar',a.token,{nome:'Teste isolado A',xp:60,peixes:1,fresco:3,album:2})).status,200);
    assert.equal((await req('/api/placar',b.token,{nome:'Teste isolado B',xp:120,peixes:2,fresco:5,album:3})).status,200);
    for(const cat of ['xp','peixes','fresco','album']){const r=await req('/api/ranking?cat='+cat,a.token);assert.equal(r.body.top[0].nome,'Teste isolado B');assert.equal(r.body.voce.pos,2);}
    assert.equal((await req('/api/mozer/turno',a.token,{pontos:100})).status,400);
    const ta=(await req('/api/mozer/start',a.token,{})).body,tb=(await req('/api/mozer/start',b.token,{})).body;
    const resumed=(await req('/api/mozer/start',a.token,{})).body;assert.equal(resumed.id,ta.id);assert.equal(resumed.resumed,true);
    const proof=(t,delivery)=>({rules:3,id:t.id,massa:12,molho:12,forno:.6,cortes:t.pedido.gigante?24:8,tempo:8,delivery,batidas:0,embalado:true,stages:[.5,1,2,5.6,6.2,7,8],postos:t.pedido.itens.flatMap(item=>Array.from({length:8},(_,i)=>{const ang=(i+.5)*Math.PI/4;return {item,x:150+34*Math.cos(ang),y:103+34*Math.sin(ang)};}))});
    assert.equal((await req('/api/mozer/turno',b.token,proof(ta,true))).status,404);
    assert.equal((await req('/api/mozer/delivery/start',a.token,{id:ta.id,path:[{x:48,y:114}]})).status,409);
    await new Promise(r=>setTimeout(r,8100));
    assert.equal((await req('/api/mozer/turno',a.token,{...proof(ta,true),massa:9})).status,400);
    assert.equal((await req('/api/mozer/turno',a.token,{...proof(ta,true),postos:[{item:'queijo',x:999,y:999}]})).status,400);
    const pa=await req('/api/mozer/turno',a.token,proof(ta,true));assert.equal(pa.status,200);assert.equal(pa.body.pontos,100);assert.equal(pa.body.profile.turnos,1);assert.equal(pa.body.profile.nivel,2);assert.equal(pa.body.deliveryVerified,false);assert.equal(pa.body.entrega,null);
    const again=await req('/api/mozer/turno',a.token,proof(ta,true));assert.deepEqual(again.body,pa.body);
    const pb=await req('/api/mozer/turno',b.token,proof(tb,false));assert.equal(pb.body.pontos,100);assert.equal(pb.body.entrega,null);
    const mozer=await req('/api/mozer/ranking?kind=total',b.token);assert.deepEqual(mozer.body.top.map(x=>x.pontos),[100,100]);assert.equal(mozer.body.top.find(x=>x.eu).turnos,1);
    assert.equal((await req('/api/mozer/ranking?kind=quality',b.token)).body.top.length,0);
    const profile=(await req('/api/mozer/profile',a.token)).body;assert.equal(profile.turnos,1);assert.equal(profile.daily.perfect,1);
    const c=await account();assert.equal((await req('/api/placar',c.token,{xp:5000000})).status,400);
    const transfer=await req('/api/transfer',a.token,{});assert.equal((await req('/api/transfer/redeem',b.token,{code:transfer.body.code})).body.id,a.id);assert.equal((await req('/api/transfer/redeem',b.token,{code:transfer.body.code})).status,400);
    await stop();await start();assert.deepEqual((await req('/api/state',a.token)).body.state,state);assert.equal((await req('/api/ranking')).body.total,2);
    const wa=await socket(a),wb=await socket(b);let seen;
    const seenPlayers=new Map();wb.on('message',d=>{const m=JSON.parse(d);if(m.type==='world'){for(const id of m.removed||[])seenPlayers.delete(id);for(const p of m.players)seenPlayers.set(p.id,p);seen={...m,players:[...seenPlayers.values()]};}});
    wa.send(JSON.stringify({type:'move',x:400,y:800,nome:'A',look:{shirt:'#FF3C38'},room:'city'}));wb.send(JSON.stringify({type:'move',x:410,y:800,nome:'B',look:{shirt:'#2EC4B6'},room:'city'}));await sleep(400);assert.equal(seen.players[0].look.shirt,'#FF3C38');
    wa.send(JSON.stringify({type:'move',x:420,y:805,nome:'A',look:{shirt:'#FF3C38'},moving:true,room:'city'}));await sleep(250);assert.equal(seen.players[0].x,420);assert.equal(seen.players[0].moving,true);
    wa.close();await sleep(300);assert.equal(seen.players.length,0);wb.close();
    const reports=[];
    for(const n of [10,50,100]){
      const before=(await req('/health')).body.metrics;const accounts=[];for(let i=0;i<n;i++)accounts.push(await account());
      const sockets=await Promise.all(accounts.map(socket));let received=0,bytes=0;const begin=performance.now();
      for(const [i,ws]of sockets.entries()){ws.on('message',d=>{received++;bytes+=d.length;});ws.send(JSON.stringify({type:'move',x:400+i/10,y:800,nome:'Load '+i,look:{shirt:'#2EC4B6'},room:'city'}));}
      for(let frame=0;frame<15;frame++){await sleep(120);for(const [i,ws]of sockets.entries())ws.send(JSON.stringify({type:'move',x:400+i/10+frame,y:800,nome:'Load '+i,look:{shirt:'#2EC4B6'},room:'city',moving:true}));}
      const healthStart=performance.now();const after=(await req('/health')).body;const latency=performance.now()-healthStart;assert.equal(after.online,n);
      reports.push({players:n,durationMs:Math.round(performance.now()-begin),healthLatencyMs:Math.round(latency),rssMiB:Math.round(after.metrics.memory.rss/1048576),cpuMs:Math.round((after.metrics.cpu.user+after.metrics.cpu.system-before.cpu.user-before.cpu.system)/1000),receivedMessages:received,receivedBytes:bytes});
      for(const ws of sockets)ws.close();await sleep(250);
    }
    console.log('LOAD_EVIDENCE '+JSON.stringify(reports));
  }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
