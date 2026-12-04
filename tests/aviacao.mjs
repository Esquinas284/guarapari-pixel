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
assert.deepEqual(base,{records:{},story:false,uniform:false,tower:0,days:{},spots:[],landings:0,livery:'original'});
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
  const fail=newFlight(rules), success=newFlight(rules);
  for(let i=0;i<24*60;i++){
    const aim=success.t>=0.79?.095:rules.gates[Math.min(success.gate,rules.gates.length-1)];
    const input=success.t<.17?0:Math.abs(aim-success.alt)>.02?Math.sign(aim-success.alt):0;
    stepFlight(success,1/60,input,rules);
    stepFlight(fail,1/60,0,rules);
  }
  assert.ok(success.finished&&success.touchdown,id);
  assert.ok(flightScore(success,rules)>=95,id+' · '+success.landing);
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

const {airportRoom,TERMINAL_ENTRY,TERMINAL_STATIONS}=await import('../site/js/terminal.js');
const {indoorRoute}=await import('../site/js/casa.js');
const room=airportRoom();
for(const [id,station] of Object.entries(TERMINAL_STATIONS)){
  assert.ok(room.livre(station.x,station.y),id);
  const route=indoorRoute(room,TERMINAL_ENTRY,station);
  assert.deepEqual(route.at(-1),{x:station.x,y:station.y},id);
}
assert.equal(room.livre(40,25),false);
assert.equal(room.naPorta(74,89),true);

const {towerSchedule,towerPlace}=await import('../site/js/torre.js');
function solvableTower(flights,slots=Array(6).fill(null),i=0){
  if(i===flights.length)return true;
  for(let w=1;w<=6;w++){
    const next=towerPlace(flights,slots,i,w);
    if(!next.error&&solvableTower(flights,next.slots,i+1))return true;
  }
  return false;
}
for(let seed=0;seed<3;seed++)assert.ok(solvableTower(towerSchedule(seed)));
const board=towerSchedule(0), first=towerPlace(board,Array(6).fill(null),0,2);
assert.ok(towerPlace(board,first.slots,1,3).error);
assert.equal(towerPlace(board,first.slots,1,1).slots[0],1);

const {FLIGHT_SPOTS,LAND_MARKER,LAND_RANGE,openFlight,flightGuide,landOpenFlight,updateOpenFlight}=await import('../site/js/voo-livre.js');
const plane=openFlight();
assert.equal(landOpenFlight(plane),false);
for(let i=0;i<800;i++)updateOpenFlight(plane,1/60);
assert.ok(plane.visited.includes('perocao'));
for(const spot of FLIGHT_SPOTS.slice(1)){
  flightGuide(plane,spot);
  for(let i=0;i<1100&&!plane.visited.includes(spot.id);i++)updateOpenFlight(plane,1/60);
  assert.ok(plane.visited.includes(spot.id),spot.id);
}
flightGuide(plane,LAND_MARKER);
for(let i=0;i<1800&&Math.hypot(plane.x-LAND_MARKER.x,plane.y-LAND_MARKER.y)>LAND_RANGE;i++)updateOpenFlight(plane,1/60);
assert.equal(landOpenFlight(plane),true);
for(let i=0;i<400;i++)updateOpenFlight(plane,1/60);
assert.equal(plane.phase,'arrived');

const {airDay,dailyFlight,recordAirDay,airLiveries}=await import('../site/js/aviacao.js');
assert.equal(airDay(Date.parse('2026-12-04T02:59:00Z')),'2026-12-03');
const day='2026-12-04';
assert.deepEqual(dailyFlight(day),dailyFlight(day));
assert.notDeepEqual(dailyFlight(day),dailyFlight('2026-12-05'));
assert.equal(recordAirDay(base,day,90),base);
let stamped=recordAirDay(state,day,83);
assert.equal(stamped.days[day],83);
assert.equal(recordAirDay(stamped,day,70),stamped);
stamped=airState({...stamped,tower:100,spots:['perocao','perocao','desconhecido'],livery:'ouro'});
assert.deepEqual(stamped.spots,['perocao']);
assert.equal(stamped.livery,'ouro');
assert.ok(airLiveries(stamped).includes('coral'));

const {saveStartupChoice}=await import('../site/js/qualidade.js');
const cloud={id:'a',version:2,state:{gp_aviacao:'{"landings":1}'}};
const previous={id:'a',version:1,last:JSON.stringify({gp_aviacao:'{"landings":0}'})};
assert.equal(saveStartupChoice(cloud,previous,{gp_aviacao:'{"landings":2}'},false),'choose');
assert.equal(saveStartupChoice(cloud,previous,{gp_aviacao:'{"landings":0}'},false),'apply');
assert.equal(saveStartupChoice(cloud,previous,{...cloud.state},true),'keep');
assert.equal(saveStartupChoice(cloud,{...previous,version:2},{gp_aviacao:'{"landings":2}'},true),'keep');
console.log('Terminal routes, tower boards, open-map flights and landing, daily records and safe cloud startup passed');

const {movementPacket}=await import('../site/js/salas.js');
const privateTerminal=movementPacket({p:{x:200,y:174,modo:'pe'},dentro:{aero:true,p:{x:50,y:40}}},true,()=>null);
assert.equal(privateTerminal.room,'home:private');
assert.equal(privateTerminal.roomV,0);
