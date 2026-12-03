// Paradas determinísticas em vias públicas. Não modifica a malha viária nem lotes.
export const ALCANCE_ONIBUS=15;
export function gerarParadas(world,bairros,marcos,TS,T,W,H){
 const vias=new Set([T.STREET,T.ROAD,T.ORLA,T.PLAZA]),out=[],used=new Set();
 const add=(id,nome,x,y,bairro)=>{let best=null;
 for(let ty=Math.max(0,Math.floor(y-14));ty<=Math.min(H-1,Math.ceil(y+14));ty++)for(let tx=Math.max(0,Math.floor(x-14));tx<=Math.min(W-1,Math.ceil(x+14));tx++){
 if(!vias.has(world.get(tx,ty))||world.lotMap[ty*W+tx]!==-1||used.has(tx+','+ty))continue;
 if(marcos.some(l=>tx>=l.x&&tx<l.x+l.w&&ty>=l.y&&ty<l.y+l.h))continue;
 const px=(tx+.5)*TS,py=(ty+.5)*TS;if(out.some(p=>Math.hypot(p.x-px,p.y-py)<24))continue;
 const d=Math.hypot(tx+.5-x,ty+.5-y)+(world.get(tx,ty)===T.ROAD?2:0);
 if(!best||d<best.d)best={id:'bus-'+id,nome:'Ponto '+nome,bairro,x:px,y:py,tx,ty,d,emoji:'🚌',label:'Pegar ônibus',tipo:'onibus',limite:ALCANCE_ONIBUS};
 }
 if(best){used.add(best.tx+','+best.ty);out.push(best);}
 };
 for(const b of bairros.filter(b=>b.id!=='outros')){const e=world.equipamentos.find(e=>e.bairro===b.id&&e.tipo==='onibus');add(b.id,b.nome,e?e.x+.5:b.lx,e?e.y+.5:b.ly,b.nome);}
 for(const [id,nome,x,y,bairro] of [
 ['entrada','Entrada da cidade',34,12,'Entrada'],['horta','Horta Comunitária',50,48,'Santa Mônica'],['pier','Píer de Perocão',world.coast[79]-1,79,'Perocão'],['camara','Câmara Municipal',46,104,'Praia do Morro'],['marlim','Marlim',world.coast[120]-1,120,'Praia do Morro'],['saude','Posto de Saúde',44,144,'Praia do Morro'],['mercado','Mercado do Peixe',world.coast[128]-1,128,'Praia do Morro'],['radium','Radium / Areia Preta',58,158,'Centro'],['guaibura','Guaibura',world.coast[184]-1,184,'Enseada Azul'],['panela','Panela de Barro',52,207,'Meaípe']])add(id,nome,x,y,bairro);
 return out;
}
export function paradaMaisProxima(paradas,p){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;let best=null;for(const q of paradas){const d=Math.hypot(q.x-p.x,q.y-p.y);if(!best||d<best.dist)best={...q,dist:d};}return best;}
export function podeEmbarcar(origem,p){return !!origem&&!!p&&p.modo==='pe'&&Math.hypot(origem.x-p.x,origem.y-p.y)<=ALCANCE_ONIBUS;}
export function viagemValida(paradas,origem,destino,p){const a=paradas.find(q=>q.id===origem),b=paradas.find(q=>q.id===destino);return a&&b&&a.id!==b.id&&podeEmbarcar(a,p)?b:null;}
