import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {WebSocket} from 'ws';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const origin='http://127.0.0.1:5178',base='http://127.0.0.1:15250';
test('homes isolate actual WebSocket clients, synchronize movement and gestures, and preserve gifts',{timeout:20000},async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'gp-homes-'));const sockets=[];
 await writeFile(path.join(dir,'cidade.json'),JSON.stringify({moradores:[{u:'lucianasandrinin',n:'Luciana',p:'faz-tudo'},{u:'ana',n:'Ana',p:'faz-tudo'}]}));
 const child=spawn(process.execPath,['multiplayer.mjs'],{cwd:import.meta.dirname,env:{...process.env,PORT:'15250',DATA_DIR:dir,CIDADE_FILE:path.join(dir,'cidade.json'),ORIGINS:origin},stdio:'ignore'});
 async function req(p,body,token,method){const res=await fetch(base+p,{method:method||(body?'POST':'GET'),headers:{Origin:origin,'content-type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});assert.equal(res.status,200);return res.json();}
 async function connect(account){
  const ws=new WebSocket(base.replace('http','ws')+'/api/live',{origin});sockets.push(ws);const seen=new Map(),radio=[];
  await new Promise((resolve,reject)=>{ws.on('error',reject);ws.on('open',()=>ws.send(JSON.stringify({type:'auth',token:account.token})));ws.on('message',d=>{const m=JSON.parse(d);if(m.type==='ready'){assert.equal(m.features.homeRooms,true);resolve();}if(m.type.startsWith('police_'))radio.push(m);if(m.type==='world'){for(const id of m.removed)seen.delete(id);for(const p of m.players)seen.set(p.id,p);}});});
  return {ws,seen,radio,send:message=>ws.send(JSON.stringify(message)),move:(room,x,y,extra={})=>ws.send(JSON.stringify({type:'move',room,roomV:1,x,y,modo:'pe',nome:'Guest',...extra}))};
 }
 async function until(fn){for(let i=0;i<40;i++){if(fn())return;await sleep(75);}assert.ok(fn(),'Expected state not observed');}
 try{
  let health;for(let i=0;i<50;i++){try{health=await req('/health');break;}catch{await sleep(80);}}assert.equal(health.features.homeRooms,true);
  assert.equal(await readFile(new URL('./salas.mjs',import.meta.url),'utf8'),await readFile(new URL('../site/js/salas.js',import.meta.url),'utf8'));
  const A=await req('/api/login',{u:'lucianasandrinin'}),B=await req('/api/login',{u:'ana'}),C=await req('/api/session',{}),D=await req('/api/session',{});
  const a=await connect(A),b=await connect(B),c=await connect(C),d=await connect(D);
  a.move('home:lucianasandrinin',48,56,{look:{supportSkin:'catwoman',supportTitle:'Rainha das Sete Sombras',catGiftV:1},gesto:'wave',homeStyle:{theme:'praia',decor:'neon',tier:2}});b.move('home:lucianasandrinin',40,50,{rest:'sofa',homeStyle:{theme:'elegante',tier:3}});c.move('home:ana',40,50);d.move('city',40,50);
  await until(()=>b.seen.has(A.id)&&a.seen.has(B.id));
  assert.equal(b.seen.get(A.id).x,48);assert.equal(b.seen.get(A.id).gesto,'wave');assert.deepEqual(b.seen.get(A.id).homeStyle,{theme:'praia',decor:'neon',tier:2});assert.equal(a.seen.get(B.id).homeStyle,null);assert.equal(a.seen.get(B.id).rest,'sofa');assert.equal(b.seen.get(A.id).look.supportSkin,'catwoman');assert.equal(b.seen.get(A.id).look.catGiftV,1);assert.equal(c.seen.size,0);assert.equal(d.seen.size,0);
  const map=await req('/api/live-map',null,D.token);assert.ok(!map.players.some(p=>p.id===A.id||p.id===B.id));
  await sleep(100);a.move('home:lucianasandrinin',50,51,{moving:true});await until(()=>b.seen.get(A.id)?.x===50);assert.equal(b.seen.get(A.id).moving,true);
  await sleep(100);a.move('city',40,50);await until(()=>!b.seen.has(A.id)&&d.seen.has(A.id));
  b.move('home:lucianasandrinin',400,800,{roomV:0});await sleep(300);assert.ok(!d.seen.has(B.id));
  const save=await req('/api/state',{version:0,state:{gp_xp:'40',gp_moedas:'20'}},A.token,'PUT');assert.equal(save.version,1);
  const recovered=await req('/api/login',{u:'lucianasandrinin'});assert.equal(recovered.state.gp_xp,'40');assert.equal(recovered.u,'lucianasandrinin');

  const career = JSON.stringify({ atual: 'policial' });
  await req('/api/state',{version:1,state:{...recovered.state,gp_carreira:career}},A.token,'PUT');
  await req('/api/state',{version:0,state:{gp_carreira:career}},B.token,'PUT');
  b.move('city',80,50);
  await until(()=>a.seen.has(B.id));
  a.send({type:'police_call'});
  await until(()=>b.radio.some(m=>m.type==='police_assist'));
  const {ref}=b.radio.find(m=>m.type==='police_assist');
  d.send({type:'police_arrive',ref});
  a.send({type:'police_arrive',ref});
  b.send({type:'police_arrive',ref});
  b.send({type:'police_arrive',ref});
  await until(()=>b.radio.some(m=>m.type==='police_assist_done'));
  assert.equal(a.radio.filter(m=>m.type==='police_assist_done').length,1);
  assert.equal(b.radio.filter(m=>m.type==='police_assist_done').length,1);
  assert.equal(d.radio.filter(m=>m.type==='police_assist_done').length,0);
 }finally{for(const ws of sockets)ws.terminate();child.kill();await new Promise(resolve=>child.exitCode!==null?resolve():child.once('exit',resolve));await rm(dir,{recursive:true,force:true});}
});
