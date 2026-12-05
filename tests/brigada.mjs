import assert from 'node:assert/strict';
import { CHAMADOS,STEPS,brigadaState,chamadoDisponivel,atualizarChamado,criarLinha,girarLinha,ligacoesLinha,criarResgate,agirResgate } from '../site/js/brigada.js';
import { QUARTEL,QUARTEL_PORTA,MAP_W,TS } from '../site/js/config.js';
import { buildWorld,T,rodoviaFim } from '../site/js/world.js';
import { QUARTEL_INICIO,QUARTEL_POSTOS,salaQuartel } from '../site/js/quartel.js';
import { indoorRoute } from '../site/js/casa.js';
import { movementPacket } from '../site/js/salas.js';

export function solveLinha(state,index=0,moves=[]){
  if(ligacoesLinha(state).has(state.fim))return moves;
  if(index===state.celulas.length)return null;
  if(!state.celulas[index]||index===state.comeco||index===state.fim)return solveLinha(state,index+1,moves);
  for(let n=0;n<4;n++){
    const solved=solveLinha(state,index+1,[...moves,...Array(n).fill(index)]);
    if(solved)return solved;
    girarLinha(state,index);
  }
  return null;
}

function caminho(s,goal) {
  const queue=[{i:s.pos,water:s.agua,steps:[]}],seen=new Set();
  for(const {i,water,steps} of queue){
    if(i===goal)return steps;
    for(const [dx,dy] of STEPS){
      const x=i%s.w+dx,y=Math.floor(i/s.w)+dy;
      if(x<0||x>=s.w||y<0||y>=s.h)continue;
      const next=y*s.w+x,tile=s.grid[next],fire=tile==='F';
      if(tile==='#'||fire&&water===0)continue;
      const left=tile==='A'?s.def.agua:water-Number(fire),key=next+':'+left;
      if(seen.has(key))continue;
      seen.add(key);
      queue.push({i:next,water:left,steps:[...steps,...(fire?[next,next]:[next])]});
    }
  }
  return [];
}
const orders=list=>list.length<2?[list]:list.flatMap((n,i)=>orders(list.filter((_,j)=>j!==i)).map(t=>[n,...t]));
export function solveResgate(id,variant){
  for(const order of orders(criarResgate(id,variant).equipe.map(p=>p.i))){
    const s=criarResgate(id,variant),moves=[];
    for(let n=0;n<s.def.limite&&!s.fim;n++){
      const goal=s.seguindo?s.saida:order.find(i=>s.equipe.some(p=>p.i===i));
      const step=caminho(s,goal)[0];
      if(step===undefined)break;
      agirResgate(s,step);moves.push(step);
    }
    if(s.fim==='concluido')return moves;
  }
  return null;
}

const world=buildWorld();
assert.equal(world.lots.length,815);
for(let y=QUARTEL.y;y<QUARTEL.y+QUARTEL.h;y++)for(let x=QUARTEL.x;x<QUARTEL.x+QUARTEL.w;x++){
  assert.equal(world.lotMap[y*MAP_W+x],-1);
  assert.equal(world.get(x,y),T.PLAZA);
}
const row=Math.floor(QUARTEL_PORTA.y/TS);
for(let x=rodoviaFim(row)+1;x<QUARTEL.x+QUARTEL.w;x++)assert.equal(world.get(x,row),T.STREET);
assert.ok(world.paradas.some(p=>p.id==='bus-quartel'));
const room=salaQuartel();
for(const station of Object.values(QUARTEL_POSTOS)){
  const route=indoorRoute(room,QUARTEL_INICIO,station);
  assert.deepEqual(route.at(-1),{x:station.x,y:station.y});
  assert.ok(route.every(p=>room.livre(p.x,p.y)));
  assert.ok(indoorRoute(room,station,QUARTEL_INICIO).length>0);
}
assert.equal(room.livre(20,60),false);
assert.equal(room.naPorta(82,98),true);
assert.match(movementPacket({p:{x:300,y:700,modo:'pe'},dentro:{brigada:true,p:QUARTEL_INICIO}},true,()=>null).room,/^home:private$/);

for(let seed=0;seed<6;seed++){
  const line=criarLinha(seed),path=solveLinha(criarLinha(seed));
  assert.ok(path?.length>0,'linha '+seed);
  assert.equal(girarLinha(line,line.comeco),false);
  for(const step of path) assert.ok(girarLinha(line,step));
  assert.ok(ligacoesLinha(line).has(line.fim));
}
for(const id of Object.keys(CHAMADOS)){
  assert.ok(world.paradas.some(p=>p.id===CHAMADOS[id].parada));
  for(const v of [0,1]){
    const s=criarResgate(id,v),actions=solveResgate(id,v);
    assert.ok(actions?.length>0,id+' versão '+v);
    agirResgate(s,-1);
    assert.equal(s.turno,0);
    for(const step of actions)agirResgate(s,step);
    assert.equal(s.salvos,s.total);
    assert.ok(s.nota>=70);
    assert.equal(agirResgate(s,s.saida),'');
  }
}
let save=brigadaState({treino:Infinity,ativo:'radium',records:{pier:-1,mercado:Infinity}});
assert.deepEqual(save,{records:{},treino:0,ativo:null,uniform:false,total:0});
assert.equal(chamadoDisponivel(save,'pier'),false);
save=brigadaState({...save,treino:100,ativo:'pier'});
for(const id of Object.keys(CHAMADOS)){
  assert.ok(chamadoDisponivel(save,id));
  assert.equal(atualizarChamado(save,id,0),save);
  save=atualizarChamado(brigadaState({...save,ativo:id}),id,92);
  assert.equal(save.records[id],92);
  assert.equal(save.ativo,null);
  assert.equal(atualizarChamado(save,id,100),save);
}
assert.equal(save.total,4);
console.log('Brigada: acesso, colisões, rotas, privacidade, seis linhas, oito resgates, progressão e salvamento.');
