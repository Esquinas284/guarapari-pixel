// Obras do prefeito: trilhos, paradas, pet shop, Radium e Natal.
import assert from 'node:assert/strict';
import {buildWorld,T} from '../site/js/world.js';
import {MAP_W,TS,LANDMARKS} from '../site/js/config.js';
import {criarLinhas,afastarDoTrilho,trilhoVLT,TUNEL} from '../site/js/trilhos.js';
import {FALAS} from '../site/js/trilhos-falas.js';
import {QUINTAL,cachorroNoQuintal} from '../site/js/petshop.js';
import {HOSPEDES,sortearHospedes} from '../site/js/radium.js';
import {pontosNatal,presenteCidadePerto} from '../site/js/natal-cidade.js';
import {OPEN,END} from '../site/js/natal.js';
import {gerarPontos} from '../site/js/veiculos.js';
const w=afastarDoTrilho(buildWorld()),linhas=criarLinhas(w),agua=[T.DEEP,T.WATER,T.SHALLOW,T.LAGOON,T.RIVER,T.ROCK];
const solido=(x,y)=>LANDMARKS.some(l=>['radium','igreja','camara','mozer','fundadores','caixa','panela','posto-saude','qg-policia','petshop','vlt-obras','quartel-bombeiros'].includes(l.id)&&x>=l.x*TS&&x<(l.x+l.w)*TS&&y>=l.y*TS&&y<(l.y+(l.bh??l.h))*TS-3);
const pisavel=(x,y)=>{const tx=Math.floor(x/TS),ty=Math.floor(y/TS);return !agua.includes(w.get(tx,ty))&&w.lotMap[ty*MAP_W+tx]<0&&!solido(x,y);};
assert.equal(linhas.vlt.paradas.length,8);assert.equal(linhas.trem.paradas.length,5);
for(const l of Object.values(linhas))for(const q of l.paradas){assert.ok(pisavel(q.x,q.y),l.id+' '+q.id);const p=l.pos(q.s);assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<14,'plataforma longe: '+l.id+' '+q.id);}
// nenhuma casa no caminho dos trens (o VLT passa por baixo do morro)
for(const l of Object.values(linhas))for(let s=0;s<l.L;s+=4){const p=l.pos(s),ty=Math.floor(p.y/TS);if(l.id==='vlt'&&ty>=TUNEL[0]&&ty<=TUNEL[1])continue;assert.ok(!solido(p.x,p.y),`${l.id} bate em construção em ${p.x|0},${p.y|0}`);assert.ok(w.lotMap[ty*MAP_W+Math.floor(p.x/TS)]<0,`${l.id} passa por um lote em ${p.x|0},${p.y|0}`);}
// todas as viagens possíveis terminam na parada certa
for(const id of ['vlt','trem'])for(const a of linhas[id].paradas)for(const b of linhas[id].paradas){if(a===b)continue;const l=criarLinhas(w)[id];let t=1;l.passo(t);assert.ok(l.chamar(a.id,b.id));assert.ok(!l.chamar(a.id,b.id));while(l.viagem.fase!=='chegou'&&t<120)l.passo(t+=.05);assert.equal(l.viagem.fase,'chegou',`${id} ${a.id}>${b.id}`);assert.ok(Math.abs(l.s-b.s)<1);l.cancelar();}
{const l=criarLinhas(w).vlt,visto=new Set();for(let t=0;t<200;t+=.05){l.passo(t);assert.ok(l.s>=0&&l.s<=l.L);visto.add(l.feita);}assert.equal(visto.size,8);}
for(const id of ['vlt','trem'])for(const [f,x,y] of FALAS[id]){let d=1e9;for(let s=0;s<linhas[id].L;s+=4){const p=linhas[id].pos(s);d=Math.min(d,Math.hypot(p.x-x,p.y-y));}assert.ok(d<62,'fala fora do caminho: '+id+' '+f);}
for(const p of w.palms){const r=trilhoVLT(w).find(q=>q.y>=p.y*TS);if(r)assert.ok(p.x*TS+4-r.x>=6,'coqueiro no trilho');}
const dogs=gerarPontos(w).dogs;assert.equal(dogs.length,10);for(const d of dogs)for(let t=0;t<200;t+=3){const q=cachorroNoQuintal(d,t);assert.ok(q.x>QUINTAL.x&&q.x<QUINTAL.x+QUINTAL.w&&q.y>QUINTAL.y&&q.y<QUINTAL.y+QUINTAL.h);}
for(const h of HOSPEDES)assert.ok(!h[2].includes(h[1]));const f=sortearHospedes(6,true);assert.equal(new Set(f.map(h=>h.fala)).size,6);for(const h of f)assert.ok(h.opcoes.length===3&&h.opcoes.includes(h.certa));
const N=pontosNatal(w);assert.equal(N.presentes.length,10);assert.ok(N.arvores.length>=10);
for(const q of N.presentes){assert.ok(pisavel(q.x,q.y)||pisavel(q.x,q.y+6),'presente preso '+q.id);assert.equal(presenteCidadePerto(w,q,[],OPEN)?.id,q.id);assert.equal(presenteCidadePerto(w,q,[q.id],OPEN),null);assert.equal(presenteCidadePerto(w,q,[],END),null);}
console.log('Obras do prefeito: trilhos, viagens, pet shop, Radium e Natal ok');
