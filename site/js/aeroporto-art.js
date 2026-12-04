import { AIRPORT, airportMapY, trafficAt, AIR_CYCLE } from './aviacao.js';
import { TS } from './config.js';
import { pixelText, pixelTextWidth, hash2 } from './util.js';

const INK='#243746', PAPER='#f7f5df', TEAL='#1c928c', SUN='#ffd478';
const R=(c,x,y,w,h,color)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
const tile=(c,r,color)=>R(c,r.x*TS,r.y*TS,r.w*TS,r.h*TS,color);

// Shared silhouette in the world and in the training panel. The model faces +x.
export function paintAircraft(c,x,y,angle=0,scale=1,livery=TEAL,bank=1) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  const wing=Math.max(0.64,bank);
  // Stepped wings, fuselage, cockpit, stripe and engines are separate flat shapes.
  c.fillStyle=INK;c.beginPath();c.moveTo(4,-2);c.lineTo(-4,-12*wing);c.lineTo(-8,-12*wing);c.lineTo(-6,-2);
  c.lineTo(-12,-2);c.lineTo(-14,-6);c.lineTo(-17,-6);c.lineTo(-16,-2);c.lineTo(-18,0);
  c.lineTo(-16,2);c.lineTo(-17,6);c.lineTo(-14,6);c.lineTo(-12,2);c.lineTo(-6,2);
  c.lineTo(-8,12*wing);c.lineTo(-4,12*wing);c.lineTo(4,2);c.lineTo(13,2);
  c.lineTo(16,1);c.lineTo(16,-1);c.lineTo(13,-2);c.fill();
  R(c,-12,-1.45,25,2.9,PAPER);R(c,12,-1,2,2,PAPER);R(c,8,-1.35,3,2.7,'#508294');
  R(c,-7,-9*wing,3,7*wing,'#d4e0df');R(c,-7,2*wing,3,7*wing,'#a9c6ca');
  R(c,-4,-5*wing,3,4*wing,PAPER);R(c,-4,wing,3,4*wing,PAPER);
  R(c,-14,-4,2,8,livery);R(c,-10,0.5,16,1,livery);
  R(c,-6,-11*wing,2,1,'#ff8274');R(c,-6,10*wing,2,1,'#8aebbe');
  c.restore();
}

export function paintAirport(c) {
  c.save();c.translate(0,airportMapY(0)*TS);c.scale(1,.8);
  const {bounds:b,runway:r,apron:a,terminal:t,hangar:h,tower}=AIRPORT;
  tile(c,b,'#6f9866');tile(c,{x:6,y:15,w:21,h:28},'#83a973');
  for(let y=15;y<43;y++) for(let x=6;x<27;x++){
    const k=hash2(x,y,642);
    if(k<.68) R(c,x*TS+1+(x*3+y)%6,y*TS+2+(x+y*3)%4,2,1,k<.27?'#739a6b':'#99b47e');
  }
  for(let y=16;y<43;y+=2){
    R(c,6*TS+1,y*TS,1,9,'#bdd2ae');R(c,6*TS+1,y*TS,1,2,'#e1e5c8');
  }
  for(let x=7;x<=26;x+=2){
    R(c,x*TS,15*TS,9,1,'#bbcead');R(c,x*TS,15*TS-1,1,3,'#e3e6ce');
  }
  tile(c,{x:15,y:33,w:12,h:10},'#c2c6ad');
  tile(c,{x:24,y:27,w:3,h:6},'#c2c6ad');
  tile(c,{x:21,y:39,w:8,h:3},'#777d80');
  tile(c,r,'#344754');tile(c,a,'#63767c');
  tile(c,{x:13,y:36,w:3,h:5},'#63767c');tile(c,{x:14,y:31,w:3,h:6},'#63767c');
  const left=r.x*TS,right=(r.x+r.w)*TS,north=r.y*TS,south=(r.y+r.h)*TS,mid=(left+right)/2;
  for(let y=north+8;y<south-7;y+=10){
    R(c,mid-0.6,y,1.2,5,PAPER);
    if(y<r.y*TS+21||y>south-53||y<258||y>290){
      R(c,left+2,y,1,1,PAPER);R(c,right-3,y,1,1,PAPER);
    }
  }
  for(const y of [north+7,south-12]){
    for(let k=-4;k<=4;k++)if(k)R(c,mid+k*3,y,1.4,5,PAPER);
  }
  pixelText(c,'18',mid-pixelTextWidth('18')/2,north+18,PAPER);
  pixelText(c,'36',mid-pixelTextWidth('36')/2,south-23,PAPER);
  R(c,16*TS,25*TS,1,9*TS,SUN);
  for(let i=0;i<8;i++){
    const x=18*TS+i*8,y=37*TS;
    R(c,x,y,7,1,'#a5b4a4');R(c,x,y+7,7,1,'#a5b4a4');
    if(i%2===0)R(c,x+2,y+3,2,1,'#e3ddbb');
  }
  R(c,13*TS,39*TS,3*TS,1,SUN); R(c,16*TS,32*TS,1,7*TS,SUN);
  R(c,16*TS,25*TS,5*TS,1,SUN);
  for(const y of [26,28,30]) for(let x=19;x<=22;x++)R(c,x*TS,y*TS,4,1,'#9badac');
  // Terminal roof over glass and sheltered public concourse.
  const tx=t.x*TS,ty=t.y*TS,tw=t.w*TS;
  R(c,tx+3,ty+6,tw+2,47,'#6a8b80');
  R(c,tx,ty+21,tw,27,INK);
  R(c,tx+2,ty+23,tw-4,20,'#458a92');
  for(let i=0;i<8;i++){
    R(c,tx+3+i*7.4,ty+24,5,15,i%2?'#86c3c1':'#b2d3ba');
    R(c,tx+3+i*7.4,ty+26,5,2,'#eff0bc');
  }
  R(c,tx+25,ty+31,13,16,'#305366');
  R(c,tx+26,ty+31,11,1,'#f7e3ae');
  R(c,tx,ty,tw,23,'#eef1d5');
  R(c,tx+2,ty+2,tw-4,16,'#ccd9c8');
  R(c,tx+5,ty+4,tw-10,11,'#248784');
  for(let i=6;i<tw-9;i+=9)R(c,tx+i,ty+2,2,1,'#faf8dc');
  pixelText(c,'COSTA DO SOL',tx+(tw-pixelTextWidth('COSTA DO SOL'))/2,ty+8,'#fff1c3');
  R(c,tx-3,ty+18,tw+6,5,'#f8e4b6');
  R(c,tx-3,ty+22,tw+6,2,'#395768');
  const hx=h.x*TS,hy=h.y*TS,hw=h.w*TS;
  R(c,hx+3,hy+4,hw,31,'#5c8370');
  R(c,hx,hy,hw,30,INK);
  R(c,hx+1,hy+1,hw-2,14,'#8fb5b5');
  for(let x=2;x<hw;x+=5)R(c,hx+x,hy+2,1,10,'#c5d6c1');
  R(c,hx+7,hy+16,hw-14,11,'#566c76');R(c,hx+12,hy+18,hw-24,2,'#9cb6b8');
  const vx=tower.x*TS,vy=tower.y*TS;
  R(c,vx+8,vy+4,17,22,'#537a71');
  R(c,vx+8,vy+7,10,17,'#e4dfbe');R(c,vx+15,vy+7,3,17,'#8ca9a3');
  R(c,vx+2,vy+2,22,9,'#1e526c');R(c,vx+4,vy+3,18,3,'#9ad0cd');
  R(c,vx+1,vy,24,2,'#dfe5cb');R(c,vx+12,vy-8,1,9,'#2e4a56');R(c,vx+11,vy-9,3,2,'#ed7d66');
  for(const [x,y] of [[15.6,34],[18.6,36],[26,36],[24.1,28.1],[17.4,41.6]]){
    R(c,x*TS,y*TS,7,4,'#465f53');R(c,x*TS+1,y*TS-2,5,4,'#52a674');
    R(c,x*TS+3,y*TS-2,1,1,'#f5cfac');
  }
  for(let x=16;x<28;x++){
    if(x>=17&&x<=18)continue;
    R(c,x*TS,33*TS,8,1,'#dde7de');R(c,x*TS,33*TS-2,1,4,'#bccac7');
  }
  for(let x=0;x<7;x++)R(c,22*TS+x*3,40*TS,1,7,'#e6e3ca');
  for(let i=0;i<6;i++){R(c,(16+i)*TS,42*TS,5,3,'#778b83');R(c,(16+i)*TS,42*TS-1,5,1,'#e8d6ad');}
  pixelText(c,'PISTA',16*TS+3,39*TS+1,INK);
  const sx=7*TS+3,sy=29*TS;
  R(c,sx,sy-5,1,9,'#dce0c9');R(c,sx+1,sy-4,5,2,'#dd845f');R(c,sx+2,sy-4,1,2,'#f4d5a1');
  for(const [x,y,color] of [[19.7,40.3,'#edbb75'],[25.9,38.2,'#66a4b0'],[17.9,38.1,'#cdbbb2']]){
    const ax=x*TS,ay=y*TS;
    R(c,ax-2,ay+1,8,3,'#636f6e');R(c,ax,ay-2,5,5,color);R(c,ax+1,ay-1,3,2,'#d3e1cb');
  }
  paintAircraft(c,21*TS,25*TS+6,Math.PI,0.62,'#cd7351');
  c.restore();
}

const visible=(v,x,y,margin)=>x>=v.x-margin&&x<=v.x+v.w+margin&&y>=v.y-margin&&y<=v.y+v.h+margin;
const lamps = [126,146,169,190,219,247,292,325];
export function drawAirTraffic(c,v,t,light,quality,sample) {
  if(visible(v,16*TS,airportMapY(28)*TS,136)){
    if(light.night>0.12) {
      for(const [i,row] of lamps.entries()){
        const y=airportMapY(row/TS)*TS;
        const blink = (Math.floor(t*4)+i)%5===0;
        R(c,65,y,blink?3:2,2,blink?'#fff7c6':'#e1c37f');R(c,109,y,2,2,'#e1c37f');
      }
      R(c,204,airportMapY(183/TS)*TS,2,2,Math.floor(t*2)%2?'#ff745f':'#b34c42');
    }
  }
  const p=trafficAt(t,sample);
  if(!p)return;
  const shadowX=p.x+p.alt*0.26,shadowY=p.y+p.alt*.32,y=p.y-p.alt*.58;
  if(p.alt<35&&visible(v,shadowX,shadowY,26)){
    c.save();c.globalAlpha=0.2;c.fillStyle=INK;c.beginPath();c.ellipse(shadowX,shadowY,12,4,p.angle,0,Math.PI*2);c.fill();c.restore();
  }
  if(!visible(v,p.x,y,28))return;
  const scale=0.85+p.alt*0.004;
  if(!quality&&p.phase==='sobrevoo'){
    c.save();c.globalAlpha=.3;c.translate(p.x,y);c.rotate(p.angle);
    R(c,-35,-6,19,1,'#eafaff');R(c,-35,6,19,1,'#eafaff');c.restore();
  }
  if(p.phase==='pouso'&&t%AIR_CYCLE<17){
    const x=p.x-2;
    R(c,x,p.y-10,3,2,'#d6dddd');R(c,x+3,p.y-14,3,2,'#aebac1');
  }
  paintAircraft(c,p.x,y,p.angle,scale,TEAL,1-Math.min(.24,Math.abs(Math.sin(p.angle))*p.alt*.004));
}
