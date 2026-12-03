// Cosmetic gift only; no permissions or progression changes.
export const temPresenteKiss=u=>typeof u==='string'&&u.replace(/^@/,'').toLowerCase()==='tapiokz';
export const skinLegada=u=>typeof u==='string'?({'tapiokz':'kiss','o.yagoporto':'naruto'}[u.replace(/^@/,'').toLowerCase()]||null):null;
export function visualPresente(u,base={},forcar=false){const o={...(base||{})},skin=skinLegada(u);delete o.fundador;if(!skin){delete o.skinPresente;delete o.legacySkinV;return o;}o.skinPresente=forcar||o.skinPresente!=='normal'?skin:'normal';return o;}
// Restore the original gifts once after the wardrobe regression. Later selections persist.
export function restaurarPresente(u,base={}){const o={...(base||{})};if(skinLegada(u)&&o.legacySkinV!=='34'){o.skinPresente=skinLegada(u);o.legacySkinV='34';delete o.supportSkin;}return visualPresente(u,o);}
export function desenharKiss(ctx,x,y,t=0,{walk=false,corte=null}={}){
 if(!Number.isFinite(x)||!Number.isFinite(y))return;t=Number.isFinite(t)?t:0;
 ctx.save();ctx.translate(Math.round(x*2)/2,Math.round(y*2)/2);
 if(corte!=null){ctx.beginPath();ctx.rect(-8,-12,16,Math.max(0,corte-y+12));ctx.clip();}
 const R=(a,b,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(a/4,b/4,w/4,h/4);};
 const poly=(pts,c)=>{ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a/4,b/4):ctx.moveTo(a/4,b/4));ctx.closePath();ctx.fillStyle=c;ctx.fill();};
 if(corte==null){ctx.fillStyle='rgba(17,23,32,.23)';ctx.beginPath();ctx.ellipse(0,.15,2.8,.55,0,0,Math.PI*2);ctx.fill();}
 const step=walk?(Math.sin(t*15)>0?1:-1):0;ctx.translate(0,walk&&Math.sin(t*30)>0?-.25:0);
 // Long black hair, leather and studded silver shoulders.
 R(-8,-31,16,17,'#131923');R(-9,-28,3,16,'#1B2029');R(6,-28,3,16,'#181C25');R(-8,-29,1,13,'#4C4A54');R(7,-26,1,11,'#41434E');
 R(-9,-19,18,12,'#111722');R(-7,-19,14,11,'#242B37');R(-9,-18,3,8,'#333C49');R(6,-18,3,8,'#252C37');
 R(-8,-19,5,2,'#B8C1CC');R(3,-19,5,2,'#D7DEE1');R(-9,-16,1,5,'#BCC4D1');R(8,-16,1,5,'#BCC4D1');
 poly([[-4,-18],[4,-18],[2,-11],[-2,-11]],'#F1C1A1');R(-5,-17,1,7,'#A3AEBB');R(4,-17,1,7,'#D8DEE4');
 R(-6,-10,12,2,'#131821');R(-2,-10,4,2,'#C3C9CE');R(-1,-10,2,1,'#4D5560');
 for(const a of [-6,-4,4,6])R(a,-12,1,1,'#E7ECED');
 R(-6,-8,5,6+(step===1?-1:0),'#202832');R(1,-8,5,6+(step===-1?-1:0),'#202832');R(-6,-7,1,4,'#A6B3BE');R(5,-7,1,4,'#8396A9');
 for(const [a,b] of [[-6,step===1?-1:0],[1,step===-1?-1:0]]){R(a,-4+b,5,5,'#1C2530');R(a+1,-4+b,3,3,'#A7B6C6');R(a,-1+b,5,1,'#E7EDF1');R(a,0+b,5,1,'#141C26');}
 // Starchild eye star, white makeup, red lips and hair strands.
 R(-6,-30,12,11,'#E3E0DD');R(-5,-29,10,9,'#FFF8F1');R(-7,-29,2,9,'#232833');R(5,-29,2,9,'#232833');
 poly([[-7,-31],[-5,-34],[-3,-32],[0,-34],[3,-32],[5,-33],[7,-30],[7,-28],[-7,-28]],'#171B23');
 R(-5,-32,2,1,'#60606B');R(1,-33,2,1,'#4D5059');R(5,-31,1,2,'#484A53');
 poly([[-4,-28],[-3,-26],[-1,-26],[-2.5,-24.5],[-2,-22],[-4,-23.5],[-6,-22],[-5.5,-24.5],[-7,-26],[-5,-26]],'#121821');
 R(-4,-25,1,1,'#F5F2ED');R(2,-25,2,1,'#22242C');R(3,-25,1,1,'#788FA6');R(-1,-22,2,1,'#CE2639');R(-2,-21,4,1,'#A51C31');R(-1,-21,2,.5,'#EF5668');
 // Electric guitar: red lacquer, metal pickups, neck and strings.
 poly([[-7,-13],[-5,-15],[-3,-13],[0,-13],[1,-10],[-1,-7],[-4,-7],[-7,-9]],'#742B3D');
 poly([[-6,-13],[-4,-14],[-2,-12],[0,-12],[0,-10],[-2,-8],[-4,-8],[-6,-10]],'#C9424D');
 poly([[-3,-12],[-2,-10],[10,-17],[9,-19]],'#2B252A');poly([[8,-19],[10,-20],[11,-18],[10,-17]],'#BCC8D0');
 poly([[-3,-12],[-3,-11],[9,-18],[9,-18.5]],'#E6DBBA');R(-4,-11,2,1,'#DDE1E4');R(-4,-9,1,1,'#EDE6D7');R(8,-17,1,2,'#D8B393');
 ctx.restore();
}
