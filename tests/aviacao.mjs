import assert from 'node:assert/strict';
import { AIRPORT, AIR_STATIONS, AIR_STAGES, AIR_CYCLE, airState, airStage, airAvailable, airComplete, airRound, airportBlocked, inAirport, newFlight, stepFlight, flightRules, flightScore, trafficAt, flightCoastLabel } from '../site/js/aviacao.js';
import { buildWorld, rodoviaInicio, T } from '../site/js/world.js';
import { deliveryRun } from '../site/js/campo.js';
import { updateCapture } from '../site/js/estabilidade55.js';
import { TS, MAP_W } from '../site/js/config.js';

const world=buildWorld();
assert.ok(world.social?.praca&&world.social?.vila);
const airportBus=world.paradas.find(s=>s.id==='bus-aeroporto');
assert.ok(airportBus);
assert.ok(!airportBlocked(airportBus.x,airportBus.y));
for (const [id,p] of Object.entries(AIR_STATIONS)){
  assert.ok(inAirport(p.x/TS,p.y/TS),id);
  assert.ok(!airportBlocked(p.x,p.y),id);
  assert.equal(world.lotMap[Math.floor(p.y/TS)*MAP_W+Math.floor(p.x/TS)],-1,id);
}
for(let x=21;x<rodoviaInicio(AIRPORT.accessY);x++)assert.equal(world.get(x,AIRPORT.accessY),T.STREET);
for(const lot of world.lots)assert.ok(!inAirport(lot.x,lot.y));
assert.ok(airportBlocked(11*TS,14*TS));
const base=airState({ records:{solo:Infinity,voo:-5,extra:20},uniform:7 });
assert.deepEqual(base,{records:{},story:false,uniform:false});
assert.equal(airComplete(base,'voo',100),base);
let state=base;
for(const stage of AIR_STAGES){
  assert.equal(airStage(state),stage);
  assert.ok(airAvailable(state,stage));
  state=airComplete(state,stage,66);
  assert.equal(airStage(state),stage);
  state=airComplete(state,stage,80);
  assert.equal(airComplete(state,stage,79),state);
}
assert.equal(airStage(state),null);
assert.ok(airRound(2,5,3).every(v=>v>=0&&v<3));

for(const [id,rules] of Object.entries(flightRules)){
  const fail=newFlight(), success=newFlight();
  for(let i=0;i<24*60;i++){
    const aim=success.t>=0.79?.095:rules.gates[Math.min(success.gate,rules.gates.length-1)];
    const input=success.t<.17?0:Math.abs(aim-success.alt)>.02?Math.sign(aim-success.alt):0;
    stepFlight(success,1/60,input,rules);
    stepFlight(fail,1/60,0,rules);
  }
  assert.ok(success.finished&&success.touchdown,id);
  assert.equal(flightScore(success,rules),100,id);
  assert.ok(fail.finished&&!fail.touchdown,id);
  assert.ok(flightScore(fail,rules)<70,id);
}
assert.equal(trafficAt(16).phase,'pouso');
assert.equal(trafficAt(16).alt,0);
assert.ok(airportBlocked(trafficAt(16).x,trafficAt(16).y));
assert.equal(trafficAt(38).phase,'portao');
assert.equal(trafficAt(57).phase,'decolagem');
assert.ok(trafficAt(65).alt>20);
assert.equal(trafficAt(86).phase,'sobrevoo');
assert.equal(flightCoastLabel(trafficAt(86).y),'Praia do Morro');
assert.equal(flightCoastLabel(trafficAt(96).y),'Enseada Azul');
assert.ok(trafficAt(100).y>trafficAt(80).y+350);
assert.equal(trafficAt(110),null);
assert.deepEqual(trafficAt(16+AIR_CYCLE),trafficAt(16));
console.log('Airport placement, stations, bus access, progression, three flight routes and ambient traffic passed');

const parcels=['mercado','cozinha','residencia','museu','aero-solo','lavoura'].map((id,i)=>({id,x:i,y:i}));
assert.deepEqual(deliveryRun(parcels,p=>p,1).stops.map(s=>s.id),['museu','aero-solo','lavoura']);
assert.deepEqual(deliveryRun(parcels.slice(0,3),p=>p,1).stops.map(s=>s.id),['mercado','cozinha','residencia']);
assert.ok(updateCapture(.5,3,.05,true,35,12)<.5);
assert.ok(updateCapture(.5,17,.05,true,35,12)>.5);
