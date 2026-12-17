import { SCENES, DURATION, sceneAt, WIDTH as W, HEIGHT as H } from './areia.timeline.js';

// Standalone illustrated reel. window.renderAreia(t) is deterministic for frame export.
const canvas=document.getElementById('frame'), c=canvas.getContext('2d');
let sync=null;
fetch('./areia-sync.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{sync=v;window.areiaReady=true;frame(Number(new URLSearchParams(location.search).get('t'))||0)}).catch(()=>{window.areiaReady=true});
const P={black:'#0A0A0F',green:'#7CFF4F',orange:'#FF8A3D',purple:'#5B2A86',yellow:'#FFD166',sea:'#07546B'};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const rr=(x,y,w,h,r,fill)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()};
const txt=(s,x,y,size=70,color='white',align='center',weight=900)=>{c.font=`${weight} ${size}px Arial,sans-serif`;c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';c.lineWidth=8;c.strokeStyle='#08101C';c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)};
const line=(x1,y1,x2,y2,color,w=5)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=w;c.stroke()};
const disc=(x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=fill;c.fill()};
const ellipse=(x,y,rx,ry,fill)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fillStyle=fill;c.fill()};
const grad=(top,bottom)=>{let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(0,0,W,H)};
function glow(x,y,r,color=P.green,alpha=.65){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,y,0,x,y,r);const n=parseInt(color.slice(1),16);g.addColorStop(0,`rgba(${n>>16},${n>>8&255},${n&255},${alpha})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()}
function sky(t,night=false){grad(night?'#130B27':'#522B80',night?'#092B46':'#FF8A3D');glow(810,440,500,P.orange,.24);disc(810,440,170,night?'#FBCB89':'#FFD390');for(let i=0;i<6;i++){let x=(i*310-t*22)%1500-200;ellipse(x,325+i%3*190,180,34,'rgba(255,207,178,.15)')}}
function beach(t,night=false){sky(t,night);c.fillStyle=P.sea;c.fillRect(0,810,W,510);for(let i=0;i<8;i++){let y=840+i*63+Math.sin(t*1.4+i)*11;line(0,y,W,y+35,'rgba(138,245,235,.25)',7)}c.fillStyle='#17141F';c.beginPath();c.moveTo(0,1110);c.bezierCurveTo(330,1160,680,1240,W,1160);c.lineTo(W,H);c.lineTo(0,H);c.fill();for(let i=0;i<180;i++){let x=(i*177)%W,y=1190+(i*97)%620;disc(x,y,1+i%3,i%7?'#49404A':'#7CFF4F')}}
function particles(t,x=540,y=790,n=30){for(let i=0;i<n;i++){const a=i*2.399+t*(i%2?-.5:.38),r=60+i*10+Math.sin(t*2+i)*8;disc(x+Math.cos(a)*r,y+Math.sin(a)*r,2+i%3,i%4===0?P.yellow:P.green)}}
// The same faceted face and silhouette are reused in every scene.
function monazito(x,y,s,t,pose='normal'){c.save();c.translate(x,y+Math.sin(t*3.14)*3*s);c.scale(s,s);let breath=1+Math.sin(t*Math.PI)*.035;glow(0,0,250*breath,P.green,.23);c.save();c.rotate(Math.sin(t*.9)*.025);
  line(-91,68,-147,pose==='point'?-18:85,'#303844',24);line(95,58,pose==='point'?158:153,pose==='point'?-80:87,'#303844',24);
  if(pose==='point')line(153,-80,177,-106,P.green,16);
  const facets=[[-105,-92],[-30,-162],[85,-121],[143,-30],[116,119],[20,160],[-92,111],[-147,8]];
  c.beginPath();facets.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();let g=c.createLinearGradient(-120,-170,130,160);g.addColorStop(0,'#565F68');g.addColorStop(.38,'#171D29');g.addColorStop(1,'#050911');c.fillStyle=g;c.fill();c.lineWidth=9;c.strokeStyle=P.green;c.stroke();
  c.fillStyle='rgba(130,160,180,.13)';c.beginPath();c.moveTo(-105,-92);c.lineTo(-30,-162);c.lineTo(-10,34);c.lineTo(-92,111);c.fill();c.beginPath();c.moveTo(85,-121);c.lineTo(143,-30);c.lineTo(20,160);c.lineTo(24,20);c.fill();
  line(-22,-145,-10,34,'#66777A',3);line(24,20,115,119,'#45535C',3);line(-10,34,-92,111,'#34404A',3);
  const blink=pose==='blink' && (t%2)<.18;for(const ex of [-50,58]){glow(ex,-15,40,P.green,.46);if(blink && ex===58)line(ex-16,-15,ex+16,-15,P.green,7);else ellipse(ex,-15,pose==='shock'?23:15,pose==='shock'?29:24,P.green)}
  c.beginPath();if(pose==='shock')c.ellipse(16,43,20,29,0,0,7);else c.arc(16,34,42,.15,Math.PI-.15);c.strokeStyle=P.green;c.lineWidth=7;c.stroke();
  line(-55,135,-69,177,'#333D47',22);line(62,135,80,179,'#333D47',22);c.restore();c.restore()}
function hand(t){beach(t);c.save();c.translate(535,1110);c.rotate(-.15);ellipse(0,150,350,150,'#C58E6D');for(let i=0;i<5;i++){c.save();c.translate(-260+i*120,80);c.rotate((i-2)*.12);rr(-43,-250,88,300,42,'#C58E6D');c.restore()}ellipse(0,34,230,83,'#201F27');for(let i=0;i<110;i++){let x=Math.sin(i*31)*190,y=Math.cos(i*19)*60+28;disc(x,y,2+i%5,i%5?P.black:P.green)}c.restore();glow(535,990,310,P.green,.4);monazito(770,900,.46,t,'blink');particles(t,555,970,18)}
function buried(t){beach(t);const local=t<4?t-2:t-28,n=Math.min(12,4+Math.floor(local*4));for(let i=0;i<n;i++){let x=115+i%4*270,y=1170+Math.floor(i/4)*155;ellipse(x,y+35,100,35,'#28232B');disc(x,y,42,['#B67858','#D8A079','#8C5B45'][i%3]);c.beginPath();c.arc(x,y-6,24,.2,2.9);c.strokeStyle='#38201B';c.lineWidth=4;c.stroke();disc(x-12,y-5,4,'#1B1515');disc(x+12,y-5,4,'#1B1515')}monazito(815,965,.55,t,'point')}
function map(t,k){grad('#0A1325','#142438');c.save();c.translate(520,825);let z=1+k*.48;c.scale(z,z);c.fillStyle='#143F48';c.beginPath();[[-270,-340],[20,-375],[200,-250],[290,-30],[140,100],[100,300],[-50,390],[-240,150],[-210,-80]].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.lineWidth=8;c.strokeStyle='#459B91';c.stroke();glow(188,57,175,P.green,.5);disc(188,57,18+12*Math.sin(t*4)**2,P.green);c.restore();monazito(700,1250,.55,t,'point');txt('BRASIL → ESPÍRITO SANTO',540,520,59);txt('GUARAPARI',540,670,95,P.green)}
function atom(t){grad('#03182A','#071328');for(let i=0;i<5;i++){c.beginPath();c.ellipse(540,850,250+i*58,70+i*22,t*.25+i*.6,0,7);c.strokeStyle=`rgba(124,255,79,${.45-i*.07})`;c.lineWidth=5;c.stroke()}glow(540,850,340,'#4FAEFF',.32);disc(540,850,105,'#0C3352');txt('Th',540,850,105,P.green);monazito(775,1220,.55,t,'point')}
function john(t,k){grad('#624A35','#D4AC75');beach(t);c.fillStyle='rgba(111,74,44,.45)';c.fillRect(0,0,W,H);txt('1898',540,360,150,P.yellow);disc(310,860,85,'#B98F69');rr(235,930,150,290,40,'#5D4638');ellipse(310,800,140,32,'#392F2A');rr(255,735,110,80,12,'#392F2A');line(375,965,550,1050,'#322B28',18);disc(550,1050,68,'rgba(202,224,214,.25)');c.beginPath();c.arc(550,1050,68,0,7);c.strokeStyle='#273238';c.lineWidth=14;c.stroke();rr(640,1090,150,220,20,'rgba(250,230,190,.35)');rr(630,1060,170,35,12,'#46413A');for(let i=0;i<35;i++)disc(660+i%8*17,1210+Math.floor(i/8)*17,5,'#23202A');monazito(855,900,.45,t,'point')}
function lamp(t,k){grad('#191124','#0A182A');for(let i=0;i<5;i++){rr(i*250-50,700,170,700,8,'#27263B');for(let j=0;j<4;j++)rr(i*250+10,770+j*150,50,80,5,'#624A42')}line(530,500,530,1380,'#1A1D26',24);rr(450,690,160,240,25,k>.35?'#E7E1C2':'#565762');if(k>.35)glow(530,800,420,'#FFF4C7',.55);txt('TÓRIO NO LAMPIÃO',540,400,78,P.green);monazito(835,1110,.62,t,'point')}
function reactor(t,k){grad('#07132B','#07191D');for(let i=0;i<6;i++){rr(90+i*155,670,115,690,20,'#233948');glow(145+i*155,780,130,'#39A7FF',.28)}glow(540,990,450,'#62B9FF',.4);ellipse(540,1210,380,130,'#166481');ellipse(540,1170,260,85,'#85E7FF');txt('INDÚSTRIA NUCLEAR',540,430,74,P.green);monazito(540,930,.88,t,'normal');rr(472,899,65,30,6,'#090A0E');rr(545,899,65,30,6,'#090A0E')}
function bus(t,k){beach(t);rr(70+k*120,840,750,340,50,'#F6CC7A');rr(85+k*120,865,720,160,20,'#FFF2D1');for(let i=0;i<5;i++)rr(120+k*120+i*130,885,90,110,8,'#376A78');for(const x of [220,700])disc(x+k*120,1180,75,'#1B1D25');rr(140,520,800,160,22,'#1B453B');txt('CIDADE SAÚDE',540,600,90,P.green);monazito(830,1320,.68,t,'point')}
function petri(t,k){grad('#102833','#1B4654');rr(125,430,830,1090,45,'#E0ECE6');rr(180,520,720,880,25,'#769D9E');ellipse(540,970,310,200,'#BBDAD0');ellipse(540,950,285,170,'#244E60');for(let i=0;i<42;i++){if(k<(i%7)/7+.22){let x=540+Math.sin(i*16)*250,y=950+Math.cos(i*41)*130;disc(x,y,7+i%6,P.green)}}rr(320,1230,440,110,20,'#0A342D');txt('EM ESTUDO',540,1285,72,P.green);txt('UFES',540,370,90);monazito(830,650,.42,t,'point')}
function erosion(t,k){beach(t,true);c.fillStyle='#07546B';c.beginPath();c.moveTo(0,950+k*220);for(let x=0;x<=W;x+=30)c.lineTo(x,940+k*220+Math.sin(x*.018+t*3)*50);c.lineTo(W,1550);c.lineTo(0,1550);c.fill();for(let i=0;i<70;i++){let x=(i*171+t*80)%W,y=1130+(i*93)%320;disc(x,y,2+i%4,'#13121A')}monazito(680,970,.72,t,'shock');txt('ESSA AREIA TÁ',540,405,72);txt('SUMINDO',540,510,110,P.green)}
function decision(t){grad('#140D27','#071B25');glow(540,900,350,P.green,.3);monazito(540,790,1,t,'normal');const k=smooth((t-37)/.6),dx=(1-k)*460;rr(90-dx,1130,430,245,30,'#175C37');rr(560+dx,1130,430,245,30,'#6E2330');if(k>.8){txt('DEITARIA',305,1250,67,P.green);txt('NUNCA',775,1250,74,'#FF7180');txt('OU',540,1260,55,P.yellow)}txt('VOCÊ DEITARIA?',540,420,83)}
// A new story action every 1.4 seconds; entries slide in without elastic scale.
function action(s,t){
  const local=t-s.start,beat=Math.floor(local/1.4),phase=clamp((local%1.4)/.18);
  c.save();c.globalAlpha=phase;
  if(s.id==='mapa'){
    if(beat===0){txt('BRASIL',540,1050,110,P.yellow);line(560,1100,650,1170,P.yellow,12)}
    if(beat===1){glow(710,950,220,P.green,.7);txt('ES',735,990,120,P.green)}
    if(beat>=2){rr(215,1090,650,140,26,'rgba(3,14,25,.86)');txt('PRAIA DA AREIA PRETA',540,1160,58,P.green)}
  }
  if(s.id==='john'){
    if(beat===1){rr(525,1000,365,255,22,'rgba(237,214,166,.92)');txt('AMOSTRA',708,1080,55,'#392F2A');for(let i=0;i<25;i++)disc(568+i%6*48,1155+Math.floor(i/6)*19,5,'#24212A')}
    if(beat>=2){rr(430,550,540,150,20,'rgba(42,31,26,.86)');txt('PARA ANÁLISE',700,625,65,P.yellow)}
  }
  if(s.id==='lampiao'){
    if(beat===1){glow(530,810,480,'#FFF4C7',.72);for(let i=0;i<16;i++){let a=i*Math.PI/8;line(530+Math.cos(a)*130,810+Math.sin(a)*130,530+Math.cos(a)*240,810+Math.sin(a)*240,'#FFF4C7',5)}}
    if(beat>=2){rr(115,1100,520,145,23,'rgba(7,15,26,.86)');txt('MAIS LUZ!',375,1170,78,P.yellow)}
  }
  if(s.id==='reator'&&beat>=1){for(let i=0;i<5;i++)glow(260+i*140,900+Math.sin(t*3+i)*60,120,'#74CFFF',.4);txt('TÓRIO',540,1320,90,P.green)}
  if(s.id==='cidade'){
    if(beat>=1){for(let i=0;i<4;i++){let x=170+i*200+(t-25)*28;disc(x,1270,34,['#B67858','#D8A079','#8C5B45'][i%3]);line(x,1305,x,1370,'#422E48',18)}}
    if(beat>=2){rr(300,350,480,115,24,'rgba(17,40,36,.88)');txt('ANOS 1960',540,410,72,P.yellow)}
  }
  if(s.id==='ciencia'&&beat>=1){rr(255,1120,570,105,20,'rgba(6,30,37,.9)');txt('BACTÉRIAS ↓',540,1170,72,P.green)}
  if(s.id==='erosao'&&beat>=1){rr(205,1130,670,120,20,'rgba(5,17,27,.88)');txt('EROSÃO',540,1190,82,P.yellow)}
  c.restore();
}
function frame(t){const audioTime=t;let storyTime=t;
  if(sync?.segments?.length){const idx=sync.segments.findIndex(v=>audioTime>=v.start&&audioTime<v.end);if(idx>=0){const a=SCENES[idx],v=sync.segments[idx];storyTime=a.start+(audioTime-v.start)/(v.end-v.start)*(a.end-a.start)}else{const next=sync.segments.findIndex(v=>audioTime<v.start);storyTime=next<0?DURATION-.04:SCENES[next].start}}
  t=clamp(storyTime,0,DURATION-1/30);c.clearRect(0,0,W,H);const s=sceneAt(t),k=clamp((t-s.start)/(s.end-s.start));
  // New framing every 1.4s, always moving closer within a scene. No elastic zoom.
  const shot=Math.floor((t-s.start)/1.4),zoom=1+shot*.055;
  c.save();c.translate(W/2,H/2);c.scale(zoom,zoom);c.translate(-W/2,-H/2);c.translate(-15*k,-8*k);
  if(s.id==='mao'||s.id==='loop')hand(s.id==='loop'?t-40:t);
  else if(s.id==='banhistas'||s.id==='turistas')buried(t);
  else if(s.id==='mapa')map(t,k);
  else if(s.id==='monazita'){grad('#09151F','#204035');glow(540,850,480,P.green,.35);monazito(540,810,1.65,t,'normal');rr(125,1220,830,170,26,'rgba(3,12,17,.83)');txt('MONAZITA · CONTÉM TÓRIO',540,1290,63,P.green);txt('RADIAÇÃO NATURAL',540,1395,55)}
  else if(s.id==='torio')atom(t);
  else if(s.id==='john')john(t,k);
  else if(s.id==='lampiao')lamp(t,k);
  else if(s.id==='reator')reactor(t,k);
  else if(s.id==='cidade')bus(t,k);
  else if(s.id==='ciencia')petri(t,k);
  else if(s.id==='erosao')erosion(t,k);
  else if(s.id==='decisao')decision(t);
  action(s,t);
  c.restore();
  // Only four story peaks get an impact flash.
  const peak=[0,21,34,37].some(x=>Math.abs(t-x)<.22);if(peak){c.fillStyle=`rgba(255,255,255,${(1-Math.abs(t-Math.round(t*1))/ .22)*.08})`;c.fillRect(0,0,W,H)}
  if(s.id==='mao'){txt('RADIOATIVA',540,420,132,P.green)}
  if(s.id==='banhistas')txt('DE PROPÓSITO?',540,390,86,P.yellow);
  if(s.id==='mapa')txt('ENTRE AS MAIS ALTAS DO MUNDO',540,1375,48,P.yellow);
  if(s.id==='loop'){rr(170,1200,740,110,25,'rgba(5,10,18,.9)');txt('SEGUE @guaraparipixel',540,1255,61,P.green)}
  // Fixed regions: all text and calls to action stay at y <= 1500.
  if(sync?.words?.length){const i=sync.words.findIndex(q=>audioTime>=q.start&&audioTime<q.end);if(i>=0){const from=Math.floor(i/3)*3,words=sync.words.slice(from,from+3);rr(80,1375,920,120,24,'rgba(5,10,18,.9)');c.font='900 62px Arial,sans-serif';let widths=words.map(q=>c.measureText(q.text).width);let total=widths.reduce((a,b)=>a+b,0)+(words.length-1)*25;const size=Math.min(62,62*850/total);if(size<62){c.font=`900 ${size}px Arial,sans-serif`;widths=words.map(q=>c.measureText(q.text).width);total=widths.reduce((a,b)=>a+b,0)+(words.length-1)*25}let x=540-total/2;words.forEach((q,j)=>{txt(q.text,x,1435,size,from+j===i?P.yellow:'#fff','left');x+=widths[j]+25})}}
  const v=c.createRadialGradient(540,890,400,540,890,1200);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.38)');c.fillStyle=v;c.fillRect(0,0,W,H);
  return {scene:s.id,time:t};}
window.renderAreia=frame;
window.renderAreiaCover=()=>{beach(0,true);glow(540,1010,520,P.green,.5);monazito(540,1030,1.35,0,'point');particles(0,540,1030,38);rr(80,300,920,390,38,'rgba(5,10,18,.9)');txt('A PRAIA',540,380,106);txt('RADIOATIVA',540,505,122,P.green);txt('DO BRASIL',540,625,105);rr(185,1380,710,100,30,'rgba(5,10,18,.85)');txt('@guaraparipixel',540,1430,57,P.yellow)};
frame(Number(new URLSearchParams(location.search).get('t'))||0);
