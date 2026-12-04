import { overlay, hd, hdReset } from './minigames.js';
import { gameNow } from './estabilidade55.js';
import { onceResult } from './qualidade.js';
import { AIR_JOBS, AIR_DESTINATIONS, CABIN_REQUESTS, airRound, flightRules, newFlight, stepFlight, flightScore, trafficAt } from './aviacao.js';
import { paintAircraft } from './aeroporto-art.js';

const COLORS = ['#f5bc68','#78ddc6','#a3b9fe'];
const INK = '#102d45';
const TEXT = '#f6f0dd';
const flightScenery = (rules,night) => {
  const bg=document.createElement('canvas');
  bg.width=300;bg.height=190;
  const c=bg.getContext('2d');
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  fill(0,0,300,190,rules.sky);
  fill(0,82,300,109,rules.sea);
  fill(0,72,300,10,night?'#6d7395':'#b7dad0');
  fill(0,79,300,4,night?'#8286a2':'#e5dddd');
  fill(0,84,300,5,night?'#48738b':'#82bec0');
  fill(243,30,night?9:14,night?9:14,night?'#d7eeed':'#ffdfa1');
  for(let i=0;i<12;i++){
    const x=(i*53+41)%299,y=34+(i*11)%42;
    if(night)fill(x,y,1+(i%4===0),1,i%4===0?'#dfedeb':'#a7badb');
    else if(i%2===0){fill(x,y,17+(i%5)*4,2,'#e9eee0');fill(x+5,y-2,8+(i%7),2,'#f4efdd');}
  }
  for(let i=0;i<33;i++){
    const x=(i*67+34)%300,y=93+(i*23)%87;
    fill(x,y,2+(i%7)*2,1,night?'#2d5a75':'#4e91a2');
  }
  return bg;
};
const bagTags = ['CS-103','CS-221','CS-416'];

export function aviationGame(id, som, seed) {
  return new Promise(resolve => {
    const ui = overlay(AIR_JOBS[id].title, '', { ready:true });
    ui.el.classList.add('aviationActivity');
    hd(ui);
    const primary = ui.el.querySelector('.mgbtn');
    const controls = document.createElement('div');
    controls.className = 'airControls';
    primary.before(controls);
    const close = onceResult(result => {
      window.removeEventListener('keydown', keydown, true);
      window.removeEventListener('keyup', keyup, true);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', release);
      ui.close();
      resolve(result);
    });
    const clear = ui.el.querySelector('.mgx');
    let previous = gameNow(), finished = false, held = '', input = 0;
    const sim = id in flightRules;
    const finish = (points, summary, detail) => {
      if (finished) return;
      finished = true;
      release();
      controls.replaceChildren();
      ui.msg('<b>'+summary+'</b><br>'+detail+' · '+points+'/100');
      primary.style.display = '';
      ui.result(() => close({ pontos:points, estrelas:points>=95?3:points>=70?2:points>=35?1:0 }));
      clear.onclick = () => primary.click();
    };
    clear.onclick = () => close(null);
    const running = () => ui.phase === 'play' && !finished && !document.hidden;
    function release() { held = ''; input = 0; }
    ui.el.addEventListener('gp:release', release);
    const options = sim ? ['Descer','Subir'] : id==='solo' ? ['Portão A','Portão B','Portão C'] : CABIN_REQUESTS;
    const keys = sim ? ['ArrowDown','ArrowUp'] : ['1','2','3'];
    const play = sim ? flightScene(ui,id,finish,() => input,som) : serviceScene(ui,id,seed,finish,som);

    function press(i, source) {
      if (!running()) return;
      if (!sim) { play.select(i); return; }
      if (held) return;
      input = i===0?-1:1;
      held = source;
    }
    function lift(source) { if (held===source) release(); }
    for (let i=0;i<options.length;i++) {
      const b=document.createElement('button');
      b.type='button';
      b.textContent=options[i];
      b.style.setProperty('--air-key',COLORS[i]);
      controls.append(b);
      if (sim) {
        b.onpointerdown = e => {
          if (e.button!==0) return;
          e.preventDefault();
          b.setPointerCapture?.(e.pointerId);
          press(i,e.pointerId);
        };
        b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => lift(e.pointerId);
        b.onkeydown = e => {
          if (![' ','Enter'].includes(e.key)) return;
          e.preventDefault();
          if (!e.repeat) press(i,b);
        };
        b.onkeyup = e => { if ([' ','Enter'].includes(e.key)) lift(b); };
        b.onblur = () => lift(b);
      } else b.onclick = () => press(i);
    }
    function keydown(e) {
      if (e.key==='Escape') { e.preventDefault();e.stopPropagation();clear.click();return; }
      const i=keys.indexOf(e.key);
      if (i<0||!running()) return;
      e.preventDefault();e.stopPropagation();
      if (!e.repeat) press(i,e.key);
    }
    function keyup(e) { lift(e.key); }
    window.addEventListener('keydown',keydown,true);
    window.addEventListener('keyup',keyup,true);
    window.addEventListener('blur',release);
    document.addEventListener('visibilitychange',release);
    const draw = now => {
      hdReset(ui.c);
      const dt=ui.phase==='play'?Math.max(0,Math.min((now-previous)/1000,.06)):0;
      previous=now;
      play.draw(dt);
      ui.frame(draw);
    };
    ui.frame(draw);
  });
}

function serviceScene(ui,id,seed,finish,som) {
  const { P, c, txt } = ui;
  const solo = id==='solo', count=5;
  const manifest = airRound(seed,count,3);
  const rotate=(seed%3+3)%3;
  let elapsed=0, received=0, correct=0, cue=0;
  function status() {
    if (solo) return 'Compare o destino da mala com a lista dos portões.';
    if (elapsed<4) return 'Memorize os pedidos antes de servir.';
    return 'Sirva o pedido do assento destacado. No teclado, use 1, 2 e 3.';
  }
  function draw(dt) {
    elapsed += dt;
    cue=Math.max(0,cue-dt);
    if (received>=count&&!cue) {
      finish(correct*20,correct>=4?'Turno aprovado':'Mais um turno de treino',correct+' de '+count+' '+(solo?'malas encaminhadas':'pedidos atendidos')+(correct<4?' · releia a sequência':''));
      return;
    }
    ui.msg(status());
    P(0,0,300,190,INK);
    P(0,30,300,5,'#35627b');
    txt(solo?'TRIAGEM DE BAGAGENS':'CABINE · COSTA DO SOL',150,20,TEXT,10);
    if (solo) {
      for (let i=0;i<3;i++){
        P(i*97+5,45,94,44,'#1d4256');P(i*97+5,45,94,3,COLORS[i]);
        txt('PORTÃO '+String.fromCharCode(65+i),i*97+52,62,COLORS[i],8);
        txt(AIR_DESTINATIONS[(i+rotate)%3],i*97+52,78,TEXT,7);
      }
      P(13,119,274,47,'#254556');
      for(let k=16;k<286;k+=14)P(k,162,7,1,'#537888');
      const dest = manifest[Math.min(received,count-1)];
      P(35,119,49,32,COLORS[dest]);P(50,114,19,6,'#487387');P(54,116,11,3,INK);
      P(39,124,41,2,'#f3eac5');P(64,134,15,13,'#efe6c9');
      txt(bagTags[dest],72,143,INK,5);
      txt(AIR_DESTINATIONS[dest],179,145,TEXT,12);
    } else {
      P(21,45,258,114,'#254b61');
      P(21,45,258,4,'#56889a');
      for(let i=0;i<count;i++) {
        const active=i===received&&elapsed>=4, x=30+i*50;
        P(x,67,38,72,active?'#ba9259':'#37667d');P(x+2,69,34,15,'#548692');
        P(x+4,88,30,11,'#224b62');P(x+4,134,30,3,active?'#ffdc88':'#639991');
        txt((i+1)+'A',x+18,82,TEXT,8);
        const message = elapsed<4?CABIN_REQUESTS[manifest[i]]:i<received?'✓':i===received?'?':'–';
        txt(message,x+19,117,elapsed<4?COLORS[manifest[i]]:TEXT,7);
      }
      if(elapsed<4)P(21,154,258*Math.max(0,1-elapsed/4),3,'#f5bc68');
    }
    txt(Math.min(received,count)+' de '+count+' · '+correct+' certos',150,181,TEXT,8);
    if(cue>0){c.globalAlpha=.8;P(1,1,298,3,play.last?'#79daae':'#f17a70');c.globalAlpha=1;}
  }
  const play={
    last:false,draw,
    select(index) {
      if (received>=count || cue>0 || (!solo&&elapsed<4)) return;
      play.last=(solo?(index+rotate)%3:index)===manifest[received];
      if(play.last)correct++;
      cue=.25;
      received++;
      som(play.last?'oi':'erro');
    }
  };
  return play;
}

function flightScene(ui,id,finish,control,som) {
  const { P, c, txt } = ui, rules=flightRules[id], s=newFlight();
  const gateX=0.26;
  const gateAt=i=>gateX+0.50*i/Math.max(1,rules.gates.length-1);
  const height=a=>144-a*112;
  const night=id==='enseada';
  const background=flightScenery(rules,night);
  const islands=id==='voo'?[86,139,195]:id==='morro'?[138]:[79,174];
  const altimeter = (alt,lo,hi) => {
    P(18,40,9,101,'#18384d');
    P(19,height(hi),7,height(lo)-height(hi),'#a1d09e');
    P(15,height(alt),15,2,TEXT);
  };
  let reported = 0, landed = false;
  return { draw(dt){
    stepFlight(s,dt,control(),rules);
    const landing=s.t>=.79, next=rules.gates[s.gate];
    const feedback = s.t<.22 ? 'Decole e mantenha a altura do primeiro arco.' : landing
      ? 'Pouse dentro da faixa verde do altímetro. Pressione Descer em toques curtos.'
      : 'Alinhe a altura do avião com o centro dos arcos. Solte para manter.';
    ui.msg(feedback);
    c.drawImage(background,0,0);
    for (let i=0; i<(ui.light?4:8); i++) {
      const x=(38+i*49-Math.floor(s.t*520)%49)%294;
      P(x,101+i*8,13+i,1,night?'#4b7292':'#6eb6bc');
    }
    for (const [i,x] of islands.entries()) {
      const p=x-Math.floor(s.t*105), y=100+i*12, w=id==='morro'?84:32+i*6;
      P(p-3,y+7,w+4,4,night?'#54818a':'#78babb');
      P(p,y,w,9,'#b49c78');P(p+3,y+1,w-6,5,night?'#b6aa86':'#edd394');
      for(let k=1;k<w-5;k+=5){
        const top=Math.round(2+Math.sin(k/(w-4)*Math.PI)*(5+(i%2)*4))+(k*3%4);
        P(p+k,y-top,6,top+2,night?'#395b69':'#587e6a');
        P(p+k,y-top-2,4,3,night?'#54758a':'#769679');
        if(night&&k%3===1)P(p+k,y+2,2,1,'#f2d599');
      }
    }
    const runwayX=s.t>.75?300-(s.t-.75)*1490:0-s.t*1000;
    if (runwayX>-240&&runwayX<300) {
      P(runwayX,145,240,35,'#394a58');
      P(runwayX,145,240,2,'#ece0be');
      for(let x=runwayX+10;x<runwayX+235;x+=16){P(x,159,6,2,'#e0dcca');P(x,147,2,2,'#ffdd90');}
    }
    if (!landing) {
      for (let j=s.gate; j<Math.min(s.gate+2,rules.gates.length); j++) {
        const x=79+(gateAt(j)-s.t)*455, y=height(rules.gates[j]), h=rules.window*112;
        P(x-4,y-h-2,14,3,'#fff0a8');P(x-4,y+h,14,3,'#fff0a8');
        P(x+9,y-h-2,3,h*2+5,'#f2ce75');P(x-3,y-1,6,2,'#ffffff');
      }
    }
    altimeter(s.alt,landing?.035:Math.max(.035,(next??.25)-rules.window),landing?.15:Math.min(.88,(next??.25)+rules.window));
    const nose=control()*-.18;
    paintAircraft(c,77,height(s.alt),nose,1.16,night?'#e29c72':'#289b92',.71);
    P(0,0,300,26,INK);P(0,177,300,13,INK);P(0,185,300*s.t,3,'#ffd48b');
    txt('ARCOS '+s.passed+'/'+rules.gates.length,12,17,TEXT,8,'left');
    txt(landing?'APROXIMAÇÃO':s.t<.09?'DECOLAGEM':'EM VOO',286,17,TEXT,8,'right');
    if (s.gate!==reported){reported=s.gate;som(s.lastGate?'oi':'erro');}
    if (s.touchdown&&!landed){landed=true;som('oi');}
    if (s.finished) {
      const score=flightScore(s,rules);
      const summary=s.touchdown?'Pouso confirmado':'Arremetida segura';
      const detail=s.passed+'/'+rules.gates.length+' arcos · '+(s.touchdown?'Aeronave entregue':'Chegue à faixa verde antes da cabeceira');
      finish(score,summary,detail);
    }
  }};
}

export function airTour(map) {
  return new Promise(resolve => {
    const ui=overlay('Janela para Guarapari','Trocar lado da janela',{ready:true});
    hd(ui);
    const zoom=ui.light?1.12:1.26, h=145, w=300, scale=map.R||1;
    const {c,P,txt}=ui, sample={};
    const primary=ui.el.querySelector('.mgbtn');
    let previous=gameNow(),elapsed=0,side=1,offset=1,done=false;
    const key=e=>{
      if(e.key!=='Escape')return;
      e.preventDefault();e.stopPropagation();close();
    };
    const close=onceResult(()=>{
      window.removeEventListener('keydown',key,true);
      ui.close();resolve();
    });
    ui.el.querySelector('.mgx').onclick=close;
    window.addEventListener('keydown',key,true);
    primary.onclick=()=>{ side *= -1; };
    const draw=now=>{
      const dt=ui.phase==='play'?Math.max(0,Math.min((now-previous)/1000,.06)):0;
      previous=now;elapsed+=dt;
      hdReset(c);
      const coastal=elapsed<12;
      const t=coastal?73+elapsed*2.05:3+(elapsed-12)*1.2;
      const p=trafficAt(t,sample);
      offset+=(side-offset)*Math.min(1,dt*5);
      const sw=w/zoom, sh=h/zoom;
      const left=Math.max(0,Math.min(map.width/scale-sw,p.x-sw/2+offset*36));
      const top=Math.max(0,Math.min(map.height/scale-sh,p.y-sh/2-p.alt*.35));
      c.imageSmoothingEnabled=false;
      c.drawImage(map,left*scale,top*scale,sw*scale,sh*scale,0,21,w,h);
      paintAircraft(c,(p.x-left)*zoom,21+(p.y-top-p.alt*.34)*zoom,p.angle,zoom*1.2);
      const caption=coastal?(p.y<850?'Praia do Morro':'Centro e litoral sul'):t<16?'Aproximação norte':t<22?'Pousando no Costa do Sol':'No pátio do aeroporto';
      P(0,0,300,21,INK);P(0,166,300,24,INK);
      P(0,187,Math.min(300,300*elapsed/32),2,'#ffd478');
      txt(caption,150,14,TEXT,8);
      txt(coastal?'Voo panorâmico':'Chegada ao terminal',150,183,TEXT,8);
      ui.msg(coastal?'Olhe pela janela para acompanhar o avião sobre a cidade.':'Da aproximação ao pátio, acompanhe a chegada ao Costa do Sol.');
      if(elapsed>=32&&!done){
        done=true;
        ui.msg('Chegamos ao Aeroporto Costa do Sol.');
        ui.result(close);
      }
      if(!done)ui.frame(draw);
    };
    ui.frame(draw);
  });
}
