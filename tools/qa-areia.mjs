// node tools/qa-areia.mjs: 1 quadro por segundo + checagem de zonas seguras.
import fs from 'node:fs';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from '/usr/local/lib/node_modules/playwright-core/index.mjs';
import {DURATION,SCENES} from '../site/video/areia.timeline.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'episodios/areia');const frames=path.join(out,'qa-frames');fs.mkdirSync(frames,{recursive:true});
const boxes=[
  {name:'títulos',x:80,y:300,w:920,h:390},
  {name:'legenda',x:80,y:1375,w:920,h:120},
  {name:'decisão',x:90,y:1130,w:900,h:245},
  {name:'seguir',x:170,y:1200,w:740,h:110},
];
for(const b of boxes){if(b.x<70||b.x+b.w>1000||b.y+b.h>1500)throw Error(`Zona insegura: ${b.name}`)}
for(const name of ['decisão','seguir']){const b=boxes.find(v=>v.name===name),sub=boxes.find(v=>v.name==='legenda');if(b.y+b.h>sub.y)throw Error(`${name} invade legenda`)}
if(SCENES[0].id!=='mao'||SCENES.at(-1).id!=='loop')throw Error('Loop não retorna à mão de areia');
const server=spawn('python3',['-m','http.server','8765','--directory',path.join(root,'site')],{stdio:'ignore'});
await new Promise(r=>setTimeout(r,600));
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{const page=await browser.newPage({viewport:{width:540,height:960},deviceScaleFactor:1});page.on('pageerror',e=>{throw e});await page.goto('http://127.0.0.1:8765/video/areia.html');await page.waitForFunction('window.areiaReady===true');for(let t=0;t<DURATION;t++){await page.evaluate(t=>window.renderAreia(t),t);await page.locator('canvas').screenshot({path:path.join(frames,`${String(t).padStart(2,'0')}.png`)})}}
finally{await browser.close();server.kill()}
const images=Array.from({length:DURATION},(_,i)=>path.join(frames,`${String(i).padStart(2,'0')}.png`));
const r=spawnSync('montage',[...images,'-thumbnail','162x288','-tile','7x6','-geometry','+4+4',path.join(out,'grade-1qps.jpg')],{encoding:'utf8'});
if(r.status)throw Error(r.stderr);
fs.writeFileSync(path.join(out,'qa-video-layout.json'),JSON.stringify({checkedAt:new Date().toISOString(),frames:DURATION,boxes,sceneCount:SCENES.length,loop:true,pass:true},null,2));
console.log(path.join(out,'grade-1qps.jpg'));
