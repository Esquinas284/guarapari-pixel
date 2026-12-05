import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AIR_STAGES, airRound, dailyFlight, airDay } from '../site/js/aviacao.js';

import { towerPlace } from '../site/js/torre.js';

const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(import.meta.dirname,'..');
const db=await mkdtemp(path.join(tmpdir(),'gp60-db-'));
const output=process.env.GP_QA_OUTPUT||await mkdtemp(path.join(tmpdir(),'gp60-qa-'));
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
  const area=id=>page.locator('[data-air-area="'+id+'"]').tap();
  assert.ok(await page.locator('#airEnter').isVisible());
  assert.equal(await page.locator('#airFree').isHidden(),true);
  assert.match(await page.locator('#airEnter').textContent(),/Traçar rota/);
  await page.locator('#toast.show').waitFor({state:'detached'});
  await capture('01-terminal-menu-320x568');
  await area('carreira');
  assert.equal(await page.locator('#air-carreira progress').getAttribute('value'),'0');
  assert.equal(await page.locator('.airCareer b').textContent(),'Visitante');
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
  await page.waitForFunction(point=>{const {p}=GP.state().jogo;return Math.hypot(p.x-point.x,p.y-point.y)<15;},airportBus);
  assert.equal(await page.evaluate(()=>GP.state().jogo.alvoFixo?.ponto),'aero-solo');
  await page.waitForFunction(()=>GP.state().jogo.acaoPonto('aero-solo')?.tipo==='aeroIn');
  await page.locator('#gFalar').tap();
  await page.waitForFunction(()=>GP.state().jogo.dentro?.aero);
  await page.locator('#toast.show').waitFor({state:'detached'});
  await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#toast')).opacity)===0);
  await capture('02-terminal-exploravel-320x568');
  await page.locator('#gAirport').tap();
  await area('voos');
  assert.ok(await page.locator('#airFree').isVisible());
  await area('torre');
  assert.ok(await page.locator('#airTraffic').isDisabled());
  await area('carreira');
  await page.locator('#airNext').tap();
  await page.waitForFunction(()=>GP.state().jogo.acaoPonto('aero-solo')?.tipo==='aviacao');

  async function station(id,selector) {
    if(await page.locator('#sheetClose').isVisible())await page.locator('#sheetClose').tap();
    await page.evaluate(id=>GP.state().jogo.andarNoAeroporto(id),id);
    await page.waitForFunction(id=>GP.state().jogo.acaoPonto('aero-'+id)?.tipo==='aviacao',id);
    await page.locator('#gFalar').tap();
    if(selector)await page.locator(selector).tap();
  }
  await station('solo','[data-air=solo]');
  await page.getByText('Leia o destino da mala', {exact:false}).waitFor();
  await page.locator('.mgGate').tap();
  await page.locator('.mgPause').tap();
  assert.equal(await page.locator('.airControls').isHidden(),true);
  const clockBefore=await page.evaluate(async()=> (await import('./js/estabilidade55.js')).gameNow());
  await delay(350);
  assert.equal(await page.evaluate(async()=> (await import('./js/estabilidade55.js')).gameNow()),clockBefore);
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#airNext').isVisible());
  assert.ok(await page.evaluate(()=>GP.state().jogo.dentro?.aero));
  assert.equal(await page.evaluate(()=>GP.state().jogo.aviacao.records.solo||0),0);

  await page.locator('#airHire').tap();
  await page.locator('[data-trab=aviador]').tap();
  await page.waitForFunction(()=>GP.state().jogo.carreira.atual==='aviador');
  await station('solo','[data-air=solo]');
  await page.locator('.mgGate').tap();
  await page.getByText('Mala 1 de 5',{exact:false}).waitFor();
  await capture('03-triagem-320x568');
  assert.equal(await page.locator('.airControls small').count(),3);
  assert.match(await page.locator('#mg .mgmsg').textContent(),/Mala 1 de 5/);
  for(const [index,label] of airRound(2,5,3).entries()){
    const key=(label-2+3)%3;
    const button=page.locator('.airControls button').nth(key);
    if(index===0)await button.evaluate(b=>{b.click();b.click();});
    else await button.tap();
    await delay(450);
    if(index===0)await page.getByText('Mala 2 de 5',{exact:false}).waitFor();
  }
  await page.locator('#mg[data-phase=result] .mgbtn').waitFor();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.gp_aviacao).records.solo),100);
  await page.locator('#mg[data-phase=result] .mgbtn').tap();
  await page.locator('#airUniform').tap();
  assert.ok(await page.evaluate(()=>GP.state().jogo.aviacao.uniform));

  await page.locator('[data-air=cabine]').tap();
  await page.waitForFunction(()=>GP.state().jogo.acaoPonto('aero-cabine')?.tipo==='aviacao');
  await page.locator('#gFalar').tap();
  await page.locator('#airCabin').tap();
  await page.getByText('Memorize os cinco pedidos', {exact:false}).waitFor();
  await page.locator('.mgGate').tap();
  await page.getByText('Leia os cinco pedidos.',{exact:false}).waitFor();
  await capture('04-cabine-320x568');
  assert.ok(await page.locator('.airControls button').first().isDisabled());
  await page.getByRole('button',{name:'Já memorizei'}).tap();
  await page.getByText('Sirva o pedido do assento 1A.',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Consultar pedido'}).tap();
  await page.getByText('Assento 1A pediu',{exact:false}).waitFor();
  for(const label of airRound(3,5,3)){
    await page.locator('.airControls button').nth(label).tap();
    await delay(450);
  }
  await page.locator('#mg[data-phase=result] .mgbtn').tap();
  assert.equal(await page.evaluate(()=>GP.state().jogo.aviacao.records.cabine),80);
  await page.locator('#sheetClose').tap();

  await station('torre','#airTower');
  await page.locator('.mgGate').tap();
  assert.ok(await page.locator('[data-window]').first().isDisabled());
  const flights=await page.locator('[data-ticket]').evaluateAll(list=>list.map(b=>{
    const m=b.textContent.match(/(CS \d+) · (Pouso|Saída) (\d+)(?:–(\d+))?/);
    return {code:m[1],arrival:m[2]==='Pouso',first:Number(m[3]),last:Number(m[4]||m[3])};
  }));
  function solve(i,slots,chosen){
    if(i===flights.length)return chosen;
    for(let w=1;w<=6;w++){
      const next=towerPlace(flights,slots,i,w);
      if(!next.error){const answer=solve(i+1,next.slots,[...chosen,w]);if(answer)return answer;}
    }
  }
  const board=solve(0,Array(6).fill(null),[]);
  assert.ok(board);
  for(const [i,w] of board.entries()){
    await page.locator('[data-ticket="'+i+'"]').tap();
    assert.ok(await page.locator('[data-window="'+w+'"]').evaluate(b=>b.classList.contains('possible')));
    await page.locator('[data-window="'+w+'"]').tap();
    const outcome=await page.locator('#mg .mgmsg').textContent();
    assert.match(outcome,i===board.length-1?/Quatro voos organizados/:/reservada/,JSON.stringify({i,w,outcome,errors}));
  }
  await page.locator('#mg[data-phase=result] .mgbtn').waitFor();
  await capture('05-torre-320x568');
  assert.equal(await page.evaluate(()=>GP.state().jogo.aviacao.tower),100);
  await page.locator('#mg[data-phase=result] .mgbtn').tap();
  await area('voos');
  await page.locator('#airLivery').selectOption('ouro');
  await station('voo');
  await page.setViewportSize({width:640,height:360});
  await page.clock.install();
  const cdp=await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:200,downloadThroughput:200000,uploadThroughput:100000});
  async function pilot(id,correct=true,mode='career') {
    if (!await page.locator('#sheetClose').isVisible())await page.locator('#gFalar').tap();
    const selector=mode==='daily'?'#airDaily':mode==='practice'?'#airPractice':'[data-air='+id+']';
    await area(mode==='career'?'carreira':'voos');
    await page.locator(selector).tap();
    assert.equal(await page.locator('#mg canvas').evaluate(el=>el.width),300);
    if(correct){
      await page.evaluate(async ({id,mode})=>{
        const {flightRules,airGateTime,dailyFlight,airDay}=await import('./js/aviacao.js');
        const rules=mode==='daily'?dailyFlight(airDay()).rules:flightRules[id];
        const activity=document.querySelector('#mg');
        const ctx=activity.querySelector('canvas').getContext('2d');
        let last=-Infinity,key='';
        const tick=now=>{
          if(!activity.isConnected||activity.dataset.phase==='result'){
            if(key)window.dispatchEvent(new KeyboardEvent('keyup',{key}));
            return;
          }
          if(activity.dataset.phase==='play'&&now-last>=42){
            last=now;
            // Read the two gauges shown to the player. A second physics clock can drift under throttling.
            const time=ctx.getImageData(0,186,300,1).data;
            let width=0;
            while(width<300&&time[width*4]>230)width++;
            const t=width/300;
            const meter=ctx.getImageData(15,42,1,102).data;
            let y=0;
            while(y<102&&(meter[y*4]!==246||meter[y*4+1]!==240||meter[y*4+2]!==221))y++;
            const altitude=(144-42-y)/112;
            const gate=rules.gates.findIndex((_,i)=>t<=airGateTime(i,rules.gates.length)+.004);
            const approach=mode==='practice'||gate<0;
            const aim=approach ? 0.09 : rules.gates[gate];
            const error=aim-altitude;
            const next=t<.14||t>=.885||Math.abs(error)<.039?'':error>0?'ArrowUp':'ArrowDown';
            if(next!==key){
              if(key)window.dispatchEvent(new KeyboardEvent('keyup',{key}));
              if(next)window.dispatchEvent(new KeyboardEvent('keydown',{key:next}));
              key=next;
            }
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },{id,mode});
    }
    await page.locator('.mgGate').tap();
    if(mode==='practice')await page.clock.runFor(6500);
    else {
      await page.clock.runFor(12000);
      if(correct)await capture('05-'+id+'-640x360');
      await page.clock.runFor(15000);
    }
    await page.locator('#mg[data-phase=result]').waitFor();
    assert.match(await page.locator('#mg .mgmsg').textContent(),correct?/Pouso confirmado/:/Arremetida segura/,mode+' · '+id);
    await page.locator('#mg[data-phase=result] .mgbtn').tap();
    if(mode==='career'){
      const score=await page.evaluate(id=>GP.state().jogo.aviacao.records[id]||0,id);
      assert.ok(correct?score>=70:score<70,id+': '+score);
    }
  }
  await pilot('voo',false);
  await pilot('voo',true,'practice');
  await pilot('voo');
  await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await pilot('morro');
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:200,downloadThroughput:200000,uploadThroughput:100000});
  await pilot('enseada');
  await pilot(dailyFlight(airDay()).id,true,'daily');
  assert.ok(await page.evaluate(()=>Object.values(GP.state().jogo.aviacao.days)[0]>=70));

  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await page.locator('#airFree').tap();
  await page.locator('.mgGate').tap();
  await page.clock.runFor(13300);
  assert.ok(await page.evaluate(()=>GP.state().jogo.aviacao.spots.includes('perocao')));
  await page.getByRole('button',{name:'Próximo ponto'}).tap();
  await page.clock.runFor(300);
  assert.ok(await page.getByRole('button',{name:'Voltar à pista'}).isVisible());
  const overflowing=await page.locator('#mg.freeFlight .airControls button').evaluateAll(buttons=>buttons
    .filter(button=>button.scrollWidth>button.clientWidth+1||button.getBoundingClientRect().bottom>innerHeight).map(button=>button.textContent));
  assert.deepEqual(overflowing,[]);
  await capture('06-voo-livre-640x360');
  await page.getByRole('button',{name:'Voltar à pista'}).tap();
  await page.clock.runFor(12000);
  await page.getByRole('button',{name:'Iniciar pouso'}).tap();
  await page.clock.runFor(6000);
  await page.getByText('Pouso no Costa do Sol',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Jogar de novo'}).tap();
  await page.locator('#mg[data-phase=ready]').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>GP.state().jogo.aviacao.landings),1);
  await station('solo','#airClaim');
  assert.ok(await page.evaluate(()=>GP.state().jogo.aviacao.story));
  assert.equal(await page.locator('#airClaim').count(),0);
  await station('cabine','#airTour');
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
  await page.waitForFunction(async()=>{
    const online=await import('./js/online.js'), account=await online.request('/api/state');
    return JSON.parse(account.state.gp_aviacao||'{}').landings===1;
  },{},{polling:600});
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
