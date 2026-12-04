import { TS } from './config.js';
import { trafficRecords } from './trafego-aereo.js';

export const AIRPORT = {
  name: 'Aeroporto Costa do Sol',
  bounds: { x: 5, y: 14, w: 23, h: 30 },
  runway: { x: 8, y: 15, w: 6, h: 27 },
  terminal: { x: 19, y: 29, w: 8, h: 6 },
  hangar: { x: 18, y: 19, w: 7, h: 4 },
  tower: { x: 24, y: 24, w: 3, h: 3 },
  apron: { x: 14, y: 24, w: 9, h: 8 },
  terrain: { x:5, y:2, w:23, h:24 },
  accessY: 22
};

export const airportMapY = y => 2+(y-14)*0.8;
const at = (x, y) => ({ x: x * TS, y: airportMapY(y) * TS });
export const AIR_STATIONS = {
  solo: { ...at(23.5, 36.5), nome: AIRPORT.name, label: 'Abrir terminal de aviação', emoji: '✈️' },
  cabine: { ...at(17.5, 34.5), nome: 'Portão Leste', label: 'Visitar o Portão Leste', emoji: '🧳' },
  voo: { ...at(25.5, 27.5), nome: 'Escola de Aviação', label: 'Entrar na Escola de Aviação', emoji: '🛩️' },
  torre: { ...at(26, 23), nome: 'Torre de controle', label: 'Abrir controle de pista', emoji: '📡' },
  torre: { ...at(25.5,23.15), nome:'Torre Costa do Sol', label:'Abrir controle da pista', emoji:'📡' },
  mirante: { ...at(16.5, 40.5), nome: 'Mirante da pista', label: 'Observar os aviões', emoji: '🔭' }
};
export const AIRPORT_RANGE = 13;
const contains = (r,x,y) => x >= r.x && x < r.x+r.w && y >= r.y && y < r.y+r.h;
export const inAirport = (x,y) => contains(AIRPORT.terrain,x,y);
const RESTRICTED = [AIRPORT.runway,AIRPORT.apron,AIRPORT.terminal,AIRPORT.hangar,AIRPORT.tower,{x:14,y:32,w:2,h:10}];
export const airportBlocked = (x,y) => RESTRICTED
  .some(rect => contains(rect,x/TS,14+(y/TS-2)/0.8));

export const AIR_JOBS = {
  solo: { name: 'Agente de aeroporto', title: 'Malas para Setiba', station: 'solo', coach: 'Bia, chefe do terminal', briefing: 'A esteira misturou as malas de três voos. Leia a etiqueta de cada mala e mande-a ao portão que serve seu destino.', badge: 'Credencial de solo' },
  cabine: { name: 'Comissário(a) de bordo', title: 'Janela para o mar', station: 'cabine', coach: 'Luísa, chefe de cabine', briefing: 'As famílias já embarcaram. Memorize os pedidos e atenda os assentos na sequência da chamada.', badge: 'Asas de cabine' },
  voo: { name: 'Cadete de voo', title: 'Circuito das Três Ilhas', station: 'voo', coach: 'Raul, instrutor', briefing: 'Suba pelo mar, atravesse os arcos dourados e alinhe a descida para o Aeroporto Costa do Sol.', badge: 'Brevet Costa do Sol' },
  morro: { name: 'Piloto(a) regional', title: 'Ponte aérea do Morro', station: 'voo', coach: 'Raul, instrutor', briefing: 'O céu do Morro da Pescaria tem vento lateral. Corrija a altura com toques curtos e planeje a descida.', badge: 'Rota do Morro' },
  enseada: { name: 'Comandante', title: 'Luzes da Enseada', station: 'voo', coach: 'Luísa, chefe de cabine', briefing: 'Leve a primeira rota noturna da Enseada Azul. Use as luzes do campo para acertar a janela de pouso.', badge: 'Asas da Enseada' }
};
export const AIR_STAGES = Object.keys(AIR_JOBS);
export const AIR_DESTINATIONS = ['Setiba','Praia do Morro','Meaípe'];
export const CABIN_REQUESTS = ['Água','Suco','Manta'];
export const flightRules = {
  voo: { gates: [0.34, 0.60, 0.44], wind: 0, window: 0.17, sea: '#257c97', sky:'#76cddd' },
  morro: { gates: [0.44, 0.65, 0.45, 0.31], wind: 0.040, window: 0.15, sea: '#267e91', sky:'#e3a576' },
  enseada: { gates: [0.38, 0.64, 0.52, 0.33], wind: 0.056, window: 0.14, sea: '#1d496f', sky:'#455780' }
};

const airPoints = raw => Number.isFinite(raw) ? Math.max(0,Math.min(100,Math.floor(raw))) : 0;

export const AIR_SPOT_IDS=['perocao','marlim','enseada'];
export const AIR_LIVERIES = {
  original: { name:'Costa do Sol', color:'#1c928c' },
  coral: { name:'Coral de Meaípe', color:'#e7815d' },
  ouro: { name:'Sol de Setiba', color:'#f4b742' },
  noturno: { name:'Azul da Enseada', color:'#869ce9' }
};
export function airLiveries(state) {
  return ['original', ...(state.records.cabine>=70?['coral']:[]), ...(state.tower>=80?['ouro']:[]), ...(state.records.enseada>=70?['noturno']:[])];
}

export function airState(raw) {
  const records = {};
  for (const id of AIR_STAGES) {
    const value = airPoints(Number(raw?.records?.[id]));
    if (value) records[id] = value;
  }
  const days = Object.fromEntries(Object.entries(raw?.days||{})
    .filter(([day,points])=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&airPoints(points)>0)
    .sort(([a],[b])=>b.localeCompare(a)).slice(0,7).map(([day,points])=>[day,airPoints(points)]));
  const state={ records, story:raw?.story===true, uniform:raw?.uniform===true, tower:airPoints(raw?.tower), days, spots:AIR_SPOT_IDS.filter(id=>Array.isArray(raw?.spots)&&raw.spots.includes(id)), landings:Math.min(9999,Math.max(0,Number.isSafeInteger(raw?.landings)?raw.landings:0)), livery:'original' };
  if (airLiveries(state).includes(raw?.livery)) state.livery=raw.livery;
  if(raw?.traffic)state.traffic=trafficRecords(raw.traffic);
  return state;
}

const DAY_MS=86400000;
export const airDay = (now=Date.now()) => new Date(now-3*3600000).toISOString().slice(0,10);
const DAILY_WEATHER = [
  { name:'Brisa do mar', wind:.037, window:.15 },
  { name:'Vento por rajadas', wind:.066, window:.14 },
  { name:'Aproximação calma', wind:.018, window:.17 }
];
export function dailyFlight(day) {
  const ordinal=Math.max(0,Math.floor(Date.parse(day)/DAY_MS)||0);
  const id=['voo','morro','enseada'][ordinal%3];
  const weather=DAILY_WEATHER[Math.floor(ordinal/3)%DAILY_WEATHER.length];
  const template=flightRules[id];
  const gates=template.gates.map((alt,i)=>alt+((ordinal+i)%3-1)*.04);
  return {id,day,name:weather.name,rules:{...template,gates,wind:weather.wind,window:weather.window}};
}
export function recordAirDay(state,day,points) {
  if ((state.records.voo||0)<70 || !/^\d{4}-\d{2}-\d{2}$/.test(day) || airPoints(points)<=(state.days[day]||0)) return state;
  return airState({...state,days:{...state.days,[day]:points}});
}
export function airStage(state) {
  return AIR_STAGES.find(id => (state.records[id] || 0) < 70) || null;
}
export function airAvailable(state, id) {
  const index = AIR_STAGES.indexOf(id), stage = airStage(state);
  return index >= 0 && (stage === null || index <= AIR_STAGES.indexOf(stage));
}
export function airComplete(state, id, points) {
  if (!airAvailable(state,id) || !Number.isFinite(points) || points <= 0 || points > 100) return state;
  const next = airState({ ...state, records: { ...state.records, [id]: Math.max(state.records[id] || 0, points) } });
  return next.records[id] === state.records[id] ? state : next;
}
export function airRound(seed,count,optionCount) {
  return Array.from({length:count}, (_,i) => (Math.abs((seed+17) * (63+i*31) ^ (i+2)*997) >>> 0) % optionCount);
}
export const airClamp = (v,lo=0,hi=1) => Math.max(lo,Math.min(hi,v));
export const AIR_LANDING = { visible:.79, check:.91, crashHeight:.15, smoothHeight:.11, ground:.035 };
export const airGateTime = (i,count) => .26+.50*i/Math.max(1,count-1);

export function newFlight(rule, practice=false) {
  const t=practice?AIR_LANDING.visible:0;
  return { t, alt:practice?.43:0, vertical:0, passed:0, gate:practice?rule.gates.length:0, touchdown:false, finished:false, lastGate:null, landing:null };
}
export function stepFlight(state, dt, control, rules) {
  if (state.finished || !Number.isFinite(dt) || dt<=0) return;
  dt=Math.min(dt,.08);
  const last=state.t;
  state.t=Math.min(1,last+dt/23);
  if (state.t>.09&&last<AIR_LANDING.check) {
    const lift=(Number.isFinite(control)?airClamp(control,-1,1):0)*.44;
    const assist=state.t<.25?.11:0;
    const breeze=Math.sin(state.t*46)*rules.wind;
    state.vertical+=(lift+assist+breeze-state.vertical)*(1-Math.exp(-dt*12));
    state.alt=airClamp(state.alt+state.vertical*dt,AIR_LANDING.ground,.88);
  }
  const gateAt=airGateTime(state.gate,rules.gates.length);
  if (state.gate<rules.gates.length&&last<gateAt&&state.t>=gateAt) {
    state.lastGate=Math.abs(state.alt-rules.gates[state.gate])<=rules.window;
    if (state.lastGate) state.passed++;
    state.gate++;
  }
  if (last<AIR_LANDING.check&&state.t>=AIR_LANDING.check) {
    state.landing=state.alt>AIR_LANDING.crashHeight?'alto':state.vertical<-.28?'descida':state.vertical>.22?'subida':state.alt>AIR_LANDING.smoothHeight?'normal':'suave';
    state.touchdown=['suave','normal'].includes(state.landing);
  }
  if (state.touchdown) state.alt=Math.max(0,state.alt-dt*.42);
  else if (state.t>AIR_LANDING.check) state.alt=Math.min(.82,state.alt+dt*.25);
  state.finished=state.t>=1;
}
export const flightScore=(state,rules)=>state.touchdown
  ? Math.round((state.landing==='suave'?45:40)+55*state.passed/rules.gates.length)
  : Math.round(45*state.passed/rules.gates.length);
// One aircraft through the runway sequence, followed by a flyover along the coast.
const TRAFFIC = [
  [0,56,45,30,'aproximacao'], [7,34,24,18,'aproximacao'], [13,11,14,2,'aproximacao'],
  [16,11,20,0,'pouso'], [21,11,36,0,'pouso'], [25,12,40,0,'taxi'],
  [30,16,32,0,'taxi'], [35,16,28,0,'portao'], [44,16,28,0,'portao'],
  [49,12,39,0,'taxi'], [52,11,39,0,'decolagem'], [58,11,21,6,'decolagem'],
  [64,17,8,28,'decolagem'], [71,52,26,49,'sobrevoo'], [77,63,64,53,'sobrevoo'],
  [83,61,108,56,'sobrevoo'], [89,47,150,56,'sobrevoo'], [95,54,186,52,'sobrevoo'],
  [101,65,226,49,'sobrevoo'], [105,65,254,45,'sobrevoo']
].map(([time,x,y,alt,phase])=>[time,x*TS,(time<=64?airportMapY(y):y)*TS,alt,phase]);
export const AIR_CYCLE = 119;
export function airBoard(seconds) {
  const phase=trafficAt(seconds)?.phase||'espera';
  const label={aproximacao:'Em aproximação',pouso:'Aterrissando',taxi:'No pátio',portao:'No portão',
    decolagem:'Decolando',sobrevoo:'Sobrevoando a cidade',espera:'Aguardando a próxima aeronave'}[phase];
  const countdown=phase==='pouso'?0:Math.ceil(((16-seconds)%AIR_CYCLE+AIR_CYCLE)%AIR_CYCLE);
  return {phase,label,countdown};
}
const COASTAL_STOPS = [
  [44,'Setiba'], [73,'Santa Mônica'], [85,'Perocão'],
  [98,'Morro da Pescaria'], [144,'Praia do Morro'], [168,'Centro e Areia Preta'],
  [194,'Enseada Azul'], [240,'Meaípe']
];
export function flightCoastLabel(y) {
  return COASTAL_STOPS.find(([edge])=>y<edge*TS)?.[1]||'Litoral sul';
}
export function trafficAt(seconds, out = {}) {
  const time = ((seconds % AIR_CYCLE) + AIR_CYCLE) % AIR_CYCLE;
  if (!(time < TRAFFIC.at(-1)[0])) return null;
  let i=1;
  while (TRAFFIC[i][0]<=time) i++;
  const a=TRAFFIC[i-1], b=TRAFFIC[i], f=(time-a[0])/(b[0]-a[0]);
  out.x=a[1]+(b[1]-a[1])*f;
  out.y=a[2]+(b[2]-a[2])*f;
  out.alt=a[3]+(b[3]-a[3])*f;
  out.phase=a[4];
  const dx=b[1]-a[1],dy=b[2]-a[2];
  const turn = Math.min(1,f*4);
  const prev = TRAFFIC[i-2] || a;
  const angle = dx || dy ? Math.atan2(dy,dx) : -Math.PI/2;
  const old = a[1]!==prev[1]||a[2]!==prev[2] ? Math.atan2(a[2]-prev[2],a[1]-prev[1]) : angle;
  out.angle=old+Math.atan2(Math.sin(angle-old),Math.cos(angle-old))*turn;
  return out;
}
