import {segmentFree} from './qualidade.js';
// Arcade steering. Preserves map collision and individual car specifications.
export const DRIVE_MODES=Object.freeze({
 easy:{name:'Assistida',speed:.78,accel:1.8,brake:2.5,turn:16,assist:true},
 sport:{name:'Esportiva',speed:1,accel:1.2,brake:1.65,turn:10,assist:false}
});
export const driveMode=id=>Object.hasOwn(DRIVE_MODES,id)?id:'easy';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function driveVelocity(p,input,spec,dt,options={}){
 const profile=DRIVE_MODES[driveMode(options.mode)],d=clamp(Number(dt)||0,0,.05);
 let dx=Number(input?.dx)||0,dy=Number(input?.dy)||0;
 const raw=Math.hypot(dx,dy);if(raw>1){dx/=raw;dy/=raw;}
 const len=Math.min(1,raw),vx=Number(p.vx)||0,vy=Number(p.vy)||0,speed=Math.hypot(vx,vy);
 const dot=len>.001&&speed>1?(vx*dx+vy*dy)/(speed*len):1;
 const angle=clamp(dot,-1,1);
 // Small joystick movements are precise. Hard turns shed speed before accelerating again.
 const throttle=profile.assist?Math.pow(len,1.28):len;
 const corner=profile.assist?.48+.52*Math.max(0,angle):.76+.24*Math.max(0,angle);
 const terrain=clamp(Number(options.terrain)||0,0,1.2);
 let cap=spec.max*profile.speed*terrain*clamp(options.routeFactor??1,0,1)*corner;
 if(options.routeDistance!=null&&Number.isFinite(options.routeDistance))cap=Math.min(cap,Math.max(0,options.routeDistance)*5);
 let tx=0,ty=0;
 if(len>.001&&!options.brake){tx=dx/len*cap*throttle;ty=dy/len*cap*throttle;}
 // Look a short distance ahead, but don't prohibit steering alongside a wall.
 if(profile.assist&&len>.001&&!options.brake&&typeof options.free==='function'){
  const reach=clamp(speed*.12+4,4,18),ux=dx/len,uy=dy/len;
  let clear=0;for(let k=2;k<=reach;k+=2){if(!options.free(p.x+ux*k,p.y+uy*k))break;clear=k;}
  if(clear<reach-2){const limit=Math.max(13,clear*5);const wanted=Math.hypot(tx,ty);if(wanted>limit){tx*=limit/wanted;ty*=limit/wanted;}}
 }
 const braking=options.brake||len<.001,rate=braking?spec.freio*profile.brake:angle<.8?Math.max(profile.turn,spec.k*profile.accel):Math.max(6,spec.k*profile.accel);
 const gain=1-Math.exp(-rate*d);
 let nx=vx+(tx-vx)*gain,ny=vy+(ty-vy)*gain;
 if(braking&&Math.hypot(nx,ny)<1.1){nx=0;ny=0;}
 return {vx:nx,vy:ny};
}
export function moveCar(p,dt,free,mode='easy'){
 const d=clamp(Number(dt)||0,0,.05),assist=DRIVE_MODES[driveMode(mode)].assist;
 let x=p.x,y=p.y,vx=p.vx,vy=p.vy,hitX=false,hitY=false;
 const steps=Math.max(1,Math.ceil(Math.hypot(vx,vy)*d/1.25)),sx=vx*d/steps,sy=vy*d/steps;
 for(let i=0;i<steps;i++){
  if(segmentFree({x,y},{x:x+sx,y:y+sy},free,1)){x+=sx;y+=sy;continue;}
  const allowX=segmentFree({x,y},{x:x+sx,y},free,1);
  if(allowX)x+=sx;else if(Math.abs(sx)>.001)hitX=true;
  const allowY=segmentFree({x,y},{x,y:y+sy},free,1);
  if(allowY)y+=sy;else if(Math.abs(sy)>.001)hitY=true;
  // In assisted mode move a little along an open edge, never through a wall.
  if(assist&&(!allowX||!allowY)&&Math.abs(sx)+Math.abs(sy)>.01){
   const candidates=[];
   if(!allowX&&Math.abs(sx)>.01)for(const dir of [1,-1])candidates.push({x,y:y+dir*Math.min(.7,Math.abs(sx)),axis:'x',sign:Math.sign(sx)});
   if(!allowY&&Math.abs(sy)>.01)for(const dir of [1,-1])candidates.push({x:x+dir*Math.min(.7,Math.abs(sy)),y,axis:'y',sign:Math.sign(sy)});
   for(const c of candidates){if(!segmentFree({x,y},c,free,1))continue;const ahead=c.axis==='x'?{x:c.x+c.sign*2,y:c.y}:{x:c.x,y:c.y+c.sign*2};if(!segmentFree(c,ahead,free,1))continue;x=c.x;y=c.y;break;}
  }
 }
 if(hitX)vx=assist?0:-vx*.1;if(hitY)vy=assist?0:-vy*.1;
 return {x,y,vx,vy,blocked:hitX||hitY,impact:Math.max(hitX?Math.abs(p.vx):0,hitY?Math.abs(p.vy):0)};
}
export function steeringAngle(current,vx,vy,dt,mode='easy'){
 const a=Number.isFinite(current)?current:0;if(Math.hypot(vx,vy)<2)return a;
 const target=Math.atan2(vy,vx),delta=Math.atan2(Math.sin(target-a),Math.cos(target-a));
 return a+delta*(1-Math.exp(-DRIVE_MODES[driveMode(mode)].turn*clamp(Number(dt)||0,0,.05)));
}
