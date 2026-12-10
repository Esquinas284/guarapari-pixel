import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RECIPES,INGREDIENTS,scoreMozer,coverage,levelMozer,xpMozer} from '../api/mozer-rules.mjs';
assert.equal(readFileSync(new URL('../api/mozer-rules.mjs',import.meta.url),'utf8'),readFileSync(new URL('../site/js/mozer-rules.js',import.meta.url),'utf8'),'API/client rule parity');
const make=(pedido,qty=8)=>pedido.itens.flatMap(item=>Array.from({length:qty},(_,i)=>{const ang=(i+.5)*Math.PI*2/qty;return {item,x:150+34*Math.cos(ang),y:103+34*Math.sin(ang)};}));
const base=(pedido,postos=make(pedido))=>({pedido,postos,massa:12,molho:12,forno:.6,cortes:8,corteAlvo:8,embalado:true,tempo:30,delivery:false,batidas:0});
for(const pedido of RECIPES){
 const r=scoreMozer(base(pedido));assert.equal(r.pontos,100,pedido.nome);assert.equal(r.estrelas,5);
 assert.equal(r.entrega,null);assert.equal(r.coverage,100);
 const missing=scoreMozer(base(pedido,[]));assert.ok(missing.pontos<=59);assert.ok(!missing.certo);
 assert.ok(scoreMozer({...base(pedido),forno:1.2}).pontos<100);
 assert.ok(scoreMozer(base(pedido,make(pedido,2))).pontos<100);
}
const p=RECIPES[0],all=make(p);
assert.equal(coverage(p,[...all,all[0]]).valid,false);
assert.equal(coverage(p,[{item:'queijo',x:250,y:103}]).valid,false);
assert.equal(coverage(p,[{item:'not-an-ingredient',x:150,y:103}]).valid,false);
assert.equal(scoreMozer({...base(p),delivery:true,batidas:2}).entrega,70);
assert.equal(scoreMozer({...base(p),delivery:true,batidas:2}).pontos,100);
assert.equal(levelMozer(0),1);assert.equal(levelMozer(xpMozer(100)),2);assert.equal(levelMozer(3645),10);
assert.equal(new Set(INGREDIENTS).size,INGREDIENTS.length);
console.log('Mozer rules: all recipes, scoring, distribution, delivery, levels and rule parity passed');
