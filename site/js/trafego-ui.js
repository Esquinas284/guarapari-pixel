import { AIRPORT, airportMapY } from './aviacao.js';
import { paintAircraft } from './aeroporto-art.js';
import { TS } from './config.js';
import { gameNow } from './estabilidade55.js';
import { hd, hdReset, overlay } from './minigames.js';
import { onceResult } from './qualidade.js';
import { authorizeTraffic, createTrafficShift, advanceTraffic, trafficIncident, trafficPermission, useTrafficReserve, trafficScore } from './trafego-aereo.js';

const INK='#122e3e', TEXT='#fff0ce', CYAN='#87dbc6', AMBER='#ffd178';

export function trafficGame(map, {id, seed, equipment, practice}, som, {onFinish,onReplay}={}) {
  return new Promise(resolve=>{
    const shift=createTrafficShift(id,seed,equipment,practice);
    const ui=overlay('Rádio Costa do Sol','Autorizar',{ready:true});
    ui.el.classList.add('trafficActivity');
    hd(ui);
    ui.cv.setAttribute('aria-label','Mapa da pista e das aeronaves do Aeroporto Costa do Sol');
    const primary=ui.el.querySelector('.mgbtn');
    const actions=document.createElement('div');
    const list=document.createElement('div');
    const status=document.createElement('p');
    status.className='trafficStatus';
    list.className='trafficQueue';
    actions.className='trafficActions';
    primary.before(status,list,actions);
    actions.append(primary);
    const reserve=document.createElement('button');
    reserve.type='button';
    reserve.className='btn trafficReserve';
    reserve.textContent='Janela reserva';
    reserve.hidden=equipment!=='reserva';
    actions.append(reserve);
    const exit=ui.el.querySelector('.mgx');
    let previous=gameNow(),selected=null,finished=false,lastIncident=null,feedback='',showUntil=0,result=null;
    let boardSecond=-1;
    const close=onceResult(()=>{
      window.removeEventListener('keydown',onKey,true);
      ui.close();
      resolve(result);
    });
    function onKey(e){
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();exit.click();return;}
      if(ui.phase!=='play'||e.repeat||document.hidden)return;
      const i=Number(e.key)-1;
      if(e.key.length!==1||!Number.isInteger(i)||i<0)return;
      const card=cards.filter(({button})=>!button.hidden)[i];
      if(!card)return;
      e.preventDefault();card.button.click();
    }
    window.addEventListener('keydown',onKey,true);
    exit.onclick=close;
    const active=()=>ui.phase==='play'&&!finished&&!document.hidden;
    const cards=shift.flights.map(f=>{
      const button=document.createElement('button');
      button.type='button';button.className='trafficFlight';button.dataset.trafficFlight=f.id;
      const code=document.createElement('b'),timing=document.createElement('small');
      code.textContent=(f.arrival?'↓ ':'↑ ')+f.call;
      if(f.priority)button.classList.add('priority');
      button.append(code,timing);
      button.onclick=()=>{if(active()&&f.phase==='queued'){selected=f.id;update();}};
      list.append(button);
      return {button,timing};
    });
    primary.onclick=()=>{
      if(!active()||selected===null)return;
      const flight=shift.flights[selected];
      if(!authorizeTraffic(shift,selected))return;
      const spoken=flight.call+(flight.arrival?' autorizado a pousar.':' autorizado a partir.');
      feedback=spoken;showUntil=shift.now+2.8;
      som('oi');selected=null;update();
    };
    reserve.onclick=()=>{
      if(!active()||selected===null||!useTrafficReserve(shift,selected))return;
      feedback=shift.flights[selected].call+' recebeu uma nova janela.';
      showUntil=shift.now+3;
      som('oi');update();
    };

    function update(){
      let waiting=0;
      for(const f of shift.flights){
        const {button,timing}=cards[f.id],ready=f.phase==='queued';
        if(button.hidden===ready)button.hidden=!ready;
        if(!ready)continue;
        waiting++;
        const left=Math.max(0,Math.ceil(f.deadline-shift.now)), caption=(f.priority?'Prior. · ':'')+left+' s';
        if(timing.textContent!==caption){
          timing.textContent=caption;
          button.setAttribute('aria-label',f.call+' · '+(f.arrival?'Chegada':'Partida')+' · '+caption);
        }
        button.classList.toggle('short',left<=7);
      }
      if(selected!==null&&shift.flights[selected].phase!=='queued')selected=null;
      for(const [i,card] of cards.entries()){
        const pressed=String(selected===i);
        if(!card.button.hidden&&card.button.getAttribute('aria-pressed')!==pressed)card.button.setAttribute('aria-pressed',pressed);
      }
      const f=shift.flights[selected],current=trafficIncident(shift);
      const issue=trafficPermission(shift,selected);
      const ready=ui.phase==='ready';
      primary.disabled=!active()||!!issue;
      const command=f?(f.arrival?'Autorizar pouso':'Autorizar partida'):waiting?'Selecione um voo':'Aguardando voo';
      if(primary.textContent!==command)primary.textContent=command;
      reserve.disabled=!active()||shift.reserveUsed||!f;
      const runway=shift.active?'Pista em uso':current?.kind==='closed'?'Pista em vistoria':current?.kind==='departure'?'Só pousos':'Pista livre';
      const label=f?f.call+' · '+f.place+' · '+(issue||runway):runway+' · '+(waiting?'Escolha um voo':'Aguardando próximo voo');
      if(status.textContent!==label)status.textContent=label;
      ui.msg(ready?shift.profile.briefing+'<br>Toque em um voo e autorize quando a pista estiver livre. Dê atenção aos prazos curtos e aos prioritários.':current?.message||(shift.now<showUntil?feedback:null)||'↓ Chegada · ↑ Partida. O cartão mostra o tempo restante.');
    }

    const R=map.R||1, Wx=280, Wy=208, mx=10, my=32, zoomX=1, zoomY=.63;
    const runway=AIRPORT.runway;
    const rw={x:mx+runway.x*TS*zoomX,y:my+airportMapY(runway.y)*TS*zoomY,w:runway.w*TS*zoomX,h:runway.h*TS*.8*zoomY};
    function draw(now){
      hdReset(ui.c);
      const time=ui.phase==='play'?Math.max(0,Math.min(.2,(now-previous)/1000)):0;
      previous=now;advanceTraffic(shift,time);
      const {c,P,txt}=ui;
      P(0,0,300,190,INK);
      c.imageSmoothingEnabled=false;
      c.drawImage(map,0,0,Wx*R,Wy*R,mx,my,Wx,Wy*zoomY);
      const incident=trafficIncident(shift);
      if(incident!==lastIncident){if(incident)som('oi');lastIncident=incident;}
      c.strokeStyle=incident?.kind==='closed'||shift.active?AMBER:CYAN;c.lineWidth=2;
      c.strokeRect(rw.x,rw.y,rw.w,rw.h);
      P(16,42,98,21,'#193b4c');
      txt('↓ CHEGADAS',24,56,CYAN,7,'left');
      P(16,114,98,21,'#193b4c');
      txt('↑ PARTIDAS',24,128,AMBER,7,'left');
      if(shift.active){
        const f=shift.flights[shift.active.id],part=(shift.now-shift.active.start)/(shift.active.until-shift.active.start);
        paintAircraft(c,rw.x+rw.w/2,rw.y+rw.h*(f.arrival?.10+part*.8:.90-part*.8),f.arrival?Math.PI/2:-Math.PI/2,.78);
      }
      let arrivals=0,departures=0;
      for(const f of shift.flights){
        if(f.phase!=='queued')continue;
        const x=f.arrival?145+(arrivals++%4)*32:149+(departures++%4)*33;
        const y=f.arrival?65:124;
        paintAircraft(c,x,y,f.arrival?Math.PI:0,.58,f.id===selected?AMBER:'#679a9b');
        if(f.id===selected){c.strokeStyle=AMBER;c.strokeRect(x-13,y-9,25,17);}
      }
      txt(shift.profile.name,12,21,TEXT,9,'left');
      txt(shift.handled+'/'+shift.flights.length,288,21,CYAN,9,'right');
      const occupied=shift.active?'Em uso · '+Math.ceil(shift.active.until-shift.now)+' s':'Pista livre';
      const label=incident?.kind==='closed'?'Vistoria · '+Math.ceil(incident.end-shift.now)+' s':occupied;
      txt(label,14,181,shift.active?AMBER:TEXT,9,'left');
      txt(Math.floor(shift.now)+' s',283,181,TEXT,9,'right');
      if(shift.finished){
        finished=true;
        result={points:trafficScore(shift),handled:shift.handled,redirected:shift.redirected};
        onFinish?.(result);
        list.remove();status.remove();reserve.remove();
        const tip=practice?'Treino sem registro de recorde.':result.redirected?'Na próxima escala, compare os prazos antes de autorizar.':'Todos os voos atendidos.';
        ui.msg('<b>Turno encerrado · '+result.points+'/100</b><br>'+result.handled+' atendidos · '+result.redirected+' redirecionados<br>'+tip);
        ui.result(()=>close(),onReplay);
        exit.onclick=()=>close();
        return;
      }
      const second=Math.floor(shift.now*4);
      if(second!==boardSecond||time===0){
        boardSecond=second;
        update();
      }
      ui.frame(draw);
    }
    ui.frame(draw);
  });
}
