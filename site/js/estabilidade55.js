// Shared active-time clock for minigames and safe police lifecycle helpers.
export function activeClock(source,hidden=false){
 let paused=hidden?source():null,offset=0;
 return {now:()=>Math.max(0,(paused??source())-offset),pause(v){if(v&&paused===null)paused=source();else if(!v&&paused!==null){offset+=Math.max(0,source()-paused);paused=null;}},get paused(){return paused!==null;}};
}
const clock=activeClock(()=>performance.now(),typeof document!=='undefined'&&document.hidden);
let manualPause = false;
const syncPause = () => clock.pause(manualPause || document.hidden);
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', syncPause);
export function pauseActivity(value) {
 manualPause = value;
 syncPause();
}
export const gameNow=()=>clock.now();
export const gameFrame=fn=>requestAnimationFrame(()=>fn(gameNow()));
const num=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
export function normalizePolice(raw,defaults,rankCount){
 const d={...defaults,...obj(raw)};for(const k of ['xp','presos','reforco','perfeitas'])d[k]=num(d[k]);d.pat=Math.min(rankCount-1,num(d.pat));
 d.oc=Object.fromEntries(Object.keys(defaults.oc).map(k=>[k,num(obj(d.oc)[k])]));
 d.perf=Object.fromEntries(Object.keys(defaults.oc).map(k=>[k,num(obj(d.perf)[k])]));
 for(const k of ['medalhas','feitas'])d[k]=[...new Set((Array.isArray(d[k])?d[k]:[]).filter(v=>typeof v==='string'))].slice(-100);
 d.celas=(Array.isArray(d.celas)?d.celas:[]).filter(v=>v&&typeof v.nome==='string'&&v.look&&typeof v.look==='object').slice(-12);
 d.farda=!!d.farda;d.historico=(Array.isArray(d.historico)?d.historico:[]).filter(v=>v&&typeof v.id==='string'&&typeof v.tipo==='string'&&Number.isFinite(v.at)&&Number.isFinite(v.estrelas)).slice(0,25);
 return d;
}
export function pursuitTuning(max,style='easy',highway=false){
 const available=Math.max(30,(Number(max)||100)*(style==='easy'?.78:1));
 return {speed:Math.min(highway?110:88,available*(highway?.76:.69)),radius:style==='easy'?35:30,limit:style==='easy'?150:125,loss:style==='easy'?14:10};
}
export function updateCapture(capture,d,dt,driving,radius,minRadius=0){
 const c=Math.max(0,Math.min(1,Number(capture)||0)),step=Math.max(0,Math.min(.05,Number(dt)||0));
 return Math.max(0,Math.min(1,c+(driving&&d>=minRadius&&d<radius?step/3:driving&&d>=minRadius&&d<radius*1.7?-step*.025:-step*.1)));
}
export function nearestTarget(items,p,r,eligible=()=>true){return items.filter(x=>eligible(x)&&Math.hypot(x.x-p.x,x.y-p.y)<=r).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]||null;}
export function hitWindow(progress,hits){const start=hits<3?.63:.72,end=hits<3?1.2:1.13;return {hit:progress>=start&&progress<=end,perfect:Math.abs(progress-.97)<(hits<3?.10:.07),late:progress>end};}
export function surfSpeed(speed,dt){return Math.min(210,Math.max(110,Number(speed)||110)+Math.max(0,dt)*4.5);}
