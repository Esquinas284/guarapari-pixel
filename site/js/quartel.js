import { pixelText } from './util.js';

export const QUARTEL_POSTOS={
  radio:{x:42,y:38,label:'📻 Central da Mara',placa:'CENTRAL',cor:'#f5ba73',nome:'Mara',look:{fantasia:'bombeiro',hairT:'curto',skin:'#b87956'}},
  patio:{x:122,y:38,label:'🧰 Treinar com Theo',placa:'PATIO',cor:'#80d9d1',nome:'Theo',look:{fantasia:'bombeiro',skin:'#dca879'}},
  armario:{x:120,y:77,label:'🪖 Vestiário da Iara',placa:'VESTIARIO',cor:'#d9bded',nome:'Iara',look:{fantasia:'bombeiro',skin:'#8c594e'}}
};
const W=164,H=100;
export const QUARTEL_INICIO={x:82,y:89};
export const QUARTEL_ALCANCE=11;
const objetos=[
  {x:19,y:22,w:43,h:9,tipo:'mesa'},
  {x:107,y:22,w:34,h:9,tipo:'banco'},
  {x:107,y:58,w:34,h:10,tipo:'armario'},
  {x:17,y:53,w:51,h:22,tipo:'carro'}
];
export function salaQuartel(){
  return {W,H,
    livre:(x,y)=>x>=5&&x<=W-5&&y>=19&&y<=H-1&&
      (y<H-5||(x>=74&&x<=90))&&
      !objetos.some(o=>x>=o.x-1&&x<=o.x+o.w+1&&y>=o.y-1&&y<=o.y+o.h+1),
    naPorta:(x,y)=>y>=H-4&&x>=74&&x<=90
  };
}
function carro(P,x,y){
  P(x+1,y+6,49,17,'#172d3e');P(x,y,51,18,'#a63931');
  P(x,y,51,2,'#f37850');P(x+2,y+13,46,3,'#ffe096');
  P(x+35,y+1,14,10,'#173f53');P(x+37,y+2,10,6,'#87bfc8');
  P(x+5,y+3,24,7,'#792b2d');
  for(let i=7;i<28;i+=5)P(x+i,y+4,2,5,'#d4c4a1');
  for(const i of [8,38]){P(x+i,y+16,9,7,'#1a2530');P(x+i+3,y+18,3,3,'#a1a8aa');}
  P(x+49,y+10,3,3,'#ffe3a5');
}

export function desenharQuartelFora(P,c,x,y){
  P(x,y,104,40,'#b3b2a0');P(x,y+35,104,4,'#ddd1b4');
  P(x+2,y+8,100,26,'#e2c6a4');P(x+4,y+3,97,8,'#713539');
  P(x+4,y+3,97,2,'#dc7952');P(x+3,y+12,98,2,'#9f4d41');
  P(x+6,y+15,58,18,'#253849');P(x+6,y+15,58,2,'#e88b57');
  for(let q=0;q<3;q++)P(x+8,y+18+q*4,54,1,'#465869');
  carro(P,x+9,y+17);
  P(x+82,y+15,14,13,'#805146');P(x+84,y+17,10,8,'#476e7e');
  P(x+89,y+17,1,8,'#a9cad1');P(x+84,y+21,10,1,'#bbd1d0');
  // O pórtico e a faixa central apontam para o acesso pedonal.
  P(x+67,y+14,11,22,'#4d363b');P(x+69,y+16,7,19,'#83b5be');
  P(x+72,y+17,1,18,'#ccded8');P(x+66,y+36,13,2,'#fff0ca');
  P(x+19,y-1,67,9,'#412b38');P(x+19,y-1,67,1,'#fdca83');
  pixelText(c,'GUARDA DA COSTA',x+23,y+2,'#ffe2b1');
  P(x+93,y+29,7,7,'#786648');P(x+93,y+26,7,4,'#5b8066');
}

let camada;
function montar(P,c){
  P(0,0,W,H,'#393e51');
  P(4,17,W-8,H-20,'#b8aa93');
  for(let y=20;y<95;y+=5){P(5,y,W-10,1,'#c8b69c');for(let x=7+y%7;x<154;x+=12)P(x,y,1,4,'#a99a87');}
  P(73,18,18,78,'#d1c5a4');P(74,19,1,74,'#eddfbd');P(89,19,1,74,'#eddfbd');
  P(74,96,17,4,'#493c42');P(76,95,13,1,'#ffe8ae');
  for(let x=9;x<150;x+=24){
    P(x,4,17,11,'#1f3648');P(x+1,5,15,8,'#7397a4');P(x+1,10,15,3,'#496e81');P(x+8,5,1,8,'#b8ced1');
  }
  P(50,2,63,12,'#602f38');P(50,2,63,1,'#de8756');
  pixelText(c,'GUARDA DA COSTA',52,7,'#ffe0ad');
  P(10,50,59,29,'#767b79');P(12,52,55,25,'#4b6266');
  for(let x=13;x<68;x+=6)P(x,77,3,2,'#eec56e');
  for(const o of objetos){
    const {x,y,w,h,tipo}=o;
    if(tipo==='carro'){carro(P,x,y);continue;}
    P(x+2,y+2,w,h,'#877866');P(x,y,w,h,'#374555');
    P(x+1,y+1,w-2,2,tipo==='mesa'?'#9e6351':'#867b86');
    if(tipo==='mesa'){
      P(x+7,y-4,14,8,'#222c3e');P(x+8,y-3,12,5,'#68a79c');P(x+26,y+2,10,4,'#d9bd97');
    }else if(tipo==='armario'){
      for(let i=3;i<w-2;i+=7){P(x+i,y+3,5,6,'#697282');P(x+i+3,y+5,1,1,'#ffdba2');}
    }else{
      for(let i=3;i<w-3;i+=7){P(x+i,y+4,3,2,'#e6ba6d');P(x+i+1,y+3,1,4,'#ffe2a4');}
    }
  }
  for(const spot of Object.values(QUARTEL_POSTOS)){
    const width=spot.placa.length*4+4;
    const x=Math.round(spot.x-width/2);
    P(x,spot.y+3,width,8,'#293f50');P(x,spot.y+3,2,8,spot.cor);
    pixelText(c,spot.placa,x+3,spot.y+5,'#fff0ce');
  }
}
export function desenharQuartel(P,c,t){
  if(!camada){
    camada=document.createElement('canvas');camada.width=W;camada.height=H;
    const ctx=camada.getContext('2d');
    montar((x,y,w,h,cor)=>{ctx.fillStyle=cor;ctx.fillRect(x,y,w,h);},ctx);
  }
  c.drawImage(camada,0,0);
  P(28+Math.floor(t*4)%10,20,2,1,'#dcffd0');
  P(119,24,2,1,Math.floor(t*2)%2?'#cbe3a3':'#f6b35e');
  P(48,54,6,1,Math.floor(t*2)%2?'#ffe0a3':'#ac6161');
}
