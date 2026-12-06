import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '/usr/local/lib/node_modules/playwright-core/index.mjs';
const output=process.env.GP_QA_OUTPUT||'/tmp/gua-32-capturas';await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 console.log('browser aberto');
 await page.goto('http://127.0.0.1:15478/?leve&hora=12&api=http://127.0.0.1:15191',{waitUntil:'domcontentloaded'});
 console.log('site aberto');
 const checks=await page.evaluate(async()=>{const m=await import('./js/mozer.js'),{buildWorld}=await import('./js/world.js');return {level1:m.nivelMozer(0),level10:m.nivelMozer(100000),route:m.rotaMozer(buildWorld(),{x:50,y:125}).length,score:m.pontuarMozer({pedido:{itens:['queijo']},escolhidos:['queijo'],massa:12,molho:13,forno:.6,cortes:8,tempo:50,delivery:true}).pontos};});
 assert.equal(checks.level1,1);assert.equal(checks.level10,10);assert.ok(checks.route>0,'rota em ruas reais');assert.ok(checks.score>80);
 console.log('regras verificadas',checks);
 await page.evaluate(async()=>{const {turnoMozer}=await import('./js/mozer.js');const {buildWorld}=await import('./js/world.js');turnoMozer({moradores:[{u:'morador_teste',home:{x:50,y:125}}],world:buildWorld(),look:{skin:'#DAA979',hair:'#2B2625'},som:()=>{}});});
 console.log('turno aberto');
 const snap=async name=>{await page.screenshot({path:path.join(output,name+'.png')});};
 const tap=async(x,y)=>{await page.locator('#mg canvas').evaluate((cv,{x,y})=>{const r=cv.getBoundingClientRect();cv.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,button:0,bubbles:true,cancelable:true,clientX:r.left+x*r.width/300,clientY:r.top+y*r.height/190}));},{x,y});};
 await snap('01-pedido');await page.locator('#mg .mgGate').first().click();
 for(let stage=0;stage<2;stage++){for(let i=0;i<10;i++){const a=(i+.5)*Math.PI*2/12;await tap(150+50*Math.cos(a),103+50*Math.sin(a));}await snap(stage?'03-molho':'02-massa');}
 await tap(20,165);await tap(135,100);await snap('04-cobertura');await page.locator('#mg .mgbtn').click();await page.waitForTimeout(3300);await snap('05-forno');await page.locator('#mg .mgbtn').click();
 for(let i=0;i<24;i++){const a=(i+.5)*Math.PI*2/24;await tap(150+50*Math.cos(a),103+50*Math.sin(a));}
 await snap('06-corte');await snap('07-entrega');await tap(220,110);await page.waitForTimeout(1000);await snap('08-moto');
 assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({ok:true,route:checks.route,capturas:output}));
}finally{await browser.close();}
