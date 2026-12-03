// Founder presentation only; never authorize server administration from a client flag.
export const FUNDADOR='o.yagoporto',TITULO_FUNDADOR='Hokage de Guarapari';
export const arrobaFundador=u=>typeof u==='string'&&u.toLowerCase()===FUNDADOR;
export const fundadorConfirmado=a=>arrobaFundador(a?.u)&&a?.temPin===true;
export const modoFundador=(enabled,mode,corrida,water,gps)=>enabled&&mode==='pe'&&!corrida&&!water&&!gps;
export function lookNaruto(base={}){return {...base,fundador:'naruto'};}
// Native body 7.5 map pixels, plus hair: 8.5. Feet anchored to the ordinary HD sprite.
export const HOKAGE_HEIGHT=8.5;
export function desenharNaruto(ctx,x,y,t,{walk=false,ang=0,corte=null}={}){
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 t=Number.isFinite(t)?t:0;ang=Number.isFinite(ang)?ang:0;
 ctx.save();ctx.translate(Math.round(x*2)/2,Math.round(y*2)/2);
 if(corte!=null){ctx.beginPath();ctx.rect(-12,-15,24,Math.max(0,corte-y+15));ctx.clip();}
 // Fine pixel grid. Body is never scaled up by the aura.
 const R=(a,b,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(a/4,b/4,w/4,h/4);};
 const bob=walk?(Math.sin(t*24)>0?-1:0):0;
 if(corte==null){
 ctx.fillStyle='rgba(24,28,40,.21)';ctx.beginPath();ctx.ellipse(0,.15,2.9,.65,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='rgba(255,191,42,.11)';ctx.beginPath();ctx.ellipse(0,-4.2,3.8,4.5,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<7;i++){const p=(t*(.55+i*.035)+i*.147)%1,side=i%2?1:-1,dx=side*(12+Math.sin(t*5+i)*1.5+p*2),dy=-2-p*32;R(dx,dy,1,2,'rgba(255,175,26,.65)');R(dx,dy,1,1,'#FFF4B4');}
 if(walk)for(let i=1;i<=4;i++){const d=i*2.8,dx=-Math.cos(ang)*d,dy=-Math.sin(ang)*d;ctx.globalAlpha=.35*(1-i/5);R(dx*4-3,dy*4-12,5,1,'#FFB82D');R(dx*4,dy*4-8,3,1,'#FFEDAB');}ctx.globalAlpha=1;
 }
 ctx.translate(0,bob/4);
 const step=walk?(Math.sin(t*18)>0?1:-1):0;
 // Fine outlines, layered cloak, orange jacket and black trousers.
 R(-10,-19,20,14,'#29252A');R(-9,-18,18,12,'#EAA52B');
 R(-9,-17,4,11,'#E37A1E');R(5,-17,4,11,'#D66A16');
 R(-6,-18,12,12,'#FFC143');R(-5,-17,10,10,'#F49A21');
 R(-10,-18,3,8,'#FFD260');R(7,-18,3,8,'#F7A331');
 R(-10,-11,2,2,'#E7AA76');R(8,-11,2,2,'#E7AA76');
 R(-6,-18,12,3,'#2A2A30');R(-1,-16,2,9,'#352A29');
 R(-5,-13,2,2,'#51402A');R(3,-13,2,2,'#51402A');
 R(-3,-9,6,1,'#6E461D');R(-5,-7,10,2,'#2C2B31');
 R(-5,-6,4,6+(step===1?-1:0),'#242C3C');R(1,-6,4,6+(step===-1?-1:0),'#242C3C');
 R(-5,-5,1,4,'#536078');R(4,-5,1,4,'#111B2A');
 R(-6,-1+(step===1?-1:0),5,2,'#182433');R(1,-1+(step===-1?-1:0),5,2,'#182433');
 R(-5,-1+(step===1?-1:0),3,1,'#BBC6C6');R(2,-1+(step===-1?-1:0),3,1,'#BBC6C6');
 // Face: six whisker marks, blue eyes, leaf headband and asymmetric blond spikes.
 R(-7,-30,14,13,'#553927');R(-6,-29,12,11,'#F3BC89');R(-5,-28,10,9,'#FFD5A5');
 R(-8,-25,2,5,'#E8AC78');R(6,-25,2,5,'#E8AC78');
 R(-7,-31,14,5,'#C28727');R(-6,-31,12,4,'#FFD149');
 for(const [a,b,h] of [[-9,-30,4],[-7,-33,6],[-4,-34,6],[-1,-33,5],[2,-34,6],[5,-32,5],[7,-30,3]]){R(a,b,3,h,'#E7A92D');R(a,b,2,Math.max(1,h-1),'#FFE075');}
 R(-7,-28,14,4,'#223347');R(-4,-28,8,3,'#899FAF');R(-4,-28,8,1,'#D5E4E7');
 R(-1,-27,2,1,'#344D5D');R(0,-26,2,1,'#344D5D');R(-2,-26,1,1,'#344D5D');
 R(-5,-23,4,2,'#FFF1D9');R(1,-23,4,2,'#FFF1D9');R(-3,-23,2,2,'#3F8BCC');R(1,-23,2,2,'#3F8BCC');
 R(-3,-23,1,1,'#15364D');R(2,-23,1,1,'#15364D');
 for(let i=0;i<3;i++){R(-6,-21+i,2,0.6,'#87573E');R(4,-21+i,2,0.6,'#87573E');}
 R(-1,-19,2,1,'#9A654A');R(-3,-18,6,1,'#FFE4A2');
 ctx.restore();
}
