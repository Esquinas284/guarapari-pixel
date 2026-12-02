import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const errors=[],ids=[];
try{
  for(const [url,width,height]of (process.env.GP_TEST_URLS?process.env.GP_TEST_URLS.split(',').map(url=>[url,390,844]):[['https://guaraparipixel.vercel.app/',390,844],['https://esquinas284.github.io/guarapari-pixel/',430,932]])){
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#loading').waitFor({state:'detached',timeout:45000});
    const result=await page.evaluate(async()=>{const state=window.GP.state(),m=await import('./js/online.js'),health=await m.request('/api/saude'),ranking=await m.request('/api/ranking'),account=await m.request('/api/state');return {population:state.city.populacao,residents:state.city.moradores.length,health:health.ok,ranking:Array.isArray(ranking.top),accountId:account.id,onlineLabel:document.querySelector('#onlineStatus').textContent};});
    ids.push(result.accountId);assert.ok(result.residents>250);assert.equal(result.health,true);assert.equal(result.ranking,true);assert.ok(!result.onlineLabel.includes('Offline'));
    if(url.includes('vercel')){const r=await fetch(url+'api/saude');assert.equal(r.status,200);assert.equal((await r.json()).ok,true);await page.screenshot({path:path.resolve(import.meta.dirname,'../site/qa-production-mobile.png')});}
    console.log(JSON.stringify({url,...result}));await context.close();
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({productionMobile:true,publicScoresInserted:0,consoleErrors:errors,cleanupAccounts:ids}));
}finally{await browser.close();}
