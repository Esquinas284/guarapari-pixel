// Escalas fictícias para o rádio do Costa do Sol. Os tempos estão em segundos de jogo.
export const TRAFFIC_SHIFTS = {
  orla:{
    name:'Manhã na orla',
    briefing:'Prepare a pista para a excursão enquanto os voos da costa começam a sair.',
    incident:{start:17,end:24,kind:'departure',message:'Partidas em espera por alguns segundos. Chegadas continuam liberadas.'},
    schedule:[[0,0,22],[3,1,20],[9,0,23],[14,1,18],[20,0,23],[27,1,24]]
  },
  farol:{
    name:'Correio do farol',
    briefing:'Reserve espaço para um voo postal com uma janela curta entre os pousos da manhã.',
    incident:{start:26,end:33,kind:'closed',message:'Pista temporariamente fechada para vistoria. Organize a fila enquanto aguarda.'},
    schedule:[[0,1,22],[4,0,22],[11,1,10],[16,0,16],[20,1,16],[27,0,26],[34,1,24]]
  },
  enseada:{
    name:'Tarde na Enseada',
    briefing:'Organize as chegadas do fim da tarde, com intervalos maiores durante a garoa.',
    incident:{start:19,end:34,kind:'rain',message:'Garoa na cabeceira. As chegadas demoram mais para liberar a pista.'},
    schedule:[[0,0,19],[5,1,22],[10,1,21],[15,0,21],[21,1,12],[26,0,14],[33,1,16],[38,0,23]]
  }
};

export const TRAFFIC_EQUIPMENT = {
  radio:{name:'Rádio básico'},
  luzes:{name:'Luzes da cabeceira',description:'As chegadas liberam a pista um segundo mais cedo.'},
  reserva:{name:'Janela reserva',description:'Uma vez por turno, ganha nove segundos para o voo selecionado.'}
};

const names=['Setiba','Perocão','Ilha Escalvada','Praia do Morro','Enseada Azul','Meaípe'];
const phases={waiting:'waiting',queued:'queued',runway:'runway',done:'done',diverted:'diverted'};
const clampScore=value=>Number.isFinite(value)?Math.round(Math.max(0,Math.min(100,value))):0;

export function trafficRecords(raw) {
  const records={};
  for (const id of Object.keys(TRAFFIC_SHIFTS)){
    const points=clampScore(raw?.records?.[id]);
    if(points)records[id]=points;
  }
  return {records};
}
export function availableTrafficEquipment(raw){
  const stamps=Object.values(trafficRecords(raw).records).filter(points=>points>=80).length;
  return ['radio',...(stamps>=1?['luzes']:[]),...(stamps>=2?['reserva']:[])];
}
export function recordTrafficShift(raw,shift,points){
  const result=trafficRecords(raw);
  if(Object.hasOwn(TRAFFIC_SHIFTS,shift)&&clampScore(points)>(result.records[shift]||0))result.records[shift]=clampScore(points);
  return result;
}

export function createTrafficShift(id, seed=0, equipment='radio', practice=false) {
  const profile=TRAFFIC_SHIFTS[id];
  const variant=((seed%3)+3)%3;
  const flights=profile.schedule.map(([slot,arrival,window],i)=>{
    const at=Math.max(0,slot+(i===0?0:(i+variant)%3-1));
    const priority=(id==='farol'&&i===2)||(id==='enseada'&&i===4);
    return {
      id:i,call:'CS '+(110+variant*13+i*7),arrival:!!arrival,priority,
      place:priority?(id==='farol'?'Correio do farol':'Conexão da Enseada'):names[(i+variant*2)%names.length],
      at,deadline:at+window,phase:at===0?phases.queued:phases.waiting
    };
  });
  return {
    id, profile, equipment, practice, flights, now:0, active:null,
    reserveUsed:false, finished:false, handled:0, redirected:0
  };
}

export function trafficIncident(shift){
  const incident=shift.profile.incident;
  return shift.now>=incident.start&&shift.now<incident.end?incident:null;
}

export function advanceTraffic(shift, elapsed) {
  if(shift.finished||!Number.isFinite(elapsed)||elapsed<=0)return;
  shift.now+=elapsed*(shift.practice?.72:1);
  if(shift.active&&shift.now>=shift.active.until){
    shift.flights[shift.active.id].phase=phases.done;
    shift.handled++;
    shift.active=null;
  }
  for(const f of shift.flights){
    if(f.phase===phases.waiting&&shift.now>=f.at)f.phase=phases.queued;
    if(f.phase===phases.queued&&shift.now>=f.deadline){f.phase=phases.diverted;shift.redirected++;}
  }
  shift.finished=shift.handled+shift.redirected===shift.flights.length;
}

export function trafficPermission(shift,id) {
  const f=shift.flights[id];
  if(shift.finished||f?.phase!==phases.queued)return 'Selecione um voo da fila.';
  if(shift.active)return 'A pista está ocupada.';
  const incident=trafficIncident(shift);
  if(incident?.kind==='closed')return 'A pista está em vistoria.';
  if(incident?.kind==='departure'&&!f.arrival)return 'As partidas estão em espera.';
  return '';
}

export function authorizeTraffic(shift,id) {
  if(trafficPermission(shift,id))return false;
  const f=shift.flights[id];
  const rainy=f.arrival&&trafficIncident(shift)?.kind==='rain';
  const slot=(f.arrival?5.3:4)+(rainy?2:0)-(f.arrival&&shift.equipment==='luzes'?1:0);
  f.phase=phases.runway;
  shift.active={id,start:shift.now,until:shift.now+slot};
  return true;
}

export function useTrafficReserve(shift,id){
  const f=shift.flights[id];
  if(shift.finished||shift.equipment!=='reserva'||shift.reserveUsed||f?.phase!==phases.queued)return false;
  f.deadline+=9;
  shift.reserveUsed=true;
  return true;
}

export function trafficScore(shift) {
  return clampScore(shift.flights.reduce((sum,f)=>sum+(f.phase===phases.done?(f.priority?2:1):0),0)/
    shift.flights.reduce((sum,f)=>sum+(f.priority?2:1),0)*100);
}
