import assert from 'node:assert/strict';
import {buildWorld,T} from '../site/js/world.js';
import {MAP_H,MAP_W,TS} from '../site/js/config.js';
import {makeTraffic,advanceTraffic,laneX,signalPhase,carPaint,showroomPoint} from '../site/js/cidade-viva.js';
import {natalStatus,natalPontos,natalClaim,natalInaugurada,OPEN,END} from '../site/js/natal.js';
import {ordenarAcoes} from '../site/js/interacoes.js';
const w=buildWorld(),state=makeTraffic(w);assert.ok(w.social&&w.paradas.length);assert.ok(state.signs.length>0);
let min=Infinity;for(let i=0;i<10000;i++){advanceTraffic(state,.05,i*.05);for(const c of state.cars){assert.equal(w.get(Math.floor(laneX(c.y,c.lane)/TS),Math.floor(c.y/TS)),T.ROAD);for(const q of state.cars)if(q.id!==c.id&&q.lane===c.lane){const d=Math.abs(c.y-q.y);min=Math.min(min,d,MAP_H*TS-d);}}}assert.ok(min>=25);
assert.equal(signalPhase(0),'green');assert.equal(signalPhase(14),'amber');assert.equal(signalPhase(18),'red');
const s=showroomPoint(w);assert.ok(s);for(let y=s.ty;y<s.ty+2;y++)for(let x=s.tx;x<s.tx+2;x++){assert.equal(w.get(x,y),T.GRASS);assert.equal(w.lotMap[y*MAP_W+x],-1);}assert.ok([T.ROAD,T.STREET].includes(w.get(Math.floor(s.entrada.x/TS),Math.floor(s.entrada.y/TS))));
const gift=natalPontos(w.social.vila)[0];assert.equal(natalStatus(OPEN-1),'obras');assert.equal(natalStatus(OPEN),'aberta');assert.equal(natalStatus(END),'encerrada');assert.equal(natalInaugurada(END),true);assert.equal(natalClaim(w.social.vila,gift,[],gift.id,OPEN-1),null);assert.equal(natalClaim(w.social.vila,gift,[gift.id],gift.id,OPEN),null);assert.deepEqual(natalClaim(w.social.vila,gift,[],gift.id,OPEN),[gift.id]);
assert.equal(carPaint('esportivo','bad'),'#E63946');assert.equal(ordenarAcoes([{tipo:'onibus'},{tipo:'pol:cena'}],{tipo:'onibus'})[0].tipo,'pol:cena');
console.log('City smoke tests passed:',state.cars.length,'vehicles,',state.signs.length,'signals, gap',min);

const {GARAGE_IDS,CAR_IDS,DECOR,TOURS,cleanTour,tourPoints,nextTour,stampTour,decorRoom}=await import('../site/js/horizontes.js');
const {PATRIMONIO}=await import('../site/js/balanco.js');const {CARROS,perfilCarro}=await import('../site/js/veiculos.js');
assert.equal(GARAGE_IDS.length,6);for(const id of GARAGE_IDS)assert.ok(PATRIMONIO[id]);for(const id of CAR_IDS)assert.ok(CARROS[id]);assert.ok(perfilCarro('supercarro').max>perfilCarro('esportivo').max);
const pts=TOURS.litoral.stops.map((id,i)=>({id,x:i*30,y:10,limite:12}));let d=cleanTour({active:'litoral',done:{litoral:['fake']}});assert.equal(nextTour(d,pts).id,pts[0].id);assert.equal(stampTour(d,pts,{x:30,y:10,modo:'pe'},true),null);assert.equal(stampTour(d,pts,{x:0,y:10,modo:'carro'},true),null);assert.equal(stampTour(d,pts,{x:0,y:10,modo:'pe'},false),null);for(const p of pts)d=stampTour(d,pts,{...p,modo:'pe'},true);assert.equal(d.done.litoral.length,4);assert.equal(nextTour(d,pts),null);assert.equal(stampTour(d,pts,{...pts[0],modo:'pe'},true),null);
const room=decorRoom({moveis:[{tipo:'sofa',solid:true}]},'neon');assert.equal(room.moveis[0].solid,true);assert.equal(room.parede,DECOR.neon.wall);assert.equal(Object.keys(TOURS).length,4);console.log('Horizontes regression tests passed');

const {safeVisit}=await import('../site/js/horizontes.js');assert.deepEqual(safeVisit({x:0,y:0},(x,y)=>x===3&&y===0),{x:3,y:0});

const {gridMove,puzzleProgress,nextIngredient,ROUTE_LAYOUTS}=await import('../site/js/profissoes-extra.js');
assert.equal(gridMove(4,5,[]),false);assert.equal(gridMove(0,1,[1]),false);assert.equal(gridMove(0,5,[]),true);assert.equal(puzzleProgress([1,0,2,3],[1,0,3,3]),3);assert.equal(nextIngredient([0,2],1,2),true);assert.equal(nextIngredient([0,2],2,2),false);for(const r of ROUTE_LAYOUTS){let queue=[r.start],seen=new Set(queue);while(queue.length){const x=queue.shift();for(let n=0;n<15;n++)if(!seen.has(n)&&gridMove(x,n,r.blocked)){seen.add(n);queue.push(n);}}assert.ok(seen.has(r.end));}console.log('New career puzzle tests passed');

const {restoreCatGift:restoreLuciana}=await import('../site/js/apoiadores.js');
const {gerarInterior:makeCatHome}=await import('../site/js/casa.js');
const {visualDoMorador:residentCatLook}=await import('../site/js/boneco.js');
const luciana={u:'lucianasandrinin',n:'Luciana',p:'faz-tudo',pt:'Candidata a vereadora'};
const catLook=residentCatLook(luciana);assert.equal(catLook.supportSkin,'catwoman');assert.equal(catLook.supportTitle,'Rainha das Sete Sombras');
assert.equal(restoreLuciana(luciana.u,{catGiftV:1}).supportSkin,undefined);
assert.equal(restoreLuciana('outro',{supportSkin:'catwoman'}).supportSkin,undefined);
const catHome=makeCatHome(luciana);for(const t of [0,1,5,20]){let pixels=0;const cats=catHome.ents(()=>{pixels++},null,t);assert.equal(cats.length,7);cats.forEach(c=>c.f());assert.ok(pixels>70);}
assert.equal(makeCatHome({...luciana,u:'outro'}).ents,undefined);
console.log('Luciana: skin, title, ownership and seven rendered cats passed');

const {indoorRoute:routeHome,homeActivities:activitiesHome,livreDentro:freeHome,houseCats:catsHome}=await import('../site/js/casa.js');
for(const owner of [luciana,{...luciana,u:'outra_pessoa'}]){
 const room=makeCatHome(owner),from={x:48,y:56},target={x:48,y:24};
 const path=routeHome(room,from,target);assert.ok(path.length>0);let prev=from;
 for(const p of path){const n=Math.max(1,Math.ceil(Math.hypot(p.x-prev.x,p.y-prev.y)));for(let i=1;i<=n;i++)assert.ok(freeHome(room,prev.x+(p.x-prev.x)*i/n,prev.y+(p.y-prev.y)*i/n));prev=p;}
 assert.deepEqual(routeHome(room,from,{x:-100,y:0}),[]);
 const sofa=room.moveis.find(f=>f.tipo==='sofa');assert.ok(activitiesHome(room,{x:sofa.x+1,y:sofa.y+sofa.h+1},0).some(a=>a.activity==='sofa'));
}
assert.equal(catsHome(catHome,0).length,7);for(const c of catsHome(catHome,0))assert.ok(activitiesHome(catHome,c,0).some(a=>a.pontoId===c.id&&a.tipo==='catPet'));
console.log('Indoor route and interaction tests passed');

const {recordDiary,normalizeDiary,diaryStats,dayKey,activityForEvent,DAILY_ACTIVITIES}=await import('../site/js/diario.js');
const diaryNow=Date.parse('2026-12-03T20:00:00-03:00');let diary={};
for(const a of DAILY_ACTIVITIES)diary=recordDiary(diary,a.id,diaryNow);
diary=recordDiary(diary,'photo',diaryNow);assert.equal(diaryStats(diary,diaryNow).today.length,5);assert.equal(diaryStats(diary,diaryNow).complete,1);
diary=recordDiary(diary,'home',diaryNow-86400000,diaryNow);assert.equal(diaryStats(diary,diaryNow).streak,2);
assert.equal(diaryStats(diary,diaryNow+86400000).today.length,0);
assert.equal(activityForEvent('visita:radium'),'explore');assert.equal(activityForEvent('falar:saude'),'social');assert.equal(activityForEvent('invalid'),null);
assert.deepEqual(normalizeDiary({'2099-01-01':['home'],'bad':['photo']},diaryNow),{});
assert.equal(dayKey(Date.parse('2026-12-04T01:30:00Z')),'2026-12-03');
console.log('City diary, date boundaries, de-duplication and streak tests passed');

const {findResidents,photoCrop,isPublicPeer}=await import('../site/js/qualidade.js');
const sample=[{u:'ana',n:'Ana',home:{}},{u:'anabela',n:'Anabela'},{u:'joao',n:'João',home:{}}];
assert.equal(findResidents(sample,'@ana')[0].u,'ana');
assert.equal(findResidents(sample,'joao')[0].u,'joao');
assert.equal(findResidents(sample,'',()=>'', 'all').length,3); // replaced below with callable
assert.equal(findResidents(sample,'',()=>'', 'favorites',['@ANA']).length,1);
assert.equal(findResidents(sample,'',()=>'', 'online',[],['@joao'])[0].u,'joao');
assert.equal(findResidents(sample,'',()=>'', 'houses').length,2);
assert.deepEqual(photoCrop(100,200,{x:50,y:100}),{x:0,y:37.5,w:100,h:125});
assert.deepEqual(photoCrop(200,100,{x:200,y:100}),{x:120,y:0,w:80,h:100});
assert.equal(isPublicPeer({x:2,y:3,room:'home:ana'}),false);
assert.equal(isPublicPeer({x:2,y:3,room:'city'}),true);
assert.equal(diaryStats(diary,diaryNow).week.at(-1).count,5);
console.log('Resident filters, photo crop, public presence and diary week tests passed');

const {cleanPlaces,togglePlace,routeDistance,segmentFree}=await import('../site/js/qualidade.js');
assert.deepEqual(cleanPlaces(['mercado','mercado','bad!','casa']),['mercado','casa']);
assert.deepEqual(togglePlace(['casa'],'mercado'),['mercado','casa']);
assert.deepEqual(togglePlace(['casa'],'casa'),[]);
assert.equal(routeDistance({x:0,y:0},[{x:3,y:4},{x:6,y:8}]),10);
assert.equal(segmentFree({x:0,y:0},{x:10,y:0},x=>x<4||x>6),false);
assert.equal(segmentFree({x:0,y:0},{x:10,y:0},()=>true),true);
assert.equal(segmentFree({x:NaN,y:0},{x:10,y:0},()=>true),false);
assert.equal(ordenarAcoes([{tipo:'onibus'},{tipo:'homeStand'}])[0].tipo,'homeStand');
console.log('GPS saved places, path distance, collision and priority regressions passed');

const {driveVelocity,moveCar,steeringAngle,driveMode}=await import('../site/js/direcao.js');
const model=perfilCarro('popular'),openRoad=()=>true;
let carState={x:0,y:0,vx:0,vy:0};
for(let k=0;k<120;k++)Object.assign(carState,driveVelocity(carState,{dx:1,dy:0},model,.05,{mode:'easy',terrain:1,free:openRoad}));
assert.ok(carState.vx>model.max*.7&&carState.vx<model.max*.8);
const beforeTurn=carState.vx;Object.assign(carState,driveVelocity(carState,{dx:0,dy:1},model,.05,{mode:'easy',terrain:1,free:openRoad}));assert.ok(carState.vx<beforeTurn*.6&&carState.vy>0);
for(let k=0;k<15;k++)Object.assign(carState,driveVelocity(carState,{dx:0,dy:0},model,.05,{mode:'easy',terrain:1,free:openRoad}));assert.equal(Math.hypot(carState.vx,carState.vy),0);
const wall=moveCar({x:3,y:0,vx:100,vy:40},.05,(x,y)=>x<5,'easy');assert.ok(wall.x<5&&wall.y>0&&wall.vx===0);
const clear=moveCar({x:0,y:0,vx:100,vy:0},.05,openRoad,'easy');assert.equal(clear.x,5);assert.equal(clear.blocked,false);
assert.ok(steeringAngle(0,0,40,.05,'easy')>steeringAngle(0,0,40,.05,'sport'));
assert.equal(driveMode('invalid'),'easy');
let slow={x:0,y:0,vx:0,vy:0};for(let k=0;k<100;k++)Object.assign(slow,driveVelocity(slow,{dx:.25,dy:0},model,.05,{mode:'easy',terrain:1,free:openRoad}));assert.ok(slow.vx>0&&slow.vx<model.max*.25);
console.log('Car steering, braking, speed modes, precise throttle and swept collision tests passed');

const {stableSnapshot,sameSession,nearestWithin}=await import('../site/js/qualidade.js');
const storageEntries=[['gp_xp','100'],['gp_online','private'],['gp_moedas','20'],['gp_recovery','private'],['other','private']];
const fakeStorage={length:storageEntries.length,key:i=>storageEntries[i][0],getItem:k=>storageEntries.find(x=>x[0]===k)?.[1]??null};
assert.equal(JSON.stringify(stableSnapshot(fakeStorage)),'{"gp_moedas":"20","gp_xp":"100"}');
assert.ok(sameSession({token:'a',id:1},{token:'a',id:1,stopped:false}));
assert.ok(!sameSession({token:'a',id:1},{token:'b',id:1,stopped:false}));
assert.ok(!sameSession({token:'a',id:1},{token:'a',id:2,stopped:false}));
assert.ok(!sameSession({token:'a',id:1},{token:'a',id:1,stopped:true}));
const parked=[{x:8,y:0},{x:2,y:0},{x:20,y:0}];
assert.deepEqual(nearestWithin(parked,{x:0,y:0},12),[parked[1],parked[0]]);
assert.equal(ordenarAcoes(parked.slice(0,2).map(c=>({tipo:'carro',c}))).length,2);
console.log('Stable save snapshot, stale session guard and vehicle action regressions passed');

const {onceResult,objectRecord,nonnegative,validList,citySignature}=await import('../site/js/qualidade.js');
let settlements=0;const settle=onceResult(v=>{settlements+=v;});assert.equal(settle(2),true);assert.equal(settle(8),false);assert.equal(settlements,2);
assert.deepEqual(objectRecord(null),{});assert.deepEqual(validList({}),[]);assert.equal(nonnegative(-3),0);assert.equal(nonnegative('8'),8);
const cityA={populacao:1,moradores:[{u:'ana',n:'Ana',p:'dj'}]},cityB={...cityA,moradores:[{u:'ana',n:'Ana',p:'ti'}]};
assert.notEqual(citySignature(cityA),citySignature(cityB));assert.equal(citySignature(cityA),citySignature({...cityA}));
console.log('One-shot game completion, corrupted state helpers and city update detection passed');

const {homeRoom,roomMove,roomVisible,homePeers,movementPacket}=await import('../site/js/salas.js');
assert.equal(homeRoom('@Ana.Teste'),'home:ana.teste');assert.equal(homeRoom('bad/room'),null);
assert.deepEqual(roomMove({room:'home:ana',roomV:1,x:48,y:56},'a'),{room:'home:ana',x:48,y:56,roomV:1});
assert.equal(roomMove({room:'home:ana',roomV:1,x:500,y:800},'a').room,'private:a');
assert.equal(roomMove({room:'city',x:-1,y:20},'a'),null);
const mockHomeGame={p:{x:400,y:800,modo:'pe'},dentro:{dono:{u:'ana'},p:{x:48,y:56,gesto:'wave'}}};
assert.equal(movementPacket(mockHomeGame,true,p=>p.gesto).x,48);assert.equal(movementPacket(mockHomeGame,true,p=>p.gesto).gesto,'wave');assert.equal(movementPacket(mockHomeGame,false,()=>null).x,400);
const peersRoom=[{id:'a',room:'home:ana',roomV:1,x:48,y:56},{id:'b',room:'home:ana',roomV:1,x:40,y:50},{id:'c',room:'home:bia',roomV:1,x:40,y:50},{id:'d',room:'city',x:40,y:50}];
assert.deepEqual(homePeers(peersRoom,'home:ana','a').map(p=>p.id),['b']);assert.ok(roomVisible(peersRoom[0],peersRoom[1]));assert.ok(!roomVisible(peersRoom[0],peersRoom[2]));
console.log('Home movement protocol, legacy fallback and room isolation passed');

const {cleanHomeStyle,homeSocial,meetingTarget,meetingLink}=await import('../site/js/salas.js');
assert.deepEqual(cleanHomeStyle({theme:'bad',decor:'neon',tier:20}),{theme:'original',decor:'neon',tier:3});
assert.equal(homeSocial({roomV:1,rest:'sofa',homeStyle:{theme:'praia'}},'home:ana','bia').homeStyle,null);
assert.deepEqual(homeSocial({roomV:1,rest:'sofa',homeStyle:{theme:'praia'}},'home:ana','ana'),{rest:'sofa',homeStyle:{theme:'praia',decor:'original',tier:0}});
assert.equal(homeSocial({roomV:1,moving:true,rest:'cama'},'home:ana','ana').rest,null);
const meet=new URL(meetingLink('https://example.org/game/?bad=1#old','casa','@Ana.Teste'));
assert.deepEqual(meetingTarget(meet.searchParams),{kind:'casa',u:'ana.teste'});assert.equal(meet.hash,'');assert.equal(meet.searchParams.has('bad'),false);
assert.equal(meetingTarget(new URLSearchParams('encontro=casa&casa=bad/room')),null);
console.log('Home style authorization, resting state and invitation link tests passed');

const {graphicMode,graphicSettings,cameraTarget,smoothCamera,windowIndex,visibleWindows,facadeStyle}=await import('../site/js/visual52.js');
assert.equal(graphicMode('invalid'),'auto');assert.equal(graphicSettings('auto',{memory:2}).fps,30);assert.equal(graphicSettings('alta',{memory:2,mobile:true,dpr:3}).ratio,2);
const cam52=cameraTarget({x:100,y:100,vx:100,vy:0,modo:'carro'},400,800,4);
assert.ok(cam52.x>50&&cam52.x<=63);assert.equal(smoothCamera(0,100,0),0);
const sm1=smoothCamera(0,100,.1),sm2=smoothCamera(smoothCamera(0,100,.05),100,.05);assert.ok(Math.abs(sm1-sm2)<1e-8);
const wi=windowIndex([[1,1],[64,64],[999,999],[NaN,1]]);assert.deepEqual(visibleWindows(wi,{x:0,y:0,w:70,h:70},0),[[1,1],[64,64]]);
assert.equal(facadeStyle(2,2).balcony,true);assert.equal(facadeStyle(2,1).balcony,false);
console.log('Graphics presets, frame-independent camera, window culling and facade variants passed');

const {PLANTOES,prepareOrders,newOrderState,applyOrder,evaluateOrders,cleanShiftLog,addShiftLog}=await import('../site/js/plantao53.js');
assert.equal(Object.keys(PLANTOES).length,14);
for(const id of Object.keys(PLANTOES)){const orders=prepareOrders(id,5,()=>.4);assert.equal(orders.length,3);assert.equal(orders[0].steps.length,4);let s=newOrderState();assert.equal(evaluateOrders(orders,s),null);const bad=orders[0].choices.find(x=>x!==orders[0].steps[0]);s=applyOrder(orders,s,bad);assert.equal(s.errors,1);for(const o of orders)for(const choice of o.steps)s=applyOrder(orders,s,choice);assert.equal(s.correct,12);assert.equal(evaluateOrders(orders,s).estrelas,3);assert.equal(applyOrder(orders,s,'bad'),s);}
const sl=addShiftLog([],'medico','ordens',{estrelas:3},{moedas:70,xp:24},123);assert.equal(sl[0].coins,70);assert.equal(cleanShiftLog([...Array(40).fill(sl[0])]).length,30);assert.equal(cleanShiftLog([{id:'invalid'}]).length,0);
console.log('14 professional order workflows, completion, scoring and bounded work history passed');

const {DURATIONS,gestureFrame,gestureClock}=await import('../site/js/animacao54.js');
for(const [id,dur] of Object.entries(DURATIONS)){const p=gestureFrame(id,400);assert.ok(p&&[p.x,p.y,p.rot,p.sx,p.sy,...p.left,...p.right].every(Number.isFinite));if(dur){assert.equal(gestureFrame(id,0).k,0);assert.equal(gestureFrame(id,dur).k,0);}}
assert.notDeepEqual(gestureFrame('wave',500).right,gestureFrame('wave',750).right);
assert.ok(gestureFrame('cheer',500).y<0);assert.equal(gestureFrame('invalid',100),null);
const remoteGesture={gesto:'wave',gestoSeq:1,room:'city'};
const firstGesture=gestureClock(remoteGesture,null,1000);
assert.equal(gestureClock(remoteGesture,{...remoteGesture,...firstGesture},1200).gestoInicio,1000);
assert.equal(gestureClock({...remoteGesture,gestoSeq:2},{...remoteGesture,...firstGesture},1200).gestoInicio,1200);
assert.equal(gestureClock({...remoteGesture,room:'home:ana'},{...remoteGesture,...firstGesture},1300).gestoInicio,1300);
console.log('Gesture poses, easing, repeated animation sequence and room transition passed');

const {activeClock,normalizePolice,pursuitTuning,updateCapture,nearestTarget,hitWindow,surfSpeed}=await import('../site/js/estabilidade55.js');
let time55=1000;const clock55=activeClock(()=>time55);time55=1500;clock55.pause(true);time55=9500;assert.equal(clock55.now(),1500);clock55.pause(false);time55=9700;assert.equal(clock55.now(),1700);
const pd55=normalizePolice({pat:99,xp:-9,oc:null,feitas:['a','a'],celas:null},{oc:{blitz:0},perf:{},medalhas:[],feitas:[],celas:[]},13);assert.equal(pd55.pat,12);assert.equal(pd55.xp,0);assert.equal(pd55.oc.blitz,0);assert.deepEqual(pd55.feitas,['a']);
const tune55=pursuitTuning(100,'easy');assert.ok(tune55.speed<78);assert.ok(tune55.limit>110);assert.ok(updateCapture(.5,20,.05,true,tune55.radius)>.5);assert.ok(updateCapture(.5,80,.05,false,tune55.radius)<.5);
assert.equal(nearestTarget([{x:10,y:0},{x:2,y:0}],{x:0,y:0},20).x,2);assert.ok(hitWindow(.65,0).hit);assert.ok(!hitWindow(.65,5).hit);assert.equal(surfSpeed(209,1),210);
console.log('Active-time minigames, nearest touch target, pursuit balancing and police state validation passed');

const {communityCases,communityGrade,evidenceMatches,suspectDescription,inspectionDecision,uniquePlate,radioRequestKey,nextPatrolTarget,ACADEMY}=await import('../site/js/policia56.js');
for(const c of communityCases(()=>.4)){assert.equal(c.options.length,4);assert.equal(new Set(c.options).size,4);assert.equal(c.options.filter(x=>x===c.target).length,1);}
assert.equal(communityGrade(3,3),3);assert.equal(communityGrade(0,3),0);assert.ok(evidenceMatches({cab:'preto',camisa:'azul'},{cab:'preto'}));assert.ok(!evidenceMatches({cab:'preto'},{cab:'loiro'}));
assert.ok(suspectDescription({cam:['azul'],chapeu:null,oculos:false}).includes('sem óculos'));
const car56={placa:'AAA1B22',docPlaca:'AAA1B22',validade:2000,lic:2026,docCor:'azul',corN:'azul',cinto:true,farol:true};
assert.equal(inspectionDecision(car56,2026,1000,'XXX'), 'ok');assert.equal(inspectionDecision({...car56,cinto:false},2026,1000,'XXX'),'multa');assert.equal(inspectionDecision(car56,2026,1000,car56.placa),'deter');
const used56=new Set(['AAA1B22']);assert.notEqual(uniquePlate(used56,()=> 'AAA1B22'),'AAA1B22');assert.equal(used56.size,2);
assert.equal(radioRequestKey({de:'a',texto:'oi',at:1000}),radioRequestKey({de:'a',texto:'oi',at:2000}));assert.equal(nextPatrolTarget([{id:'a',x:1,y:0},{id:'b',x:2,y:0}],{x:0,y:0},['a']).id,'b');assert.equal(ACADEMY.length,5);
console.log('Community mission, evidence, vehicle inspection, radio deduplication and academy passed');

const { jetCourse, marJet } = await import('../site/js/jet-ski.js');
const waterStart = { x: (w.coast[132] + 2) * TS, y: 132 * TS + 4 };
const gates57 = jetCourse(w, waterStart);
assert.equal(gates57.length, 5);
assert.ok(gates57.every(g => marJet(w, g.x, g.y)));
for (let i = 1; i < gates57.length; i++) {
 const from = gates57[i - 1], to = gates57[i];
 for(let f = 0; f <= 1; f += .05) assert.ok(marJet(w, from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f));
}

const { deliveryRun, deliveryStop, deliveryAnswer } = await import('../site/js/campo.js');
let delivery57 = deliveryRun([{id:'mercado',x:12,y:18},{id:'cozinha',x:42,y:60},{id:'residencia',x:56,y:100}], point => point);
assert.equal(deliveryStop(delivery57).name, 'Mercado do Peixe');
assert.equal(deliveryAnswer(delivery57,{x:0,y:0,modo:'pe'},'Envelope verde',true),null);
assert.equal(deliveryAnswer(delivery57,{x:12,y:18,modo:'carro'},'Envelope verde',true),null);
assert.equal(deliveryAnswer(delivery57,{x:12,y:18,modo:'pe'},'Envelope verde',false),null);
delivery57=deliveryAnswer(delivery57,{x:12,y:18,modo:'pe'},'Caixa azul',true);
assert.equal(delivery57.index,0);
assert.equal(delivery57.errors,1);
for(let i=0;i<3;i++){
 const stop=deliveryStop(delivery57);
 delivery57=deliveryAnswer(delivery57,{...stop,modo:'pe'},stop.parcel,true);
}
assert.equal(delivery57.index,3);
assert.equal(deliveryStop(delivery57),null);

const { operationCheckpoint } = await import('../site/js/policia56.js');
const report57={id:'comunidade2999999',tipo:'comunidade',fase:'relatorio',score:2,x:340,y:800,txt:'Entregue o relatório'};
assert.equal(operationCheckpoint(report57).score,2);
assert.equal(operationCheckpoint(report57,[report57.id]),null);
assert.equal(operationCheckpoint({...report57,x:Infinity}),null);
assert.equal(operationCheckpoint({...report57,fase:'cena'}),null);
assert.equal(operationCheckpoint({id:'perseguicao2999999',tipo:'perseguicao',fase:'identificacao',x:340,y:800,elapsed:16,carro:{placa:'GPX2A13'}}).elapsed,16);
console.log('Jet course, location-gated delivery and operation checkpoints passed');
