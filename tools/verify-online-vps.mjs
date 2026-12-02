import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,copyFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {WebSocket} from 'ws';
const base='https://207-244-243-1.sslip.io',origin='https://guaraparipixel.vercel.app';
const ids=[];
async function req(p,token,body,method){const r=await fetch(base+p,{method:method||(body?'POST':'GET'),headers:{origin,'content-type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(12000)});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),origin);return r.json();}
try{
  const health=await req('/health');assert.equal(health.ok,true);
  const a=await req('/api/session',null,{});ids.push(a.id);
  const state={gp_xp:'20',gp_moedas:'50',gp_inv:'{"peroa":1}',gp_looks:'{"visitante":{"shirt":"#2EC4B6"}}',gp_missoes:'{"d":"qa-private"}'};
  await req('/api/state',a.token,{version:0,state},'PUT');
  const recovery=await req('/api/session',null,{recovery:a.recovery});assert.deepEqual(recovery.state,state);
  await new Promise((resolve,reject)=>{const ws=new WebSocket(base.replace('https','wss')+'/api/live',{origin});const timer=setTimeout(()=>{ws.terminate();reject(Error('WSS timeout'));},10000);ws.on('error',reject);ws.on('open',()=>ws.send(JSON.stringify({type:'auth',token:a.token})));ws.on('message',d=>{if(JSON.parse(d).type==='ready'){clearTimeout(timer);ws.close();resolve();}});});
  if(health.online===0){execFileSync('systemctl',['restart','guaraparipixel-online']);for(let i=0;i<40;i++){try{const b=await req('/api/state',a.token);assert.deepEqual(b.state,state);break;}catch(e){if(i===39)throw e;await new Promise(r=>setTimeout(r,200));}}}
  execFileSync('/usr/local/sbin/guaraparipixel-backup');
  const files=readdirSync('/var/backups/guaraparipixel').filter(f=>/^city-.*\.sqlite$/.test(f)).sort();const dir=mkdtempSync(path.join(tmpdir(),'gp-restore-'));
  try{const dest=path.join(dir,'city.sqlite');copyFileSync('/var/backups/guaraparipixel/'+files.at(-1),dest);const db=new DatabaseSync(dest);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.deepEqual(JSON.parse(db.prepare('SELECT state FROM accounts WHERE id=?').get(a.id).state),state);db.close();}finally{rmSync(dir,{recursive:true,force:true});}
  console.log(JSON.stringify({https:true,cors:true,privateSave:true,privateRecovery:true,wssAuthenticated:true,isolatedServiceRestart:health.online===0,backupRestore:true,publicScoresInserted:0}));
}finally{
  const db=new DatabaseSync('/srv/guaraparipixel-online/data/city.sqlite');db.exec('BEGIN IMMEDIATE');try{for(const id of ids){db.prepare('DELETE FROM sessions WHERE account=?').run(id);db.prepare('DELETE FROM transfers WHERE account=?').run(id);db.prepare('DELETE FROM accounts WHERE id=?').run(id);}db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}finally{db.close();}
}
