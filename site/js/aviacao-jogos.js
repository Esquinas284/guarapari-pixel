import { overlay, hd, hdReset } from './minigames.js';
import { gameNow } from './estabilidade55.js';
import { onceResult } from './qualidade.js';
import { AIR_JOBS, AIR_DESTINATIONS, CABIN_REQUESTS, airRound, AIR_LANDING, airGateTime, flightRules, newFlight, stepFlight, flightScore, trafficAt, flightCoastLabel } from './aviacao.js';
import { paintAircraft } from './aeroporto-art.js';
import { TOWER_SLOTS, towerPlace } from './torre.js';
import { FLIGHT_SPOTS, LAND_MARKER, LAND_RANGE, openFlight, flightGuide, landOpenFlight, updateOpenFlight } from './voo-livre.js';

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
const BRIEF = {
  solo:'Leia o destino da mala e toque no portão correspondente. Acerte 4 de 5 para conseguir a licença.',
  cabine:'Memorize os cinco pedidos antes de atender. Depois, sirva os assentos na ordem. Quatro acertos liberam a licença.',
  flight:'Segure Subir ou Descer para cruzar os arcos. Na chegada, entre na faixa de pouso e solte o comando antes da cabeceira.',
  practice:'Pratique a descida. Entre na faixa de pouso e solte o comando antes da cabeceira. O resultado fica fora da carreira.'
};

function paintCabinItem(P,item,x,y) {
  P(x-6,y-1,12,12,'#14283e');
  if(item===2){
    P(x-5,y,10,8,'#b8a5e4');P(x-4,y+1,8,2,'#e2d7f8');P(x-4,y+6,8,2,'#8a78b2');
  }else{
    P(x-4,y+1,8,9,item===0?'#76cee2':'#f6ab53');
    P(x-3,y+1,6,2,item===0?'#d3f3ed':'#ffe1a0');
    if(item===0)P(x-2,y-2,4,3,'#b8e8e9');
    else {P(x+1,y-3,2,6,'#a5d69c');P(x+2,y-3,3,1,'#a5d69c');}
  }
}

export function aviationGame(id, som, seed, options={}) {
  return new Promise(resolve => {
    const ui = overlay(options.title||AIR_JOBS[id].title, '', { ready:true });
    ui.el.classList.add('aviationActivity');
    ui.cv.setAttribute('aria-label',id==='solo'?'Esteira de bagagens':id==='cabine'?'Mapa dos assentos':'Avião, arcos e indicador de altura');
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
    let previous=gameNow(),finished=false;
    const held=new Map();
    const release=()=>held.clear();
    const currentInput=()=>{
      let direction=0;
      for(const value of held.values())direction+=value;
      return Math.sign(direction);
    };
    const sim = id in flightRules;
    const finish = (points, summary, detail) => {
      if (finished) return;
      finished = true;
      release();
      controls.replaceChildren();
      const result={pontos:points,estrelas:points>=95?3:points>=70?2:points>=35?1:0};
      options.onFinish?.(result);
      ui.msg('<b>'+summary+'</b><br>'+detail+(options.practice?'':' · '+points+'/100'));
      ui.result(() => close(result),options.onReplay);
      clear.onclick = () => primary.click();
    };
    clear.onclick = () => close(null);
    const running = () => ui.phase === 'play' && !finished && !document.hidden;
    ui.el.addEventListener('gp:release', release);
    const buttons = sim ? ['↓ Descer','↑ Subir'] : id==='solo' ? ['Portão A','Portão B','Portão C'] : CABIN_REQUESTS;
    const keys = sim ? ['ArrowDown','ArrowUp'] : ['1','2','3'];
    const play = sim ? flightScene(ui,id,finish,currentInput,som,options) : serviceScene(ui,id,seed,finish,som);
    let help;
    if (id==='cabine') {
      help=document.createElement('button');
      help.type='button';
      help.className='airRequestHelp';
      help.textContent='Consultar pedido';
      help.onclick=()=>{if(running())play.cabinAction();};
      controls.after(help);
    }

    function press(i, source) {
      if (!running()) return;
      if (!sim) { play.select(i); return; }
      held.set(source,i===0?-1:1);
    }
    function lift(source) { held.delete(source); }
    for (let i=0;i<buttons.length;i++) {
      const b=document.createElement('button');
      b.type='button';
      b.textContent=buttons[i];
      if(id==='solo'){
        const dest=document.createElement('small');
        dest.textContent=play.destination(i);
        b.append(dest);
      }
      b.style.setProperty('--air-key',COLORS[i]);
      controls.append(b);
      if (sim) {
        b.onpointerdown = e => {
          if (e.button!==0) return;
          e.preventDefault();
          try { b.setPointerCapture?.(e.pointerId); } catch {}
          press(i,e.pointerId);
        };
        b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => lift(e.pointerId);
        b.oncontextmenu = e => e.preventDefault();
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
      if (e.key==='Escape') { e.preventDefault();e.stopImmediatePropagation();clear.click();return; }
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
      const ready=ui.phase==='ready';
      play.draw(dt,ready);
      if(ready)ui.msg(BRIEF[options.practice?'practice':sim?'flight':id]);
      if(help&&!finished){
        const text=play.memorizing()?'Já memorizei':'Consultar pedido · máx. 80';
        if(help.textContent!==text)help.textContent=text;
        const disabled=play.memorizing()||play.switching();
        for(const button of controls.children)if(button.disabled!==disabled)button.disabled=disabled;
        help.disabled=play.switching();
      }
      if(!finished)ui.frame(draw);
    };
    ui.frame(draw);
  });
}

function serviceScene(ui,id,seed,finish,som) {
  const { P, c, txt } = ui;
  const solo = id==='solo', count=5;
  const manifest = airRound(seed,count,3);
  const rotate=(seed%3+3)%3;
  let elapsed=0, received=0, correct=0, cue=0, helpTime=0, helped=false, feedback='';
  const results=[];
  function status() {
    if(cue>0)return feedback;
    if (solo) return '<b>Mala '+(received+1)+' de '+count+' · '+AIR_DESTINATIONS[manifest[received]]+'</b><br>Escolha o portão desse destino.';
    if (elapsed<5) return 'Leia os cinco pedidos.'+(elapsed<4.55?' Toque em Já memorizei quando estiver pronto.':'');
    if(helpTime>0)return 'Assento '+(received+1)+'A pediu '+CABIN_REQUESTS[manifest[received]]+'.';
    return 'Sirva o pedido do assento '+(received+1)+'A. No teclado, use 1, 2 e 3.';
  }
  function draw(dt,ready) {
    elapsed += dt;
    cue=Math.max(0,cue-dt);
    helpTime=Math.max(0,helpTime-dt);
    if (received>=count&&!cue) {
      const score=Math.min(helped?80:100,correct*20);
      finish(score,correct>=4?'Turno aprovado':'Mais um turno de treino',correct+' de '+count+' '+(solo?'malas encaminhadas':'pedidos atendidos')+(correct<4?' · releia a sequência':''));
      return;
    }
    if(!ready)ui.msg(status());
    P(0,0,300,190,INK);
    P(0,30,300,5,'#35627b');
    txt(solo?'TRIAGEM DE BAGAGENS':'CABINE · COSTA DO SOL',150,20,TEXT,10);
    if (solo) {
      for (let i=0;i<3;i++){
        P(i*97+5,45,94,44,'#1d4256');P(i*97+5,45,94,3,COLORS[i]);
        txt('PORTÃO '+String.fromCharCode(65+i),i*97+52,62,COLORS[i],8);
        txt(AIR_DESTINATIONS[(i+rotate)%3],i*97+52,78,TEXT,7);
      }
      P(13,119,274,47,'#254556');P(13,119,274,3,'#638694');P(13,165,274,3,'#142a40');
      const beltOffset=ui.light?0:Math.floor(elapsed*12)%14;
      for(let k=16+beltOffset;k<283;k+=14)P(k,160,5,2,'#537888');
      const dest = manifest[Math.min(received,count-1)];
      P(35,119,49,32,COLORS[dest]);P(50,114,19,6,'#487387');P(54,116,11,3,INK);
      P(39,124,41,2,'#f3eac5');P(64,134,15,13,'#efe6c9');
      txt(bagTags[dest],72,143,INK,5);
      txt(AIR_DESTINATIONS[dest],179,145,TEXT,12);
    } else {
      P(21,45,258,114,'#254b61');
      P(21,45,258,4,'#56889a');
      P(21,143,258,11,'#31596d');
      for(let x=23;x<273;x+=11)P(x,148,6,1,'#6d9d9c');
      for(let i=0;i<count;i++) {
        const active=i===received&&elapsed>=5, x=30+i*50;
        P(x,67,38,72,active?'#ba9259':'#37667d');P(x+2,69,34,15,'#548692');
        P(x+4,88,30,11,'#224b62');P(x+4,134,30,3,active?'#ffdc88':'#639991');
        P(x-2,95,4,22,'#213e50');P(x+36,95,4,22,'#213e50');
        P(x+10,68,16,3,'#86a9ad');P(x+7,128,24,2,'#678d98');
        txt((i+1)+'A',x+18,82,TEXT,8);
        const visible=!ready&&(elapsed<5||helpTime>0&&i===received);
        const message = visible?CABIN_REQUESTS[manifest[i]]:i<received?(results[i]?'✓':'×'):i===received?'?':'–';
        if(active){P(x+16,57,7,3,'#ffdc88');P(x+18,60,3,4,'#ffdc88');}
        if(visible)paintCabinItem(P,manifest[i],x+19,104);
        txt(message,x+19,visible?127:117,visible?COLORS[manifest[i]]:TEXT,7);
      }
      if(elapsed<5)P(21,154,258*Math.max(0,1-elapsed/5),3,'#f5bc68');
    }
    txt(Math.min(received,count)+' de '+count+' · '+correct+' certos',150,181,TEXT,8);
    if(cue>0){c.globalAlpha=.8;P(1,1,298,3,play.last?'#79daae':'#f17a70');c.globalAlpha=1;}
  }
  const play={
    last:false,draw,
    destination:index=>AIR_DESTINATIONS[(index+rotate)%3],
    memorizing:()=>elapsed<5,
    switching:()=>cue>0||received>=count,
    cabinAction() {
      if(elapsed<5){elapsed=5;return;}
      if(received>=count||cue>0)return;
      helpTime=2;
      helped=true;
    },
    select(index) {
      if (received>=count || cue>0 || (!solo&&elapsed<5)) return;
      play.last=(solo?(index+rotate)%3:index)===manifest[received];
      if(play.last)correct++;
      results[received]=play.last;
      feedback=play.last?(solo?'✓ Mala no portão certo.':'✓ Pedido entregue.') : solo?'Esta mala seguia para '+AIR_DESTINATIONS[manifest[received]]+'.':'Pedido do assento '+(received+1)+'A: '+CABIN_REQUESTS[manifest[received]]+'.';
      helpTime=0;
      cue=.36;
      received++;
      som(play.last?'oi':'erro');
    }
  };
  return play;
}

function flightScene(ui,id,finish,control,som,{rules=flightRules[id],practice=false,livery}={}) {
  const { P, c, txt } = ui, s=newFlight(rules,practice);
  const gateAt=i=>airGateTime(i,rules.gates.length);
  const height=a=>144-a*112;
  const night=id==='enseada';
  const background=flightScenery(rules,night);
  const islands=id==='voo'?[86,139,195]:id==='morro'?[138]:[79,174];
  const altimeter = (alt,lo,hi) => {
    P(18,40,9,101,'#18384d');
    P(19,height(hi),7,height(lo)-height(hi),'#a1d09e');
    P(15,height(alt),15,2,TEXT);
  };
  let reported=s.gate,landed=false;
  return { draw(dt){
    stepFlight(s,dt,control(),rules);
    const landing=s.t>=AIR_LANDING.visible, next=rules.gates[s.gate];
    const feedback=s.landing ? (s.touchdown?'Toque confirmado. A aeronave está desacelerando.':'Arremetida. A aeronave está subindo novamente.')
      : landing ? (s.alt>AIR_LANDING.crashHeight?'Desça até a faixa de pouso.':s.alt<AIR_LANDING.ground?'Suba um pouco para entrar na faixa.':'Na faixa de pouso. Solte os comandos para estabilizar.')
      : s.t<.22?'A decolagem é assistida. Prepare-se para o primeiro arco.'
      : next===undefined?'Prepare a descida para a pista.':s.alt>next+rules.window?'Próximo arco abaixo. Segure Descer.':s.alt<next-rules.window?'Próximo arco acima. Segure Subir.':'Alinhado ao próximo arco. Solte para estabilizar.';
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
    if (!landing && !practice) {
      for (let j=s.gate; j<Math.min(s.gate+2,rules.gates.length); j++) {
        const x=79+(gateAt(j)-s.t)*455, y=height(rules.gates[j]), h=rules.window*112;
        P(x-4,y-h-2,14,3,'#fff0a8');P(x-4,y+h,14,3,'#fff0a8');
        P(x+9,y-h-2,3,h*2+5,'#f2ce75');P(x-3,y-1,6,2,'#ffffff');
      }
    }
    const approach=landing||practice;
    altimeter(s.alt,approach?AIR_LANDING.ground:Math.max(.035,(next??.25)-rules.window),approach?AIR_LANDING.crashHeight:Math.min(.88,(next??.25)+rules.window));
    const nose=-s.vertical*.38;
    paintAircraft(c,77,height(s.alt),nose,1.16,livery||(night?'#e29c72':'#289b92'),.71);
    P(0,0,300,26,INK);P(0,177,300,13,INK);P(0,185,300*s.t,3,'#ffd48b');
    txt(practice?'TREINO DE POUSO':'ARCOS '+s.passed+'/'+rules.gates.length,12,17,TEXT,8,'left');
    txt(s.landing?(s.touchdown?'PISTA':'ARREMETIDA'):landing?'CABECEIRA EM '+Math.max(1,Math.ceil((AIR_LANDING.check-s.t)*23))+' s':s.t<.09?'DECOLAGEM':'EM VOO',286,17,TEXT,8,'right');
    if (s.gate!==reported){reported=s.gate;som(s.lastGate?'oi':'erro');}
    if (s.touchdown&&!landed){landed=true;som('oi');}
    if (s.finished) {
      const score=practice?(s.touchdown?100:0):flightScore(s,rules);
      const summary=s.touchdown?'Pouso confirmado':'Arremetida segura';
      const reason={suave:'Pouso suave',normal:'Pouso na parte superior da faixa',alto:'Altura acima da faixa verde',descida:'Descida rápida demais. Solte antes da cabeceira',subida:'A aeronave ainda subia. Estabilize antes da cabeceira'}[s.landing];
      const detail=(practice?'':s.passed+'/'+rules.gates.length+' arcos · ')+reason;
      finish(score,summary,detail);
    }
  }};
}

export function airTour(map,onReplay) {
  return new Promise(resolve => {
    const ui=overlay('Janela para Guarapari','Trocar lado da janela',{ready:true});
    ui.el.classList.add('airTourActivity');
    ui.cv.setAttribute('aria-label','Vista aérea de Guarapari pela janela');
    hd(ui);
    const zoom=ui.light?1.12:1.26, h=145, w=300, scale=map.R||1;
    const {c,P,txt}=ui, sample={};
    const primary=ui.el.querySelector('.mgbtn');
    let previous=gameNow(),elapsed=0,side=1,offset=1,done=false;
    const key=e=>{
      if(e.key!=='Escape')return;
      e.preventDefault();e.stopImmediatePropagation();close();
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
      for(const x of [0,293]){
        P(x,21,7,145,'#274654');P(x,21,7,2,'#a9ccc9');
        P(x===0?7:288,22,5,5,'#274654');P(x===0?7:288,160,5,5,'#274654');
      }
      const caption=coastal?flightCoastLabel(p.y):t<16?'Aproximação norte':t<22?'Pousando no Costa do Sol':'No pátio do aeroporto';
      P(0,0,300,21,INK);P(0,166,300,24,INK);
      P(0,187,Math.min(300,300*elapsed/32),2,'#ffd478');
      txt(caption,150,14,TEXT,8);
      txt(coastal?(side===1?'Janela direita':'Janela esquerda'):'Chegada ao terminal',150,183,TEXT,8);
      ui.msg(ui.phase==='ready'?'Um passeio de cerca de meio minuto pela costa. Troque de janela durante o voo para ver o outro lado.':coastal?caption+' · Troque de janela para ver o outro lado.':'Acompanhe o pouso e a chegada ao pátio.');
      if(elapsed>=32&&!done){
        done=true;
        ui.msg('Chegamos ao Aeroporto Costa do Sol.');
        ui.result(close,onReplay);
      }
      if(!done)ui.frame(draw);
    };
    ui.frame(draw);
  });
}

export function towerGame(flights, som, onFinish, onReplay) {
  return new Promise(resolve=>{
    const ui=overlay('Controle de pista','',{ready:true,pause:false});
    ui.el.classList.add('aviationActivity','towerActivity');
    const controls=document.createElement('div');
    controls.className='towerControls';
    ui.el.querySelector('.mgbtn').before(controls);
    const clear=ui.el.querySelector('.mgx');
    let slots=Array(TOWER_SLOTS).fill(null),selected=null,errors=0,result=null;
    const close=onceResult(()=>{
      window.removeEventListener('keydown',escape,true);
      ui.close();
      resolve(result);
    });
    function escape(e){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}}
    window.addEventListener('keydown',escape,true);
    clear.onclick=close;
    ui.msg('Toque em um voo e escolha uma das seis janelas. Deixe a janela seguinte livre após cada pouso.');
    hd(ui);
    ui.cv.setAttribute('aria-label','Visão da pista de pouso');
    function paint() {
      const {P,txt,c}=ui;
      hdReset(c);
      P(0,0,300,190,'#478075');P(0,0,300,39,'#163747');P(0,38,300,3,'#5b9d94');
      P(27,53,246,88,'#2f4856');
      P(27,56,246,2,'#c4dacf');P(27,137,246,2,'#c4dacf');
      for(let i=32;i<270;i+=14)P(i,96,8,2,'#ecd9ad');
      for(let i=0;i<7;i++){P(36,63+i*10,8,2,TEXT);P(255,63+i*10,8,2,TEXT);}
      txt('COSTA DO SOL',150,30,TEXT,11);
      for(let i=0;i<slots.length;i++){
        const x=39+i*44;
        const spacing=flights[slots[i-1]]?.arrival;
        P(x-13,151,26,19,slots[i]!=null?'#176d6d':spacing?'#7d4d36':INK);
        txt(String(i+1),x,165,TEXT,8);
        if(slots[i]!=null)paintAircraft(c,x,82,flights[slots[i]].arrival?Math.PI:0,.82,COLORS[slots[i]%3]);
      }
    }
    const button=(label,onClick)=>{
      const b=document.createElement('button');
      b.type='button';b.textContent=label;b.onclick=onClick;
      return b;
    };
    function render(focus) {
      const tickets=document.createElement('div'),windows=document.createElement('div');
      tickets.className='towerTickets';windows.className='towerWindows';
      flights.forEach(({code:number,arrival,first:start,last:end},i)=>{
        const type=arrival?'Pouso':'Saída';
        const slot=slots.indexOf(i);
        const b=button(number+' · '+type+' '+start+(end===start?'':'–'+end)+(slot>=0?' · reservado':''),()=>{
          if(ui.phase!=='play')return;
          selected=i;
          ui.msg(number+' · '+type+' na janela '+(start===end?start:start+' a '+end)+(arrival?'. Deixe a próxima livre.':'.'));
          render('slot');
        });
        b.dataset.ticket=i;b.setAttribute('aria-pressed',String(selected===i));tickets.append(b);
      });
      for(let i=0;i<slots.length;i++){
        const spacing=slots[i]==null&&flights[slots[i-1]]?.arrival&&slots[i-1]!==selected;
        const possible=selected!==null&&!towerPlace(flights,slots,selected,i+1).error;
        const b=button(String(i+1)+(spacing?' •':''),()=>{
          if(ui.phase!=='play'||selected===null)return;
          const assignment=towerPlace(flights,slots,selected,i+1);
          if(assignment.error){errors++;ui.msg(assignment.error);som('erro');return;}
          slots=assignment.slots;
          selected=null;
          som('oi');
          if(slots.filter(v=>v!=null).length===flights.length){
            const points=Math.max(40,100-errors*5);
            result={pontos:points,estrelas:points>=95?3:points>=80?2:1};
            onFinish?.(result);
            ui.msg('✓ Quatro voos organizados · '+points+'/100.<br>'+(!errors?'Plano sem conflitos.':'Conflitos corrigidos: '+errors+'.'));
            ui.result(close,onReplay);
          }else{
            ui.msg('Janela '+(i+1)+' reservada. Escolha outro voo.');
            render('ticket');
          }
          paint();
        });
        b.dataset.window=i+1;
        b.disabled=selected===null;
        b.setAttribute('aria-label','Janela '+(i+1)+(spacing?' · intervalo após pouso':slots[i]==null?' livre':' · '+flights[slots[i]].code));
        if(slots[i]!=null)b.className='reserved';
        if(spacing)b.classList.add('spacing');
        if(possible)b.classList.add('possible');
        windows.append(b);
      }
      const reset=button('Recomeçar plano',()=>{
        if(ui.phase!=='play')return;
        slots.fill(null);selected=null;errors=0;
        ui.msg('Plano limpo. Escolha um voo para começar.');
        render('ticket');
        paint();
      });
      reset.disabled=slots.every(v=>v==null);
      controls.replaceChildren(tickets,windows,reset);
      if(focus==='slot')(windows.querySelector('.possible')||windows.querySelector('button'))?.focus({preventScroll:true});
      if(focus==='ticket')tickets.querySelector('button')?.focus({preventScroll:true});
    }
    render();
    ui.frame(paint);
  });
}

export function freeFlight(map, livery, som, {onSpot,onLanding,onReplay}={}) {
  return new Promise(resolve=>{
    const ui=overlay('Voo livre · Costa do Sol','Pousar',{ready:true});
    ui.el.classList.add('freeFlight');
    ui.cv.setAttribute('aria-label','Mapa do voo. Toque para definir um rumo.');
    hd(ui);
    const s=openFlight(), {c,P,txt}=ui, primary=ui.el.querySelector('.mgbtn');
    const controls=document.createElement('div');
    controls.className='airControls';
    primary.before(controls);
    let previous=gameNow(), transform=null, failedUntil=0, sight=null, sightUntil=0, closed=false;
    const held=new Map();
    const stop=()=>held.clear();
    const close=onceResult(()=>{
      closed=true;
      stop();
      window.removeEventListener('keydown',keydown,true);
      window.removeEventListener('keyup',keyup,true);
      window.removeEventListener('blur',stop);
      document.removeEventListener('visibilitychange',stop);
      ui.close();resolve();
    });
    ui.el.querySelector('.mgx').onclick=close;
    ui.el.addEventListener('gp:release',stop);
    window.addEventListener('blur',stop);
    document.addEventListener('visibilitychange',stop);
    const active=()=>ui.phase==='play'&&!document.hidden&&!closed;
    function keydown(e){
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
      if(!active()||!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      held.set(e.key,e.key==='ArrowLeft'?-1:1);
    }
    function keyup(e){held.delete(e.key);}
    window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);

    for(const [direction,symbol,label] of [[-1,'← Esquerda','Virar à esquerda'],[1,'Direita →','Virar à direita']]){
      const button=document.createElement('button');
      button.type='button';button.textContent=symbol;
      button.className='flightTurn';
      button.setAttribute('aria-label',label);
      button.title=label;
      button.style.setProperty('--air-key',direction===-1?'#78ddc6':'#a3b9fe');
      controls.append(button);
      button.onpointerdown=e=>{
        if(!active()||e.button!==0)return;
        e.preventDefault();
        try{button.setPointerCapture?.(e.pointerId);}catch{}
        held.set(e.pointerId,direction);
      };
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>held.delete(e.pointerId);
      button.oncontextmenu=e=>e.preventDefault();
      button.onkeydown=e=>{if(active()&&[' ','Enter'].includes(e.key)){e.preventDefault();held.set(button,direction);}};
      button.onkeyup=e=>{if([' ','Enter'].includes(e.key))held.delete(button);};
      button.onblur=()=>held.delete(button);
    }
    const guide=document.createElement('button');
    guide.type='button';guide.textContent='Próximo ponto';
    guide.style.setProperty('--air-key','#f5bc68');
    controls.append(guide);
    const aimNext=()=>FLIGHT_SPOTS.find(p=>!s.visited.includes(p.id));
    guide.onclick=()=>{
      const target=aimNext();
      if(target&&active())flightGuide(s,target);
    };
    primary.onclick=()=>{
      if(!active())return;
      if(landOpenFlight(s)){stop();som('oi');return;}
      if(s.phase==='cruise'){flightGuide(s,LAND_MARKER);failedUntil=gameNow()+2500;}
    };
    ui.cv.onpointerup=e=>{
      if(!active()||s.phase!=='cruise'||!transform)return;
      const r=ui.cv.getBoundingClientRect();
      const y=(e.clientY-r.top)*190/r.height;
      if(y<20||y>165)return;
      flightGuide(s,{x:transform.left+(e.clientX-r.left)*300/r.width/transform.zoom,y:transform.top+(y-20)/transform.zoom});
    };
    function draw(now){
      hdReset(c);
      const dt=ui.phase==='play'?Math.max(0,Math.min((now-previous)/1000,.08)):0;
      previous=now;
      let turn=0;
      for(const value of held.values())turn+=value;
      const spot=updateOpenFlight(s,dt,Math.sign(turn));
      if(spot){sight=spot;sightUntil=now+2600;onSpot?.(spot);som('oi');}
      const zoom=1.29-s.alt*.48, scale=map.R||1, w=300,h=145;
      const sw=w/zoom,sh=h/zoom;
      const left=Math.max(0,Math.min(map.width/scale-sw,s.x-sw*.5));
      const top=Math.max(0,Math.min(map.height/scale-sh,s.y-sh*.5));
      transform={left,top,zoom};
      c.imageSmoothingEnabled=false;
      c.drawImage(map,left*scale,top*scale,sw*scale,sh*scale,0,20,w,h);
      const x=(s.x-left)*zoom,y=20+(s.y-top)*zoom;
      const next=aimNext(),target=s.target||next,landingRoute=target?.x===LAND_MARKER.x&&target?.y===LAND_MARKER.y;
      if(s.phase==='cruise'&&target){
        const tx=Math.max(16,Math.min(284,(target.x-left)*zoom));
        const ty=Math.max(30,Math.min(154,20+(target.y-top)*zoom));
        c.strokeStyle='#ffe1a080';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.stroke();
        P(tx-3,ty-3,6,6,'#ffe09a');P(tx-1,ty-1,2,2,INK);
      }
      for(const point of FLIGHT_SPOTS){
        const px=(point.x-left)*zoom,py=20+(point.y-top)*zoom;
        if(px<8||px>292||py<28||py>157)continue;
        const seen=s.visited.includes(point.id);
        P(px-4,py-4,9,9,INK);P(px-3,py-3,7,7,seen?'#9de0aa':'#ffe09a');
        if(seen){P(px-2,py,2,2,INK);P(px,py-1,2,2,INK);}
      }
      c.save();c.globalAlpha=.27;
      paintAircraft(c,x+s.alt*6,y+s.alt*7,s.heading,.80,'#172738');
      c.restore();
      paintAircraft(c,x,y,s.heading,1.03,livery);
      P(0,0,300,20,INK);P(0,165,300,25,INK);
      txt('AVISTAMENTOS '+s.visited.length+'/'+FLIGHT_SPOTS.length,10,14,TEXT,8,'left');
      const phase={takeoff:'DECOLAGEM',cruise:'VOO LIVRE',approach:'APROXIMAÇÃO',rollout:'PISTA',arrived:'EM SOLO'}[s.phase];
      txt(phase,290,14,TEXT,8,'right');
      const landingDistance=Math.hypot(s.x-LAND_MARKER.x,s.y-LAND_MARKER.y);
      const distance=Math.ceil(landingDistance/8),landingClear=landingDistance<=LAND_RANGE;
      const show=s.phase==='cruise'?(landingRoute?'Pista · '+distance+' blocos':sight&&now<sightUntil?'Avistado · '+sight.name:next?.name||'Todos os pontos avistados'):'Aeroporto Costa do Sol';
      txt(show,150,181,TEXT,8);
      guide.disabled=s.phase!=='cruise'||!next;
      primary.disabled=s.phase!=='cruise';
      primary.textContent=s.phase==='cruise'?(landingClear?'Iniciar pouso':'Voltar à pista'):s.phase==='takeoff'?'Decolando…':'Pousando…';
      const hint=ui.phase==='ready'?'Pilote com Esquerda e Direita ou toque no mapa. Use Próximo ponto para seguir um marco da costa e Voltar à pista para pousar.'
        :s.phase==='takeoff'?'Decolagem assistida…'
        :s.phase==='cruise'?sight&&now<sightUntil?'Avistado: '+sight.name+'.':landingClear?'Pouso disponível. Toque em Iniciar pouso quando quiser voltar.':failedUntil>now||landingRoute?'Seguindo para a pista. O botão de pouso ficará disponível ao se aproximar.':next?'Explore a costa. Próximo marco: '+next.name+'.':'Você avistou toda a costa. Explore mais ou volte para pousar.'
        :'Pouso assistido em andamento.';
      ui.msg(hint);
      if(s.phase==='arrived'){
        onLanding?.();
        som('oi');
        controls.remove();
        ui.msg('Pouso no Costa do Sol · '+s.visited.length+'/'+FLIGHT_SPOTS.length+' pontos avistados.');
        ui.result(close,onReplay);
        return;
      }
      ui.frame(draw);
    }
    ui.frame(draw);
  });
}
