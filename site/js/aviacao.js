import { TS } from './config.js';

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
  voo: { gates: [0.34, 0.60, 0.44], wind: 0, window: 0.17, approach: [0.22,0.49], sea: '#257c97', sky:'#76cddd' },
  morro: { gates: [0.44, 0.65, 0.45, 0.31], wind: 0.040, window: 0.15, approach: [0.24,0.47], sea: '#267e91', sky:'#e3a576' },
  enseada: { gates: [0.38, 0.64, 0.52, 0.33], wind: 0.056, window: 0.14, approach: [0.24,0.45], sea: '#1d496f', sky:'#455780' }
};

export function airState(raw) {
  const records = {};
  for (const id of AIR_STAGES) {
    const value = Number(raw?.records?.[id]);
    if (Number.isFinite(value) && value > 0) records[id] = Math.min(100,Math.floor(value));
  }
  return { records, story: raw?.story === true, uniform: raw?.uniform === true };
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
export function newFlight() {
  return { t:0, alt:0, speed:0.31, passed:0, gate:0, touchdown:false, finished:false, lastGate:null };
}
export function stepFlight(state, dt, control, rules) {
  if (state.finished || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt,0.06);
  const last = state.t;
  state.t = Math.min(1, state.t + dt / 23);
  const airborne = state.t > 0.09 && state.t < 0.91;
  const assist = state.t < 0.25 ? 0.12 : 0;
  const landing = state.t >= 0.82;
  if (airborne) {
    const breeze = Math.sin(state.t * 46)*rules.wind;
    state.alt = airClamp(state.alt + (control*0.49 + assist + breeze)*dt,0.035,0.88);
  }
  state.speed = airClamp(state.speed + ((landing ? 0.29 : 0.55) - state.speed)*dt*1.4 - control*dt*0.10,0.18,0.7);
  const nextGate = state.gate;
  const gateAt = 0.26+0.50*nextGate/Math.max(1,rules.gates.length-1);
  if (nextGate<rules.gates.length && last<gateAt && state.t>=gateAt) {
    state.lastGate = Math.abs(state.alt-rules.gates[nextGate]) <= rules.window;
    if (state.lastGate) state.passed++;
    state.gate++;
  }
  if (last<0.91 && state.t>=0.91) state.touchdown = state.alt<=0.15 && state.speed>=rules.approach[0] && state.speed<=rules.approach[1];
  if (state.touchdown) state.alt = Math.max(0,state.alt - dt*0.42);
  else if(state.t>0.91) state.alt = Math.min(0.82,state.alt+dt*0.25);
  state.finished = state.t>=1;
}
export const flightScore = (state, rules) => state.touchdown ? Math.round(45 + 55*state.passed/rules.gates.length) : Math.round(45*state.passed/rules.gates.length);

// One aircraft through the runway sequence, followed by a flyover along the coast.
const TRAFFIC = [
  [0,56,45,30,'aproximacao'], [7,34,24,18,'aproximacao'], [13,11,14,2,'aproximacao'],
  [16,11,20,0,'pouso'], [21,11,36,0,'pouso'], [25,12,40,0,'taxi'],
  [30,16,32,0,'taxi'], [35,16,28,0,'portao'], [44,16,28,0,'portao'],
  [49,12,39,0,'taxi'], [52,11,39,0,'decolagem'], [58,11,21,6,'decolagem'],
  [64,17,8,28,'decolagem'], [71,52,26,49,'sobrevoo'], [77,63,64,53,'sobrevoo'],
  [83,61,108,56,'sobrevoo'], [89,47,150,56,'sobrevoo'], [95,54,186,52,'sobrevoo'],
  [101,65,226,49,'sobrevoo'], [105,65,254,45,'sobrevoo']
];
export const AIR_CYCLE = 119;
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
  const mapY=q=>q[0]<=64?airportMapY(q[2]):q[2];
  out.x=(a[1]+(b[1]-a[1])*f)*TS;
  out.y=(mapY(a)+(mapY(b)-mapY(a))*f)*TS;
  out.alt=a[3]+(b[3]-a[3])*f;
  out.phase=a[4];
  const dx=b[1]-a[1],dy=mapY(b)-mapY(a);
  const turn = Math.min(1,f*4);
  const prev = TRAFFIC[i-2] || a;
  const angle = dx || dy ? Math.atan2(dy,dx) : -Math.PI/2;
  const old = a[1]!==prev[1]||a[2]!==prev[2] ? Math.atan2(mapY(a)-mapY(prev),a[1]-prev[1]) : angle;
  out.angle=old+Math.atan2(Math.sin(angle-old),Math.cos(angle-old))*turn;
  return out;
}
