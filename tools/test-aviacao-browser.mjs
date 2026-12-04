import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AIR_STAGES, AIR_STATIONS, airRound } from '../site/js/aviacao.js';

const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(import.meta.dirname,'..');
const db=await mkdtemp(path.join(tmpdir(),'gp59-db-'));
const output=process.env.GP_QA_OUTPUT||await mkdtemp(path.join(tmpdir(),'gp59-qa-'));
await mkdir(output,{recursive:true});
const origin='http://127.0.0.1:15478', backend='http://127.0.0.1:15191';
const web=spawn(process.execPath,['server.js'],{cwd:path.join(root,'site'),env:{...process.env,HOST:'127.0.0.1',PORT:'15478'},stdio:'ignore'});
const api=spawn(process.execPath,['multiplayer.mjs'],{cwd:path.join(root,'api'),env:{...process.env,PORT:'15191',ORIGINS:origin,DATA_DIR:db},stdio:'ignore'});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser;

try {
  for(const url of [origin+'/healthz',backend+'/api/saude']){
    for(let i=0;i<80;i++){
      try{if((await fetch(url)).ok)break;}catch{}
      assert.ok(i<79,url);
      await delay(100);
    }
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  const context=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load resource/.test(m.text()))errors.push(m.text());});
  await page.addInitScript(()=>{
    localStorage.setItem('gp_jogou','1');
    localStorage.setItem('gp_tut',JSON.stringify(['turno','pescar']));
    localStorage.setItem('gp_mudo','true');
  });
  let releaseInitialRequest;
  const initialRequest=new Promise(resolve=>{releaseInitialRequest=resolve;});
  await page.route(backend+'/api/session',async route=>{
    if(route.request().method()==='POST')await initialRequest;
    await route.continue();
  });
  const url=origin+'/?leve&hora=12&api='+backend;
  const capture=file=>page.screenshot({path:path.join(output,file+'.png')});
  await page.goto(url);
  await page.locator('#loading').waitFor({state:'detached'});
  await page.locator('#bJogar').tap({force:true});
  await page.locator('#qNome').fill('Visitante Aeroporto QA');
  await page.locator('#qVis').tap();
  await page.waitForFunction(()=>GP.state().jogo.on);
  releaseInitialRequest();
  await page.waitForFunction(()=>document.querySelector('#onlineStatus')?.dataset.connected==='true');
  if(await page.locator('#sheetClose').isVisible())await page.locator('#sheetClose').tap();

  await page.locator('#gMenu').tap();
  await page.locator('#gpMenuSearch').fill('pesca');
  assert.equal(await page.locator('[data-playable]').count(),2);
  await page.locator('#gpMenuSearch').fill('aeroporto');
  await page.locator('[data-menu]').getByText('Aeroporto e aviação').tap();
  assert.equal(await page.locator('[data-air]:disabled').count(),4);
  await page.locator('#toast.show').waitFor({state:'detached'});
  await capture('01-carreira-320x568');
  await page.locator('#sheetClose').tap();

  const place=point=>page.evaluate(point=>{
    const game=GP.state().jogo;
    game.stopRoute();
    Object.assign(game.p,{x:point.x,y:point.y,vx:0,vy:0,modo:'pe'});
    game.ui.prompt();
  },point);
  const sets=await page.evaluate(()=>{
    const {world}=GP.state();
    return world.paradas.filter(p=>['bus-setiba','bus-aeroporto'].includes(p.id));
  });
  const originBus=sets.find(p=>p.id==='bus-setiba');
  const airportBus=sets.find(p=>p.id==='bus-aeroporto');
  await place(originBus);
  await page.evaluate(()=>GP.state().jogo.ui.aviacao());
  await page.locator('#airBus').tap();
  await page.getByRole('button',{name:'Embarcar grátis'}).tap();
  assert.deepEqual(await page.evaluate(()=>{const {p}=GP.state().jogo;return {x:p.x,y:p.y};}),{x:airportBus.x,y:airportBus.y});
  await page.evaluate(()=>GP.state().jogo.ui.aviacao());
  await page.locator('[data-air=solo]').tap();
  await page.waitForFunction(()=>GP.state().jogo.acaoPonto('aero-solo')!==null);
  await page.locator('#gFalar').tap();
  await page.locator('[data-air=solo]').tap();
  await page.locator('.mgGate').tap();
  await page.locator('.mgPause').tap();
  assert.equal(await page.locator('.airControls').isHidden(),true);
  const clockBefore=await page.evaluate(async()=> (await import('./js/estabilidade55.js')).gameNow());
  await delay(350);
  assert.equal(await page.evaluate(async()=> (await import('./js/estabilidade55.js')).gameNow()),clockBefore);
  await page.locator('.mgx').tap();
  assert.equal(await page.evaluate(()=>GP.state().jogo.aviacao.records.solo||0),0);

  await page.locator('#gFalar').tap();
  await page.locator('#airHire').tap();
  await page.locator('[data-trab=aviador]').tap();
  await page.waitForFunction(()=>GP.state().jogo.carreira.atual==='aviador');
  await page.locator('#gFalar').tap();
  await page.locator('[data-air=solo]').tap();
  await page.locator('.mgGate').tap();
  await capture('02-triagem-320x568');
  for(const label of airRound(2,5,3)){
    const key=(label-2+3)%3;
    await page.locator('.airControls button').nth(key).tap();
    await delay(310);
  }
  await page.locator('#mg[data-phase=result] .mgbtn').tap();
  assert.equal(await page.evaluate(()=>GP.state().jogo.aviacao.records.solo),100);
  await page.locator('#airUniform').tap();
  assert.ok(await page.evaluate(()=>GP.state().jogo.aviacao.uniform));

  await page.locator('[data-air=cabine]').tap();
  await page.waitForFunction(()=>GP.state().jogo.acaoPonto('aero-cabine')!==null);
  await page.locator('#gFalar').tap();
  await page.locator('[data-air=cabine]').tap();
  await page.locator('.mgGate').tap();
  await capture('03-cabine-320x568');
  await page.getByText('Sirva o pedido do assento destacado.',{exact:false}).waitFor();
  for(const label of airRound(3,5,3)){
    await page.locator('.airControls button').nth(label).tap();
    await delay(310);
  }
  await page.locator('#mg[data-phase=result] .mgbtn').tap();
  assert.equal(await page.evaluate(()=>GP.state().jogo.aviacao.records.cabine),100);
  await page.locator('#sheetClose').tap();

  await place(AIR_STATIONS.voo);
  await page.setViewportSize({width:640,height:360});
  await page.clock.install();
  const cdp=await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:200,downloadThroughput:200000,uploadThroughput:100000});
  async function pilot(id,correct=true) {
    await page.evaluate(()=>GP.state().jogo.ui.aviacao('voo'));
    await page.locator('[data-air='+id+']').tap();
    await page.locator('.mgGate').tap();
    assert.equal(await page.locator('#mg canvas').evaluate(el=>el.width),300);
    if(correct){
      await page.evaluate(async id=>{
        const {flightRules,newFlight,stepFlight}=await import('./js/aviacao.js');
        const {gameNow}=await import('./js/estabilidade55.js');
        const state=newFlight(), rules=flightRules[id];
        let previous=gameNow(), key='', input=0;
        const tick=()=>{
          if(document.querySelector('#mg')?.dataset.phase==='result'){
            if(key)window.dispatchEvent(new KeyboardEvent('keyup',{key}));
            return;
          }
          const now=gameNow();
          stepFlight(state,Math.min(.05,(now-previous)/1000),input,rules);
          previous=now;
          const aim=state.t>=.79?.086:rules.gates[Math.min(state.gate,rules.gates.length-1)];
          const next=state.t<.17||Math.abs(aim-state.alt)<.022?'':aim>state.alt?'ArrowUp':'ArrowDown';
          if(next!==key){
            if(key)window.dispatchEvent(new KeyboardEvent('keyup',{key}));
            if(next)window.dispatchEvent(new KeyboardEvent('keydown',{key:next}));
            key=next;
            input=key==='ArrowUp'?1:key==='ArrowDown'?-1:0;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },id);
    }
    await page.clock.runFor(12000);
    if(correct)await capture('04-'+id+'-640x360');
    await page.clock.runFor(15000);
    await page.getByText(correct?'Pouso confirmado':'Arremetida segura',{exact:true}).waitFor({timeout:5000});
    await page.locator('#mg[data-phase=result] .mgbtn').tap();
    const score=await page.evaluate(id=>GP.state().jogo.aviacao.records[id]||0,id);
    assert.ok(correct?score>=70:score<70,id+': '+score);
    await page.locator('#sheetClose').tap();
  }
  await pilot('voo',false);
  await pilot('voo');
  await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await pilot('morro');
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:200,downloadThroughput:200000,uploadThroughput:100000});
  await pilot('enseada');

  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await place(AIR_STATIONS.solo);
  await page.evaluate(()=>GP.state().jogo.ui.aviacao('solo'));
  await page.locator('#airClaim').tap();
  assert.ok(await page.evaluate(()=>GP.state().jogo.aviacao.story));
  assert.equal(await page.locator('#airClaim').count(),0);
  await page.locator('#airTour').tap();
  await page.locator('.mgGate').tap();
  await page.clock.runFor(5000);
  await page.getByRole('button',{name:'Trocar lado da janela'}).tap();
  await capture('08-janela-640x360');
  await page.clock.runFor(30000);
  await page.getByText('Chegamos ao Aeroporto Costa do Sol.',{exact:true}).waitFor();
  await page.locator('#mg[data-phase=result] .mgbtn').tap();
  const history=await page.evaluate(()=>GP.state().jogo.carreira.d.log.filter(r=>r.id==='aviador'));
  assert.equal(history.length,5);
  assert.ok(history.every(r=>r.coins>0&&r.mode==='aviacao'));
  await page.evaluate(async()=>{const online=await import('./js/online.js');await online.save(true);});
  await page.reload();
  await page.waitForFunction(()=>GP.state().jogo.aviacao.story);
  assert.ok(await page.evaluate(()=>GP.state().jogo.aviacao.uniform));

  const scenic=await context.newPage();
  await scenic.setViewportSize({width:520,height:500});
  await scenic.goto(origin+'/?video=manual&leve&hora=12&w=520&h=500');
  scenic.on('pageerror',e=>errors.push(e.message));
  await scenic.waitForFunction(()=>!!window.GP);
  await scenic.evaluate(()=>GP.ready);
  await scenic.evaluate(()=>{GP.cameraRaw(16.5,14.1,2.5);GP.render(18);});
  await scenic.screenshot({path:path.join(output,'05-aeroporto-pouso.png')});
  await scenic.evaluate(()=>{GP.hour(22);GP.cameraRaw(16.5,14.1,2.5);GP.render(34);});
  await scenic.screenshot({path:path.join(output,'06-aeroporto-noturno.png')});
  await scenic.evaluate(()=>{GP.hour(12);GP.cameraRaw(58,128,2.3);GP.render(86);});
  await scenic.screenshot({path:path.join(output,'07-sobrevoo.png')});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({output,stages:AIR_STAGES,history:history.length,mobile:['320×568','640×360'],errors}));
} finally {
  await browser?.close();
  web.kill();api.kill();
  await rm(db,{recursive:true,force:true});
}
