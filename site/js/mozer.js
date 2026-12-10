import { overlay, vib } from './minigames.js';
import { gameNow } from './estabilidade55.js';
import { desenharBonecoHD, retrato } from './boneco.js';
import { request, scheduleSave } from './online.js';

const sabores = [
  { nome: 'Mussarela', itens: ['queijo'] },
  { nome: 'Calabresa', itens: ['queijo', 'calabresa'] },
  { nome: 'Tomatíssima', itens: ['tomate', 'calabresa'] },
  { nome: 'Frango com catupiry', itens: ['frango', 'catupiry'] },
  { nome: 'Portuguesa', itens: ['queijo', 'presunto', 'ovo'] },
];

const marca = new Image(); marca.src = new URL('../img/mozer/logo.svg', import.meta.url).href;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function pontuarMozer({ pedido, escolhidos, massa, molho, forno, cortes, corteAlvo = 8, tempo, delivery, batidas = 0 }) {
  const certo = pedido.itens.every(i => escolhidos.includes(i)) && escolhidos.every(i => pedido.itens.includes(i));
  const pontos = Math.round((certo ? 35 : 5) + Math.min(12, massa) + Math.min(13, molho) + Math.max(0, 20 - Math.abs(forno - .6) * 35) + Math.min(10, cortes / corteAlvo * 10) + (delivery ? 5 : 0) + Math.max(0, 5 - Math.max(0, tempo - 75) / 12) - Math.min(15, batidas * 3));
  return { pontos: clamp(pontos, 0, 100), estrelas: clamp(Math.ceil(pontos / 20), 1, 5), certo };
}

// O desenho do turno usa o mesmo boneco do jogo, com uniforme temporário.
export function uniformeMozer(look = {}) {
  return { ...look, fantasia: 'mozer', supportSkin: null, skinPresente: 'normal', shirt: '#18191C', estampa: 'lisa', pants: '#202025', hatT: 'bandana', hatColor: '#D63838', acc: 'nenhum' };
}

const progresso=()=>{try{const p=JSON.parse(localStorage.getItem('gp_mozer')||'{}');return {xp:Math.max(0,Number(p.xp)||0),turnos:Math.max(0,Number(p.turnos)||0)};}catch{return {xp:0,turnos:0};}};
export const nivelMozer=xp=>clamp(1+Math.floor(Math.sqrt(Math.max(0,xp)/80)),1,10);
function salvarTurno(result){const p=progresso();p.xp+=Math.max(8,Math.round(result.pontos*.7));p.turnos++;localStorage.setItem('gp_mozer',JSON.stringify(p));scheduleSave();return {...p,nivel:nivelMozer(p.xp)};}
export function rotaMozer(world,home){
  if(!world?.vias||!home)return [];
  const W=96,H=240,road=i=>world.vias[i]>=1&&world.vias[i]<=3;
  const nearest=(x,y)=>{let best=-1,dist=Infinity;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const xx=x+dx,yy=y+dy,i=yy*W+xx;if(xx<0||xx>=W||yy<0||yy>=H||!road(i))continue;const d=Math.abs(dx)+Math.abs(dy);if(d<dist){dist=d;best=i;}}return best;};
  const start=nearest(48,114),goal=nearest(home.x,home.y);if(start<0||goal<0)return [];
  const prev=new Int32Array(W*H).fill(-1),queue=new Int32Array(W*H);let head=0,tail=0;queue[tail++]=start;prev[start]=start;
  while(head<tail&&prev[goal]<0){const i=queue[head++],x=i%W,y=Math.floor(i/W);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,j=yy*W+xx;if(xx<0||xx>=W||yy<0||yy>=H||prev[j]>=0||!road(j))continue;prev[j]=i;queue[tail++]=j;}}
  if(prev[goal]<0)return [];
  const path=[];for(let i=goal;i!==start;i=prev[i])path.push({x:i%W,y:Math.floor(i/W)});path.push({x:start%W,y:Math.floor(start/W)});return path.reverse();
}


const W=360,H=320,CX=180,CY=164,R=105;
const TAU=Math.PI*2;
const labels={queijo:'Mussarela',calabresa:'Calabresa',tomate:'Tomate',frango:'Frango',catupiry:'Catupiry',presunto:'Presunto',ovo:'Ovo'};
const stages=['Pedido','Massa','Molho','Cobertura','Forno','Corte','Embalagem','Entrega','Avaliação'];
const area=[];
for(let y=-88;y<=88;y+=11)for(let x=-88;x<=88;x+=11)if(Math.hypot(x,y)<=88)area.push({x,y});
const rnd=n=>{const t=Math.sin(n*127.1+311.7)*43758.5453;return t-Math.floor(t);};
const rgb=(a,b,t)=>'#'+a.map((n,i)=>Math.round(n+(b[i]-n)*clamp(t,0,1)).toString(16).padStart(2,'0')).join('');
function oval(c,x,y,rx,ry,color,angle=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fill();}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function line(c,x,y,x2,y2,color,w=2){c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
function words(c,s,x,y,size=12,color='#fff5d7',align='center'){c.font='bold '+size+'px system-ui,sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y);}
function tile(c,x,y,w,h){rect(c,x,y,w,h,'#bd8b61');rect(c,x+1,y+1,w-2,h-2,'#e4c7a0');rect(c,x+3,y+h-4,w-6,1,'#c99e76');}
// As superfícies não mudam durante a jogada. Reutiliza o raster por escala.
const backgrounds = new Map();
function background(c,kind){
 const scale = c.getTransform().a;
 const key = kind + ':' + scale;
 let texture = backgrounds.get(key);
 if (!texture) {
  texture = document.createElement('canvas');
  texture.width = W * scale;
  texture.height = H * scale;
  const surface = texture.getContext('2d');
  surface.scale(scale,scale);
  drawBackground(surface,kind);
  backgrounds.set(key,texture);
 }
 c.drawImage(texture,0,0,W,H);
}
function drawBackground(c,kind){
 rect(c,0,0,W,H,'#32231f');
 for(let y=0;y<91;y+=23)for(let x=-(y%46?17:0);x<W;x+=34)tile(c,x,y,34,23);
 rect(c,0,89,W,8,'#36241f');rect(c,0,97,W,4,'#aa7850');
 rect(c,0,101,W,219,'#92613d');
 for(let x=0;x<W;x+=48){rect(c,x,101,46,219,'#a9764c');for(let i=0;i<9;i++){const yy=105+rnd(x+i*4)*210;line(c,x+4,yy,x+40,yy+2,'#936039',1);}}
 rect(c,0,310,W,10,'#583a29');
 if(kind==='pizza'){for(let i=0;i<38;i++)oval(c,12+rnd(i+100)*336,111+rnd(i+200)*193,1+rnd(i)*2,1,'#d7b385');}
}
function ingredient(c,item,x,y,sz=1,seed=1){
 c.save();c.translate(x,y);c.scale(sz,sz);c.rotate((rnd(seed)-.5)*1.7);
 if(item==='calabresa'){oval(c,0,1,9,8,'#712b24');oval(c,0,0,8,7,'#b64a36');for(let i=0;i<8;i++)oval(c,(rnd(seed+i*3)-.5)*12,(rnd(seed+i*7+2)-.5)*9,1.1,.9,'#f2b18a');}
 else if(item==='tomate'){oval(c,0,0,10,8,'#ad3226');oval(c,0,0,8.5,6.5,'#ef7351');for(let a=0;a<4;a++){c.save();c.rotate(a*Math.PI/2);oval(c,4,0,2.8,1.5,'#fbbd70');oval(c,4,0,.8,.7,'#ffe8af');c.restore();}}
 else if(item==='queijo'){for(let i=0;i<7;i++){const xx=(rnd(seed+i*11)-.5)*15,yy=(rnd(seed+i*13+4)-.5)*11;line(c,xx,yy,xx+4,yy+2,i%2?'#ffe7a1':'#f3c866',2.5);}}
 else if(item==='frango'){for(let i=0;i<5;i++){const xx=(rnd(seed+i*7)-.5)*12,yy=(rnd(seed+i*3)-.5)*10;line(c,xx,yy,xx+4,yy+3,'#c68b48',3);line(c,xx,yy-1,xx+3,yy+1,'#f0c994',1.5);}}
 else if(item==='catupiry'){for(let i=0;i<4;i++)oval(c,(i-1.5)*3,Math.sin(i)*2,3,3,'#fff4d4');line(c,-5,-1,5,-1,'#fffceb',1.5);}
 else if(item==='presunto'){rect(c,-7,-5,13,10,'#c87d79');rect(c,-6,-4,11,8,'#f2aaa0');line(c,-5,0,4,-2,'#ffe0bd',1);}
 else if(item==='ovo'){oval(c,0,0,9,7,'#ffefce');oval(c,0,0,4,4,'#f6b63c');oval(c,-1,-1,1.5,1.5,'#ffdf72');}
 c.restore();
}
function pizzaArt(c,s,heat=0){
 const progress=s.stretch?s.stretch.reduce((sum,value)=>sum+value,0)/12:s.mass.size/12;
 const radius=s.stage===1?35+70*progress:90+15*progress;
 oval(c,CX+2,CY+9,radius+5,radius*.91+5,'#5e3c29');
 oval(c,CX,CY,radius+7,radius+7,'#69452d');oval(c,CX,CY,radius+4,radius+4,'#d4a871');
 // Irregular perimeter; sectors physically expand with stretching.
 c.beginPath();
 for(let i=0;i<=96;i++){
  const angle=i/96*TAU,sector=Math.floor(i/8)%12,mix=(i%8)/8;
  const stretch=s.stretch[sector]*(1-mix)+s.stretch[(sector+1)%12]*mix;
  const edge=s.stage===1?35+70*stretch:90+15*stretch;
  const rr=edge+(rnd(i%96)-.5)*3;
  const x=CX+Math.cos(angle)*rr,y=CY+Math.sin(angle)*rr;
  if(i)c.lineTo(x,y);else c.moveTo(x,y);
 }
 c.closePath();c.fillStyle=rgb([239,213,164],[190,111,43],heat*.8);c.fill();
 c.save();c.clip();
 oval(c,CX,CY,radius-10,radius-10,rgb([252,229,184],[230,164,78],heat*.6));
 for(let i=0;i<110;i++){const a=rnd(i*3+2)*TAU,r=radius*(.84+rnd(i*7)*.12);oval(c,CX+Math.cos(a)*r,CY+Math.sin(a)*r,.7+rnd(i)*1.8,.7+rnd(i)*1.5,heat>1.05&&i%3===0?'#462b23':heat>.8&&i%6===0?'#79502e':'#d4a36b');}
 c.restore();
 if(s.stage===1&&s.stroke){
  const {x,y}=s.stroke.last;
  for(let i=0;i<14;i++){
   const angle=rnd(s.stroke.id+i)*TAU,r=9+rnd(i+27)*18;
   rect(c,x+Math.cos(angle)*r,y+Math.sin(angle)*r,1.5,1.5,'#f8e6c4');
  }
 }
 c.save();c.beginPath();c.arc(CX,CY,89,0,TAU);c.clip();
 for(const k of s.sauce){const p=area[k];oval(c,CX+p.x,CY+p.y,9,9,'#b63d2b');oval(c,CX+p.x-1,CY+p.y-1,7,7,'#d34e33');}
 for(const p of s.toppings){if(heat>.2&&p.item==='queijo')oval(c,p.x,p.y,10,7,rgb([252,218,127],[217,145,54],heat));ingredient(c,p.item,p.x,p.y,1,p.seed);}
 if(heat>.3)for(let i=0;i<22;i++){const x=CX+(rnd(i+5)-.5)*140,y=CY+(rnd(i+30)-.5)*140;if(s.sauce.size>80)oval(c,x,y,1.8,1.2,'#e8a75a');}
 c.restore();
 for(const a of s.cuts){line(c,CX-Math.cos(a)*R,CY-Math.sin(a)*R,CX+Math.cos(a)*R,CY+Math.sin(a)*R,'#6c4129',2);}
}
function fire(c,x,y,t){for(let i=0;i<7;i++){const xx=x+i*8,hh=12+Math.sin(t*9+i)*6; c.beginPath();c.moveTo(xx-5,y);c.quadraticCurveTo(xx-8,y-hh*.5,xx+2,y-hh);c.quadraticCurveTo(xx+10,y-7,xx+6,y);c.fillStyle=i%2?'#f59038':'#fbc760';c.fill();}}
function ovenArt(c,s,t){
 background(c,'oven');
 for(let y=30;y<235;y+=18)for(let x=32-(y%36?12:0);x<330;x+=27){rect(c,x,y,25,16,'#843d2a');rect(c,x+1,y+1,23,3,'#bc6444');}
 c.fillStyle='#33201e';c.beginPath();c.arc(180,169,112,Math.PI,0);c.lineTo(292,239);c.lineTo(68,239);c.closePath();c.fill();
 oval(c,180,204,100,39,'#d06535');oval(c,180,205,88,30,'#6f3427');
 for(let i=0;i<5;i++){line(c,94+i*8,191,119+i*8,205,'#542d24',8);line(c,94+i*8,190,119+i*8,204,'#ab663e',3);}
 fire(c,91,190,t);fire(c,226,190,t+.4);
 c.save();c.translate(180,206);c.scale(.67,.30);c.rotate(s.rotation);c.translate(-CX,-CY);pizzaArt(c,s,clamp(s.bake/8,0,1.6));c.restore();
 for(let i=0;i<10;i++){const yy=179-((t*18+i*17)%73);oval(c,89+rnd(i)*177,yy,1.3,1.3,'#f9ba64');}
 rect(c,55,252,250,11,'#392820');rect(c,55+250*.43,252,250*.24,11,'#68b779');rect(c,55,252,250*clamp(s.bake/13,0,1),3,'#ffd685');
 oval(c,55+250*clamp(s.bake/13,0,1),257,4,8,'#fff1bc');
 words(c,s.bake<5.6?'Assando…':s.bake<8.8?'Borda dourada!':'Cuidado: está queimando!',180,284,14);
}
function boxArt(c,s,closed){
 background(c,'pizza');rect(c,64,38,232,237,'#68452d');rect(c,69,42,222,228,'#c49b64');rect(c,78,51,204,210,'#e9ca91');
 if(!closed){
  if(!s.boxed){rect(c,78,51,115,210,'#e4ba7e');line(c,193,52,193,258,'#b78951',2);}
  c.save();
  const x=s.boxed?180:s.stroke?.last.x??259;
  const y=s.boxed?157:s.stroke?.last.y??186;
  c.translate(x,y);
  const size=s.boxed?.83:.66;
  c.scale(size,size);c.translate(-CX,-CY);pizzaArt(c,s,clamp(s.bake/8,0,1.6));c.restore();
  words(c,s.boxed?'Pizza na caixa':'Coloque a pizza na caixa',180,298,13);
 }
 else{rect(c,73,46,214,219,'#d3aa71');rect(c,85,60,190,188,'#e8c28b');if(marca.complete&&marca.naturalWidth)c.drawImage(marca,124,95,112,105);else words(c,'MOZER',180,160,24,'#812f25');words(c,'PEDIDO PRONTO',180,230,13,'#713d28');}
}
const motorcyclePixels = [
 '          ##          ',
 '          ##          ',
 '          ##          ',
 '         .##.         ',
 '     .. .s##s. ..     ',
 '    .############.    ',
 '     ..#srrrrs#..     ',
 '       #rRRRRr#       ',
 '       #rrRRrr#       ',
 '       #hHHHhh#       ',
 '      #hHkkHHh#       ',
 '      #hkkkkHh#       ',
 '      #hhkkhhh#       ',
 '    ..#uuhhuu#..     ',
 '    .#uUuhhuUu#.     ',
 '     #uUuuuuUu#      ',
 '     #s######s#      ',
 '    #bBBBBBBBBb#     ',
 '    #bBwwwwwwBb#     ',
 '    #bBwRwwRwBb#     ',
 '    #bBwwwwwwBb#     ',
 '    #bbBBBBBBbb#     ',
 '     ####rr####      ',
 '         ####         ',
 '         ##S#         ',
 '         ####         ',
];
const motorcycleColors={
 '#':'#222129','.':'#443b3b',s:'#a1a9a1',S:'#6b6969',
 r:'#842c29',R:'#e16b49',h:'#37313d',H:'#555260',k:'#20232d',
 u:'#673331',U:'#b14e43',b:'#916043',B:'#e6b573',w:'#fff2ca',
};
let motorcycle;
function drawMotorcycle(c,x,y,angle,moving,now){
 if(!motorcycle){
  motorcycle=document.createElement('canvas');
  motorcycle.width=23;motorcycle.height=motorcyclePixels.length;
  const sprite=motorcycle.getContext('2d');
  for(const [row,pixels] of motorcyclePixels.entries()){
   for(const [col,pixel] of Array.from(pixels).entries()){
    const color=motorcycleColors[pixel];
    if(color)rect(sprite,col,row,1,1,color);
   }
  }
 }
 c.save();
 c.translate(x,y);c.rotate(angle);
 oval(c,3,5,12,21,'#23242980');
 c.beginPath();c.moveTo(-3,-15);c.lineTo(-15,-48);c.lineTo(15,-48);c.lineTo(3,-15);
 const beam=c.createLinearGradient(0,-45,0,-14);
 beam.addColorStop(0,'#f8e6a000');beam.addColorStop(1,'#f8e6a08c');
 c.fillStyle=beam;c.fill();
 c.imageSmoothingEnabled=false;
 c.drawImage(motorcycle,-15,-19,30,38);
 rect(c,-2,-18,4,2,'#fff0bc');
 if(moving&&Math.floor(now/65)%2===0){rect(c,-2,17,4,1,'#8e8986');}
 c.restore();
}

function roadView(c,s,world,now){
 const d=s.delivery,path=d.path,idx=Math.min(path.length-1,Math.floor(d.distance)),p=path[idx],next=path[Math.min(idx+1,path.length-1)],frac=d.distance-idx;
 const px=p.x+(next.x-p.x)*frac,py=p.y+(next.y-p.y)*frac,ts=28;
 rect(c,0,0,W,H,'#5b9258');
 for(let y=Math.floor(py)-7;y<=py+7;y++)for(let x=Math.floor(px)-8;x<=px+8;x++){
 const xx=Math.round(CX+(x-px)*ts-ts/2),yy=Math.round(CY+(y-py)*ts-ts/2),road=x>=0&&x<96&&y>=0&&y<240&&world?.vias?.[y*96+x]>0,v=world?.get?.(x,y);
 if(road){rect(c,xx,yy,ts,ts,'#58616a');const h=world?.vias?.[y*96+x-1]>0||world?.vias?.[y*96+x+1]>0;if(h)rect(c,xx+8,yy+13,12,2,'#e3d28e');else rect(c,xx+13,yy+8,2,12,'#e3d28e');}
 else if(v<=2){rect(c,xx,yy,ts,ts,'#4e9fb2');line(c,xx+3,yy+10,xx+12,yy+10,'#8bd0cc',1);}
 else{rect(c,xx,yy,ts,ts,'#6c9a5a');if(rnd(x*27+y*17)>.62){rect(c,xx+3,yy+5,22,20,'#bcac8e');rect(c,xx+2,yy+2,24,13,'#934f36');rect(c,xx+6,yy+16,6,5,'#70a1b5');rect(c,xx+16,yy+16,5,9,'#614436');}else if(rnd(x*7+y*13)>.45){oval(c,xx+14,yy+15,9,9,'#366845');oval(c,xx+12,yy+11,7,7,'#6eab58');}}
 }
 for(let i=idx;i<Math.min(path.length-1,idx+10);i++){const a=path[i],b=path[i+1];line(c,CX+(a.x-px)*ts,CY+(a.y-py)*ts,CX+(b.x-px)*ts,CY+(b.y-py)*ts,'#f2d16b',3);}
 const angle=Math.atan2(next.y-p.y,next.x-p.x)+Math.PI/2;
 drawMotorcycle(c,CX,CY,angle,d.moving&&!d.wait,now);
 rect(c,10,10,340,39,'#263b32');words(c,'Entrega • '+Math.round(100*d.distance/Math.max(1,path.length-1))+'%',180,27,14);words(c,'Destino: '+s.user.slice(0,24),180,42,11);
 if(d.controls){for(const button of [d.controls.a,d.controls.b]){const active=d.wait?.key===button.dataset.direction;button.classList.toggle('active',active);button.dataset.turn=active?'required':'optional';button.disabled=!d.wait;}}if(d.wait){rect(c,77,236,206,40,'#263b32');words(c,'Vire '+d.wait.label,180,260,16,'#ffdb7d');}
 else words(c,'Siga a rota dourada',180,298,14);
}
export function avaliarTurnoMozer(s,pedido,cutGoal=4,elapsed=0){
  const types=[...new Set(s.toppings.map(p=>p.item))],correct=pedido.itens.every(i=>types.includes(i))&&types.every(i=>pedido.itens.includes(i));
  const coverage=pedido.itens.reduce((sum,item)=>{const sectors=new Set(s.toppings.filter(p=>p.item===item).map(p=>Math.floor(((Math.atan2(p.y-CY,p.x-CX)+TAU)%TAU)/TAU*8)));return sum+Math.min(1,sectors.size/8);},0)/pedido.itens.length;
  const gaps=[...s.cuts].sort((a,b)=>a-b),evenness=gaps.length===cutGoal?gaps.reduce((sum,a,i)=>sum+Math.max(0,1-Math.abs((i===cutGoal-1?gaps[0]+Math.PI:gaps[i+1])-a-Math.PI/cutGoal)/(Math.PI/cutGoal*.65)),0)/cutGoal:0;
  const breakdown=[['Massa',Math.round(s.mass.size)],['Molho',Math.round(Math.max(0,13*Math.min(1,s.sauce.size/area.length/.95)-(s.spill||0)))],['Ingredientes',Math.round((correct?15:2)+20*coverage*(correct?1:.5))],['Forno',Math.round(Math.max(0,20-Math.abs(s.bake-8)*4)-(s.turned?0:3))],['Corte',Math.round(5*s.cuts.length/cutGoal+5*evenness)],['Entrega',Math.max(0,5-(s.delivery?.hits||0))],['Tempo',Math.max(0,Math.round(5-Math.max(0,elapsed-160)/35))]];
  breakdown[3][1]=Math.max(0,breakdown[3][1]);const pontos=clamp(breakdown.reduce((a,b)=>a+b[1],0),0,100),result={pontos,estrelas:clamp(Math.ceil(pontos/20),1,5),certo:correct};
 return {breakdown,result};
}
export function turnoMozer({moradores=[],world=null,look={},som=()=>{},recompensa=()=>{}}={}){
 return new Promise(resolve=>{
 const ui=overlay('🍕 Mozer • Turno','Continuar',{ready:true,pause:true}),el=ui.el,cv=ui.cv,box=el.querySelector('.mgbox'),btn=el.querySelector('.mgbtn'),gate=el.querySelector('.mgGate'),msg=el.querySelector('.mgmsg'),c=ui.c;
 el.classList.add('mozerGame','mozerV2');
 const style=document.createElement('style');style.textContent=
 '#mg.mozerV2{padding:0;background:#211a17f5;align-items:center;justify-content:center}#mg.mozerV2 .mgbox{box-sizing:border-box;width:min(100%,560px);max-width:560px;max-height:100dvh;overflow:auto;padding:12px 14px max(12px,env(safe-area-inset-bottom));border:1px solid #78563e;border-radius:18px;background:#30251f;color:#fff4da;display:flex;flex-direction:column;gap:8px}#mg.mozerV2 .mghead{color:#ffe1a3;margin:0}#mg.mozerV2 canvas{width:100%;height:auto;max-height:none;object-fit:contain;aspect-ratio:360/320;border:1px solid #a77a51;border-radius:12px;touch-action:none;background:#92613d;image-rendering:auto}#mg.mozerV2 .mgmsg{min-height:0;margin:0;font-size:14px;line-height:1.3;color:#fff0d0;text-align:center}#mg.mozerV2 .mgbtn,#mg.mozerV2 .mgGate{min-height:44px;margin:0;background:#efc776;color:#36251b;border-radius:10px;font-weight:800}#mg.mozerV2 [hidden]{display:none!important}.mz-ticket{display:flex;gap:8px;align-items:center;padding:8px 10px;background:#f7e5bd;color:#513323;border-radius:8px;font-size:13px;line-height:1.25}.mz-ticket b{display:block}.mz-step{display:flex;gap:3px}.mz-step span{flex:1;height:5px;border-radius:3px;background:#655142}.mz-step span.on{background:#efc776}.mz-tools{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.mz-tools button{min-height:44px;padding:4px 2px;border:1px solid #9b7856;border-radius:8px;background:#4c392d;color:#fff2d3;font-size:11px;font-weight:700;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}.mz-tools button.active{background:#f1cf8a;color:#382a20;border-color:#fff0b8}.mz-tools button canvas{width:32px!important;height:24px!important;max-height:none!important;aspect-ratio:auto!important;background:#b18b62!important;border:0!important}.mz-tools button:disabled{opacity:.5}.mz-tools button.wide{grid-column:span 2}.mz-meta{font-size:12px;color:#e5c59d;display:flex;justify-content:space-between}.mz-result{font-size:14px;line-height:1.4;color:#fff1d2}.mz-result div{display:flex;justify-content:space-between;padding:2px 4px}@media(max-height:640px){#mg.mozerV2 .mgbox>canvas{max-height:44dvh;width:auto;max-width:100%;align-self:center}#mg.mozerV2 .mgbox{gap:5px;padding:8px}.mz-tools button{min-height:39px}}';
 style.textContent += `
  #mg.mgActivity.mozerV2 .mgbox{background:#30251f;border-color:#ac7955;overscroll-behavior:contain}
  #mg.mgActivity.mozerV2 .mgmsg{min-height:0;margin:0;color:#fff0d0}
  #mg.mgActivity.mozerV2[data-phase="result"] .mgbox{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center}
  #mg.mgActivity.mozerV2[data-phase="result"] .mgbox>:not(.mz-resultAction){grid-column:1/-1}
  #mg.mgActivity.mozerV2[data-phase="result"] .mgbox>canvas{height:min(24dvh,175px);width:auto;max-width:100%;justify-self:center}
  #mg.mgActivity.mozerV2[data-phase="result"] .mz-result{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px 10px}
  #mg.mgActivity.mozerV2 .mz-resultAction{font-size:12px;white-space:normal}
  .mozerV2 .mz-ticket{overflow-wrap:anywhere}
  .mozerV2 .mz-meta{gap:8px;flex-wrap:wrap}
 `;
 el.append(style);
 const make=(tag,cls,before=cv)=>{const node=document.createElement(tag);node.className=cls;box.insertBefore(node,before);return node;};
 const steps=make('div','mz-step'),ticket=make('div','mz-ticket'),meta=make('div','mz-meta'),tools=make('div','mz-tools',msg),resultBox=make('div','mz-result',msg);
 tools.hidden=true;resultBox.hidden=true;meta.setAttribute('aria-live','off');
 const scale=ui.light?1:2;cv.width=W*scale;cv.height=H*scale;cv.style.imageRendering='auto';cv.setAttribute('aria-label','Área de preparo interativa da pizza');
 if(marca.decode)marca.decode().then(()=>{if(s.stage===0)render(gameNow());}).catch(()=>{});
 const candidates=moradores.filter(m=>m?.u&&m.s!=='ilha_rasa'),cliente=candidates[Math.floor(Math.random()*candidates.length)],nivel=nivelMozer(progresso().xp),pool=sabores.slice(0,clamp(2+Math.floor(nivel/2),2,sabores.length)),pedido=pool[Math.floor(Math.random()*pool.length)];
 const giant=nivel>=6&&Math.random()<.15, cutGoal=giant?12:4;
 const s={stage:0,user:cliente?'@'+String(cliente.u).replace(/[^a-zA-Z0-9_.]/g,'').slice(0,30):'Cliente da orla',mass:new Set(),stretch:new Float32Array(12),spill:0,sauce:new Set(),toppings:[],cuts:[],selected:pedido.itens[0],bake:0,rotation:0,turned:false,closed:false,boxed:false,delivery:null,delivered:false,start:0,last:0,done:false,seed:0,stroke:null};
 const say=t=>{if(msg.textContent!==t)msg.textContent=t;};
 const buttons=[];
 function tool(label,action,opts={}){const b=document.createElement('button');b.type='button';if(opts.wide)b.classList.add('wide');if(opts.active)b.classList.add('active');if(opts.item){const icon=document.createElement('canvas');icon.width=32;icon.height=24;ingredient(icon.getContext('2d'),opts.item,16,12,.95,4);b.append(icon);}const tx=document.createElement('span');tx.textContent=label;b.append(tx);b.onclick=()=>{if(ui.phase==='play'&&!s.done)action();};tools.append(b);buttons.push(b);return b;}
 function setPrimary(text,fn){btn.hidden=!text;btn.textContent=text||'';btn.onclick=()=>{if(ui.phase==='play'&&!s.done)fn?.();};}
 function selection(){for(const b of tools.querySelectorAll('[data-item]')){b.classList.toggle('active',b.dataset.item===s.selected);b.setAttribute('aria-pressed',String(b.dataset.item===s.selected));}}
 function go(n){s.stage=n;s.stroke=null;s.last=gameNow();som('concha');vib(15);layout();render(s.last);if(n===4)ui.frame(loop);}
 function layout(){
  steps.replaceChildren();for(let i=0;i<8;i++){const a=document.createElement('span');if(i<=s.stage)a.className='on';steps.append(a);}
  ticket.replaceChildren();const tx=document.createElement('div'),tt=document.createElement('b');tt.textContent=s.user+' • '+pedido.nome;tx.append(tt,document.createTextNode(pedido.itens.map(i=>labels[i]).join(' + ')+' • '+(cutGoal*2)+' fatias'));ticket.append(tx);
  meta.replaceChildren();for(const v of ['Etapa '+Math.min(8,s.stage+1)+'/8 · '+stages[s.stage],'Nível '+nivel]){const a=document.createElement('span');a.textContent=v;meta.append(a);}
  tools.replaceChildren();buttons.length=0;tools.hidden=true;resultBox.hidden=true;setPrimary('',null);
  if(s.stage===0){say('Receba o pedido e prepare a pizza do começo ao fim.');}
  if(s.stage===1){say('Puxe a massa do centro para as bordas, em todas as direções.');setPrimary('Massa pronta',()=>go(2));}
  if(s.stage===2){say('Passe a concha sobre a massa. Cubra o centro e deixe a borda livre.');setPrimary('Molho pronto',()=>go(3));}
  if(s.stage===3){tools.hidden=false;for(const item of Object.keys(labels)){const b=tool(labels[item],()=>{s.selected=item;selection();render(gameNow());},{item,active:s.selected===item});b.dataset.item=item;}tool('Desfazer',()=>{if(s.toppings.length){const stroke=s.toppings.at(-1).stroke;s.toppings=s.toppings.filter(p=>p.stroke!==stroke);render(gameNow());}});selection();say('Selecione e arraste os ingredientes. Confira a comanda acima.');setPrimary('Levar ao forno',()=>go(4));}
  if(s.stage===4){tools.hidden=false;tool('Girar pizza',()=>{s.rotation+=Math.PI;s.turned ||= s.bake>=2&&s.bake<=6;som('concha');render(gameNow());},{wide:true});say('Observe a borda dourar. Gire a pizza para assar por igual.');setPrimary('Tirar do forno',()=>go(5));}
  if(s.stage===5){tools.hidden=false;tool('Desfazer corte',()=>{s.cuts.pop();render(gameNow());},{wide:true});say('Deslize de uma borda à outra, passando pelo centro. Faça '+cutGoal+' cortes.');setPrimary('Embalar',()=>go(6));}
  if(s.stage===6){
   say(s.boxed?'Confira a comanda e feche a tampa.':'Puxe a pizza para dentro da caixa ou use o botão.');
   setPrimary(s.boxed?'Fechar caixa':'Colocar na caixa',pack);
  }
  if(s.stage===7){tools.hidden=false;const path=rotaMozer(world,cliente?.home);if(path.length>1)tool('🛵 Entregar de moto',()=>{s.delivery={path,distance:0,wait:null,lastTurn:-1,moving:false,hits:0};deliveryTools();render(gameNow());ui.frame(loop);},{wide:true});tool('Entregar no balcão',()=>{s.delivered=true;finish();},{wide:true});say(path.length>1?'Leve a pizza ao morador ou entregue no balcão.':'Cliente disponível para retirada no balcão.');}
 }
 function pack(){
  if(!s.boxed){s.boxed=true;som('concha');layout();render(gameNow());return;}
  s.closed=true;go(7);
 }
 function deliveryTools(){
  tools.replaceChildren();buttons.length=0;
  const d=s.delivery;
  const turn=(key)=>{if(!d.wait)return;if(key===d.wait.key){d.lastTurn=d.wait.index;d.wait=null;say('Segure para acelerar; siga a rota dourada.');som('concha');}else{d.hits++;som('erro');}render(gameNow());};
  const a=tool('← Esquerda',()=>turn('left'),{wide:true}),b=tool('Direita →',()=>turn('right'),{wide:true});a.dataset.direction='left';b.dataset.direction='right';
  const throttle=tool('Segure para acelerar',()=>{},{wide:true});throttle.style.gridColumn='span 4';
  throttle.onpointerdown=e=>{if(ui.phase!=='play')return;e.preventDefault();try{throttle.setPointerCapture(e.pointerId);}catch{}d.moving=true;};
  const release=()=>{d.moving=false;};
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])throttle.addEventListener(ev,release);
  throttle.onkeydown=e=>{if([' ','Enter'].includes(e.key)&&ui.phase==='play'){e.preventDefault();d.moving=true;}};
  throttle.onkeyup=release;throttle.onblur=release;
  d.controls={turn,release,a,b};
  say('Segure para acelerar; escolha a direção indicada nos cruzamentos.');
 }
 function render(now){
  if(!el.isConnected)return;c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,W,H);
  if(s.stage===0){background(c,'counter');if(marca.complete&&marca.naturalWidth)c.drawImage(marca,139,7,82,75);
     retrato(c,132,87,8.7,cliente?.look||{skin:'#dca783',hair:'#3b2820',shirt:'#57746c',pants:'#343333'},false);
   rect(c,0,203,360,117,'#68452f');rect(c,0,203,360,8,'#e0ae70');
   rect(c,24,219,36,6,'#2d201c');rect(c,27,208,30,13,'#52433d');rect(c,30,209,14,6,'#86bca2');
   rect(c,28,236,304,65,'#f1d4a1');words(c,'“Uma '+pedido.nome+(giant?' gigante':'')+' por favor!”',180,258,15,'#5f3928');words(c,s.user.slice(0,26),180,280,13,'#5f3928');}
  else if(s.stage===4)ovenArt(c,s,now/1000);
  else if(s.stage===6||s.stage===7&&!s.delivery)boxArt(c,s,s.closed||s.stage===7);
  else if(s.stage===7&&s.delivery)roadView(c,s,world,now);
  else if(s.stage===8){boxArt(c,s,true);c.save();c.translate(58,267);c.scale(3,3);desenharBonecoHD(c,0,0,uniformeMozer(look),0);c.restore();words(c,'Pedido concluído!',202,299,19);}
  else{background(c,'pizza');pizzaArt(c,s,s.stage>=5?clamp(s.bake/8,0,1.6):0);
   if(s.stage===1){words(c,'Abra a massa',180,28,18,'#503423');words(c,s.mass.size+'/12 direções',180,48,13,'#503423');for(let i=0;i<12;i++){const a=i/12*TAU;oval(c,CX+Math.cos(a)*120,CY+Math.sin(a)*120,3.5,3.5,s.mass.has(i)?'#68b477':'#fff0c3');}}
   if(s.stage===2){words(c,'Molho • '+Math.round(s.sauce.size/area.length*100)+'%',180,28,17,'#503423');if(s.stroke){const p=s.stroke.last;line(c,p.x+8,p.y+8,p.x+29,p.y+30,'#593d2a',5);oval(c,p.x,p.y,10,9,'#bfc3bd');oval(c,p.x,p.y,7,6,'#d34e33');}}
   if(s.stage===3){words(c,'Cobertura • '+labels[s.selected],180,28,16,'#503423');}
   if(s.stage===5){words(c,'Cortes '+s.cuts.length+'/'+cutGoal,180,28,18,'#503423');if(s.stroke){line(c,s.stroke.start.x,s.stroke.start.y,s.stroke.last.x,s.stroke.last.y,'#fff0c0',3);oval(c,s.stroke.last.x,s.stroke.last.y,8,8,'#b9c0bd');}}
  }
  if(s.stage===1){btn.disabled=ui.phase!=='play'||s.mass.size<6;say('Puxe até a borda • '+s.mass.size+' de 12 direções.');}
  if(s.stage===2){btn.disabled=ui.phase!=='play'||s.sauce.size<area.length*.4;say('Espalhe o molho • '+Math.round(s.sauce.size/area.length*100)+'% coberto.');}
  if(s.stage===3)btn.disabled=ui.phase!=='play'||!s.toppings.length;
  if(s.stage===5)btn.disabled=ui.phase!=='play'||s.cuts.length<Math.ceil(cutGoal/2);
 }
 function coord(e){const r=cv.getBoundingClientRect();const scaleFit=Math.min(r.width/W,r.height/H);return {x:(e.clientX-r.left-(r.width-W*scaleFit)/2)/scaleFit,y:(e.clientY-r.top-(r.height-H*scaleFit)/2)/scaleFit};}
 function brush(p){
  const dx=p.x-CX,dy=p.y-CY,rad=Math.hypot(dx,dy),angle=(Math.atan2(dy,dx)+TAU)%TAU;
  if(s.stage===1&&rad>30&&rad<139){
   const start=s.stroke.start;
   const k=Math.round(angle/TAU*12)%12;
   const pull=clamp((rad-Math.hypot(start.x-CX,start.y-CY)-5)/95,0,1);
   s.stretch[k]=Math.max(s.stretch[k],pull);
   if(pull>=.72&&!s.mass.has(k)){s.mass.add(k);som('concha');}
  }
  if(s.stage===2){
   if(rad>=97&&rad<=111)s.spill=Math.min(3,s.spill+.025);
   for(let i=0;i<area.length;i++){
    const xx=dx-area[i].x,yy=dy-area[i].y;
    if(xx*xx+yy*yy<19*19)s.sauce.add(i);
   }
  }
  if(s.stage===3&&rad<89&&s.toppings.length<200){if(!s.toppings.some(q=>q.item===s.selected&&Math.hypot(q.x-p.x,q.y-p.y)<13)){s.toppings.push({x:p.x,y:p.y,item:s.selected,seed:++s.seed,stroke:s.stroke.id});}}
 }
 function down(e){if(ui.phase!=='play'||s.done||s.stroke||![1,2,3,5,6].includes(s.stage)||e.button!==0)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch{}const p=coord(e);s.stroke={id:++s.seed,pointer:e.pointerId,start:p,last:p};brush(p);render(gameNow());}
 function move(e){if(ui.phase!=='play'||!s.stroke||e.pointerId!==s.stroke.pointer)return;e.preventDefault();const p=coord(e),prev=s.stroke.last,n=Math.min(80,Math.max(1,Math.ceil(Math.hypot(p.x-prev.x,p.y-prev.y)/6)));for(let i=1;i<=n;i++)brush({x:prev.x+(p.x-prev.x)*i/n,y:prev.y+(p.y-prev.y)*i/n});s.stroke.last=p;render(gameNow());}
 function up(e){if(!s.stroke||e.pointerId!==s.stroke.pointer)return;const a=s.stroke.start,b=coord(e);
  if(s.stage===6&&ui.phase==='play'&&!s.boxed&&a.x>200&&b.x>76&&b.x<246&&b.y>68&&b.y<255&&a.x-b.x>40){s.stroke=null;pack();return;}
  if(s.stage===5&&ui.phase==='play'){const ax=a.x-CX,ay=a.y-CY,bx=b.x-CX,by=b.y-CY,dist=Math.hypot(bx-ax,by-ay);if(dist>145&&Math.hypot(ax,ay)>70&&Math.hypot(bx,by)>70&&Math.abs(ax*by-ay*bx)/dist<25&&ax*bx+ay*by<0){const angle=(Math.atan2(by-ay,bx-ax)+Math.PI)%Math.PI;if(s.cuts.length<cutGoal&&!s.cuts.some(q=>Math.min(Math.abs(q-angle),Math.PI-Math.abs(q-angle))<Math.PI/cutGoal*.45)){s.cuts.push(angle);som('concha');vib(15);}else som('erro');}else say('Comece numa borda e termine na borda oposta.');}s.stroke=null;render(gameNow());}
 const release=()=>{s.stroke=null;if(s.delivery)s.delivery.moving=false;};
 cv.addEventListener('pointerdown',down);cv.addEventListener('pointermove',move);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',release);cv.addEventListener('lostpointercapture',release);el.addEventListener('gp:release',release);
 const visibility=()=>{if(document.hidden)release();};document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',release);
 const keys=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(ui.phase==='play'&&s.delivery&&['ArrowLeft','ArrowRight','ArrowUp'].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='ArrowUp')s.delivery.moving=true;else if(!e.repeat)s.delivery.controls.turn(e.key==='ArrowLeft'?'left':'right');}};
 const keyup=e=>{if(e.key==='ArrowUp'&&s.delivery)s.delivery.moving=false;};window.addEventListener('keydown',keys,true);window.addEventListener('keyup',keyup,true);
 function close(){release();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',release);window.removeEventListener('keydown',keys,true);window.removeEventListener('keyup',keyup,true);ui.close();resolve(s.done);}
 el.querySelector('.mgx').onclick=close;
 gate.addEventListener('click',()=>{if(s.stage===0){s.start=gameNow();go(1);}else{s.last=gameNow();render(s.last);}});
 function finish(){
  if(s.done)return;s.done=true;s.stage=8;
  const {breakdown,result}=avaliarTurnoMozer(s,pedido,cutGoal,(gameNow()-s.start)/1000),{pontos}=result;
  let prog;try{prog=salvarTurno(result);}catch{prog={nivel};}try{recompensa(result);}catch{}
  layout();render(gameNow());resultBox.hidden=false;for(const [label,val] of breakdown){const row=document.createElement('div');for(const t of [label,String(val)]){const span=document.createElement('span');span.textContent=t;row.append(span);}resultBox.append(row);}
  say('★'.repeat(result.estrelas)+' · '+pontos+' pontos • Nível '+prog.nivel);
  btn.hidden=false;ui.result(close);btn.hidden=false;
  const share=document.createElement('button');share.className='mgGate mz-resultAction';share.textContent='Compartilhar resultado';share.onclick=async()=>{const text='Fiz '+pontos+' pontos na Mozer! 🍕 Guarapari Pixel';const url=new URL('.',location.href).href;try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(text+' '+url);say('Resultado copiado!');}}catch{}};btn.before(share);
  const rank=document.createElement('button');rank.className='mgGate mz-resultAction';rank.textContent='Ranking semanal';rank.onclick=async()=>{try{const r=await request('/api/mozer/ranking');say(r.top.slice(0,5).map(x=>'#'+x.pos+' '+x.nome+' '+x.pontos).join(' · ')||'Ainda não há pontuações.');}catch{say('Ranking indisponível.');}};btn.before(rank);
  request('/api/mozer/turno',{method:'POST',body:JSON.stringify({pontos})}).then(()=>{if(el.isConnected)rank.textContent='Ranking semanal • enviado';}).catch(()=>{if(el.isConnected)rank.textContent='Ranking não enviado • progresso local';});
 }
 function loop(now){
  if(!el.isConnected||s.done)return;
  const dt=clamp((now-(s.last||now))/1000,0,.08);s.last=now;
  if(ui.phase==='play'&&s.stage===4){s.bake+=dt;render(now);if(s.bake>=13)go(5);}
  if(ui.phase==='play'&&s.stage===7&&s.delivery){const d=s.delivery;if(d.moving&&!d.wait){
    const idx=Math.floor(d.distance),p=d.path[idx],n=d.path[idx+1],prev=d.path[idx-1];
    if(prev&&n&&d.lastTurn!==idx){const cross=(p.x-prev.x)*(n.y-p.y)-(p.y-prev.y)*(n.x-p.x);if(cross){d.wait={index:idx,key:cross>0?'right':'left',label:cross>0?'à direita':'à esquerda'};say('Cruzamento: vire '+d.wait.label+'.');}}
    if(!d.wait)d.distance=Math.min(d.path.length-1,Math.min(idx+1,d.distance+dt*5));
    if(d.distance>=d.path.length-1){s.delivered=true;som('missao');finish();return;}
   }if(d.moving||d.wait)render(now);}
  if(s.stage===4||s.stage===7&&s.delivery)ui.frame(loop);
 }
 layout();render(gameNow());ui.frame(loop);
 });
}
