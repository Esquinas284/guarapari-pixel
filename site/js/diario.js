// Private, bounded cosmetic activity journal. No currency, XP or ranking changes.
export const DAILY_ACTIVITIES=Object.freeze([
 {id:'explore',icon:'🧭',name:'Conhecer a cidade',desc:'Chegue a um bairro ou ponto de interesse'},
 {id:'social',icon:'💬',name:'Conhecer moradores',desc:'Converse com um morador'},
 {id:'home',icon:'🏠',name:'Vida de bairro',desc:'Visite uma casa ou interaja com seus móveis'},
 {id:'leisure',icon:'🏖️',name:'Curtir a cidade',desc:'Pesque, surfe, encontre uma concha ou jogue frescobol'},
 {id:'photo',icon:'📸',name:'Guardar uma lembrança',desc:'Tire uma foto da cidade'}
]);
const ids=new Set(DAILY_ACTIVITIES.map(x=>x.id));
export const dayKey=(now=Date.now())=>new Date(now-3*3600000).toISOString().slice(0,10);
function validDay(d){return /^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;}
export function normalizeDiary(raw,now=Date.now()){
 const today=dayKey(now),earliest=dayKey(now-29*86400000),out={};
 if(raw&&typeof raw==='object'&&!Array.isArray(raw))for(const [d,v] of Object.entries(raw))if(validDay(d)&&d>=earliest&&d<=today&&Array.isArray(v))out[d]=[...new Set(v.filter(x=>ids.has(x)))];
 return out;
}
export function recordDiary(raw,id,now=Date.now(),reference=now){
 const state=normalizeDiary(raw,reference),d=dayKey(now);if(!ids.has(id)||d>dayKey(reference)||d<dayKey(reference-29*86400000))return state;
 state[d]=[...new Set([...(state[d]||[]),id])];return state;
}
export function activityForEvent(ev){
 if(typeof ev!=='string')return null;
 const k=ev.split(':')[0];
 if(['bairro','visita'].includes(k))return 'explore';
 if(['falar','conversa'].includes(k))return 'social';
 if(k==='casa')return 'home';
 if(['concha','pesca','pescar','fresco30','surf40','carang15','pier','adotar'].includes(k))return 'leisure';
 if(k==='foto')return 'photo';
 return null;
}
export function diaryStats(raw,now=Date.now()){
 const state=normalizeDiary(raw,now),today=state[dayKey(now)]||[],days=Object.values(state).filter(v=>v.length>0).length,complete=Object.values(state).filter(v=>v.length===ids.size).length;
 let streak=0;for(let i=today.length?0:1;i<30;i++){if(!(state[dayKey(now-i*86400000)]||[]).length)break;streak++;}
 return {today,days,complete,streak,week:Array.from({length:7},(_,i)=>{const day=dayKey(now-(6-i)*86400000);return {day,count:(state[day]||[]).length};})};
}
