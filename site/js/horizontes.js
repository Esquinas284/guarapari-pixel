// Permanent, optional exploration. All checkpoints require actual proximity, no XP/coin payout.
export const GARAGE_IDS=Object.freeze(['bike','popular','esportivo','suv','classico','supercarro']);
export const CAR_IDS=Object.freeze(GARAGE_IDS.filter(x=>x!=='bike'));
export const DECOR=Object.freeze({
 original:{name:'Original',level:1,wall:null,floor:null,accent:null},
 coastal:{name:'Resort litorâneo',level:5,wall:'#CFEBE9',floor:['#DED6BE','#CFC7AC'],accent:'#397E93'},
 urban:{name:'Loft urbano',level:9,wall:'#BBCBD4',floor:['#8295A2','#718592'],accent:'#354A60'},
 tropical:{name:'Jardim tropical',level:12,wall:'#D6E7C6',floor:['#B9A17B','#A78D67'],accent:'#4B8963'},
 royal:{name:'Suíte imperial',level:20,wall:'#F0DEC0',floor:['#96705A','#835D49'],accent:'#8B5368'},
 neon:{name:'Estúdio gamer',level:15,wall:'#ACB2CB',floor:['#5B647C','#4B5369'],accent:'#8D68B4'}
});
export const TOURS=Object.freeze({
 litoral:{name:'Rota do litoral',icon:'🌊',desc:'Do píer à praia e aos esportes da orla.',stops:['barco','corrida','jet','surf']},
 cultura:{name:'Circuito cultural',icon:'🏛️',desc:'Conheça os espaços públicos e históricos.',stops:['praca-encontro','mirante','museu','gotham']},
 sabores:{name:'Sabores capixabas',icon:'🍲',desc:'Siga a cadeia de alimentos da cidade.',stops:['lavoura','mercado','cozinha','quadro']},
 cidade:{name:'Guarapari em movimento',icon:'🚘',desc:'Explore serviços, transporte e convivência.',stops:['showroom','agencia','qg','praca-encontro']}
});
export function tourPoints(id,points){const tour=Object.hasOwn(TOURS,id)?TOURS[id]:null;if(!tour)return [];return tour.stops.map(k=>points.find(p=>p.id===k)).filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y));}
export function cleanTour(raw){const r=raw&&typeof raw==='object'?raw:{},done={};for(const id of Object.keys(TOURS)){const s=Array.isArray(r.done?.[id])?r.done[id]:[];done[id]=TOURS[id].stops.filter(k=>s.includes(k));}return {active:Object.hasOwn(TOURS,r.active)?r.active:null,done};}
export function nextTour(raw,points){const r=cleanTour(raw);if(!r.active)return null;return tourPoints(r.active,points).find(p=>!r.done[r.active].includes(p.id))||null;}
export function stampTour(raw,points,p,allowed){const r=cleanTour(raw),q=nextTour(r,points);if(!allowed||!q||!p||p.modo!=='pe'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.hypot(q.x-p.x,q.y-p.y)>Math.min(15,q.limite||12))return null;r.done[r.active].push(q.id);return r;}
export function safeVisit(q,walkable){for(const d of [0,3,6,9,12,15])for(let i=0;i<(d?12:1);i++){const a=i*Math.PI/6,x=q.x+Math.cos(a)*d,y=q.y+Math.sin(a)*d;if(walkable(x,y))return {x,y};}return {x:q.x,y:q.y};}
export function decorRoom(room,id){const d=Object.hasOwn(DECOR,id)?DECOR[id]:DECOR.original;if(d.wall){room.parede=d.wall;room.piso=d.floor.slice();for(const f of room.moveis)if(['tapete','sofa','cama'].includes(f.tipo))f.cor=d.accent;}room.decor=id;return room;}
