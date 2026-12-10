// Interior compartilhado da Mozer, 96 x 72 unidades, compatível com o motor de salas.
export const MOZER_DOOR={x:48.5*8,y:114*8+4};
export const MOZER_ROOM_ID='place:mozer';
export const MOZER_STATIONS={balcao:{x:48,y:35,label:'🍕 Preparar um pedido'},forno:{x:78,y:24,label:'🍕 Trabalhar na cozinha'},mesa:{x:20,y:54,label:'🍕 Ver cardápio'}};
const furniture=[{x:5,y:10,w:27,h:13},{x:36,y:10,w:26,h:13},{x:69,y:6,w:23,h:14},{x:33,y:23,w:30,h:8},{x:8,y:42,w:23,h:8},{x:65,y:42,w:23,h:8}];
export function mozerRoom(){
 return {W:96,H:72,moveis:furniture,pontos:MOZER_STATIONS,livre:(x,y)=>x>=3&&x<=93&&y>=8&&y<=70&&!furniture.some(f=>x>f.x-1&&x<f.x+f.w+1&&y>f.y-1&&y<f.y+f.h+2),naPorta:(x,y)=>x>=42&&x<=54&&y>=68};
}
export function drawMozerRoom(P,ctx,t){
 P(0,0,96,72,'#1B1516');P(2,2,92,66,'#D6B58A');P(2,2,92,7,'#47302A');
 for(let y=9;y<68;y+=6)for(let x=3;x<94;x+=6)P(x,y,5,5,((x+y)%12)?'#C7A478':'#E3C69D');
 P(42,67,12,5,'#9B603B');P(44,68,8,4,'#F3D599');
 P(5,10,27,13,'#3B3030');P(6,10,25,3,'#B6B8B4');for(let x=7;x<30;x+=5){P(x,14,4,6,'#262126');P(x+1,15,2,4,['#E3B74D','#B53A30','#5A9A56'][Math.floor(x/5)%3]);}
 P(36,10,26,13,'#72503B');P(37,10,24,4,'#D3AF84');P(43,15,12,6,'#F1D398');P(44,16,10,4,'#B84332');
 P(69,6,23,14,'#90523A');P(72,9,17,10,'#382424');P(75,13,11,5,'#EA7836');P(77,12+Math.sin(t*4)*1,5,5,'#F6C66D');P(82,8,3,2,'#B6A69B');
 P(33,23,30,8,'#805135');P(33,23,30,2,'#D5A46A');P(39,24,8,5,'#242327');P(40,25,6,3,'#9FCBC7');P(54,24,5,4,'#E9BE73');
 for(const x of [8,65]){P(x,42,23,8,'#9A6645');P(x+1,42,21,2,'#E1B281');for(const dx of [3,16]){P(x+dx,38,5,3,'#6B3F32');P(x+dx,52,5,3,'#6B3F32');}P(x+10,44,4,4,'#F4D9A2');P(x+11,45,2,2,'#BD4936');}
 P(33,2,30,7,'#17181A');P(34,2,28,1,'#D2A94F');P(35,4,2,3,'#168C51');P(37,4,2,3,'#F2EBDD');P(39,4,2,3,'#C83E38');
 ctx.save();ctx.font='bold 4px monospace';ctx.fillStyle='#F5D187';ctx.fillText('MOZER',43,7);ctx.restore();
 for(const s of Object.values(MOZER_STATIONS)){ctx.save();ctx.strokeStyle='#F2D37A';ctx.lineWidth=.6;ctx.beginPath();ctx.ellipse(s.x,s.y,4,2,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
}
// Readable silhouette at small city zoom: wheels, headlamp, rider, helmet and insulated box.
export function drawMozerMoto(ctx,x,y,ang=0,moving=false,look={}){
 ctx.save();ctx.translate(x,y);ctx.rotate(Number.isFinite(ang)?ang:0);
 const p=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 p(-10,-3,20,8,'rgba(0,0,0,.24)');
 p(-10,-2,5,4,'#16181C');p(6,-2,5,4,'#16181C');p(-9,-1,3,2,'#62676C');p(7,-1,3,2,'#62676C');
 p(-6,-3,13,6,'#AF262D');p(-5,-4,10,2,'#F16A51');p(3,-4,3,8,'#D3D5D5');
 p(7,-2,2,4,'#FFDF84');p(-8,-2,1,4,moving?'#B23935':'#F96055');
 p(-8,-5,7,10,'#211E22');p(-8,-5,7,1,'#DBAC58');p(-8,4,7,1,'#8D653C');p(-6,-2,3,1,'#F5DA9A');p(-6,1,3,1,'#F5DA9A');
 p(-1,-4,5,8,'#29282D');p(0,-5,2,2,'#4C4648');p(0,3,2,2,'#4C4648');
 ctx.fillStyle='#E4D5B7';ctx.beginPath();ctx.ellipse(3,0,3.8,3.3,0,0,Math.PI*2);ctx.fill();
 p(4,-2,2,4,'#263442');p(2,-3,2,1,'#FFFBEC');
 ctx.restore();
}
