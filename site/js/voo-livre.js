import { MAP_W, MAP_H, TS } from './config.js';
import { airportMapY } from './aviacao.js';

export const FLIGHT_SPOTS = [
  {id:'perocao',name:'Píer de Perocão',x:68*TS,y:79*TS},
  {id:'marlim',name:'Marlim da Praia do Morro',x:56*TS,y:123*TS},
  {id:'enseada',name:'Enseada Azul',x:66*TS,y:177*TS}
];
export const LAND_MARKER={x:11*TS,y:29.6*TS};
export const LAND_RANGE=70;
const RUNWAY={x:11*TS,north:airportMapY(18)*TS,south:airportMapY(38)*TS};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const aim=(s,target)=>Math.atan2(target.y-s.y,target.x-s.x);
export const openFlight = () => ({
  x:RUNWAY.x,y:RUNWAY.north,heading:Math.PI/2,alt:0,elapsed:0,phase:'takeoff',visited:[],target:null,hold:false,from:null
});
export function flightGuide(s,target) {
  if(s.phase!=='cruise')return;
  s.target={x:target.x,y:target.y};
  s.hold=false;
}
export function landOpenFlight(s) {
  if(s.phase!=='cruise'||Math.hypot(s.x-LAND_MARKER.x,s.y-LAND_MARKER.y)>LAND_RANGE)return false;
  s.phase='approach';
  s.elapsed=0;
  s.from={x:s.x,y:s.y,heading:s.heading};
  s.target=null;
  return true;
}
export function updateOpenFlight(s,dt,turn=0) {
  if (!Number.isFinite(dt)||dt<=0||s.phase==='arrived')return null;
  dt=Math.min(dt,.08);
  s.elapsed+=dt;
  if(s.phase==='takeoff'){
    s.y=RUNWAY.north+Math.min(1,s.elapsed/2.4)*(RUNWAY.south-RUNWAY.north);
    s.alt=clamp((s.elapsed-1.25)/1.15,0,1);
    if(s.elapsed>=2.4){s.phase='cruise';s.elapsed=0;s.target=FLIGHT_SPOTS[0];}
    return null;
  }
  if(s.phase==='approach'){
    const q=Math.min(1,s.elapsed/3.2),smooth=q*q*(3-2*q);
    s.x=s.from.x+(RUNWAY.x-s.from.x)*smooth;
    s.y=s.from.y+(RUNWAY.south-s.from.y)*smooth;
    s.heading=s.from.heading+delta(-Math.PI/2,s.from.heading)*smooth;
    s.alt=1-smooth;
    if(q===1){s.phase='rollout';s.elapsed=0;}
    return null;
  }
  if(s.phase==='rollout'){
    const q=Math.min(1,s.elapsed/2.1);
    s.y=RUNWAY.south-(RUNWAY.south-RUNWAY.north)*(1-(1-q)*(1-q));
    if(q===1)s.phase='arrived';
    return null;
  }
  const bound=18;
  if(turn){s.target=null;s.hold=false;}
  if(s.x<bound+1||s.x>MAP_W*TS-bound-1||s.y<bound+1||s.y>MAP_H*TS-bound-1){
    s.target={x:MAP_W*TS/2,y:MAP_H*TS/2};s.hold=false;
  }
  const returning=s.target?.x===LAND_MARKER.x&&s.target.y===LAND_MARKER.y;
  const distance=returning?Math.hypot(s.x-LAND_MARKER.x,s.y-LAND_MARKER.y):0;
  if(returning&&distance<46)s.hold=true;
  if(s.target){
    const heading=aim(s,s.target)+(s.hold?Math.PI/2+clamp((33-distance)*.035,-.8,.8):0);
    s.heading+=clamp(delta(heading,s.heading),-dt*1.25,dt*1.25);
  }else s.heading+=turn*dt*1.35;
  const speed=s.hold?42:78;
  s.x=clamp(s.x+Math.cos(s.heading)*speed*dt,bound,MAP_W*TS-bound);
  s.y=clamp(s.y+Math.sin(s.heading)*speed*dt,bound,MAP_H*TS-bound);
  if(s.target&&!returning&&Math.hypot(s.x-s.target.x,s.y-s.target.y)<20)s.target=null;
  const newSpot=FLIGHT_SPOTS.find(p=>!s.visited.includes(p.id)&&Math.hypot(s.x-p.x,s.y-p.y)<=49);
  if(!newSpot)return null;
  s.visited.push(newSpot.id);
  return newSpot;
}
