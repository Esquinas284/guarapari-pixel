import { TS,MAP_W,MAP_H } from './config.js';
import { T } from './world.js';
export function marJet(w,x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return false;const tx=Math.floor(x/TS),ty=Math.floor(y/TS);return tx>=0&&ty>=0&&tx<MAP_W&&ty<MAP_H&&tx>=w.coast[ty]+w.sandW[ty]&&[T.SHALLOW,T.WATER,T.DEEP].includes(w.get(tx,ty));}
export function pontoJet(w,p,livre){let best=null,d=Infinity;const y0=Math.floor(p.y/TS);for(let y=Math.max(0,y0-4);y<=Math.min(MAP_H-1,y0+4);y++)for(let x=w.coast[y]+w.sandW[y];x<Math.min(MAP_W,w.coast[y]+w.sandW[y]+4);x++){const q={x:(x+.5)*TS,y:(y+.5)*TS},ds=Math.hypot(q.x-p.x,q.y-p.y);if(ds<d&&livre(q.x,q.y)){best=q;d=ds;}}return best;}
export function sairJet(w,p,livre,max=26){let best=null,d=max;const y0=Math.floor(p.y/TS);for(let y=Math.max(0,y0-4);y<=Math.min(MAP_H-1,y0+4);y++)for(let x=w.coast[y];x<w.coast[y]+w.sandW[y];x++){const q={x:(x+.5)*TS,y:(y+.5)*TS},ds=Math.hypot(q.x-p.x,q.y-p.y);if(ds<d&&[T.SAND,T.BLACK].includes(w.get(x,y))&&livre(q.x,q.y)){best=q;d=ds;}}return best;}
export function desenharJet(ctx,x,y,ang,t,moving,look={}){
 ctx.save();ctx.translate(x,y);const a=Number.isFinite(ang)?ang:0;ctx.rotate(a);const P=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 if(moving){for(let i=0;i<9;i++){const d=11+i*2.4,off=2+i*.55,fade=1-i/10;ctx.globalAlpha=fade*.78;P(-d,off+Math.sin(t*13+i),3,1,'#DEFCF7');P(-d,-off+Math.sin(t*11+i),3,1,'#A8EAE9');}ctx.globalAlpha=1;}
 const bob=Math.sin(t*5)*.3;P(-10,-4+bob,20,9,'#15394D');P(-9,-5+bob,17,9,'#E9F2EC');P(-8,-4+bob,15,7,'#E95643');P(-8,-2+bob,7,4,'#F8D5B2');P(1,-3+bob,6,5,'#EDEFE6');P(7,-2+bob,3,3,'#F5F4DE');P(-4,-3+bob,5,5,'#263A49');P(1,-4+bob,1,7,'#233B4E');ctx.restore();
 // Upright rider, not rotated with the hull.
 const Q=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 Q(-2+x,y-8,4,5,'#203A4B');Q(x-3,y-7,6,4,'#FFB64A');Q(x-2,y-12,4,4,look.skin||'#C98E66');Q(x-2.5,y-13,5,2,'#F8E6BA');Q(x+1,y-10,1,1,'#172C3C');
}

export function jetCourse(world, start) {
 const y0 = Math.floor(start.y / TS);
 const rows = [y0, y0 - 5, y0 - 10, y0 - 15, y0 - 20];
 if (rows.at(-1) < 1) return [];
 let edge = 0;
 for (let row = rows.at(-1); row <= y0; row++) edge = Math.max(edge, world.coast[row] + world.sandW[row]);
 return rows.map((row, i) => ({ x: (Math.min(MAP_W - 2, edge + 2 + (i % 2) * 3) + .5) * TS, y: (row + .5) * TS }))
  .filter(pos => marJet(world, pos.x, pos.y));
}

export function drawJetGate(P, point, t) {
 const { x, y } = point;
 const bob = Math.sin(t * 5) * 1.3;
 for (const side of [-1, 1]) {
  const bx = x + side * 11;
  P(bx - 2, y + 2, 5, 2, '#83e5e3');
  P(bx - 2, y - 5 + bob, 5, 7, '#ffcf61');
  P(bx - 2, y - 2 + bob, 5, 2, '#e95643');
 }
 for (let dx = -6; dx <= 6; dx += 4) P(x + dx, y, 2, 1, '#e5fff6');
}
