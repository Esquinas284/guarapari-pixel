// Fictional in-game service orders. No real professional or medical instructions.
export const PLANTOES=Object.freeze({
 medico:{title:'Central do posto',icon:'🩺',verb:'Organizar ficha',items:['📋 Cadastro','🗓️ Agenda','🪪 Identificação','🗂️ Arquivo','🛎️ Recepção'],requests:['Paciente fictício A','Paciente fictício B','Retorno agendado']},
 policial:{title:'Central comunitária',icon:'👮',verb:'Organizar registro',items:['📋 Registro','🗺️ Mapa','📻 Rádio','🗂️ Arquivo','🪪 Ficha'],requests:['Objeto encontrado','Orientação ao turista','Aviso de rua']},
 salvavidas:{title:'Posto da orla',icon:'🛟',verb:'Conferir inventário',items:['🛟 Boia','📋 Lista','🏳️ Bandeira','📻 Rádio','🧴 Protetor'],requests:['Inventário do posto','Troca de turno','Material de sinalização']},
 professor:{title:'Sala de aula',icon:'📚',verb:'Montar kit da turma',items:['📘 Livro','✏️ Lápis','📐 Régua','📒 Caderno','🎨 Tinta'],requests:['Turma A','Turma B','Oficina criativa']},
 cozinheiro:{title:'Cozinha de comandas',icon:'🍲',verb:'Montar pedido',items:['🍚 Arroz','🥗 Salada','🥔 Batata','🥦 Legumes','🍞 Pão'],requests:['Mesa 01','Mesa 04','Pedido para viagem']},
 bombeiro:{title:'Inventário do quartel',icon:'🚒',verb:'Separar material',items:['🪖 Capacete','📻 Rádio','🔦 Lanterna','📋 Lista','🧤 Luvas'],requests:['Conferência de armário','Reposição de inventário','Troca de turno']},
 pedreiro:{title:'Almoxarifado da obra',icon:'🧱',verb:'Separar material',items:['🧱 Tijolo','🪵 Madeira','📏 Trena','🪣 Balde','🧰 Caixa'],requests:['Obra A','Obra B','Reposição']},
 vendedor:{title:'Mercado da cidade',icon:'🛍️',verb:'Montar sacola',items:['🍎 Maçã','🍌 Banana','🥥 Coco','🍞 Pão','🧃 Suco'],requests:['Cliente 01','Cliente 02','Retirada no balcão']},
 dj:{title:'Estúdio de produção',icon:'🎧',verb:'Montar sequência',items:['🎵 Abertura','🎹 Melodia','🥁 Batida','🎸 Solo','🎶 Final'],requests:['Festival da praça','Festa da orla','Ensaio']},
 pescador:{title:'Mercado do pescado',icon:'🎣',verb:'Separar encomenda fictícia',items:['🐟 Peroá','🐟 Pescada','🐟 Robalo','🐟 Badejo','🐟 Garoupa'],requests:['Banca A','Banca B','Restaurante']},
 mecanico:{title:'Bancada da oficina',icon:'🧰',verb:'Separar peças',items:['🔩 Parafuso','⚙️ Engrenagem','🛞 Roda','🔧 Chave','📋 Ficha'],requests:['Bancada A','Bancada B','Estoque']},
 bartender:{title:'Balcão de sucos',icon:'🍹',verb:'Montar bandeja',items:['🍓 Morango','🍍 Abacaxi','🍋 Limão','🧊 Gelo','🥭 Manga'],requests:['Mesa 01','Mesa 05','Pedido da orla']},
 entregador:{title:'Central de encomendas',icon:'📦',verb:'Separar volumes',items:['📦 Caixa P','📦 Caixa M','✉️ Envelope','🛍️ Sacola','🏷️ Etiqueta'],requests:['Centro','Praia do Morro','Santa Mônica']},
 surfista:{title:'Escolinha de surf',icon:'🏄',verb:'Montar kit fictício',items:['🏄 Prancha','🧴 Protetor','🧢 Boné','🧺 Toalha','📋 Ficha'],requests:['Turma da manhã','Turma da tarde','Inventário']}
});
function shuffle(a,rng){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(rng()*(i+1))));[b[i],b[j]]=[b[j],b[i]];}return b;}
export function prepareOrders(id,level=1,rng=Math.random){
 const p=PLANTOES[id];if(!p)return [];const nv=Math.max(1,Math.min(10,Number(level)||1));
 return shuffle(p.requests,rng).map((name,i)=>({name,steps:shuffle(p.items,rng).slice(0,nv>=5?4:3),choices:shuffle(p.items,rng),id:i}));
}
export function newOrderState(){return {order:0,step:0,errors:0,correct:0};}
export function applyOrder(orders,state,choice){
 if(!orders[state.order]||!orders[state.order].choices.includes(choice))return state;
 const correct=orders[state.order].steps[state.step]===choice;
 if(!correct)return {...state,errors:state.errors+1};
 const last=state.step+1===orders[state.order].steps.length;
 return {...state,order:state.order+(last?1:0),step:last?0:state.step+1,correct:state.correct+1};
}
export function evaluateOrders(orders,state){
 const total=orders.reduce((n,o)=>n+o.steps.length,0);if(!total||state.order!==orders.length)return null;
 const ratio=Math.max(0,1-state.errors/total),pontos=Math.round(ratio*40);
 return {pontos,max:40,estrelas:ratio>=.85?3:ratio>=.6?2:ratio>=.3?1:0,errors:state.errors,orders:orders.length};
}
export function cleanShiftLog(raw){
 return (Array.isArray(raw)?raw:[]).filter(v=>v&&(Object.hasOwn(PLANTOES,v.id)||v.id==='aviador')&&['classico','casos','ordens','entregas','comandas','aviacao','brigada'].includes(v.mode)&&Number.isFinite(v.at)&&Number.isFinite(v.stars)&&Number.isFinite(v.coins)&&Number.isFinite(v.xp)).slice(0,30).map(v=>({id:v.id,mode:v.mode,at:v.at,stars:Math.max(0,Math.min(3,Math.floor(v.stars))),coins:Math.max(0,Math.floor(v.coins)),xp:Math.max(0,Math.floor(v.xp))}));
}
export function addShiftLog(raw,id,mode,res,pay,at=Date.now()){return cleanShiftLog([{id,mode,at,stars:Number(res.estrelas)||0,coins:pay.moedas,xp:pay.xp},...cleanShiftLog(raw)]);}
export function serviceOrders(id,nv,som=()=>{}){
 const p=PLANTOES[id],orders=prepareOrders(id,nv);if(!p||!orders.length||document.querySelector('#mg'))return Promise.resolve(null);
 return new Promise(resolve=>{
  const el=document.createElement('div');el.id='mg';el.className='casosTurno service53';
  el.innerHTML='<div class="mgbox"><div class="mghead"><b></b><button class="mgx" aria-label="Fechar">✕</button></div><div class="caseBody"></div></div>';
  document.dispatchEvent(new Event('gp:reset-controls'));document.body.append(el);el.querySelector('.mghead b').textContent=p.icon+' '+p.title;
  let state=newOrderState(),closed=false,feedback='';const box=el.querySelector('.caseBody');
  const finish=result=>{if(closed)return;closed=true;el.remove();resolve(result);};
  el.querySelector('.mgx').onclick=()=>finish(evaluateOrders(orders,state));
  const node=(tag,txt,cl)=>{const n=document.createElement(tag);n.textContent=txt;if(cl)n.className=cl;return n;};
  function render(){box.replaceChildren();const result=evaluateOrders(orders,state);
   if(result){box.append(node('h3','✅ Ordens concluídas!'),node('p',result.orders+' ordens · '+result.errors+' erros · '+result.pontos+'/40 pontos'));const done=node('button','Finalizar turno','mgbtn');done.onclick=()=>finish(result);box.append(done);return;}
   const o=orders[state.order];box.append(node('small','ORDEM '+(state.order+1)+' / '+orders.length),node('h3',o.name),node('p',p.verb+' na sequência indicada.'));
   const ticket=document.createElement('div');ticket.className='serviceTicket';o.steps.forEach((v,i)=>ticket.append(node('span',(i<state.step?'✓ ':i===state.step?'→ ':'○ ')+v,i<state.step?'done':i===state.step?'next':'')));box.append(ticket);
   const choices=document.createElement('div');choices.className='serviceChoices';for(const item of o.choices){const b=node('button',item,'caseOption');b.onclick=()=>{if(closed)return;const before=state;state=applyOrder(orders,state,item);if(state===before)return;const ok=state.correct>before.correct;feedback=ok?'✓ Registrado':'Confira o próximo item e tente novamente.';som(ok?'concha':'erro');render();};choices.append(b);}box.append(choices);const status=node('p',feedback||'Toque no próximo item da ordem.','serviceFeedback');status.setAttribute('role','status');box.append(status,node('small','Erros: '+state.errors+' · itens corretos: '+state.correct));
  }render();
 });
}
