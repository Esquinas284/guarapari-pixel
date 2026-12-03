import {SKINS,AURAS} from './apoiadores.js';
export function drawSupportFX(ctx,x,y,l,t,{walk=false,ang=0,corte=null}={}){
 if(corte!=null)return;ctx.save();const c=AURAS[l?.supportAura];
 if(c){ctx.fillStyle=c;ctx.globalAlpha=.14;ctx.beginPath();ctx.ellipse(x,y-4,3.9,4.8,0,0,Math.PI*2);ctx.fill();for(let i=0;i<8;i++){const p=(t*.7+i/8)%1;ctx.globalAlpha=.65*(1-p)+.15;ctx.fillRect(x+Math.cos(i*2.4+t*2)*(3+p),y-p*9,.45,.7);}}
 if(walk&&l?.supportTrail==='on'){ctx.fillStyle=c||'#FFD166';for(let i=1;i<=5;i++){ctx.globalAlpha=.28*(1-i/6);ctx.fillRect(x-Math.cos(ang)*i*1.8-.4,y-Math.sin(ang)*i*1.8-1,.8,.5);}}
 ctx.restore();
}
export function drawSupportAccessory(ctx,x,y,l,t,{corte=null}={}){if(corte!=null||l?.supportAccessory!=='estrela')return;ctx.save();ctx.translate(x+3.3,y-4.2+Math.sin(t*4)*.4);ctx.fillStyle='#FFEBAA';ctx.fillRect(-.75,-.2,1.5,.4);ctx.fillRect(-.2,-.75,.4,1.5);ctx.fillStyle='#FFD166';ctx.fillRect(-.4,-.4,.8,.8);ctx.restore();}
export function drawSupportSkin(ctx,x,y,id,t=0,{walk=false,corte=null}={}){
 const s=SKINS[id];if(!s)return false;ctx.save();ctx.translate(x,y);if(corte!=null){ctx.beginPath();ctx.rect(-8,-12,16,Math.max(0,corte-y+12));ctx.clip();}
 const R=(a,b,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(a/4,b/4,w/4,h/4);};const step=walk?(Math.sin(t*17)>0?1:-1):0;
 ctx.translate(0,walk&&Math.sin(t*28)>0?-.25:0);
 R(-10,-19,20,12,s.dark);R(-9,-18,18,10,s.coat);R(-8,-18,3,8,s.accent);R(5,-18,3,8,s.dark);R(-1,-17,2,8,s.dark);
 R(-10,-11,3,3,s.skin);R(7,-11,3,3,s.skin);R(-6,-8,12,2,s.dark);
 R(-5,-6,4,6-(step===1?1:0),s.dark);R(1,-6,4,6-(step===-1?1:0),s.dark);
 R(-6,-1-(step===1?1:0),5,2,s.accent);R(1,-1-(step===-1?1:0),5,2,s.accent);
 R(-7,-30,14,12,s.dark);R(-6,-29,12,10,s.skin);R(-7,-31,14,5,s.hair);
 for(let i=0;i<5;i++)R(-7+i*3,-32-(i%2),3,4,s.hair);
 R(-5,-24,3,2,'#F8F7E9');R(2,-24,3,2,'#F8F7E9');R(-3,-24,1,2,s.dark);R(3,-24,1,2,s.dark);R(-1,-21,2,1,s.dark);
 if(s.motif==='mask')R(-6,-21,12,3,s.dark);
 if(s.motif==='crown'){R(-6,-29,12,2,s.accent);R(-2,-30,4,3,s.coat);}
 if(s.motif==='armor'){R(-9,-19,5,3,s.accent);R(4,-19,5,3,s.accent);R(-3,-16,6,4,s.accent);}
 if(s.motif==='visor'){R(-7,-25,14,3,s.dark);R(-6,-25,12,1,s.accent);}
 if(s.motif==='rock'){R(-6,-25,4,3,s.dark);R(-4,-26,1,5,s.dark);R(-3,-14,5,5,'#BF385C');R(1,-14,7,1,s.accent);}
 ctx.restore();return true;
}
