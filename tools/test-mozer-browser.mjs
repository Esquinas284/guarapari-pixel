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
 const aceitar=()=>page.getByRole('button',{name:'Aceitar pedido'}).click();
 const snap=async name=>{await page.screenshot({path:path.join(output,name+'.png')});};
 const etapa=n=>page.waitForFunction(e=>document.querySelector('#mg')?.dataset.etapa===e,String(n),{timeout:15000});
 const atual=()=>page.evaluate(()=>document.querySelector('#mg')?.dataset.etapa);
 // unidades de mundo (pizza em 150,103) -> pixels da tela, com a mesma câmera do jogo
 const ponto=async(x,y)=>{const g=await page.evaluate(()=>{const c=document.querySelector('#mg .mgbox>canvas'),r=c.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,s:Math.min(c.width/154,c.height/168)*r.width/c.width};});return [g.x+(x-150)*g.s,g.y+(y-103)*g.s];};
 const ir=async(x,y,steps=1)=>page.mouse.move(...await ponto(x,y),{steps});
 async function pizza(fotos=false){
  const foto=async n=>{if(fotos)await snap(n);};
  await aceitar();await etapa(1);await foto('02-massa');
  await ir(190,103);await page.mouse.down();for(let i=0;i<90&&await atual()==='1';i++){const a=i/12*Math.PI*2;await ir(150+42*Math.cos(a),103+42*Math.sin(a),3);}await page.mouse.up();await etapa(2);await foto('03-molho');
  for(const [x,y] of await page.evaluate(async()=>{const m=await import('./js/mozer.js');return m.SAUCE_ZONES.map(p=>[p.x,p.y]);})){if(await atual()!=='2')break;await page.touchscreen.tap(...await ponto(x,y));}
  await etapa(3);const itens=(await page.locator('.mozerTicket').getAttribute('data-itens')).split(','),n=Number(await page.locator('.mozerTicket').getAttribute('data-fatias'));
  for(const item of itens){await page.locator('[data-ingrediente="'+item+'"]').click();for(let i=0;i<10;i++){const a=(i+.5)*Math.PI/5;await page.touchscreen.tap(...await ponto(150+36*Math.cos(a),103+36*Math.sin(a)));}}
  await foto('04-cobertura');await page.locator('#mg .mgbtn').click();await etapa(4);await page.waitForTimeout(3300);await foto('05-forno');await page.locator('#mg .mgbtn').click();await etapa(5);
  for(let i=0;i<n/2;i++){const a=i*Math.PI*2/n,x=68*Math.cos(a),y=68*Math.sin(a);await ir(150-x,103-y);await page.mouse.down();await ir(150+x,103+y,8);await page.mouse.up();}
  await etapa(6);await foto('06-embalagem');await ir(150,60);await page.mouse.down();await ir(150,165,6);await page.mouse.up();await etapa(7);await foto('07-entrega');
 }
 const salvo=()=>page.waitForFunction(()=>document.querySelector('#mg')?.dataset.salvo==='1',{},{timeout:20000});
 const nota=async()=>Number((await page.locator('.mzNota').innerText()).split('/')[0]);

 // 1) quem chega pelo link do anúncio faz a pizza sem cadastro e sem andar pela cidade
 await page.goto(origin+'/?pizzaria&leve&hora=12&api='+backend,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>Boolean(localStorage.getItem('gp_id')),{},{timeout:20000});
 const checks=await page.evaluate(async()=>{const m=await import('./js/mozer.js'),{buildWorld}=await import('./js/world.js');return {level1:m.nivelMozer(0),level10:m.nivelMozer(100000),route:m.rotaMozer(buildWorld(),{x:50,y:125}).length};});
 assert.equal(checks.level1,1);assert.equal(checks.level10,10);assert.ok(checks.route>0,'rota em ruas reais');
 await page.locator('#mzJa').click();await page.locator('#mg .mozerTicket').waitFor({state:'visible'});await page.waitForTimeout(500);await snap('01-pedido');
 await pizza(true);await page.getByRole('button',{name:/Servir no balcão/}).click();await salvo();await page.waitForTimeout(800);await snap('08-resultado');
 assert.ok(await nota()>=80,'nota da pizza bem feita: '+await nota());
 assert.ok(await page.evaluate(()=>{const b=document.querySelector('.mgbox');return b.scrollWidth<=b.clientWidth;}),'sem rolagem lateral');
 console.log('balcão',await nota());

 // 2) segunda pizza: pausa, entrega pela cidade de verdade e volta para o resultado
 assert.equal(await page.evaluate(()=>Boolean(window.GP)),false,'a cidade só carrega depois da pizza');
 await page.getByRole('button',{name:'Voltar ao salão'}).click();await page.waitForFunction(()=>window.GP?.state().jogo?.dentro?.mozer,{},{timeout:60000});await page.waitForTimeout(900);await snap('08b-salao');
 assert.ok(await page.evaluate(()=>Number(document.querySelector('#gMoedasN').textContent))>0,'moedas da pizza creditadas');
 await page.locator('#gFalar').click();await page.getByRole('button',{name:'Aceitar pedido'}).waitFor();
 await pizza();await page.getByRole('button',{name:'Pausar'}).click();assert.equal(await page.locator('#mg').getAttribute('data-phase'),'paused');await page.getByRole('button',{name:'Retomar'}).click();
 await page.getByRole('button',{name:/Levar ao cliente/}).click();
 await page.waitForFunction(()=>window.GP.state().jogo.mozerDelivery,{},{timeout:15000});await page.waitForTimeout(700);await snap('09-moto-na-cidade');
 assert.equal(await page.evaluate(()=>{const j=window.GP.state().jogo,d=j.mozerDelivery;Object.assign(j.p,{x:d.target.x,y:d.target.y,vx:0,vy:0});return j.encerrarEntregaMozer(true);}),true);
 await salvo();await page.waitForTimeout(500);await snap('10-resultado-entrega');console.log('entrega',await nota());
 const perfil=await page.evaluate(async()=>(await import('./js/online.js')).request('/api/mozer/profile'));assert.equal(perfil.turnos,2,'cada turno conta uma vez');
 assert.equal(errors.length,0,errors.join('\n'));console.log(JSON.stringify({ok:true,route:checks.route,capturas:output}));
}finally{if(browser)await browser.close();web.kill();api.kill();await delay(300);await rm(db,{recursive:true,force:true,maxRetries:8,retryDelay:250}).catch(()=>{});}
