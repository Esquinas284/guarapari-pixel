// Public gathering area and bounded cosmetic actions. No economic changes.
export const GESTOS={wave:{nome:'Acenar',emoji:'👋',ms:3200},dance:{nome:'Dançar',emoji:'🎵',ms:6500},clap:{nome:'Aplaudir',emoji:'👏',ms:3200},cheer:{nome:'Comemorar',emoji:'🎉',ms:3800},heart:{nome:'Coração',emoji:'❤️',ms:3000},sit:{nome:'Sentar',emoji:'🪑',ms:0}};
export function gestoValido(id){return typeof id==='string'&&Object.hasOwn(GESTOS,id);}
export function gestoAtual(p,now=Date.now()){return p&&gestoValido(p.gesto)&&!p.moving&&(p.gesto==='sit'||now<p.gestoAte)?p.gesto:null;}
export function criarEspacos(world,T,W,H,S){
 const areas=[{id:'praca-encontro',nome:'Praça do Encontro',x:16,y:30,w:12,h:14},{id:'vila-natal',nome:'Vila Natalina',x:2,y:28,w:13,h:16}];
 for(const a of areas){for(let y=a.y;y<a.y+a.h;y++)for(let x=a.x;x<a.x+a.w;x++)if(x<0||x>=W||y<0||y>=H||world.lotMap[y*W+x]!==-1||![T.GRASS,T.FOREST,T.RESTINGA].includes(world.get(x,y)))return null;}
 const [praca,vila]=areas;for(const a of areas){a.cx=(a.x+a.w/2)*S;a.cy=(a.y+a.h/2)*S;a.entrada={x:a.cx,y:(a.y+a.h)*S+4};for(let y=a.y;y<a.y+a.h;y++)for(let x=a.x;x<a.x+a.w;x++)world.g[y*W+x]=T.PLAZA;}
 praca.fonte={x:praca.cx,y:praca.cy-4,r:13};praca.bancos=[];for(const dx of [-30,30])for(const dy of [-31,27])for(const k of [-5,5])praca.bancos.push({x:praca.cx+dx+k,y:praca.cy+dy,id:'banco-'+praca.bancos.length});
 return {praca,vila};
}
export function bloqueioSocial(s,x,y){if(!s)return false;const f=s.praca.fonte,v=s.vila;return Math.hypot(x-f.x,y-f.y)<f.r||x>=v.x*8+3&&x<(v.x+v.w)*8-3&&y>=v.y*8+3&&y<(v.y+v.h)*8-3;}
export function bancoPerto(s,p,ocupados=[]){if(!s||!p)return null;return s.praca.bancos.filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<=12&&!ocupados.some(o=>Math.hypot(o.x-q.x,o.y-q.y)<7)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]||null;}
export function desenharEspacos(ctx,s,P,txt){if(!s)return;const {praca:a,vila:v}=s,x=a.x*8,y=a.y*8,w=a.w*8,h=a.h*8;
 P(x,y,w,h,'#D8C9AE');for(let yy=y+1;yy<y+h;yy+=8)for(let xx=x+1;xx<x+w;xx+=8)P(xx,yy,7,7,(xx+yy)%16===0?'#D8D0BD':'#E9E1CD');
 for(const dx of [5,w-19])for(const dy of [5,h-19]){P(x+dx,y+dy,14,14,'#718E61');P(x+dx+1,y+dy+1,12,12,'#91AB73');for(let k=0;k<4;k++){P(x+dx+2+k*3,y+dy+3+(k%2)*5,2,2,k%2?'#E9B9A9':'#F4D98C');}}
 const f=a.fonte;ctx.save();ctx.fillStyle='#7C8D91';ctx.beginPath();ctx.ellipse(f.x,f.y,15,12,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#E3E7D9';ctx.beginPath();ctx.ellipse(f.x,f.y-1,14,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#4399B4';ctx.beginPath();ctx.ellipse(f.x,f.y-1,11,8,0,0,Math.PI*2);ctx.fill();ctx.restore();P(f.x-2,f.y-8,4,8,'#B0C4C8');P(f.x-4,f.y-9,8,2,'#EDF3E8');
 for(let i=0;i<a.bancos.length;i+=2){const q=a.bancos[i];P(q.x-4,q.y+3,20,2,'rgba(0,0,0,.18)');P(q.x-3,q.y-5,18,3,'#775237');P(q.x-3,q.y-1,18,4,'#BD8C59');P(q.x-2,q.y,16,1,'#E0B17C');P(q.x-2,q.y+2,1,3,'#384C56');P(q.x+13,q.y+2,1,3,'#384C56');}
 P(a.cx-38,y+2,76,8,'#183A47');txt(ctx,'PRACA DO ENCONTRO',a.cx-34,y+4,'#FFDA85');
 const vx=v.x*8,vy=v.y*8,vw=v.w*8,vh=v.h*8;P(vx,vy,vw,vh,'#B59B77');for(let yy=vy+6;yy<vy+vh-7;yy+=9)for(let xx=vx+6;xx<vx+vw-7;xx+=9)P(xx,yy,2,1,'#C8B493');
 for(let xx=vx;xx<vx+vw;xx+=5){P(xx,vy,3,5,'#805B38');P(xx,vy+vh-4,3,4,'#805B38');}for(let yy=vy;yy<vy+vh;yy+=5){P(vx,yy,3,4,'#805B38');P(vx+vw-3,yy,3,4,'#805B38');}
 for(let i=0;i<3;i++){P(vx+12+i*25,vy+30,16,12,'#D3B88A');P(vx+12+i*25,vy+29,16,2,'#8A6546');P(vx+14+i*25,vy+35,12,1,'#9F805E');}
 P(v.cx-39,vy+5,78,31,'#173F40');P(v.cx-38,vy+6,76,29,'#F5E2AF');txt(ctx,'VILA NATALINA',v.cx-26,vy+8,'#913B39');txt(ctx,'EM OBRAS',v.cx-16,vy+15,'#36564C');txt(ctx,'INAUGURACAO',v.cx-22,vy+22,'#913B39');txt(ctx,'DIA 10/12',v.cx-18,vy+29,'#913B39');
 for(let i=0;i<7;i++){P(vx+8+i*12,vy+vh-9,8,3,'#F4B743');P(vx+9+i*12,vy+vh-9,2,3,'#3F3C38');}
}
export function animarFonte(P,s,t){if(!s)return;const f=s.praca.fonte;for(let i=0;i<8;i++){const a=i*Math.PI/4,k=(t*1.3+i*.14)%1,r=3+k*8;P(f.x+Math.cos(a)*r,f.y-5+Math.sin(a)*r*.5-Math.sin(k*Math.PI)*7,1,2,'#E3FAFF');}P(f.x-1,f.y-12+Math.sin(t*6),2,4,'#BCEEF6');}
export function desenharGesto(ctx,draw,x,y,look,t,id){if(!gestoValido(id)){draw(x,y);return;}const phase=t*7,bob=id==='dance'?Math.sin(phase)*1.1:id==='cheer'?Math.abs(Math.sin(phase))*2:0;ctx.save();ctx.translate(x,y-bob);if(id==='dance')ctx.rotate(Math.sin(phase)*.12);if(id==='sit'){ctx.translate(0,1.4);ctx.beginPath();ctx.rect(-8,-14,16,13);ctx.clip();}draw(0,0);ctx.scale(.5,.5);const skin=look?.skin||'#D3A17D',P=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};if(id==='wave'){P(4,-10,1.5,4,skin);P(5+Math.sin(phase),-12,2,2,skin);}if(id==='clap'){P(-4+Math.abs(Math.sin(phase))*2,-6,2,2,skin);P(2-Math.abs(Math.sin(phase))*2,-6,2,2,skin);}if(id==='dance'||id==='cheer'){P(-5,-8-Math.sin(phase)*2,2,4,skin);P(4,-8+Math.sin(phase)*2,2,4,skin);}ctx.restore();if(id==='heart'||id==='cheer'||id==='dance'){ctx.save();ctx.font='7px sans-serif';ctx.textAlign='center';ctx.fillText(GESTOS[id].emoji,x,y-17-Math.sin(t*3)*2);ctx.restore();}}
