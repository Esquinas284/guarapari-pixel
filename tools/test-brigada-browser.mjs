import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir,mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { QUARTEL_PORTA,QUARTEL } from '../site/js/config.js';
import { CHAMADOS,criarLinha } from '../site/js/brigada.js';
import { CASOS } from '../site/js/atendimentos.js';
import { solveLinha,solveResgate } from '../tests/brigada.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(import.meta.dirname,'..');
const data=await mkdtemp(path.join(tmpdir(),'gp63-db-'));
const output=process.env.GP_QA_OUTPUT||await mkdtemp(path.join(tmpdir(),'gp63-qa-'));
await mkdir(output,{recursive:true});
const origin='http://127.0.0.1:15478',backend='http://127.0.0.1:15191';
const web=spawn(process.execPath,['server.js'],{cwd:path.join(root,'site'),env:{...process.env,HOST:'127.0.0.1',PORT:'15478'},stdio:'ignore'});
const api=spawn(process.execPath,['multiplayer.mjs'],{cwd:path.join(root,'api'),env:{...process.env,PORT:'15191',ORIGINS:origin,DATA_DIR:data},stdio:'ignore'});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser;
try{
  for(const url of [origin+'/healthz',backend+'/api/saude']){
    for(let i=0;;i++){
      try{if((await fetch(url)).ok)break;}catch{}
      assert.ok(i<79,url);await delay(100);
    }
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error'&&!/Failed to load resource|ERR_/.test(msg.text()))errors.push(msg.text());});
  await page.addInitScript(()=>{
    localStorage.setItem('gp_jogou','1');
    localStorage.setItem('gp_mudo','true');
    if(!localStorage.gp_carreira)localStorage.setItem('gp_carreira',JSON.stringify({atual:'bombeiro',xp:{bombeiro:412,aviador:250},log:[{id:'bombeiro',mode:'classico',at:1700000000000,stars:3,coins:65,xp:30}]}));
  });
  const url=origin+'/?leve&hora=12&api='+backend;
  const capture=filename=>page.screenshot({path:path.join(output,filename+'.png')});
  const state=()=>page.evaluate(()=>GP.state().jogo.carreira.brigada);
  const place=point=>page.evaluate(({x,y})=>{
    const game=GP.state().jogo;
    game.stopRoute();
    Object.assign(game.p,{x,y,modo:'pe',vx:0,vy:0});
    game.ui.prompt();
  },point);
  async function enter(){
    await place(QUARTEL_PORTA);
    await page.locator('#gFalar').tap();
    await page.waitForFunction(()=>GP.state().jogo.dentro?.brigada===true);
  }
  async function station(id){
    if(await page.locator('#sheetClose').isVisible())await page.locator('#sheetClose').tap();
    await page.evaluate(id=>GP.state().jogo.andarNoQuartel(id),id);
    await page.waitForFunction(id=>GP.state().jogo.acaoPonto('brigada-'+id)?.tipo==='brigada:posto',id);
    await page.locator('#gFalar').tap();
  }
  async function start(){
    await page.locator('#mg .mgGate').tap();
    assert.equal(await page.locator('#mg canvas').evaluate(el=>el.width),300);
  }
  async function tapBoard(points){
    await page.locator('#mg canvas').evaluate((canvas,points)=>{
      for(const [x,y] of points){
        const r=canvas.getBoundingClientRect();
        canvas.dispatchEvent(new PointerEvent('pointerup',{
          button:0,clientX:r.left+x*r.width/300,clientY:r.top+y*r.height/190
        }));
      }
    },points);
  }
  async function visitor(){
    await page.locator('#loading').waitFor({state:'detached'});
    await page.locator('#bJogar').tap({force:true});
    await page.locator('#qNome').fill('Brigada QA');
    await page.locator('#qVis').tap();
    await page.waitForFunction(()=>GP.state().jogo.on&&document.querySelector('#onlineStatus')?.dataset.connected==='true');
    if(await page.locator('#sheetClose').isVisible())await page.locator('#sheetClose').tap();
  }
  await page.goto(url);
  await visitor();
  assert.equal(await page.evaluate(()=>GP.state().jogo.carreira.d.xp.bombeiro),412);
  await page.locator('#gMenu').tap();
  await page.locator('#gpMenuSearch').fill('bombeiros');
  await page.locator('[data-menu]').getByText('Bombeiros e quartel').tap();
  assert.ok(await page.locator('[data-chamado="pier"]').isDisabled());
  await page.locator('#bbEnter').tap();
  assert.equal(await page.evaluate(()=>GP.state().jogo.alvoFixo?.ponto),QUARTEL.id);
  await place(QUARTEL_PORTA);
  await page.locator('#toast.show').waitFor({state:'detached'});
  await capture('01-fachada');
  await enter();
  await page.locator('#toast.show').waitFor({state:'detached'});
  await capture('02-interior');
  await page.locator('#gQuartel').tap();
  await page.locator('[data-bb-area="patio"]').tap();
  await page.locator('#bbTrain').tap();
  await page.waitForFunction(()=>GP.state().jogo.acaoPonto('brigada-patio')?.tipo==='brigada:posto');
  await page.locator('#gFalar').tap();
  await page.locator('#bbTrain').tap();
  await start();
  await capture('03-linha-dagua');
  await tapBoard(solveLinha(criarLinha(1)).map(i=>[45+i%6*42,58+Math.floor(i/6)*42]));
  await page.getByText('Linha pronta!',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Jogar de novo'}).tap();
  await page.locator('#mg[data-phase="ready"]').waitFor();
  await page.keyboard.press('Escape');
  assert.ok((await state()).treino>=70);
  await station('radio');
  await capture('04-central');
  await page.locator('[data-chamado="pier"]').tap();
  assert.equal((await state()).ativo,'pier');
  assert.equal(await page.evaluate(()=>GP.state().jogo.alvoFixo?.ponto),'brigada-campo');
  await page.waitForFunction(()=>JSON.parse(localStorage.gp_carreira).brigada.ativo==='pier');
  await page.reload();
  await visitor();
  assert.equal((await state()).ativo,'pier');
  let nextVariant=2;
  const params=()=>page.evaluate(()=>GP.state().jogo.alvoBrigada());
  const cdp=await context.newCDPSession(page);
  for(const id of Object.keys(CHAMADOS)){
    if(id!=='pier'){
      await enter();
      await station('radio');
      await page.locator('[data-chamado="'+id+'"]').tap();
    }
    await place(await params());
    await page.getByRole('button',{name:'🚒 Atender chamado'}).tap();
    if(id==='pier'){
      await page.locator('#mg[data-phase="ready"]').waitFor();
      await page.keyboard.press('Escape');
      assert.equal((await state()).ativo,'pier');
      assert.equal((await state()).records.pier,undefined);
      await page.locator('#bbFollow').tap();
    }
    if(id==='mercado'){
      await page.setViewportSize({width:640,height:360});
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    }
    if(id==='radium'){
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
      await page.setViewportSize({width:360,height:640});
      await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    }
    await start();
    await page.locator('.mgPause').tap();
    assert.ok(await page.locator('.brigadaPad').isHidden());
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button',{name:'Retomar'}).tap();
    const moves=solveResgate(id,nextVariant++);
    const fit=await page.locator('#mg .brigadaPad button').evaluateAll(nodes=>nodes.every(b=>b.getBoundingClientRect().bottom<=innerHeight&&b.scrollWidth<=b.clientWidth+1));
    assert.ok(fit,id);
    await capture('05-resgate-'+id);
    await tapBoard(moves.map(i=>[30+i%9*30,43+Math.floor(i/9)*23]));
    assert.match(await page.locator('#mg .mgmsg').textContent(),/Todos em segurança/,id+' · '+await page.locator('#mg .mgmsg').textContent());
    await page.locator('#mg[data-phase="result"] .mgbtn').tap();
    assert.ok((await state()).records[id]>=70);
    assert.equal((await state()).ativo,null);
    const count=await page.evaluate(()=>GP.state().jogo.carreira.d.log.filter(v=>v.mode==='brigada').length);
    assert.equal(count,Object.keys(await state().then(s=>s.records)).length);
    if(id==='radium')await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:120,downloadThroughput:200000,uploadThroughput:60000});
    await page.locator('#sheetClose').tap();
  }
  const profile=await page.evaluate(()=>GP.state().jogo.carreira.d);
  assert.equal(profile.xp.aviador,250);
  assert.ok(profile.xp.bombeiro>412);
  assert.ok(profile.log.some(v=>v.mode==='classico'));
  assert.ok(await page.evaluate(()=>GP.state().jogo.quests.t.tem.includes('Guarda da Costa')));
  await enter();
  await station('armario');
  await page.locator('#bbUniform').tap();
  assert.ok((await state()).uniform);
  await capture('06-patente-e-uniforme');

  async function exercise(id){
    await station('patio');
    await page.locator('.brigadaCard summary').tap();
    await page.locator('[data-bb-legacy="'+id+'"]').tap();
  }
  await exercise('ordens');
  while(await page.locator('.serviceTicket .next').count()){
    const next=(await page.locator('.serviceTicket .next').textContent()).replace('→ ','');
    await page.locator('.serviceChoices').getByRole('button',{name:next,exact:true}).tap();
  }
  await page.getByRole('button',{name:'Finalizar turno'}).tap();
  await exercise('casos');
  const answers=new Map(CASOS.bombeiro.casos.map(([question,answer])=>[question,answer]));
  while(await page.locator('#mg .caseOption').count()){
    const question=await page.locator('#mg .caseBody h3').textContent();
    await page.getByRole('button',{name:answers.get(question),exact:true}).tap();
    await page.getByRole('button',{name:'Continuar',exact:true}).tap();
  }
  await page.getByRole('button',{name:'Finalizar turno'}).tap();
  await page.clock.install();
  await page.clock.runFor(3500);
  await exercise('classico');
  await start();
  for(let i=0;i<60&&await page.locator('#mg[data-phase="result"]').count()===0;i++){
    await page.clock.runFor(420);
    if(await page.locator('#mg[data-phase="result"]').count())break;
    const lit=await page.locator('#mg canvas').evaluate(canvas=>{
      const ctx=canvas.getContext('2d'),lit=[];
      for(let y=40;y<=124;y+=42)for(let x=66;x<=198;x+=44){
        const [r,g,b]=ctx.getImageData(x+14,y+17,1,1).data;
        if(r===255&&g===208&&b===108)lit.push([x+14,y+17]);
      }
      return lit;
    });
    // The legacy exercise handles pointerdown through the shared touch controls.
    await page.locator('#mg canvas').evaluate((canvas,lit)=>{
      for(const [x,y] of lit){
        const r=canvas.getBoundingClientRect(),coords={pointerId:1,button:0,clientX:r.left+x*r.width/300,clientY:r.top+y*r.height/190};
        canvas.dispatchEvent(new PointerEvent('pointerdown',coords));
        canvas.dispatchEvent(new PointerEvent('pointerup',coords));
      }
    },lit);
  }
  assert.match(await page.locator('#mg .mgmsg').textContent(),/Fogo controlado!/);
  await page.locator('#mg[data-phase="result"] .mgbtn').tap();
  const history=await page.evaluate(()=>GP.state().jogo.carreira.d.log);
  assert.deepEqual(history.slice(0,3).map(shift=>shift.mode),['classico','casos','ordens']);
  if(await page.locator('#sheetClose').isVisible())await page.locator('#sheetClose').tap();
  await page.locator('#gQuartel').tap();
  await page.locator('#bbExit').tap();
  assert.ok(await page.evaluate(()=>!GP.state().jogo.dentro));
  await page.waitForFunction(()=>document.querySelector('#onlineStatus')?.dataset.connected==='true');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({output,certificados:(await state()).total,errors,viewports:['320×568','360×640','640×360']}));
}finally{
  await browser?.close();web.kill();api.kill();
  await rm(data,{recursive:true,force:true});
}
