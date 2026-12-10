// Original Mozer kitchen art. Logical canvas 300×190; high-DPI drawing handled by the activity.
const TAU=Math.PI*2;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const palette={wood:'#9e653c',cream:'#fff2ce',dark:'#392b24',green:'#397e61',red:'#ad3b2f'};
function rnd(i){return ((Math.sin(i*127.1+311.7)*43758.5453)%1+1)%1;}
function fill(c,col){c.fillStyle=col;c.fill();}
function ellipse(c,x,y,rx,ry,col,angle=0){c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),angle,0,TAU);fill(c,col);}
function line(c,x,y,x2,y2,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
function rr(c,x,y,w,h,r,col){if(w<=0||h<=0)return;r=Math.min(r,w/2,h/2);c.beginPath();if(typeof c.roundRect==='function')c.roundRect(x,y,w,h,r);else{c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();}fill(c,col);}
function text(c,s,x,y,size=10,color='#fff5d8',align='center',weight=700){c.font=weight+' '+size+'px system-ui,sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function grad(c,x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;}
function ring(c,x,y,r,col,w=1){c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
let cached=null;
function makeKitchen(){
 const cv=document.createElement('canvas');cv.width=600;cv.height=380;const c=cv.getContext('2d');c.scale(2,2);
 c.fillStyle='#2e211e';c.fillRect(0,0,300,190);
 for(let y=0;y<57;y+=12)for(let x=-12;x<300;x+=25){const xx=x+((y/12)%2)*12;c.fillStyle=['#483631','#523e35','#49372d'][Math.floor(rnd(x+y*29)*3)];c.fillRect(xx+1,y+1,23,10);}
 c.fillStyle=grad(c,0,45,0,190,['#b88150','#9b633b','#6d422e']);c.fillRect(0,53,300,137);
 for(let i=0;i<14;i++){let y=57+i*10;line(c,0,y,300,y,'rgba(64,35,22,.18)',.65);for(let j=0;j<5;j++){const x=rnd(i*13+j)*300;line(c,x,y+3,x+15+rnd(j+i)*27,y+3,'rgba(255,230,179,.09)',.55);}}
 rr(c,68,23,164,156,12,'rgba(28,17,14,.45)');rr(c,66,20,168,156,12,'#c48c55');rr(c,70,24,160,148,9,grad(c,70,24,230,172,['#e1bb84','#d09d64','#b97c47']));
 for(let i=0;i<35;i++){const x=75+rnd(i*3)*150,y=27+rnd(i*3+1)*140;line(c,x,y,x+4+rnd(i)*8,y,'rgba(116,70,39,.12)',.6);}
 rr(c,11,61,42,81,8,'#654733');rr(c,14,64,36,75,6,'#ad8057');
 rr(c,247,63,41,77,8,'#654733');rr(c,250,66,35,71,6,'#b58a61');
 // flour bowl and basil in the side trays
 ellipse(c,32,83,15,10,'#3d322b');ellipse(c,32,81,14,10,'#d7d0bb');ellipse(c,32,81,11,7,'#f7e9c7');for(let i=0;i<15;i++)ellipse(c,24+rnd(i)*16,77+rnd(i+30)*8,.65,.4,'#e0d1b4');
 ellipse(c,268,84,14,10,'#342d27');ellipse(c,268,81,13,9,'#c0b8a4');ellipse(c,268,81,10,6,'#31513b');for(let i=0;i<7;i++)ellipse(c,261+rnd(i+10)*14,77+rnd(i+20)*8,4,1.7,'#6f9e4e',i);
 return cv;
}
export function kitchenArt(c){if(!cached)cached=makeKitchen();c.drawImage(cached,0,0,300,190);}
function doughPath(c,r,seed=0,sectors=null){c.beginPath();for(let i=0;i<=72;i++){const a=i*TAU/72,k=(Math.floor((a+Math.PI)/TAU*12)+12)%12,spread=sectors?(sectors.has(k)?64:27+sectors.size*1.5):r,v=spread*(1+.021*Math.sin(a*5+seed)+.014*Math.cos(a*9));const x=150+v*Math.cos(a),y=103+v*Math.sin(a);if(!i)c.moveTo(x,y);else c.lineTo(x,y);}c.closePath();}
export function ingredientArt(c,item,x,y,heat=0,scale=1,seed=0){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate((seed%17-8)*.12);
 const shade='rgba(54,25,16,.28)';
 ellipse(c,.5,1.4,4.5,2.7,shade);
 if(item==='calabresa'){ellipse(c,0,0,5.5,4.8,'#85362b');ellipse(c,0,-.5,4.7,4,'#c35c43');for(let i=0;i<6;i++)ellipse(c,-3+rnd(seed+i)*6,-2.8+rnd(i+seed+31)*5,.55,.42,'#f4c4a0');ring(c,0,-.4,4.8,'rgba(95,30,24,.7)',.6);}
 else if(item==='tomate'){ellipse(c,0,0,6,5,'#ab3126');ellipse(c,0,-.5,5.3,4.3,'#ef6445');for(let i=0;i<5;i++){const a=i*TAU/5;ellipse(c,2.9*Math.cos(a),2.4*Math.sin(a)-.4,1.35,.7,'#ffc184',a);}ellipse(c,0,0,1.2,1.2,'#f4b35f');}
 else if(['queijo','parmesao','gorgonzola'].includes(item)){if(heat>.25){ellipse(c,0,0,6,3.7,item==='gorgonzola'?'#d9dfaa':'#ffe5a0',.3);ellipse(c,1,-1,2.1,1.1,heat>.7?'#ae7038':'#fff0c1');}else for(let i=0;i<6;i++){const xx=-5+i*1.8,yy=-3+rnd(i+seed)*6;line(c,xx,yy,xx+2.5,yy+1.7,i%2?'#ffe7a3':'#fff5d4',1.6);}}
 else if(item==='manjericao'){c.beginPath();c.moveTo(-5,2);c.quadraticCurveTo(-3,-6,5,-2);c.quadraticCurveTo(4,5,-5,2);fill(c,'#408641');line(c,-4,2,4,-2,'#a4c36c',.7);}
 else if(item==='cebola'){c.beginPath();c.ellipse(0,0,4.8,3.5,.4,.2,5.8);c.strokeStyle='#dfc3ec';c.lineWidth=1.8;c.stroke();c.beginPath();c.ellipse(0,0,3.4,2.5,.4,.2,5.8);c.strokeStyle='#9d729b';c.lineWidth=.65;c.stroke();}
 else if(item==='cogumelo'){rr(c,-1.5,-1,3,5,1,'#e8d7b5');c.beginPath();c.ellipse(0,-1,5.2,3.8,0,Math.PI,TAU);c.closePath();fill(c,'#a27c55');ellipse(c,-1.5,-3,2,.7,'#dbc2a0');}
 else if(item==='azeitona'){ellipse(c,0,0,4,3.4,'#354435');ellipse(c,0,-.2,1.5,1.2,'#ab8f57');line(c,-2,-2,0,-2,'#849061',.8);}
 else if(item==='ovo'){ellipse(c,0,0,6,4,'#fff6df',.4);ellipse(c,1,-.4,2.7,2.4,'#e6a13b');ellipse(c,.6,-1.2,.8,.7,'#ffdb7d');}
 else if(item==='catupiry'){c.beginPath();c.moveTo(-5,2);c.bezierCurveTo(-2,-5,1,4,5,-2);c.strokeStyle='#fff2d2';c.lineWidth=3;c.lineCap='round';c.stroke();line(c,-3,-.4,-1,-1.2,'#fffdf3',.7);}
 else if(item==='bacon'){rr(c,-5,-2.8,10,5.6,1.4,'#963e2b');line(c,-4,-1,4,-1,'#efa47a',1.6);line(c,-3,1.5,3,1.5,'#e2bc8b',.8);}
 else {c.beginPath();c.moveTo(-5,0);c.lineTo(-2,-3);c.lineTo(2,-3);c.lineTo(5,0);c.lineTo(2,3);c.lineTo(-2,3);c.closePath();fill(c,item==='presunto'?'#de8c87':'#d7a46e');line(c,-2,-1,2,0,'#f2c69e',.8);}
 c.restore();
}
export function pizzaArt(c,state,now,light=false){
 const stage=state.etapa,heat=stage===4?Math.max(0,(now-state.fornoInicio)/6000):stage>=5?state.forno:0;
 const r=stage===1?28+36*state.massa.size/12:64;
 ellipse(c,151,108,r+6,r*.91+4,'rgba(49,28,18,.30)');
 doughPath(c,r,0,stage===1?state.massa:null);fill(c,grad(c,100,55,190,155,heat>.86?['#c17b38','#9a5228','#67321d']:heat>.35?['#ffe1a2','#e8ae5b','#bd7136']:['#fff3cd','#f0d6a2','#d6ad75']));
 if(stage!==1){doughPath(c,Math.max(17,r-8));fill(c,heat>.35?'#efc785':'#fae4b8');}
 c.save();doughPath(c,r-1,0,stage===1?state.massa:null);c.clip();
 for(let i=0;i<(light?35:85);i++){const a=rnd(i*3)*TAU,d=r*(.12+.86*rnd(i*3+1));ellipse(c,150+d*Math.cos(a),103+d*Math.sin(a),.35+rnd(i+81)*.8,.4,heat>.45?'rgba(111,54,24,.22)':'rgba(159,113,66,.14)');}
 if(stage===2&&state.sauceMarks){c.save();doughPath(c,55);c.clip();for(const p of state.sauceMarks){ellipse(c,p.x,p.y,12,10,'#b8402b');ellipse(c,p.x-1,p.y-1,10,8,'#d95a3b');}c.restore();}
 if(stage>=3){doughPath(c,55);fill(c,grad(c,100,54,191,150,['#dc5c3c','#b73c2c','#952d25']));for(let i=0;i<(light?12:30);i++){const a=rnd(i*7)*TAU,d=50*Math.sqrt(rnd(i*7+1));ellipse(c,150+d*Math.cos(a),103+d*Math.sin(a),.8,.55,'rgba(248,143,77,.55)');}}
 if(stage>=3){state.postos.forEach((p,i)=>ingredientArt(c,p.item,p.x,p.y,heat,1,i));}
 if(heat>.45){for(let i=0;i<(light?10:23);i++){const a=rnd(i*9)*TAU,d=r*(.87+.09*rnd(i+9));ellipse(c,150+d*Math.cos(a),103+d*Math.sin(a),.7+rnd(i)*1.5,.45+rnd(i+11)*.8,heat>.85?'#713d24':'#a86432',a);}}
 c.restore();
}
export function progressArt(c,label,done,total){rr(c,72,8,156,12,6,'#3a2d26');rr(c,74,10,152*clamp(done/total,0,1),8,4,'#81bd7b');text(c,label,150,14,8,'#fff4d7');}
export function toolArt(c,stage,p){
 if(!p)return;
 c.save();c.translate(p.x,p.y);
 if(stage===1){c.rotate(-.42);rr(c,-22,-2,44,4,2,'#9a603a');rr(c,-15,-6,30,12,5,grad(c,0,-6,0,6,['#e8bb79','#a46b3c']));line(c,-11,-3,11,-3,'#f5d39d',1);}
 if(stage===2){c.rotate(.5);rr(c,-2,-24,4,24,2,'#c6c4b9');ellipse(c,0,0,7,5,'#57544e');ellipse(c,0,-1,6,4,'#c84531');ellipse(c,-2,-2,2,1,'#e77c52');}
 if(stage===5){c.rotate(-.55);rr(c,-2,-21,4,18,2,'#483c32');ellipse(c,0,0,6,6,'#6c7375');ellipse(c,0,-.6,4.8,4.8,'#c7d0cf');ellipse(c,0,0,1,1,'#60676b');}
 c.restore();
}
export function ovenArt(c,state,now,light){
 const t=clamp((now-state.fornoInicio)/6000,0,1);
 rr(c,54,25,192,132,13,'#392c29');
 for(let y=30;y<145;y+=13)for(let x=60;x<240;x+=20){rr(c,x+((y-30)/13%2)*6,y,18,11,2,((x+y)%3)?'#a9674c':'#be8260');}
 c.beginPath();c.moveTo(85,143);c.lineTo(85,90);c.bezierCurveTo(85,28,215,28,215,90);c.lineTo(215,143);c.closePath();fill(c,'#5c4033');
 c.beginPath();c.moveTo(95,137);c.lineTo(95,90);c.bezierCurveTo(95,42,205,42,205,90);c.lineTo(205,137);c.closePath();fill(c,grad(c,0,55,0,140,['#241a19','#54251b','#9d4c24']));
 for(let i=0;i<(light?5:11);i++){const x=101+i*(98/(light?4:10)),h=12+18*(.5+.5*Math.sin(now/220+i*1.9));c.beginPath();c.moveTo(x-5,130);c.quadraticCurveTo(x-8,122,x+2,130-h);c.quadraticCurveTo(x+9,126,x+5,130);fill(c,i%2?'#f28b3c':'#e75f29');}
 c.save();c.translate(150,118);c.scale(.66,.37);c.translate(-150,-103);pizzaArt(c,state,now,light);c.restore();
 rr(c,53,158,194,19,9,'#292521');rr(c,61,164,178,7,3,'#9e4d35');rr(c,61+178*.50,164,178*.20,7,3,'#78b27c');ellipse(c,61+178*t,167.5,4,6,'#fff4d5');
 text(c,t<.5?'ASSANDO…':t<.7?'PONTO IDEAL!':'PASSANDO DO PONTO',150,16,11,t>=.7?'#ffd1a1':'#fff4d5');
}
export function packageArt(c,state,now,light,logo,progress=0){
 rr(c,77,28,146,143,4,'#6d4931');rr(c,80,31,140,137,4,'#d1a66e');rr(c,85,36,130,127,4,'#edce9b');
 pizzaArt(c,state,now,light);
 if(progress>0){const h=132*progress;rr(c,80,31,140,h,4,'#d8b580');if(h>40){rr(c,93,39,114,Math.min(50,h-9),4,'#b74939');if(logo?.complete&&logo.naturalWidth)c.drawImage(logo,133,42,34,Math.min(34,h-13));else text(c,'MOZER',150,53,14);}}
}
export function orderArt(c,state,look,drawAvatar,logo,user,recipe,result=false){
 rr(c,14,23,272,150,11,'#382b26');rr(c,18,27,264,142,9,'#f4e4c4');
 rr(c,25,34,93,128,8,'#d0b38a');ellipse(c,71,132,29,9,'#ad9474');
 c.save();c.translate(71,129);c.scale(3.5,3.5);drawAvatar(c,0,0,look,0);c.restore();
 if(logo?.complete&&logo.naturalWidth)c.drawImage(logo,42,38,58,31);
 text(c,result?(state.score?.pontos>=95?'PERFEITA!':state.score?.pontos>=80?'MUITO BOA!':state.score?.pontos>=60?'BOM TRABALHO!':'VAMOS MELHORAR'):'NOVO PEDIDO',198,47,12,result&&state.score?.pontos>=80?'#397e61':'#a33e30');
 text(c,user.slice(0,22),198,65,10,'#49392c');
 text(c,recipe.nome.slice(0,27),198,83,12,'#3b3028');
 const preview=result?state.postos:recipe.itens.flatMap((item,k)=>Array.from({length:8},(_,i)=>{const a=(i+.5+k*.16)*TAU/8,r=26+(k%3)*8;return {item,x:150+r*Math.cos(a),y:103+r*Math.sin(a)};}));c.save();c.translate(198,119);c.scale(.46,.46);c.translate(-150,-103);pizzaArt(c,{...state,etapa:5,forno:result?state.forno:.6,postos:preview},0,true);c.restore();
 if(!result)text(c,'Prepare com capricho!',198,155,8,'#684b35');
}
