import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
const {chromium}=await import(process.env.GP_PLAYWRIGHT_MODULE||'/usr/local/lib/node_modules/playwright-core/index.mjs');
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
 const executablePath=process.env.GP_CHROMIUM_PATH||(!process.env.GP_PLAYWRIGHT_MODULE?'/usr/bin/chromium':undefined);
 browser=await chromium.launch({executablePath,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 console.log('browser aberto');
 await page.goto(origin+'/?leve&hora=12&api='+backend,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>Boolean(localStorage.getItem('gp_id')),{},{timeout:20000});
 console.log('site aberto');
 const checks=await page.evaluate(async()=>{const m=await import('./js/mozer.js'),{buildWorld}=await import('./js/world.js');return {level1:m.nivelMozer(0),level10:m.nivelMozer(100000),route:m.rotaMozer(buildWorld(),{x:50,y:125}).length,score:m.pontuarMozer({pedido:{itens:['queijo']},escolhidos:['queijo'],massa:12,molho:13,forno:.6,cortes:8,tempo:50,delivery:true}).pontos};});
 assert.equal(checks.level1,1);assert.equal(checks.level10,10);assert.ok(checks.route>0,'rota em ruas reais');assert.equal(checks.score,100);
 console.log('regras verificadas',checks);
 await page.evaluate(async()=>{const {turnoMozer}=await import('./js/mozer.js');const {buildWorld}=await import('./js/world.js');turnoMozer({moradores:[{u:'morador_teste',home:{x:50,y:125}}],world:buildWorld(),look:{skin:'#DAA979',hair:'#2B2625'},som:()=>{}});});
 console.log('turno aberto');
 const snap=async name=>{await page.screenshot({path:path.join(output,name+'.png')});};
 const tap=async(x,y)=>{await page.locator('#mg .mgbox > canvas').scrollIntoViewIfNeeded();const r=await page.locator('#mg .mgbox > canvas').boundingBox();await page.touchscreen.tap(r.x+x*r.width/300,r.y+y*r.height/190);};
 await page.locator('#mg .mozerTicket').waitFor({state:'visible'});
 await snap('01-pedido');await page.locator('#mg .mgbox > .mgGate').first().click();
 const drag=async(points)=>{const cv=page.locator('#mg .mgbox > canvas');await cv.scrollIntoViewIfNeeded();const b=await cv.boundingBox();const pt=p=>[b.x+p[0]*b.width/300,b.y+p[1]*b.height/190];await page.mouse.move(...pt(points[0]));await page.mouse.down();for(const p of points.slice(1))await page.mouse.move(...pt(p),{steps:4});await page.mouse.up();};
 await snap('02-massa');await drag(Array.from({length:14},(_,i)=>{const a=(i+.5)*Math.PI*2/12;return [150+50*Math.cos(a),103+50*Math.sin(a)];}));
 await page.getByText('Etapa 3/8 · MOLHO',{exact:true}).waitFor();await snap('03-molho');
 const zones=await page.evaluate(async()=>{const m=await import('./js/mozer.js');return m.SAUCE_ZONES.map(p=>[p.x,p.y]);});for(const p of zones){if(await page.getByText('Etapa 4/8 · COBERTURA',{exact:true}).isVisible())break;await tap(...p);}
 await page.getByText('Etapa 4/8 · COBERTURA',{exact:true}).waitFor();
 const ticket=await page.locator('.mozerTicket').innerText();const ingredients=ticket.split(' · ').at(-1).split(', ');
 for(const item of ingredients){await page.locator('[data-ingrediente="'+item+'"]').click();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;await tap(150+34*Math.cos(a),103+34*Math.sin(a));}}
 await snap('04-cobertura');await page.locator('#mg .mgbtn').click();await page.waitForTimeout(3500);await snap('05-forno');await page.locator('#mg .mgbtn').click();
 const n=ticket.includes('24 fatias')?24:8;
 const canvas=page.locator('#mg .mgbox > canvas');await canvas.scrollIntoViewIfNeeded();const box=await canvas.boundingBox();
 for(let i=0;i<n/2;i++){const a=i*Math.PI*2/n,x=60*Math.cos(a),y=60*Math.sin(a);await page.mouse.move(box.x+(150+x)*box.width/300,box.y+(103+y)*box.height/190);await page.mouse.down();await page.mouse.move(box.x+(150-x)*box.width/300,box.y+(103-y)*box.height/190,{steps:8});await page.mouse.up();}
 await snap('06-embalagem');await drag([[150,40],[150,68],[150,103],[150,142]]);await page.getByText('Etapa 8/8 · ENTREGA',{exact:true}).waitFor();await snap('07-entrega');await page.waitForTimeout(1500);await page.getByRole('button',{name:'Servir no balcão'}).click();
 await page.getByText('Compartilhar resultado',{exact:true}).waitFor({state:'visible'});
 await snap('08-resultado-preconfirmacao');
 try{await page.getByText(/ranking confirmado/).waitFor({state:'visible',timeout:20000});}catch(e){console.log('Resultado:',await page.locator('#mg .mgmsg').innerText());throw e;}
 await snap('09-resultado');
 assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({ok:true,route:checks.route,capturas:output}));
}finally{if(browser)await browser.close();web.kill();api.kill();await rm(db,{recursive:true,force:true});}
