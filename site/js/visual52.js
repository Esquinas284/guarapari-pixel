// Rendering-only helpers. Never change map geometry, ownership or progression.
export const GRAPHICS=Object.freeze({
 auto:{label:'Automático',desc:'Adapta a resolução ao aparelho'},
 leve:{label:'Leve',desc:'30 FPS, menor resolução e menos efeitos'},
 alta:{label:'Alto',desc:'Até 60 FPS, fachadas HD e iluminação completa'}
});
export function graphicMode(v){return Object.hasOwn(GRAPHICS,v)?v:'auto';}
export function graphicSettings(mode,{memory=8,cores=8,mobile=false,dpr=1}={}){
 const m=graphicMode(mode),light=m==='leve'||(m==='auto'&&(memory<=3||cores<=4));
 return {light,ratio:Math.min(light?1.5:mobile?2:3,Math.max(1,Number(dpr)||1)),fps:light?30:60,npcHz:light?15:30};
}
export function cameraTarget(p,w,h,z){
 const driving=['carro','bike','cavalo','jet'].includes(p.modo),vx=Number(p.vx)||0,vy=Number(p.vy)||0;
 const lead=driving?.19:.075,limit=Math.min(20,w/z*.13,h/z*.13);
 const dx=Math.max(-limit,Math.min(limit,vx*lead)),dy=Math.max(-limit,Math.min(limit,vy*lead));
 return {x:p.x-w/2/z+dx,y:p.y-h*(w<760?.47:.48)/z+dy};
}
export function smoothCamera(from,to,dt){
 const k=1-Math.exp(-9*Math.max(0,Math.min(.1,Number(dt)||0)));return from+(to-from)*k;
}
export function windowIndex(windows,size=64){
 const map=new Map();for(const p of windows||[]){if(!Number.isFinite(p?.[0])||!Number.isFinite(p?.[1]))continue;const key=Math.floor(p[0]/size)+','+Math.floor(p[1]/size);if(!map.has(key))map.set(key,[]);map.get(key).push(p);}return {map,size};
}
export function visibleWindows(index,v,pad=22){
 if(!index||!v)return [];const {map,size}=index,out=[];
 for(let y=Math.floor((v.y-pad)/size);y<=Math.floor((v.y+v.h+pad)/size);y++)for(let x=Math.floor((v.x-pad)/size);x<=Math.floor((v.x+v.w+pad)/size);x++)for(const p of map.get(x+','+y)||[])if(p[0]>=v.x-pad&&p[0]<=v.x+v.w+pad&&p[1]>=v.y-pad&&p[1]<=v.y+v.h+pad)out.push(p);
 return out;
}
export function facadeStyle(seed,floors){const v=Math.abs(Number(seed)||0)%5;return {awning:v===1&&floors===1,balcony:v===2&&floors>1,entryLamp:v!==4,planter:v===0||v===3};}
