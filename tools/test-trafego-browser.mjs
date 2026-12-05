import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AIR_STATIONS } from '../site/js/aviacao.js';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(import.meta.dirname,'..');
const work=await mkdtemp(path.join(tmpdir(),'gp61-'));
const output=process.env.GP_QA_OUTPUT||await mkdtemp(path.join(tmpdir(),'gp61-qa-'));
await mkdir(output,{recursive:true});
const origin='http://127.0.0.1:15478', backend='http://127.0.0.1:15191';
const site=spawn(process.execPath,['server.js'],{cwd:path.join(root,'site'),env:{...process.env,PORT:'15478'},stdio:'ignore'});
const api=spawn(process.execPath,['multiplayer.mjs'],{cwd:path.join(root,'api'),env:{...process.env,PORT:'15191',ORIGINS:origin,DATA_DIR:work},stdio:'ignore'});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser;
try{
  for(const url of [origin+'/healthz',backend+'/api/saude']){
    for(let i=0;i<50;i++){
      try{if((await fetch(url)).ok)break;}catch{}
      assert.ok(i<49,url);
      await wait(100);
    }
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    localStorage.setItem('gp_jogou','1');
    localStorage.setItem('gp_mudo','true');
    if(!localStorage.getItem('gp_aviacao'))localStorage.setItem('gp_aviacao',JSON.stringify({records:{solo:100,cabine:80},tower:86,uniform:true}));
  });
  const plans=()=>page.evaluate(()=>GP.state().jogo.aviacao.traffic?.records||{});
  const capture=name=>page.screenshot({path:path.join(output,name+'.png')});
  await page.goto(origin+'/?leve&hora=12&api='+backend);
  await page.locator('#loading').waitFor({state:'detached'});
  await page.locator('#bJogar').tap({force:true});
  await page.locator('#qNome').fill('QA Rádio');
  await page.locator('#qVis').tap();
  await page.waitForFunction(()=>GP.state().jogo.on&&document.querySelector('#onlineStatus')?.dataset.connected==='true');
  const sheetClose=page.locator('#sheetClose');
  if(await sheetClose.isVisible())await sheetClose.tap();
  await page.evaluate(point=>{
    const jogo=GP.state().jogo;
    jogo.stopRoute();
    Object.assign(jogo.p,point,{vx:0,vy:0});
    jogo.ui.prompt();
  },AIR_STATIONS.torre);
  await page.locator('#gFalar').tap();
  await page.waitForFunction(()=>!!GP.state().jogo.dentro?.aero);
  await page.locator('#gFalar').tap();
  await page.locator('#airTraffic').tap();
  await capture('01-turnos-da-torre');
  assert.ok(await page.locator('#trafficGear option[value=luzes]').isDisabled());

  const act=page.locator('#mg.trafficActivity .mgbtn');
  const notice=page.locator('#mg .mgmsg');
  async function launch(id){
    await page.locator('[data-traffic-shift="'+id+'"]').tap();
    await page.getByText('Dê atenção aos prazos curtos',{exact:false}).waitFor();
    await page.locator('#mg .mgGate').tap();
    await page.locator('[data-traffic-flight]:visible').first().waitFor();
    assert.equal(await page.locator('#mg canvas').evaluate(el=>el.width),300);
  }
  // Choose each flight through the same cards and permission button used by the player.
  async function finish(){
    const notices=new Set();
    for(let i=0;i<116&&await page.locator('#mg[data-phase=result]').count()===0;i++){
      const last=await notice.textContent();
      notices.add(last);
      await page.evaluate(()=>{
        const controls=document.querySelector('#mg[data-phase=play]');
        if(!controls)return;
        const authorize=controls.querySelector('.mgbtn');
        const queued=Array.from(controls.querySelectorAll('.trafficFlight:not([hidden])'))
          .sort((a,b)=>parseInt(a.lastChild.textContent.replace('Prior. · ',''))-parseInt(b.lastChild.textContent.replace('Prior. · ','')));
        for(const f of queued){
          f.click();
          if(!authorize.disabled){authorize.click();break;}
        }
      });
      await page.clock.runFor(850);
    }
    await page.locator('#mg[data-phase=result]').waitFor();
    return notices;
  }
  await page.clock.install();
  await launch('orla');
  await page.locator('[data-traffic-flight="0"]').tap();
  await act.tap();
  assert.match(await page.locator('.trafficStatus').textContent(),/Pista em uso/);
  await page.clock.runFor(4500);
  await page.locator('#mg .mgPause').tap();
  const paused=await page.evaluate(async()=> (await import('./js/estabilidade55.js')).gameNow());
  await page.clock.runFor(3500);
  assert.equal(await page.evaluate(async()=> (await import('./js/estabilidade55.js')).gameNow()),paused);
  await page.getByRole('button',{name:'Retomar'}).tap();
  await page.locator('[data-traffic-flight="1"]').tap();
  assert.equal(await page.locator('.trafficReserve').isHidden(),true);
  await capture('02-radio-retrato-320x568');
  await finish();
  assert.equal((await plans()).orla,100);
  await act.tap();

  await page.setViewportSize({width:640,height:360});
  const cdp=await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.locator('#airTraffic').tap();
  await page.locator('#trafficSettings summary').tap();
  assert.ok(await page.locator('#trafficGear option[value=reserva]').isDisabled());
  await page.locator('#trafficGear').selectOption('luzes');
  await launch('farol');
  const flight=page.locator('[data-traffic-flight="0"]');
  await flight.tap();
  await capture('03-radio-paisagem-640x360');
  const outside=await page.locator('#mg :is(.trafficFlight,.trafficActions button):visible').evaluateAll(nodes=>nodes.some(node=>node.scrollWidth>node.clientWidth+1||node.getBoundingClientRect().right>innerWidth));
  assert.equal(outside,false);
  const events=await finish();
  assert.ok([...events].some(v=>v.includes('vistoria')));
  assert.equal((await plans()).farol,100);
  await act.tap();
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});

  await page.setViewportSize({width:360,height:640});
  await page.locator('#airTraffic').tap();
  await page.locator('#trafficSettings summary').tap();
  await page.locator('#trafficGear').selectOption('reserva');
  await page.locator('#trafficPractice').check();
  await launch('enseada');
  await page.locator('[data-traffic-flight="0"]').tap();
  const hold=page.getByRole('button',{name:'Janela reserva'});
  await hold.tap();
  assert.ok(await hold.isDisabled());
  const rainy=await finish();
  assert.ok([...rainy].some(v=>v.includes('Garoa')));
  assert.equal((await plans()).enseada,undefined);
  await capture('04-resultado-treino');
  await page.getByRole('button',{name:'Jogar de novo'}).tap();
  await page.locator('#mg[data-phase=ready]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#mg').waitFor({state:'detached'});
  assert.ok(await page.evaluate(()=>GP.state().jogo.on&&GP.state().jogo.dentro?.aero));
  assert.deepEqual(await plans(),{orla:100,farol:100});
  const preserved=await page.evaluate(()=>GP.state().jogo.aviacao);
  assert.deepEqual(preserved.records,{solo:100,cabine:80});
  assert.equal(preserved.tower,86);
  assert.equal(preserved.uniform,true);

  await page.waitForFunction(async()=>{
    const online=await import('./js/online.js');
    await online.save();
    const cloud=await online.request('/api/state');
    const s=JSON.parse(cloud.state.gp_aviacao||'{}');
    return s.traffic?.records?.farol===100;
  },null,{polling:800});
  await page.reload();
  await page.waitForFunction(()=>window.GP?.state()?.jogo?.aviacao.traffic?.records?.orla===100);
  assert.deepEqual(await plans(),{orla:100,farol:100});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({output,passed:['torre no terminal','pausa','orla 100','farol 100 com vistoria','treino na garoa','luzes','janela reserva de uso único','repetição e cancelamento','progresso anterior preservado','gravação no servidor e recarregamento'],errors}));
}finally{
  await browser?.close();
  api.kill();
  site.kill();
  await rm(work,{recursive:true,force:true});
}
