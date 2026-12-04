import assert from 'node:assert/strict';
import { airState } from '../site/js/aviacao.js';
import { TRAFFIC_SHIFTS, availableTrafficEquipment, recordTrafficShift, createTrafficShift, advanceTraffic, trafficIncident, trafficPermission, authorizeTraffic, useTrafficReserve, trafficScore } from '../site/js/trafego-aereo.js';

const first=createTrafficShift('orla');
assert.equal(authorizeTraffic(first,0),true);
advanceTraffic(first,3);
assert.match(trafficPermission(first,1),/ocupada/);
assert.equal(authorizeTraffic(first,1),false);
advanceTraffic(first,1.1);
assert.equal(first.handled,1);
assert.equal(authorizeTraffic(first,1),true);

const closed=createTrafficShift('farol');
advanceTraffic(closed,27);
const queued=closed.flights.find(f=>f.phase==='queued');
assert.equal(trafficIncident(closed).kind,'closed');
assert.match(trafficPermission(closed,queued.id),/vistoria/);
assert.equal(authorizeTraffic(closed,queued.id),false);

const dry=createTrafficShift('orla',0,'radio');
const lights=createTrafficShift('orla',0,'luzes');
for(const shift of [dry,lights]){
  advanceTraffic(shift,4);
  assert.equal(authorizeTraffic(shift,1),true);
}
assert.ok(Math.abs(dry.active.until-lights.active.until-1)<1e-8);

const rain=createTrafficShift('enseada');
advanceTraffic(rain,19.3);
assert.equal(trafficIncident(rain).kind,'rain');
const arriving=rain.flights.find(f=>f.phase==='queued'&&f.arrival);
assert.equal(authorizeTraffic(rain,arriving.id),true);
assert.ok(Math.abs(rain.active.until-rain.now-7.3)<1e-8);

const delayed=createTrafficShift('farol',0,'reserva');
const cutoff=delayed.flights[0].deadline;
assert.equal(useTrafficReserve(delayed,0),true);
assert.equal(delayed.flights[0].deadline,cutoff+9);
assert.equal(useTrafficReserve(delayed,0),false);
advanceTraffic(delayed,cutoff);
assert.equal(delayed.flights[0].phase,'queued');
advanceTraffic(delayed,9);
assert.equal(delayed.flights[0].phase,'diverted');

const training=createTrafficShift('orla',0,'radio',true);
advanceTraffic(training,10);
assert.ok(Math.abs(training.now-7.2)<1e-8);

for(const id of Object.keys(TRAFFIC_SHIFTS)){
  for(let seed=0;seed<3;seed++){
    const shift=createTrafficShift(id,seed);
    for(let frame=0;frame<1500&&!shift.finished;frame++){
      const next=shift.flights.filter(f=>!trafficPermission(shift,f.id)).sort((a,b)=>a.deadline-b.deadline)[0];
      if(next)authorizeTraffic(shift,next.id);
      advanceTraffic(shift,.05);
    }
    assert.ok(shift.finished,id);
    assert.equal(trafficScore(shift),100,id+' · variante '+seed);
  }
}
const noInput=createTrafficShift('enseada');
advanceTraffic(noInput,80);
assert.equal(noInput.finished,true);
assert.equal(noInput.redirected,noInput.flights.length);
assert.equal(trafficScore(noInput),0);

assert.deepEqual(availableTrafficEquipment(null),['radio']);
let records=recordTrafficShift(null,'orla',83);
assert.deepEqual(availableTrafficEquipment(records),['radio','luzes']);
records=recordTrafficShift(records,'orla',20);
assert.equal(records.records.orla,83);
assert.deepEqual(availableTrafficEquipment(records),['radio','luzes']);
records=recordTrafficShift(records,'farol',89);
assert.deepEqual(availableTrafficEquipment(records),['radio','luzes','reserva']);
assert.equal(airState({records:{solo:91},tower:84,traffic:records}).records.solo,91);
assert.equal(airState({records:{solo:91},tower:84,traffic:records}).tower,84);
assert.deepEqual(airState({traffic:records}).traffic,records);
console.log('Air traffic dispatch, closures, rain, assistance, nine schedules, diversion, records and legacy state passed');
