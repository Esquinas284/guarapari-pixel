import { paintAircraft } from './aeroporto-art.js';
import { pixelText } from './util.js';

export const TERMINAL_STATIONS = {
  solo:{x:42,y:35,label:'🎫 Balcão da Bia',text:'CHECK-IN',color:'#e6b565'},
  cabine:{x:105,y:35,label:'🧳 Portão da Luísa',text:'PORTAO',color:'#b5a9e7'},
  torre:{x:24,y:68,label:'📡 Controle da pista',text:'TORRE',color:'#70c4d7'},
  voo:{x:116,y:68,label:'🛩️ Hangar e escola',text:'HANGAR',color:'#8bd4a8'}
};
export const TERMINAL_ENTRY={x:74,y:78};
export const TERMINAL_RANGE=11;
const W=148,H=91;
const obstacles=[
  {x:29,y:21,w:25,h:8,type:'counter'},
  {x:95,y:21,w:22,h:8,type:'counter'},
  {x:13,y:52,w:20,h:8,type:'radar'},
  {x:108,y:51,w:22,h:8,type:'tools'},
  {x:55,y:49,w:16,h:5,type:'seat'},
  {x:78,y:49,w:16,h:5,type:'seat'}
];
export function airportRoom() {
  return {W,H,
    livre:(x,y)=>x>=4&&x<=W-4&&y>=19&&y<=H-2&&
      (y<H-5||(x>=67&&x<=81))&&
      !obstacles.some(r=>x>=r.x-1&&x<=r.x+r.w+1&&y>=r.y-1&&y<=r.y+r.h+1),
    naPorta:(x,y)=>y>=H-3&&x>=67&&x<=81
  };
}

let terminalBackdrop;
function buildTerminal(P,c) {
  P(0,0,W,H,'#2c5261');
  P(3,18,W-6,H-21,'#b8ccc7');
  for(let y=20;y<H-5;y+=5){
    P(5,y,W-10,1,y%2?'#c7d7cf':'#acc4c1');
    for(let x=7+(y%2)*7;x<W-9;x+=12)P(x,y+1,1,4,'#abc3bf');
  }
  P(63,19,22,65,'#d5d2a5');P(65,19,1,62,'#e4e0bf');P(82,19,1,62,'#e4e0bf');
  for(let x=7;x<W-15;x+=24){
    P(x,4,19,11,'#193e53');P(x+1,5,17,8,'#73b9ca');
    P(x+1,10,17,3,'#53858e');P(x+9,5,1,9,'#d3e5e0');
  }
  P(47,2,53,15,'#193b4d');P(48,3,51,11,'#236770');
  pixelText(c,'COSTA DO SOL',51,6,'#fff1c3');
  P(67,H-4,15,4,'#163548');P(69,H-5,11,1,'#f2d691');
  for(const r of obstacles){
    P(r.x+2,r.y+3,r.w,r.h,'#829990');
    P(r.x,r.y,r.w,r.h,'#325a67');
    P(r.x+1,r.y+1,r.w-2,3,r.type==='seat'?'#b09367':'#76b6b3');
    if(r.type==='radar'){
      P(r.x+3,r.y-4,13,7,'#1a344b');P(r.x+4,r.y-3,11,5,'#39757c');

    }
    if(r.type==='tools')for(let i=0;i<5;i++)P(r.x+3+i*3,r.y+2,2,3,i%2?'#ecbd75':'#f7e8ac');
  }
  for(const {x,y,text,color} of Object.values(TERMINAL_STATIONS)){
    const left=Math.round(x-(text.length*4-1)/2);
    const width=Math.abs(x-74),start=Math.min(x,74),row=y>50?81:47;
    P(start,row,width,2,'#788d88');P(start,row,width,1,color);
    P(x,row-5,2,5,'#788d88');P(x,row-5,1,5,color);
    P(left-3,y+3,text.length*4+5,8,'#295267');
    P(left-3,y+3,2,8,color);
    pixelText(c,text,left,y+5,'#fff0dc');
  }
  for(const x of [6,132]){
    P(x,76,6,6,'#4e6d62');P(x+1,72,4,6,'#69a288');P(x+2,73,3,2,'#abcf90');
  }
  P(9,25,7,16,'#345967');P(10,26,5,14,'#628187');
  for(let y=28;y<40;y+=3)P(10,y,5,1,'#a5b4a9');
  P(64,30,21,10,'#b9b98f');P(65,30,19,8,'#e4dcb4');
  paintAircraft(c,74,33,-.16,.51,'#1c928c');
}

export function drawTerminal(P,c,t) {
  if(!terminalBackdrop){
    terminalBackdrop=document.createElement('canvas');
    terminalBackdrop.width=W;terminalBackdrop.height=H;
    const bg=terminalBackdrop.getContext('2d');
    buildTerminal((x,y,w,h,color)=>{bg.fillStyle=color;bg.fillRect(x,y,w,h);},bg);
  }
  c.drawImage(terminalBackdrop,0,0);
  P(22+Math.floor(4*Math.sin(t*2)),50,1,2,'#8df0ae');
  const shift=Math.floor(t*5)%8;
  for(let i=0;i<2;i++){
    const y=26+((i*7+shift)%13);
    P(11,y,3,3,i?'#f1b573':'#4ba6a2');
    P(12,y,1,1,'#fff2c7');
  }
}
