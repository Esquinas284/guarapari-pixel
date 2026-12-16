import { bloqueioSocial } from './social.js';
// Deterministic pedestrian navigation. No mutation of the city or player physics.
export class NPCNav{
 constructor(w,W,H,S,T,landmarks){
 this.w=w;this.W=W;this.H=H;this.S=S;this.T=T;const N=W*H;this.ok=new Uint8Array(N);this.public=new Uint8Array(N);this.cost=new Float32Array(N);this.cache=new Map();this.used=new Map();this.maxCost=0;
 const solid=new Set(['radium','igreja','camara','fundadores','caixa','panela','posto-saude','qg-policia','petshop','vlt-obras']);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,v=w.get(x,y),px=(x+.5)*S,py=(y+.5)*S;if(bloqueioSocial(w.social,px,py)||[T.DEEP,T.WATER,T.SHALLOW,T.LAGOON,T.RIVER,T.ROCK].includes(v)||w.lotMap[i]>=0||landmarks.some(l=>solid.has(l.id)&&px>=l.x*S&&px<(l.x+l.w)*S&&py>=l.y*S&&py<(l.y+(l.bh??l.h))*S-3))continue;
 this.ok[i]=1;const pub=[T.STREET,T.ROAD,T.ORLA,T.PLAZA].includes(v);this.public[i]=pub?1:0;this.cost[i]=pub?1:v===T.SAND||v===T.BLACK?1.25:v===T.GRASS?1.65:2.5;}
 // Keep the largest connected component, avoiding offshore islets and dead ends.
 const seen=new Uint8Array(N),q=new Int32Array(N);let largest=[];
 for(let i=0;i<N;i++){if(!this.ok[i]||seen[i])continue;let read=0,end=1;q[0]=i;seen[i]=1;while(read<end){const k=q[read++];for(const n of this.neighbors(k)){if(this.ok[n]&&!seen[n]){seen[n]=1;q[end++]=n;}}}if(end>largest.length)largest=Array.from(q.subarray(0,end));}
 this.ok.fill(0);for(const k of largest)this.ok[k]=1;
 this.land=largest.filter(k=>this.public[k]||w.get(k%W,Math.floor(k/W))===T.GRASS);
 this.beach=largest.filter(k=>{const x=k%W,y=Math.floor(k/W),v=w.get(x,y);return (v===T.SAND||v===T.BLACK)&&x>=w.coast[y]+1&&x<w.coast[y]+w.sandW[y]-1;});
 this.slots=largest.filter(k=>((k%W)%2===0)&&(Math.floor(k/W)%2===0));this.slotLand=this.slots.filter(k=>this.public[k]||w.get(k%W,Math.floor(k/W))===T.GRASS);this.slotBeach=this.slots.filter(k=>this.beachSetHas(k));this.ordemLand=new Int32Array(N).fill(-1);this.ordemBeach=new Int32Array(N).fill(-1);this.slotLand.forEach((k,i)=>this.ordemLand[k]=i);this.slotBeach.forEach((k,i)=>this.ordemBeach[k]=i);this.prev=new Int32Array(N);this.dist=new Float32Array(N);this.queue=new Int32Array(N);
 }
 beachSetHas(k){const x=k%this.W,y=Math.floor(k/this.W),v=this.w.get(x,y);return (v===this.T.SAND||v===this.T.BLACK)&&x>=this.w.coast[y]+1&&x<this.w.coast[y]+this.w.sandW[y]-1;}
 neighbors(k){const x=k%this.W,y=Math.floor(k/this.W),n=[];if(x>0)n.push(k-1);if(x<this.W-1)n.push(k+1);if(y>0)n.push(k-this.W);if(y<this.H-1)n.push(k+this.W);return n;}
 point(k){return {x:(k%this.W+.5)*this.S,y:(Math.floor(k/this.W)+.5)*this.S,k};}
 tile(x,y){const tx=Math.floor(x/this.S),ty=Math.floor(y/this.S);return tx>=0&&tx<this.W&&ty>=0&&ty<this.H?ty*this.W+tx:-1;}
 livre(x,y){const k=this.tile(x,y);return k>=0&&!!this.ok[k]&&!bloqueioSocial(this.w.social,x,y);}
 snap(p,pool=this.land){let best=-1,d=Infinity;for(const k of pool){const q=this.point(k),v=(p.x-q.x)**2+(p.y-q.y)**2;if(v<d){best=k;d=v;}}return best<0?null:this.point(best);}
 reservar(p,group,beach=false){let used=this.used.get(group);if(!used)this.used.set(group,used=new Set());let best=-1,score=Infinity;const ordem=beach?this.ordemBeach:this.ordemLand,S=this.S,W=this.W,H=this.H;
 // Anéis a partir do ponto desejado: mesmo resultado da busca completa, parando quando nada mais distante pode ganhar.
 const cx=Math.max(0,Math.min(W-1,Math.floor(p.x/S))),cy=Math.max(0,Math.min(H-1,Math.floor(p.y/S)));
 const ver=(x,y)=>{if(x<0||y<0||x>=W||y>=H)return;const k=y*W+x;if(ordem[k]<0||used.has(k))return;const d=((x+.5)*S-p.x)**2+((y+.5)*S-p.y)**2+(this.public[k]?0:100);if(d<score||(d===score&&ordem[k]<ordem[best])){score=d;best=k;}};
 const fora=Math.max(0,Math.abs(p.x-(cx+.5)*S)-S/2,Math.abs(p.y-(cy+.5)*S)-S/2);
 for(let r=0,R=Math.max(W,H);r<=R;r++){if(best>=0&&Math.max(0,(r-.5)*S-fora)**2>score)break;if(!r){ver(cx,cy);continue;}for(let x=cx-r;x<=cx+r;x++){ver(x,cy-r);ver(x,cy+r);}for(let y=cy-r+1;y<cy+r;y++){ver(cx-r,y);ver(cx+r,y);}}
 if(best<0&&beach)return this.reservar(p,group,false);
 if(best<0){const q=this.snap(p);return q||p;}used.add(best);return this.point(best);
 }
 // A* on connected tile centers, weighted toward streets. No diagonal wall cutting.
 rota(a,b){const start=a.k??this.tile(a.x,a.y),end=b.k??this.tile(b.x,b.y);if(start<0||end<0||!this.ok[start]||!this.ok[end])return null;if(start===end)return [this.point(start)];
 const key=start+':'+end;if(this.cache.has(key))return this.cache.get(key);const rev=end+':'+start;if(this.cache.has(rev))return [...this.cache.get(rev)].reverse();
 const prev=this.prev,dist=this.dist;prev.fill(-1);dist.fill(Infinity);dist[start]=0;const heap=[];const heu=k=>Math.abs(k%this.W-end%this.W)+Math.abs(Math.floor(k/this.W)-Math.floor(end/this.W));
 const push=(k,g)=>{const e={k,g,f:g+heu(k)};let i=heap.length;heap.push(e);while(i){const p=(i-1)>>1;if(heap[p].f<=e.f)break;heap[i]=heap[p];i=p;}heap[i]=e;};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[j].f>=last.f)break;heap[i]=heap[j];i=j;}heap[i]=last;}return top;};
 push(start,0);let found=false;while(heap.length){const {k,g}=pop();if(g>dist[k]+.001)continue;if(k===end){found=true;break;}for(const n of this.neighbors(k)){if(!this.ok[n])continue;const ng=g+this.cost[n];if(ng+.001>=dist[n])continue;dist[n]=ng;prev[n]=k;push(n,ng);}}
 if(!found)return null;const out=[];for(let k=end;k!==-1;k=prev[k])out.push(this.point(k));out.reverse();
 // Compress straight segments, preserving corners and walkable geometry.
 const simple=[out[0]];for(let i=1;i<out.length-1;i++)if(out[i].x-out[i-1].x!==out[i+1].x-out[i].x||out[i].y-out[i-1].y!==out[i+1].y-out[i].y)simple.push(out[i]);simple.push(out[out.length-1]);
 if(this.cache.size>=2500)this.cache.delete(this.cache.keys().next().value);this.cache.set(key,simple);return simple;
 }
}
export function seguirRota(path,seconds,speed){if(!path?.length)return null;let d=Math.max(0,seconds)*speed;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],l=Math.hypot(b.x-a.x,b.y-a.y);if(d<l){const f=d/l;return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,moving:true,dir:Math.sign(b.x-a.x)||1};}d-=l;}return {...path.at(-1),moving:false,dir:1};}
// Per-frame occupancy with small, bounded adjustments only on walkable terrain.
export function separarNPCs(entries,livre,min=13){
 const K=min,grid=new Map(),placed=[];let unresolved=0;
 const key=(x,y)=>Math.floor(x/K)+','+Math.floor(y/K);
 function clear(x,y){const cx=Math.floor(x/K),cy=Math.floor(y/K);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const q of grid.get((cx+dx)+','+(cy+dy))||[])if(Math.hypot(x-q.x,(y-q.y)*.85)<min)return false;return true;}
 for(const e of entries){const p=e.s,ox=p.x,oy=p.y;let x=ox,y=oy,ok=livre(x,y)&&clear(x,y);
 if(!ok){for(const r of [6,12,18,24,32]){for(let i=0;i<12;i++){const a=(i+(e.seed%12))*Math.PI/6,xx=ox+Math.cos(a)*r,yy=oy+Math.sin(a)*r;if(livre(xx,yy)&&clear(xx,yy)){x=xx;y=yy;ok=true;break;}}if(ok)break;}}
 if(!ok){unresolved++;continue;}p.x=x;p.y=y;const k=key(x,y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);placed.push(e);}
 return {placed,unresolved};
}

export function criarOcupacao(min=12){
 const buckets=new Map(),key=(x,y)=>Math.floor(x/min)+','+Math.floor(y/min);
 return {add(id,p){const k=key(p.x,p.y);if(!buckets.has(k))buckets.set(k,new Map());buckets.get(k).set(id,p);},remove(id,p){buckets.get(key(p.x,p.y))?.delete(id);},free(id,p,r=min){const cx=Math.floor(p.x/min),cy=Math.floor(p.y/min),n=Math.ceil(r/min);for(let x=cx-n;x<=cx+n;x++)for(let y=cy-n;y<=cy+n;y++)for(const [i,q] of buckets.get(x+','+y)||[])if(i!==id&&Math.hypot(p.x-q.x,p.y-q.y)<r)return false;return true;}};
}
export function destinoCalmo(nav,base,id,occupancy,beach=false){
 const pool=beach?nav.slotBeach:nav.slotLand;let best=null,score=Infinity;
 for(const k of pool){const q=nav.point(k),d=(q.x-base.x)**2+(q.y-base.y)**2;if(d>=score||!occupancy.free(id,q,15))continue;best=q;score=d;}
 if(!best&&beach)return destinoCalmo(nav,base,id,occupancy,false);return best;
}
export function passoCalmo(p,q,dt,speed,livre,free){
 const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d<.05)return {...q,arrived:true};
 const step=Math.min(d,Math.max(0,dt)*speed),next={x:p.x+dx/d*step,y:p.y+dy/d*step};if(!livre(next.x,next.y)||!free(next))return null;
 return {...next,arrived:step===d};
}

const mix=(a,b)=>{let n=Math.imul(a^b,0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
// Individual off-grid destinations, chosen once, away from travel lanes when possible.
export function destinoVivo(nav,base,id,serial,reservas,posicoes,{beach=false,from=null,local=false}={}){
 let best=null,score=Infinity;const cx=Math.floor(base.x/nav.S),cy=Math.floor(base.y/nav.S),rad=local?7:14;
 for(let y=Math.max(1,cy-rad);y<=Math.min(nav.H-2,cy+rad);y++)for(let x=Math.max(1,cx-rad);x<=Math.min(nav.W-2,cx+rad);x++){
 const k=y*nav.W+x;if(!nav.ok[k]||(beach&&!nav.beachSetHas(k)))continue;
 const tile=nav.w.get(x,y);if(!beach&&![nav.T.GRASS,nav.T.STREET,nav.T.ORLA,nav.T.PLAZA,nav.T.RESTINGA].includes(tile))continue;
 const q=nav.point(k),seed=(id+Math.imul(serial+1,1723))|0;q.x+=(mix(seed,k)-.5)*4.8;q.y+=(mix(seed,k+815)-.5)*4.8;
 const d=Math.hypot(q.x-base.x,q.y-base.y),travel=from?Math.hypot(q.x-from.x,q.y-from.y):0;
 if(local&&(travel<16||travel>64||d>76))continue;
 const lane=tile===nav.T.STREET?11:tile===nav.T.ORLA?3:0,rank=d*.54+lane+mix(seed,k+17)*24+(local?Math.abs(travel-34)*.25:0);
 // As checagens caras só rodam para quem já ganharia.
 if(rank<score&&nav.livre(q.x,q.y)&&reservas.free(id,q,13)&&posicoes.free(id,q,9)){best=q;score=rank;}
 }
 if(!best&&!local){const q=destinoCalmo(nav,base,id,reservas,beach);if(q&&posicoes.free(id,q,9)&&nav.livre(q.x,q.y))best=q;}
 return best;
}
export function rotaViva(nav,from,to){
 const k=nav.tile(from.x,from.y);if(k<0||!nav.ok[k])return null;
 const path=nav.rota(nav.point(k),to);if(!path)return null;
 const out=path.map(q=>({...q}));if(Math.hypot(out.at(-1).x-to.x,out.at(-1).y-to.y)>.05)out.push({...to});return out;
}
