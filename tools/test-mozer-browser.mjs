import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.GP_PLAYWRIGHT_MODULE || 'playwright');
const root=path.resolve(import.meta.dirname,'..');
const db=await mkdtemp(path.join(tmpdir(),'gp-mozer-'));
const output=process.env.GP_QA_OUTPUT||'/tmp/gua-32-capturas';await mkdir(output,{recursive:true});
const origin='http://127.0.0.1:15478', backend='http://127.0.0.1:15191';
const web=spawn(process.execPath,['server.js'],{cwd:path.join(root,'site'),env:{...process.env,HOST:'127.0.0.1',PORT:'15478'},stdio:'ignore'});
const api=spawn(process.execPath,['multiplayer.mjs'],{cwd:path.join(root,'api'),env:{...process.env,PORT:'15191',ORIGINS:origin,DATA_DIR:db},stdio:'ignore'});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser;
try{
 for(const url of [origin+'/healthz',backend+'/api/saude']){for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break;}catch{}assert.ok(i<79,url);await delay(100);}}
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const viewport = {width:Number(process.env.GP_QA_WIDTH || 390),height:Number(process.env.GP_QA_HEIGHT || 844)};
 const mobile = !process.env.GP_QA_DESKTOP;
 const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const cdp=await page.context().newCDPSession(page);
 if(process.env.GP_QA_CPU_RATE)await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.GP_QA_CPU_RATE)});
 console.log('browser aberto');
 await page.goto(origin+'/?leve&hora=12&api='+backend,{waitUntil:'domcontentloaded'});
 console.log('site aberto');

 const checks=await page.evaluate(async()=>{
  const m=await import('./js/mozer.js'),{buildWorld}=await import('./js/world.js');
  const state={mass:new Set(Array.from({length:12},(_,i)=>i)),sauce:new Set(Array.from({length:197},(_,i)=>i)),toppings:Array.from({length:8},(_,i)=>({item:'queijo',x:180+65*Math.cos((i+.5)*Math.PI/4),y:164+65*Math.sin((i+.5)*Math.PI/4)})),cuts:[0,Math.PI/4,Math.PI/2,3*Math.PI/4],bake:8,turned:true};
  const perfect=m.avaliarTurnoMozer(state,{itens:['queijo']},4,80).result.pontos;
  const wrong=m.avaliarTurnoMozer({...state,toppings:[]},{itens:['queijo']},4,80).result;
  return {level1:m.nivelMozer(0),level10:m.nivelMozer(100000),route:m.rotaMozer(buildWorld(),{x:50,y:125}).length,perfect,wrong};
 });
 assert.equal(checks.level1,1);assert.equal(checks.level10,10);assert.ok(checks.route>0);assert.equal(checks.perfect,100);assert.equal(checks.wrong.certo,false);assert.ok(checks.wrong.pontos<80);
 await page.evaluate(async()=>{const {turnoMozer}=await import('./js/mozer.js');const {buildWorld}=await import('./js/world.js');localStorage.removeItem('gp_mozer');window.mozerRewards=0;const originalRandom=Math.random;Math.random=()=>0;try{turnoMozer({moradores:[{u:'morador_teste',home:{x:50,y:125}}],world:buildWorld(),look:{skin:'#DAA979',hair:'#2B2625'},som:()=>{},recompensa:()=>window.mozerRewards++});}finally{Math.random=originalRandom;}});
 const snap=async name=>page.screenshot({path:path.join(output,name+'.png')});
 const cv=page.locator('#mg .mgbox > canvas'),button=page.locator('#mg .mgbtn');
 const drag=async(x1,y1,x2,y2)=>cv.evaluate((cv,v)=>{const r=cv.getBoundingClientRect(),sc=Math.min(r.width/360,r.height/320),send=(type,x,y,buttons)=>cv.dispatchEvent(new PointerEvent(type,{pointerId:1,button:0,buttons,bubbles:true,cancelable:true,clientX:r.left+(r.width-360*sc)/2+x*sc,clientY:r.top+(r.height-320*sc)/2+y*sc}));send('pointerdown',v[0],v[1],1);send('pointermove',v[2],v[3],1);send('pointerup',v[2],v[3],0);},[x1,y1,x2,y2]);
 await snap('01-pedido');
 const start=page.locator('#mg .mgGate').first();
 if(mobile)await start.tap();else await start.press('Enter');
 for(let i=0;i<12;i++){const a=i*Math.PI*2/12;await drag(180,164,180+110*Math.cos(a),164+110*Math.sin(a));}
 await snap('02-massa');await button.click();
 for(let y=-77;y<=77;y+=18)await drag(180-75,164+y,180+75,164+y);
 await snap('03-molho');await button.click();
 await page.locator('#mg .mz-tools [data-item="queijo"]').click();
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;await drag(180+32*Math.cos(a),164+32*Math.sin(a),180+72*Math.cos(a),164+72*Math.sin(a));}
 await snap('04-cobertura');await button.click();
 const renderedFrames=await page.evaluate(()=>new Promise(resolve=>{
  const proto=CanvasRenderingContext2D.prototype, original=proto.clearRect;
  const start=performance.now();
  let frames=0;
  proto.clearRect=function(...args){
   if(this.canvas.matches('#mg.mozerV2 .mgbox > canvas'))frames++;
   return original.apply(this,args);
  };
  setTimeout(()=>{proto.clearRect=original;resolve({frames,seconds:(performance.now()-start)/1000});},3000);
 }));
 await page.getByRole('button',{name:'Girar pizza'}).click();
 console.log(JSON.stringify({ovenDrawsPerSecond:Math.round(renderedFrames.frames/renderedFrames.seconds),viewport,cpuThrottle:Number(process.env.GP_QA_CPU_RATE || 1)}));
 await page.getByRole('button',{name:'Pausar',exact:true}).click();await page.waitForTimeout(1500);await page.getByRole('button',{name:'Retomar',exact:true}).click();
 await page.waitForTimeout(4800);await snap('05-forno');await button.click();
 for(let i=0;i<4;i++){const a=i*Math.PI/4;await drag(180-100*Math.cos(a),164-100*Math.sin(a),180+100*Math.cos(a),164+100*Math.sin(a));}
 await snap('06-corte');await button.click();await snap('07-caixa');await button.click();await snap('07b-caixa-com-pizza');await button.click();
 await page.getByRole('button',{name:/Entregar de moto/}).click();await snap('08-moto');
 // ArrowUp moves along the path; at each bend the actual path determines the direction.
 await page.keyboard.down('ArrowUp');
 for(let i=0;i<800;i++){
   if(await page.locator('#mg .mz-result').isVisible())break;
   const turn=await page.locator('#mg .mz-tools button[data-turn="required"]').getAttribute('data-direction',{timeout:100}).catch(()=>null);
   if(turn)await page.keyboard.press(turn==='left'?'ArrowLeft':'ArrowRight');
   await page.waitForTimeout(100);
 }
 await page.keyboard.up('ArrowUp');
 await page.locator('#mg .mz-result').waitFor({state:'visible',timeout:5000});await snap('09-resultado');
 const saved=await page.evaluate(()=>({rewards:window.mozerRewards,progress:JSON.parse(localStorage.getItem('gp_mozer')||'{}')}));
 assert.equal(saved.rewards,1);assert.equal(saved.progress.turnos,1);assert.ok(saved.progress.xp>0);
 await button.click();assert.equal(await page.locator('#mg').count(),0);
 await page.evaluate(async()=>{const {turnoMozer}=await import('./js/mozer.js');turnoMozer({recompensa:()=>window.mozerRewards++});});
 await page.locator('#mg .mgGate').first().click();
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('#mg').count(),0);
 assert.equal(await page.evaluate(()=>window.mozerRewards),1);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('gp_mozer'))),saved.progress);
 assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({ok:true,checks,capturas:output}));
}finally{if(browser)await browser.close();web.kill();api.kill();await rm(db,{recursive:true,force:true});}
