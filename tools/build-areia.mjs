// node tools/build-areia.mjs [--preview] [--sync-only]
// Requires episodios/areia/audio/voz.mp3 and elevenlabs-alignment.json for release.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from '/usr/local/lib/node_modules/playwright-core/index.mjs';
import {SCENES,FPS,DURATION} from '../site/video/areia.timeline.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'episodios/areia');
const audio=path.join(out,'audio');
const site=path.join(root,'site');
const voice=path.join(audio,'voz.mp3');
const alignment=path.join(audio,'elevenlabs-alignment.json');
const syncPath=path.join(site,'video/areia-sync.json');
const preview=process.argv.includes('--preview');
const secondsArg=process.argv.find(a=>a.startsWith('--seconds='));
const fromArg=process.argv.find(a=>a.startsWith('--from='));
const from=fromArg?Number(fromArg.slice(7)):0;
const run=(cmd,args)=>{const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:10_000_000});if(r.status)throw Error(`${cmd}: ${r.stderr?.slice(-1200)}`);return r.stdout};
fs.mkdirSync(audio,{recursive:true});
function makeSync(){
  if(!fs.existsSync(alignment))return null;
  const raw=JSON.parse(fs.readFileSync(alignment,'utf8'));
  const a=raw.alignment||raw.normalized_alignment||raw;
  const chars=a.characters||a.chars, starts=a.character_start_times_seconds||a.character_start_times, ends=a.character_end_times_seconds||a.character_end_times;
  if(!chars?.length||chars.length!==starts?.length||chars.length!==ends?.length)throw Error('Formato do alinhamento ElevenLabs inválido');
  const words=[];let text='',start=null,end=null;
  function flush(){if(text){words.push({text:text.toUpperCase(),start,end});text='';start=null;end=null}}
  chars.forEach((ch,i)=>{if(/\s/.test(ch)){flush();return}if(start===null)start=starts[i];end=ends[i];text+=ch});flush();
  const segments=[];let at=0;
  const clean=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
  for(const s of SCENES){const tokens=s.line.split(/\s+/).filter(Boolean);const n=tokens.length;const group=words.slice(at,at+n);if(group.length!==n)throw Error(`Alinhamento incompleto em ${s.id}: ${group.length}/${n}`);for(let i=0;i<n;i++)if(clean(tokens[i])!==clean(group[i].text))throw Error(`Voz diverge do roteiro em ${s.id}, palavra ${i+1}: ${tokens[i]} / ${group[i].text}`);segments.push({start:group[0].start,end:group.at(-1).end});at+=n}
  if(at!==words.length)console.warn(`Aviso: ${words.length-at} palavras extras no alinhamento`);
  const sync={source:'ElevenLabs alignment',segments,words,duration:words.at(-1).end};fs.writeFileSync(syncPath,JSON.stringify(sync));fs.writeFileSync(path.join(audio,'palavras.json'),JSON.stringify(words,null,2));return sync;
}
const sync=makeSync();
if(process.argv.includes('--sync-only'))process.exit(0);
if(!preview&&(!fs.existsSync(voice)||!sync))throw Error('Release exige voz.mp3 e elevenlabs-alignment.json; use --preview para teste visual sem áudio.');
const duration=secondsArg?Math.min(Number(secondsArg.slice(10)),(sync?sync.duration:DURATION)-from):(sync?sync.duration:DURATION)-from;
let server=spawn('python3',['-m','http.server','8765','--directory',site],{stdio:'ignore'});
await new Promise(r=>setTimeout(r,700));
let browser;
try{
  browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  page.on('pageerror',e=>console.error('PAGE ERROR',e.message));
  page.on('console',m=>{if(m.text().startsWith('rendered '))console.log(m.text())});
  await page.goto('http://127.0.0.1:8765/video/areia.html');
  await page.waitForFunction('window.areiaReady===true');
  await page.evaluate(()=>window.renderAreiaCover());
  await page.locator('canvas').screenshot({path:path.join(out,'capa-areia.png')});
  const suffix=fromArg?`-trecho-${from}s`:'';
  const framesDir=fs.mkdtempSync(path.join(os.tmpdir(),'gp-areia-'));
  try{
    for(let i=0;i<Math.ceil(duration*FPS);i++){
      const data=await page.evaluate(t=>{window.renderAreia(t);return document.querySelector('canvas').toDataURL('image/jpeg',.92).split(',')[1]},from+i/FPS);
      fs.writeFileSync(path.join(framesDir,`${String(i).padStart(5,'0')}.jpg`),Buffer.from(data,'base64'));
      if(i%30===0)console.log(`rendered ${(from+i/FPS).toFixed(0)}s`);
    }
    const mp4=path.join(out,preview?`areia-preview${suffix}-SEM-VOZ.mp4`:'areia-video-com-voz.mp4');
    const args=['-y','-v','error','-framerate',String(FPS),'-i',path.join(framesDir,'%05d.jpg')];
    if(!preview)args.push('-i',voice);
    args.push('-c:v','libx264','-preset','fast','-crf','18','-r',String(FPS),'-pix_fmt','yuv420p');
    if(preview)args.push('-an');else args.push('-c:a','aac','-b:a','192k','-shortest');
    args.push(mp4);run('ffmpeg',args);
    console.log(mp4);
    const streams=JSON.parse(run('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',mp4])).streams;
    const video=streams.find(s=>s.codec_type==='video');
    if(Number(video?.nb_read_frames)!==Math.ceil(duration*FPS))throw Error(`Quadros perdidos: ${video?.nb_read_frames}/${Math.ceil(duration*FPS)}`);
    if(!preview&&!streams.some(s=>s.codec_type==='audio'))throw Error('MP4 sem faixa de áudio');
  }finally{fs.rmSync(framesDir,{recursive:true,force:true})}
}finally{await browser?.close();server.kill()}
