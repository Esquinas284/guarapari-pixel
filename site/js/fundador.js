// Founder presentation only; never authorize server administration from a client flag.
export const FUNDADOR='o.yagoporto',TITULO_FUNDADOR='Hokage de Guarapari';
export const arrobaFundador=u=>typeof u==='string'&&u.toLowerCase()===FUNDADOR;
export const fundadorConfirmado=a=>arrobaFundador(a?.u)&&a?.temPin===true;
export const modoFundador=(enabled,mode,corrida,water,gps)=>enabled&&mode==='pe'&&!corrida&&!water&&!gps;
export function lookNaruto(base={}){return {...base,fundador:'naruto'};}
export function desenharNaruto(ctx,x,y,t,{walk=false,ang=0,corte=null}={}){
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 const P=(dx,dy,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round((x+dx)*2)/2,Math.round((y+dy)*2)/2,w,h);};
 ctx.save();if(corte!=null){ctx.beginPath();ctx.rect(x-24,y-30,48,Math.max(0,corte-y+30));ctx.clip();}
 // Golden chakra cloak: layered translucent flame, drifting motes, luminous outline.
 ctx.fillStyle='rgba(255,178,29,.13)';ctx.beginPath();ctx.ellipse(x,y-8,10.5+Math.sin(t*4),13,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<9;i++){const phase=(t*(.7+i*.035)+i*.137)%1,side=i%2?1:-1,dx=side*(5.8+Math.sin(t*5+i)*1.6+phase*2),dy=-1-phase*20;P(dx,dy,1.5,2.5,'rgba(255,176,29,.52)');P(dx+.5,dy+.5,.5,1.5,'#FFF0A1');}
 if(walk){for(let i=1;i<=5;i++){const d=i*4,dx=-Math.cos(ang)*d,dy=-Math.sin(ang)*d;ctx.globalAlpha=.45*(1-i/6);P(dx-3,dy-8,5,1,'#FFCB48');P(dx-1,dy-5,4,1,'#FFF1A1');}ctx.globalAlpha=1;}
 const step=walk?Math.sin(t*20)>0?1:-1:0,bob=walk?Math.abs(Math.sin(t*20))*.55:Math.sin(t*3)*.2;
 // cloak silhouette and black/orange jumpsuit
 P(-5,-12-bob,10,9,'#382A29');P(-4.5,-11.5-bob,9,8,'#F9C83E');P(-5,-9-bob,2,7,'#E68721');P(3,-9-bob,2,7,'#F4A02C');
 P(-3,-8-bob,6,5,'#F19726');P(-3,-8-bob,1,5,'#FFD66A');P(2,-8-bob,1,5,'#B95C20');P(-.5,-8-bob,1,5,'#372B2C');
 P(-3,-4,2.5,3-(step>0?1:0),'#243047');P(.5,-4,2.5,3-(step<0?1:0),'#243047');P(-3.5,-1-(step>0?1:0),3,1.5,'#1A2533');P(.5,-1-(step<0?1:0),3,1.5,'#1A2533');P(-2.5,-2,1.5,.5,'#EAB248');P(1,-2,1.5,.5,'#EAB248');
 // recognizable head, blond spiky hair, leaf forehead protector, blue eyes, whisker marks
 P(-4,-18-bob,8,7,'#A86A3F');P(-3.5,-17.5-bob,7,6,'#F5BF88');P(-4.5,-18.5-bob,9,3,'#D6A125');for(const [dx,dy] of [[-4.5,-20],[-2.5,-21.5],[-.5,-22.5],[1.5,-21],[3.5,-19.5]]){P(dx,dy-bob,1.5,4,'#F8D24C');P(dx,dy-bob,.5,2,'#FFF0A0');}
 P(-4.5,-17.5-bob,9,2.5,'#25354B');P(-2.5,-17.5-bob,5,2,'#B7CED2');P(-.5,-17-bob,1.5,1,'#506774');P(-2.5,-14.5-bob,1.5,1.5,'#24568B');P(1,-14.5-bob,1.5,1.5,'#24568B');P(-3.5,-13-bob,1.5,.5,'#815E50');P(2,-13-bob,1.5,.5,'#815E50');P(-3.5,-12-bob,1,.5,'#815E50');P(2.5,-12-bob,1,.5,'#815E50');P(-.5,-12-bob,1,.5,'#895A48');
 // dark chakra marks on cloak
 P(-2.5,-7.5-bob,1,1,'#422F27');P(1.5,-7.5-bob,1,1,'#422F27');P(-1.5,-5.5-bob,3,1,'#422F27');ctx.restore();
}
