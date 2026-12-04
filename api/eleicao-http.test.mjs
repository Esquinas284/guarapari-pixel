import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('API pública, sessão obrigatória e candidatura só de morador', async () => {
  const dir=mkdtempSync(path.join(tmpdir(),'gp-eleicao-http-'));
  const city=path.join(dir,'cidade.json');writeFileSync(city,JSON.stringify({moradores:[{u:'ana.teste',n:'Ana',p:'medico',b:'centro'}]}));
  const port=5900+Math.floor(Math.random()*300),base=`http://127.0.0.1:${port}`;
  const srv=spawn(process.execPath,[new URL('./multiplayer.mjs', import.meta.url).pathname],{env:{...process.env,PORT:String(port),DATA_DIR:dir,CIDADE_FILE:city,ELEICAO_INSCRICOES_ABREM:new Date(Date.now()-3600000).toISOString(),ELEICAO_INSCRICOES_FECHAM:new Date(Date.now()+3600000).toISOString(),ELEICAO_VOTACAO_ABRE:new Date(Date.now()+7200000).toISOString(),ELEICAO_VOTACAO_FECHA:new Date(Date.now()+10800000).toISOString()},stdio:'ignore'});
  const req=async(p,data,token)=>{const r=await fetch(base+p,{method:data?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined});return {status:r.status,data:await r.json()};};
  try {
    for(let i=0;i<50;i++){try{await fetch(base+'/health');break;}catch{await new Promise(r=>setTimeout(r,100));}}
    assert.equal((await req('/api/eleicao')).status,200);
    const payload={nome:'Ana',promessa:'Mais bancos na praça'};
    assert.equal((await req('/api/eleicao/candidatura',payload)).status,401);
    const guest=await req('/api/session',{});assert.equal(guest.status,200);
    assert.equal((await req('/api/eleicao/candidatura',payload,guest.data.token)).status,403);
    const resident=await req('/api/login',{u:'ana.teste'},guest.data.token);assert.equal(resident.status,200);
    assert.equal((await req('/api/eleicao/candidatura',payload,resident.data.token)).status,201);
    assert.equal((await req('/api/eleicao/candidatura',payload,resident.data.token)).status,409);
    const election=await req('/api/eleicao');assert.equal(election.data.candidatos[0].nome,'Ana');
  } finally {srv.kill();}
});
