export const searchKey=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function findResidents(items,query,describe=()=>'',mode='all',favorites=[],visible=[]){
 const q=searchKey(query).replace(/^@/,'');const fav=new Set(favorites.map(x=>searchKey(x).replace(/^@/,''))),on=new Set(visible.map(x=>searchKey(x).replace(/^@/,'')));
 const words=q.split(/\s+/).filter(Boolean);
 return items.map((m,i)=>{const u=searchKey(m.u),n=searchKey(m.n),extra=searchKey(describe(m)),combined=[u,n,extra].join(' ');
 const rank=!q?0:u===q?0:n===q?1:u.startsWith(q)?2:n.startsWith(q)?3:u.includes(q)?4:n.includes(q)?5:6;
 return {m,i,u,rank,match:words.every(w=>combined.includes(w))};}).filter(x=>x.match&&(mode!=='favorites'||fav.has(x.u))&&(mode!=='online'||on.has(x.u))&&(mode!=='houses'||!!x.m.home)).sort((a,b)=>a.rank-b.rank||b.i-a.i).map(x=>x.m);
}
export function photoCrop(width,height,point,ratio=.8){
 if(![width,height,ratio].every(v=>Number.isFinite(v)&&v>0))return null;
 const h=Math.min(height,width/ratio),w=h*ratio,px=Number.isFinite(point?.x)?point.x:width/2,py=Number.isFinite(point?.y)?point.y:height/2;
 return {x:Math.max(0,Math.min(width-w,px-w/2)),y:Math.max(0,Math.min(height-h,py-h/2)),w,h};
}
export function isPublicPeer(p){return !!p&&(!p.room||p.room==='city')&&Number.isFinite(p.x)&&Number.isFinite(p.y);}

export function cleanPlaces(raw){
 return Array.isArray(raw)?[...new Set(raw.filter(x=>typeof x==='string'&&/^[a-z0-9_-]{1,48}$/.test(x)))].slice(0,30):[];
}
export function togglePlace(raw,id){
 const out=cleanPlaces(raw);if(!cleanPlaces([id]).length)return out;
 return out.includes(id)?out.filter(x=>x!==id):[id,...out].slice(0,30);
}
export function routeDistance(from,points){
 if(!Number.isFinite(from?.x)||!Number.isFinite(from?.y))return 0;
 let prev=from,total=0;for(const p of points||[]){if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))continue;total+=Math.hypot(p.x-prev.x,p.y-prev.y);prev=p;}return total;
}
export function segmentFree(a,b,free,spacing=2){
 if(![a?.x,a?.y,b?.x,b?.y].every(Number.isFinite)||typeof free!=='function')return false;
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/Math.max(.25,spacing)));
 for(let k=1;k<=n;k++)if(!free(a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n))return false;return true;
}

export function stableSnapshot(storage){
 const keys=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&/^gp_[a-z0-9_]{1,48}$/.test(k)&&!(/token|recovery|online|transfer/.test(k)))keys.push(k);}
 const out={};for(const k of keys.sort()){const v=storage.getItem(k);if(typeof v==='string')out[k]=v;}return out;
}
export function sameSession(expected,current){return expected.token===current.token&&expected.id===current.id&&!current.stopped;}
export function nearestWithin(items,p,r){
 return (items||[]).filter(x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y)).map(x=>({x,d:Math.hypot(x.x-p.x,x.y-p.y)})).filter(x=>x.d<r).sort((a,b)=>a.d-b.d).map(x=>x.x);
}

export function onceResult(fn){let done=false;return (...args)=>{if(done)return false;done=true;fn(...args);return true;};}
export function objectRecord(v){return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}
export function nonnegative(v){return Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;}
export function validList(v){return Array.isArray(v)?v:[];}
export function citySignature(c){
 return JSON.stringify([c.atualizado_em,c.populacao,c.eleicao,c.fundados_iniciais,(c.moradores||[]).map(m=>[m.u,m.n,m.s,m.b,m.p,m.pt,m.c,m.v,m.look,m.fundador,m.d])]);
}

const DURABLE_SAVE = /^(gp_(mozer|aviacao|xp|moedas|carreira|comprados|quests|inv|album|pet|peixes|conchas|tesouro|looks|patrimonio|eco(?:_.+)?))$/;
export function saveStartupChoice(cloud,meta,local,hydrated) {
 const remote=objectRecord(cloud.state);
 if(meta?.id===cloud.id&&meta.version===cloud.version)return 'keep';
 if(!Object.keys(remote).length)return meta?.id&&meta.id!==cloud.id&&cloud.u?'choose':'keep';
 if(Object.keys(remote).length===Object.keys(local).length&&Object.entries(remote).every(([key,value])=>local[key]===value))return 'keep';
 let savedLocal={};
 try{savedLocal=objectRecord(JSON.parse(meta?.last||'{}'));}catch{}
 const pending=Object.keys(local).some(key=>DURABLE_SAVE.test(key)&&local[key]!==savedLocal[key]&&local[key]!==remote[key]);
 return hydrated||pending?'choose':'apply';
}
