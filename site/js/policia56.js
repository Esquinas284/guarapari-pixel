// Fictional game logic: community service, evidence matching and training.
export const COMMUNITY_ITEMS=[['Mochila','azul','estrela'],['Mochila','verde','lua'],['Carteira','marrom','círculo'],['Carteira','preta','estrela'],['Chaveiro','vermelho','lua'],['Chaveiro','azul','círculo'],['Bolsa','amarela','estrela'],['Bolsa','verde','círculo']];
export function shuffled(a,rng=Math.random){const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.max(0,Math.min(i,Math.floor(rng()*(i+1))));[out[i],out[j]]=[out[j],out[i]];}return out;}
export function communityCases(rng=Math.random){return shuffled(COMMUNITY_ITEMS,rng).slice(0,3).map((target,i)=>({id:i,target,options:shuffled([target,...shuffled(COMMUNITY_ITEMS.filter(x=>x!==target),rng).slice(0,3)],rng)}));}
export function communityGrade(correct,total){return correct===total?3:correct>=2?2:correct===1?1:0;}
export function evidenceMatches(candidate,evidence){return Object.entries(evidence).every(([k,v])=>candidate?.[k]===v);}
export function suspectDescription(p){return 'Camisa '+p.cam[0]+(p.chapeu?', de boné':', sem boné')+(p.oculos?', de óculos':', sem óculos');}
export function inspectionDecision(car,year,now,wanted){if(car.placa===wanted)return 'deter';return car.validade<now||car.lic<year||car.docPlaca!==car.placa||car.docCor!==car.corN||!car.cinto||!car.farol?'multa':'ok';}
export function uniquePlate(used,create){for(let i=0;i<50;i++){const p=create();if(!used.has(p)){used.add(p);return p;}}for(let i=0;i<10000;i++){const p='GPX'+String(i%10)+'A'+String(Math.floor(i/10)%100).padStart(2,'0');if(!used.has(p)){used.add(p);return p;}}throw Error('Sem placas disponíveis');}
export function radioRequestKey(m){const sender=String(m?.de||'');const txt=String(m?.texto||'').trim();const at=Number(m?.at);return sender&&txt&&Number.isFinite(at)?sender+'|'+txt+'|'+Math.floor(at/180000):null;}
export function nextPatrolTarget(list,point,done=[]){return list.filter(x=>!done.includes(x.id)).sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y))[0]||null;}
export const ACADEMY=[
 {title:'Caderno de pistas',q:'No jogo, uma pista não combina com o personagem selecionado. O que fazer?',opts:['Comparar as evidências novamente','Escolher o primeiro personagem','Ignorar o caderno'],correct:0,why:'Todas as pistas do caso devem ser compatíveis.'},
 {title:'Documentos virtuais',q:'A placa exibida no documento é diferente da placa do carro. O que o minigame espera?',opts:['Liberar sem conferir','Registrar a divergência','Encerrar o jogo'],correct:1,why:'No minigame, compare as informações antes de decidir.'},
 {title:'Direção assistida',q:'Como preencher a barra de cerco na perseguição virtual?',opts:['Bater no carro','Sair da viatura','Acompanhar o veículo mantendo proximidade'],correct:2,why:'A barra progride pela proximidade, sem necessidade de colisões.'},
 {title:'Central de ocorrências',q:'Você quer trocar de ocorrência. Qual o melhor caminho no jogo?',opts:['Cancelar a atual e escolher outra','Fechar o aplicativo','Aceitar vários chamados'],correct:0,why:'O jogo permite uma ocorrência ativa por vez.'},
 {title:'Achados e perdidos',q:'Duas bolsas parecem semelhantes. Como devolver a correta?',opts:['Pela cor apenas','Pela combinação de tipo, cor e símbolo','Pelo primeiro botão'],correct:1,why:'Compare os três atributos da ficha.'}
];

const stages = {
 perseguicao: ['ir', 'identificacao'],
 investigacao: ['ir'],
 blitz: ['ir'],
 comunidade: ['ir', 'relatorio']
};

export function operationCheckpoint(value, completed = []) {
 if (!value || !Object.hasOwn(stages, value.tipo) || !stages[value.tipo].includes(value.fase)) return null;
 if (typeof value.id !== 'string' || !new RegExp('^' + value.tipo + '[0-9]{5,12}$').test(value.id) || completed.includes(value.id)) return null;
 if (!Number.isFinite(value.x) || !Number.isFinite(value.y) || value.x < 0 || value.x >= 768 || value.y < 0 || value.y >= 1920) return null;
 const text = (key, max) => typeof value[key] === 'string' ? value[key].slice(0, max) : '';
 const result = { id: value.id, tipo: value.tipo, fase: value.fase, x: value.x, y: value.y, txt: text('txt', 220), lugar: text('lugar', 60), crime: text('crime', 60), bairro: text('bairro', 60) };
 if (value.tipo === 'perseguicao') {
  const car = value.carro;
  if (typeof car?.placa !== 'string' || !/^[A-Z0-9]{7}$/.test(car.placa)) return null;
  result.carro = { placa: car.placa, mod: String(car.mod || '').slice(0, 40), corN: String(car.corN || '').slice(0, 30), cor: /^#[0-9a-f]{6}$/i.test(car.cor) ? car.cor : '#AEB6BF' };
  result.elapsed = Math.min(150, Math.max(0, Number(value.elapsed) || 0));
 }
 if (result.fase === 'relatorio') result.score = Math.min(3, Math.max(0, Math.floor(Number(value.score) || 0)));
 return result;
}
