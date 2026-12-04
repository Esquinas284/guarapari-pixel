import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(import.meta.dirname,'..'),dir=await mkdtemp(path.join(tmpdir(),'gp-browser-'));
const api=spawn(process.execPath,['multiplayer.mjs'],{cwd:path.join(root,'api'),env:{...process.env,PORT:'15191',DATA_DIR:dir,ORIGINS:'http://127.0.0.1:15178'},stdio:'ignore'});
const site=spawn(process.execPath,['server.js'],{cwd:path.join(root,'site'),env:{...process.env,PORT:'15178',HOST:'127.0.0.1'},stdio:'ignore'});
let browser;const errors=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
  for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:15191/health')).ok&&(await fetch('http://127.0.0.1:15178/')).ok)break;}catch{}await sleep(100);}
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const a=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),b=await browser.newContext({viewport:{width:430,height:932},isMobile:true,hasTouch:true});
  const pa=await a.newPage(),pb=await b.newPage();for(const p of [pa,pb])p.on('pageerror',e=>errors.push(e.message));
  const url='http://127.0.0.1:15178/?api=http://127.0.0.1:15191';
  await Promise.all([pa.goto(url),pb.goto(url)]);
  for(const p of [pa,pb]){await p.waitForFunction(()=>window.GP?.ready);await p.locator('#loading').waitFor({state:'detached'});}
  async function enter(p,name){await p.locator('#bJogar').click({force:true});await p.locator('.qvis summary').click();await p.locator('#qNome').fill(name);await p.locator('#qVis').click();await p.locator('#loading').waitFor({state:'detached'});await p.waitForFunction(()=>document.body.classList.contains('jogando'));}
  await enter(pa,'Teste A');await enter(pb,'Teste B');await sleep(1500);
  for (const page of [pa,pb]) {
    if (await page.locator('#sheet:not(.hidden) .close, #sheet:not(.hidden) #sheetClose').first().isVisible()) {
      await page.locator('#sheet:not(.hidden) .close, #sheet:not(.hidden) #sheetClose').first().click();
    } else if (await page.locator('#sheet:not(.hidden)').isVisible()) await page.keyboard.press('Escape');
  }
  await pa.waitForFunction(()=>document.querySelector('#onlineStatus').textContent.includes('2 online'));
  await pa.evaluate(()=>{const g=window.GP.state().jogo;g.setLook({...g.p.look,shirt:'#FF3C38'});});
  await pb.evaluate(()=>{const g=window.GP.state().jogo;g.setLook({...g.p.look,shirt:'#2EC4B6'});});
  await pb.waitForFunction(async()=>{const m=await import('./js/online.js');return m.presence().players[0]?.look.shirt==='#FF3C38';});
  const before=await pa.evaluate(()=>window.GP.state().jogo.p.y);await pa.keyboard.down('ArrowDown');await sleep(800);await pa.keyboard.up('ArrowDown');
  const after=await pa.evaluate(()=>window.GP.state().jogo.p.y);assert.notEqual(after,before);
  await pb.waitForFunction(async y=>Math.abs((await import('./js/online.js')).presence().players[0]?.y-y)<1,after);
  const recovery=await pa.evaluate(()=>localStorage.getItem('gp_online_recovery'));
  const position=await pa.evaluate(async()=>{const {save}=await import('./js/online.js');localStorage.setItem('gp_inv',JSON.stringify({sardinha:2}));await save(true);return JSON.parse(localStorage.getItem('gp_pos'));});assert.ok(position.x>0);
  await pa.screenshot({path:path.join(root,'site/qa-multiplayer-mobile.png')});
  await pa.locator('#gEu').click();await pa.locator('#eRank').click();await pa.locator('#rkLista .rank').first().waitFor();
  await pa.reload();await pa.locator('#loading').waitFor({state:'detached'});assert.equal(await pa.evaluate(()=>JSON.parse(localStorage.getItem('gp_inv')).sardinha),2);
  const oldAccount=await pa.evaluate(()=>JSON.parse(localStorage.getItem('gp_id')));await pa.evaluate(()=>localStorage.setItem('gp_online','expired-session'));await pa.reload();await pa.locator('#loading').waitFor({state:'detached'});assert.equal(await pa.evaluate(()=>JSON.parse(localStorage.getItem('gp_id'))),oldAccount);
  await a.setOffline(true);await pa.evaluate(async()=>{localStorage.setItem('gp_inv',JSON.stringify({sardinha:3}));await (await import('./js/online.js')).save(true);});await pa.goto('about:blank');await a.setOffline(false);await pa.goto(url);await pa.locator('#loading').waitFor({state:'detached'});assert.equal(await pa.evaluate(()=>JSON.parse(localStorage.getItem('gp_inv')).sardinha),3);await pa.evaluate(async()=>{await (await import('./js/online.js')).save(true);});
  await pb.locator('#onlineStatus').click();await pb.locator('#onlineAccount').click();await pb.locator('#accountCode').fill(recovery);await Promise.all([pb.waitForNavigation({waitUntil:'domcontentloaded'}),pb.locator('#recoverAccount').click()]);await pb.locator('#loading').waitFor({state:'detached'});assert.equal(await pb.evaluate(()=>JSON.parse(localStorage.getItem('gp_inv')).sardinha),3);
  await pa.evaluate(async()=>{const {request}=await import('./js/online.js');const r=await request('/api/ranking');if(!Array.isArray(r.top))throw Error('ranking');});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({mobileContexts:2,presence:true,movement:true,distinctAppearance:true,reloadPersistence:true,crossDeviceRecovery:true,inventory:true,ranking:true,consoleErrors:errors,screenshot:'site/qa-multiplayer-mobile.png'}));
}finally{await browser?.close();api.kill();site.kill();await sleep(300);await rm(dir,{recursive:true,force:true});}
