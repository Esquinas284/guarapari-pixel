// Roteiros opcionais de exploração, sem pagamento e sem mudar o sistema de turnos.
export const ROTEIROS=Object.freeze({
 medico:['Ronda de apoio','agencia','trabalho','museu'],
 policial:['Ronda comunitária','trabalho','mercado','agencia'],
 salvavidas:['Ronda da orla','trabalho','surf','barco'],
 professor:['Roteiro cultural','trabalho','museu','agencia'],
 cozinheiro:['Roteiro de abastecimento','lavoura','mercado','trabalho'],
 bombeiro:['Visita comunitária','trabalho','agencia','mercado'],
 pedreiro:['Visita de planejamento','trabalho','lavoura','agencia'],
 vendedor:['Circuito do comércio','lavoura','mercado','quadro'],
 dj:['Roteiro de produção','agencia','cozinha','trabalho'],
 pescador:['Circuito pesqueiro','trabalho','mercado','quadro'],
 surfista:['Circuito esportivo','trabalho','carang','corrida'],
 mecanico:['Circuito automotivo','showroom','agencia','mercado'],
 bartender:['Roteiro dos sabores','trabalho','lavoura','cozinha'],
 entregador:['Circuito logístico','quadro','mercado','agencia'],
 aviador:['Visita às instalações','aero-solo','aero-cabine','aero-voo']
});
export function construirRoteiro(id,points,livre){
 const r=ROTEIROS[id];if(!r)return null;const seen=new Set(),stops=[];
 for(const k of r.slice(1)){const p=points.find(x=>x.id===k);if(!p||seen.has(k)||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
 // Prefer a nearby walkable position; never require entering a building.
 let dest=null;for(const d of [0,4,8,12]){for(let i=0;i<(d?8:1);i++){const x=p.x+Math.cos(i*Math.PI/4)*d,y=p.y+Math.sin(i*Math.PI/4)*d;if(livre(x,y)){dest={x,y};break;}}if(dest)break;}
 if(!dest||stops.some(x=>Math.hypot(x.x-dest.x,x.y-dest.y)<14))continue;
 stops.push({id:k,nome:p.nome,emoji:p.emoji,...dest});seen.add(k);}
 return stops.length>=2?{job:id,nome:r[0],stops,index:0}:null;
}
export function validarRoteiro(v){return !!v&&Object.hasOwn(ROTEIROS,v.job)&&Array.isArray(v.stops)&&v.stops.length>=2&&v.stops.length<=3&&v.stops.every(p=>p&&typeof p.id==='string'&&typeof p.nome==='string'&&Number.isFinite(p.x)&&Number.isFinite(p.y))&&Number.isInteger(v.index)&&v.index>=0&&v.index<v.stops.length;}
export function registrarVisita(v,player,fora){if(!validarRoteiro(v)||!fora||!player||player.modo!=='pe'||!Number.isFinite(player.x)||!Number.isFinite(player.y))return null;const p=v.stops[v.index];if(Math.hypot(player.x-p.x,player.y-p.y)>10)return null;return {...v,index:v.index+1};}
export function normalizarBusca(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
export function filtrarPontos(list,q){const n=normalizarBusca(q);return list.filter(p=>!n||normalizarBusca(p.nome+' '+p.label).includes(n));}

const DELIVERY_STOPS = {
 mercado: { name: 'Mercado do Peixe', parcel: 'Envelope verde', choices: ['Envelope verde', 'Caixa azul', 'Sacola laranja'] },
 cozinha: { name: 'Panela de Meaípe', parcel: 'Caixa azul', choices: ['Sacola laranja', 'Caixa azul', 'Envelope verde'] },
 residencia: { name: 'Residência na Praia do Morro', parcel: 'Sacola laranja', choices: ['Caixa azul', 'Envelope verde', 'Sacola laranja'] },
 'aero-solo': { name: 'Terminal Costa do Sol', parcel: 'Envelope verde', choices: ['Caixa azul','Envelope verde','Sacola laranja'] },
 museu: { name: 'Museu da cidade', parcel: 'Caixa azul', choices: ['Caixa azul','Sacola laranja','Envelope verde'] },
 lavoura: { name: 'Casa da Lavoura', parcel: 'Sacola laranja', choices: ['Envelope verde','Sacola laranja','Caixa azul'] }
};

const DELIVERY_ROUTES = [
 ['mercado','cozinha','residencia'],
 ['museu','aero-solo','lavoura'],
 ['aero-solo','mercado','museu']
];
export function deliveryRun(points, allowed, rotation=0) {
 const first=(Number.isSafeInteger(rotation)&&rotation>=0?rotation:0)%DELIVERY_ROUTES.length;
 for(let i=0;i<DELIVERY_ROUTES.length;i++){
  const route=DELIVERY_ROUTES[(first+i)%DELIVERY_ROUTES.length];
  const stops=route.map(id=>{
   const point=points.find(p=>p.id===id);
   const actual=point&&allowed(point);
   return actual ? {id,x:actual.x,y:actual.y} : null;
  });
  if(stops.every(Boolean))return {stops,index:0,errors:0};
 }
 return null;
}

export function deliveryStop(run) {
 if (!run || !Array.isArray(run.stops) || run.stops.length !== 3 || !Number.isInteger(run.index)) return null;
 const point = run.stops[run.index];
 if (!point || !Object.hasOwn(DELIVERY_STOPS, point.id) || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
 return { ...point, ...DELIVERY_STOPS[point.id] };
}

export function deliveryAnswer(run, player, choice, outdoors) {
 const stop = deliveryStop(run);
 if (!stop || !outdoors || player?.modo !== 'pe' || Math.hypot(player.x - stop.x, player.y - stop.y) > 13 || !stop.choices.includes(choice)) return null;
 const correct = choice === stop.parcel;
 return {
  ...run,
  index: run.index + Number(correct),
  errors: Math.max(0, Number(run.errors) || 0) + Number(!correct)
 };
}
