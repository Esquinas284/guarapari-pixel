import {MAP_W,MAP_H,TS,LANDMARKS} from './config.js';
import {T,rodoviaInicio,rodoviaFim} from './world.js';
import {desenharCarroHD} from './veiculos.js';
const H=MAP_H*TS,wrap=(v,n)=>((v%n)+n)%n;
const COLORS=['#C8553D','#E8EDF0','#3287B3','#3D4352','#27AE60','#E3B34F'];
export const PAINTS=Object.freeze({red:'#E63946',blue:'#2E86C1',black:'#343842',white:'#F2F2F2',green:'#27AE60',gold:'#C99C46',purple:'#8E6CCF'});
export function carPaint(id,k){return Object.hasOwn(PAINTS,k)?PAINTS[k]:({esportivo:PAINTS.red,supercarro:PAINTS.gold,classico:PAINTS.white,suv:PAINTS.black}[id]||PAINTS.blue);}
export function signalPhase(t,id=0){const s=wrap(t+id*4,24);return s<13?'green':s<15?'amber':'red';}
export function laneX(y,lane){const k=Math.max(0,Math.min(MAP_H-1,Math.floor(y/TS)));return (rodoviaInicio(k)+lane+.5)*TS;}
export function junctions(w){const out=[];let a=-1;for(let y=0;y<=MAP_H;y++){const l=rodoviaInicio(Math.min(y,MAP_H-1)),r=rodoviaFim(Math.min(y,MAP_H-1));const cross=y<MAP_H&&((w.get(l-1,y)===T.STREET&&w.eixo?.[y*MAP_W+l-1]===1)||(w.get(r+1,y)===T.STREET&&w.eixo?.[y*MAP_W+r+1]===1));if(cross&&a<0)a=y;if(!cross&&a>=0){if(y-a>=2)out.push({id:out.length,y0:a*TS,y1:y*TS});a=-1;}}return out;}
export function makeTraffic(w,small=false){const cars=[],count=small?4:7;for(let lane=0;lane<4;lane++)for(let i=0;i<count;i++)cars.push({id:cars.length,lane,dir:lane<2?-1:1,y:wrap((i+.4)*H/count+lane*31,H),v:0,max:28+(i%3)*4,cor:COLORS[(i+lane)%COLORS.length],bus:i===0&&(lane===0||lane===3),wait:0,lastStop:null});const stops=(w.paradas||[]).map(p=>({id:p.id,y:p.y})).sort((a,b)=>a.y-b.y).filter((p,i,a)=>i===0||p.y-a[i-1].y>65);return {cars,signs:junctions(w),stops};}
export function advanceTraffic(s,dt,t){if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(.05,dt);const prev=s.cars.map(c=>({...c}));for(const c of s.cars){if(c.fixo)continue;let gap=H;for(const q of prev)if(q.id!==c.id&&q.lane===c.lane)gap=Math.min(gap,wrap((q.y-c.y)*c.dir,H));let limit=Math.max(0,gap-26),desired=c.pressa?Math.max(c.max,c.pressa):c.bus?25:c.max;
if(!c.pressa)for(const q of s.signs){const stop=c.dir>0?q.y0-8:q.y1+8,d=(stop-c.y)*c.dir;if(d>=-.01&&d<70&&signalPhase(t,q.id)!=='green')limit=Math.min(limit,Math.max(0,d));}
if(c.bus&&!c.pressa){if(c.wait>0){c.wait=Math.max(0,c.wait-dt);desired=0;limit=0;}else for(const q of s.stops){const d=(q.y-c.y)*c.dir;if(q.id!==c.lastStop&&d>=0&&d<22){limit=Math.min(limit,d);if(d<.5){c.wait=2.5;c.lastStop=q.id;limit=0;desired=0;}break;}}}
desired=Math.min(desired,Math.sqrt(96*limit));c.v+=(desired-c.v)*Math.min(1,dt*(desired<c.v?8:2));const move=Math.min(Math.max(0,c.v*dt),limit);c.y=wrap(c.y+c.dir*move,H);if(move<.01&&limit<.1)c.v=0;if(c.lastStop&&!s.stops.some(q=>q.id===c.lastStop&&Math.abs(q.y-c.y)<45))c.lastStop=null;}}
const visible=(v,x,y,p=25)=>x>=v.x-p&&x<=v.x+v.w+p&&y>=v.y-p&&y<=v.y+v.h+p;
export class CityTraffic{constructor(w,small=false){this.state=makeTraffic(w,small);this.last=null;this.lamps=[];for(let y=8;y<MAP_H;y+=8)for(const x of [rodoviaInicio(y)-1,rodoviaFim(y)+1])if([T.GRASS,T.STREET,T.ORLA,T.PLAZA].includes(w.get(x,y))&&w.lotMap[y*MAP_W+x]===-1)this.lamps.push({x:(x+.5)*TS,y:(y+.5)*TS});}
draw(ctx,t,v,light){const dt=this.last===null?0:Math.max(0,Math.min(.12,t-this.last));this.last=t;const now=Date.now()/1000,n=Math.ceil(dt/.04);for(let i=0;i<n;i++)advanceTraffic(this.state,dt/n,now-dt+i*dt/n);const P=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
for(const s of this.state.signs){const y=s.y0-3,x=rodoviaInicio(Math.max(0,Math.floor(y/TS)))*TS-1;if(!visible(v,x,y,35))continue;const phase=signalPhase(now,s.id);for(const [xx,yy] of [[x,y],[x+34,s.y1+3]]){P(xx+.4,yy-8,.8,8,'#4A5860');P(xx-1,yy-12,3,5,'#162630');for(let i=0;i<3;i++)P(xx-.3,yy-11.5+i*1.4,1.5,1.1,['red','amber','green'][i]===phase?['#FF5261','#FFD166','#57ECA0'][i]:'#48525A');}}
for(const q of this.lamps){if(!visible(v,q.x,q.y))continue;P(q.x+.2,q.y+.2,3.4,.7,'rgba(22,39,44,.25)');P(q.x-.6,q.y-.7,1.8,1.2,'#87918F');P(q.x,q.y-7,.7,7,'#51616B');P(q.x,q.y-7,.3,7,'#A3B0B5');P(q.x-1.4,q.y-7,3,1,'#CCD4D2');if(light.night>.3){P(q.x-.8,q.y-6.8,1.6,.6,'#FFE8A2');P(q.x-1.3,q.y-6.2,2.6,.5,'rgba(255,222,150,.5)');}}
for(const c of this.state.cars){if(c.fixo)continue;const x=laneX(c.y,c.lane),y=c.y;if(!visible(v,x,y))continue;const a=c.dir>0?Math.PI/2:-Math.PI/2;if(!c.bus){desenharCarroHD(ctx,x,y,a,c.cor,t,null,c.v>1,c.id%5===0?'esportivo':'popular');continue;}ctx.save();ctx.translate(x,y);ctx.rotate(a);P(-9,-3.5,18,7,'#25323E');P(-8.6,-3,17,6,'#E7E9DF');P(-7.5,-2.3,14,4.6,'#45758A');P(-5,-2.3,2,4.6,'#D0D9D6');P(2,-2.3,2,4.6,'#D0D9D6');P(-8.5,-3,17,.65,'#26A88A');P(7,-2.8,1,5.6,'#94B3BF');for(const xx of [-7,5])for(const yy of [-3.8,3])P(xx,yy,2,.8,'#18212B');P(8,-2.5,.6,1.2,'#FFF4C7');P(8,1.3,.6,1.2,'#FFF4C7');ctx.restore();}}
lights(v){return [...this.lamps.filter(q=>visible(v,q.x,q.y,24)).map(q=>({...q,y:q.y-5,r:17,f:.75})),...this.state.cars.filter(c=>!c.fixo&&visible(v,laneX(c.y,c.lane),c.y,20)).map(c=>({x:laneX(c.y,c.lane),y:c.y+c.dir*8,r:13,f:.6}))];}}

// A small open-air showroom on an unoccupied public parcel, never on a player's lot.
export function showroomPoint(w){
 let best=null;const free=(x,y)=>w.get(x,y)===T.GRASS&&w.lotMap[y*MAP_W+x]===-1&&!LANDMARKS.some(l=>x>=l.x-1&&x<l.x+l.w+1&&y>=l.y-1&&y<l.y+l.h+1)&&!(w.equipamentos||[]).some(q=>q.x===x&&q.y===y);
 for(let y=55;y<185;y++)for(let x=6;x<Math.min(w.coast[y]-4,MAP_W-3);x++){
 if(![0,1].every(dy=>[0,1].every(dx=>free(x+dx,y+dy))))continue;
 const road=(a,b)=>[T.ROAD,T.STREET].includes(w.get(a,b));
 const options=[[x-1,y],[x+2,y],[x,y-1],[x,y+2]].filter(([a,b])=>road(a,b));if(!options.length)continue;
 const [a,b]=options[0],pos={x:(a+.5)*TS,y:(b+.5)*TS},score=Math.abs(y-117)+Math.abs(x-45)*.7;
 if(!best||score<best.score)best={tx:x,ty:y,x:x*TS,y:y*TS,entrada:pos,score};
 }return best;
}
export function drawShowroom(ctx,P,q,t){if(!q)return;const x=q.x,y=q.y;P(x-.8,y+1,17.6,16,'rgba(13,29,37,.25)');P(x,y,16,16,'#9BACAF');P(x+.5,y+.5,15,15,'#4F616A');P(x+1,y+1,14,4,'#142B3F');P(x+1,y+1,14,.7,'#D7C18B');ctx.save();ctx.font='2.5px sans-serif';ctx.textAlign='center';ctx.fillStyle='#FFF0C8';ctx.fillText('AUTO',x+8,y+4);ctx.restore();desenharCarroHD(ctx,x+8,y+10,-.25,'#C99C46',t,null,false,'supercarro');P(x+.6,y+15,14.8,.7,'#F2D07C');}
