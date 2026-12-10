import { overlay, hd, hdReset } from './minigames.js';
import { desenharBonecoHD } from './boneco.js';
import { request, scheduleSave } from './online.js';
import { gameNow } from './estabilidade55.js';
import { MAP_W, MAP_H } from './config.js';
import { RECIPES, INGREDIENTS, levelMozer, coverage, scoreMozer } from './mozer-rules.js';
import { drawMozerMoto } from './mozer-room.js';
import { kitchenArt, pizzaArt, ingredientArt, progressArt, toolArt, ovenArt, packageArt, orderArt } from './mozer-art-v4.js';

const sabores=RECIPES;
const cores={queijo:'#F6E7AA',calabresa:'#B83838',tomate:'#E94F40',frango:'#C99A62',catupiry:'#FFFAE8',presunto:'#E9A394',ovo:'#FFE186',cebola:'#D7C3E3',manjericao:'#398B42',bacon:'#B4674B',parmesao:'#F5D489',gorgonzola:'#E5E2B5',cogumelo:'#AD886E',azeitona:'#394A39'};
const marca = new Image(); marca.src = new URL('../img/mozer/logo.svg', import.meta.url).href;
const traffic=r=>Array.from({length:3},(_,i)=>{const p=i*62+r.progress*7;return {id:i+':'+Math.floor(p/220),y:p%220-30,lane:i%2};});
let openingMozer=false;
const pendingKey=()=> 'mozer_pending_v3_'+String(accountLocal()||'guest');
function readPending(){try{return JSON.parse(localStorage.getItem(pendingKey())||'null');}catch{return null;}}
function savePending(v){try{if(v)localStorage.setItem('mozer_pending_v3_'+String(v.account||accountLocal()||'guest'),JSON.stringify(v));else localStorage.removeItem(pendingKey());}catch{}}
function accountLocal(){try{return JSON.parse(localStorage.getItem('gp_id')||'null');}catch{return null;}}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Twelve sauce zones: center, inner ring and outer ring. Unlike rolling, the task fills the surface.
export const SAUCE_ZONES=[{x:150,y:103},...Array.from({length:4},(_,i)=>({x:150+23*Math.cos(i*Math.PI/2),y:103+23*Math.sin(i*Math.PI/2)})),...Array.from({length:7},(_,i)=>({x:150+43*Math.cos((i+.5)*Math.PI*2/7),y:103+43*Math.sin((i+.5)*Math.PI*2/7)}))];
export function pontuarMozer({ pedido, escolhidos, massa, molho, forno, cortes, corteAlvo = 8, tempo, delivery, batidas = 0 }) {
  const certo = pedido.itens.every(i => escolhidos.includes(i)) && escolhidos.every(i => pedido.itens.includes(i));
  const pontos = Math.round((certo ? 35 : 5) + Math.min(12, massa) + Math.min(13, molho) + Math.max(0, 20 - Math.abs(forno - .6) * 35) + Math.min(10, cortes / corteAlvo * 10) + (delivery ? 5 : 0) + Math.max(0, 5 - Math.max(0, tempo - 75) / 12) - Math.min(15, batidas * 3));
  return { pontos: clamp(pontos, 0, 100), estrelas: clamp(Math.ceil(pontos / 20), 1, 5), certo };
}

// O desenho do turno usa o mesmo boneco do jogo, com uniforme temporário.
export function uniformeMozer(look = {}) {
  return { ...look, fantasia: 'mozer', supportSkin: null, skinPresente: 'normal', shirt: '#18191C', estampa: 'lisa', pants: '#202025', hatT: 'bandana', hatColor: '#D63838', acc: 'nenhum' };
}

const progresso=()=>{try{const p=JSON.parse(localStorage.getItem('gp_mozer')||'{}');return {xp:Math.max(0,Number(p.xp)||0),turnos:Math.max(0,Number(p.turnos)||0),receipts:Array.isArray(p.receipts)?p.receipts.filter(x=>typeof x==='string').slice(-250):[]};}catch{return {xp:0,turnos:0,receipts:[]};}};
export const nivelMozer=levelMozer;
function salvarTurno(result){const p=progresso();if(p.receipts.includes(result.id))return {...p,nivel:nivelMozer(p.xp),novo:false};p.xp=result.profile?.xp??p.xp;p.turnos=result.profile?.turnos??p.turnos+1;p.receipts.push(result.id);p.receipts=p.receipts.slice(-250);localStorage.setItem('gp_mozer',JSON.stringify(p));scheduleSave();return {...p,nivel:nivelMozer(p.xp),novo:true};}
export function rotaMozer(world,home,free=null){
  if(!world?.vias||!home)return [];
  const W=MAP_W,H=MAP_H,road=i=>world.vias[i]>0 && world.vias[i]!==4 && (!free||free((i%W)*8+4,Math.floor(i/W)*8+4));
  const nearest=(x,y)=>{let best=-1,dist=Infinity;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const xx=x+dx,yy=y+dy,i=yy*W+xx;if(xx<0||xx>=W||yy<0||yy>=H||!road(i))continue;const d=Math.abs(dx)+Math.abs(dy);if(d<dist){dist=d;best=i;}}return best;};
  const start=nearest(48,114),goal=nearest(home.x,home.y);if(start<0||goal<0)return [];
  const prev=new Int32Array(W*H).fill(-1),queue=new Int32Array(W*H);let head=0,tail=0;queue[tail++]=start;prev[start]=start;
  while(head<tail&&prev[goal]<0){const i=queue[head++],x=i%W,y=Math.floor(i/W);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,j=yy*W+xx;if(xx<0||xx>=W||yy<0||yy>=H||prev[j]>=0||!road(j))continue;prev[j]=i;queue[tail++]=j;}}
  if(prev[goal]<0)return [];
  const path=[];for(let i=goal;i!==start;i=prev[i])path.push({x:i%W,y:Math.floor(i/W)});path.push({x:start%W,y:Math.floor(start/W)});return path.reverse();
}

export async function turnoMozer({ moradores = [], world = null, look = {}, som = () => {}, recompensa = () => {}, entregaCidade = null, replayTurn = null, livreMoto = null, notify = () => {}, treino = false } = {}) {
  if(openingMozer||document.querySelector('#mg'))return false;
  openingMozer=true;let turn=null;
  try{const pending=readPending();if(!treino&&pending?.account&&pending.account===accountLocal()){try{const old=await request('/api/mozer/turno',{method:'POST',body:JSON.stringify(pending.dados)});const p=salvarTurno(old);if(p.novo)recompensa(old);savePending(null);}catch(e){if(e.status===404||e.status===400)savePending(null);else {notify('Pedido anterior aguardando conexão. Tente novamente.');return false;}}}
  if(!treino)turn=await request('/api/mozer/start',{method:'POST',body:'{}'});if(turn?.rules!==3)turn=null;
  }catch{}finally{openingMozer=false;}
  if(document.querySelector('#mg'))return false;
  return new Promise(resolve => {
    let ui = overlay('🍕 Turno na Mozer', 'COMEÇAR', { ready: true, pause: true });
    ui.el.classList.add('mozerGame');
    let c = hd(ui), cv = ui.cv, msg = ui.el.querySelector('.mgmsg'), btn = ui.el.querySelector('.mgbtn');
    const nomes = moradores.filter(m => m?.u && m?.home && m?.s !== 'ilha_rasa');
    const cliente = nomes.length ? nomes[Math.floor(Math.random() * nomes.length)] : null;
    const nivel=turn?.profile?.nivel??nivelMozer(progresso().xp);
    const disponiveis=sabores.filter(r=>r.level<=nivel);
    const pedido = turn?.pedido || { ...disponiveis[Math.floor(Math.random() * disponiveis.length)], gigante: nivel>=6 && Math.random() < .15 };
    const charada = false;
    const state = { stages:[],embalado:false,sauceMarks:[],tool:null,boxProgress:0,combo:0,feedback:null,etapa: 0, massa: new Set(), molho: new Set(), escolhidos: [], ativo: null, postos: [], forno: 0, cortes: new Set(), delivery: false, deliveryHits:0, inicio: 0, fornoInicio: 0, entregue: false, fim: false, corrida: null };
    const etapas = ['PEDIDO', 'MASSA', 'MOLHO', 'COBERTURA', 'FORNO A LENHA', 'CORTE', 'EMBALAGEM', 'ENTREGA'];
    const order = (charada ? 'Quero uma bem vermelha!' : `Quero ${pedido.nome}!`) + (pedido.gigante ? ' GIGANTE, 24 fatias.' : '');
    const safeUser = cliente ? '@' + String(cliente.u).replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 30) : 'Cliente da orla';
    const say = s => { if(msg.textContent!==s) msg.textContent=s; };
    const ticket=document.createElement('div');ticket.className='mozerTicket';ticket.textContent=`${turn?'🧾':'🧪 Treino sem ranking ·'} ${safeUser} · ${order} · ${pedido.itens.join(', ')}`;cv.before(ticket);
    const tools=document.createElement('div');tools.className='mozerTools';cv.after(tools);
    const undo=document.createElement('button');undo.type='button';undo.className='mozerUndo';undo.textContent='Desfazer ingrediente';undo.onclick=()=>{if(ui.phase!=='play'||state.etapa!==3)return;state.postos.pop();render();};
    const labels={queijo:'🧀 Queijo',calabresa:'🔴 Calabresa',tomate:'🍅 Tomate',frango:'🍗 Frango',catupiry:'🥛 Catupiry',presunto:'🍖 Presunto',ovo:'🥚 Ovo',cebola:'🧅 Cebola',manjericao:'🌿 Manjericão',bacon:'🥓 Bacon',parmesao:'🧀 Parmesão',gorgonzola:'🧀 Gorgonzola',cogumelo:'🍄 Cogumelo',azeitona:'🫒 Azeitona'};
    for(const item of INGREDIENTS.filter(k=>sabores.some(r=>r.level<=nivel&&r.itens.includes(k))||pedido.itens.includes(k))){const b=document.createElement('button');b.type='button';b.dataset.ingrediente=item;const icon=document.createElement('canvas');icon.width=48;icon.height=38;const ic=icon.getContext('2d');ic.scale(2,2);ingredientArt(ic,item,12,9,0,1.65,7);icon.setAttribute('aria-hidden','true');const label=document.createElement('span');label.textContent=labels[item].split(' ').slice(1).join(' ');b.append(icon,label);b.onclick=()=>{if(ui.phase==='play'){state.ativo=item;render();}};tools.append(b);}tools.append(undo);
    const progress=document.createElement('div');progress.className='mozerProgress';progress.setAttribute('role','status');ticket.before(progress);
    const stageNav=document.createElement('div');stageNav.className='mozerSteps';stageNav.setAttribute('aria-label','Etapas');for(const [i,label] of ['Pedido','Massa','Molho','Recheio','Forno','Corte','Caixa','Entrega'].entries()){const e=document.createElement('span');e.textContent=String(i+1);e.title=label;stageNav.append(e);}progress.before(stageNav);
    const goal=document.createElement('div');goal.className='mozerGoalLine';goal.setAttribute('aria-live','polite');cv.after(goal);
    const deliveryChoices=document.createElement('div');deliveryChoices.className='mozerDeliveryChoices';deliveryChoices.hidden=true;const counter=document.createElement('button');counter.textContent='🍕 Servir no balcão';counter.type='button';const rider=document.createElement('button');rider.textContent='🛵 Levar ao cliente';rider.type='button';deliveryChoices.append(counter,rider);goal.after(deliveryChoices);
    const feedback=(p,label)=>{state.feedback={x:p.x,y:p.y,label,at:gameNow()};};
    const advance = () => { state.tool=null;state.feedback=null; if(state.etapa>=1&&state.etapa<=7)state.stages.push(Math.max(0,(gameNow()-state.inicio)/1000));if(state.etapa===6)state.embalado=true;state.etapa++; activePointer=null;cutStart=cutPreview=null;lastPoint=null;boxStart=null;som('concha'); render(); };
    const finish = () => {
      if (state.fim) return;
      state.fim = true;
      const dados={rules:3,id:turn?.id,massa:state.massa.size,molho:state.molho.size,forno:state.forno,cortes:state.cortes.size,tempo:Math.max(0,(gameNow()-state.inicio)/1000),delivery:state.delivery,batidas:state.deliveryHits||state.corrida?.hits||0,postos:state.postos.map(p=>({...p})),stages:state.stages.slice(),embalado:state.embalado};
      dados.stages.push(dados.tempo);
      let result=scoreMozer({...dados,pedido,corteAlvo:pedido.gigante?24:8,tempo:dados.stages[5]});
      if(turn)savePending({account:turn.account,dados});
      const resumo=()=>`${'⭐'.repeat(result.estrelas)} · ${result.pontos}/100 · ${result.certo?'Receita correta':'Confira a receita'}`;
      state.score=result;render();btn.hidden=false;ui.result(()=>ui.el.querySelector('.mgx').click());
      const detail=document.createElement('div');detail.className='mozerTicket';const detailText=()=>`Receita ${result.detail.receita}/25 · distribuição ${result.detail.cobertura}/20 · massa ${result.detail.massa}/10 · molho ${result.detail.molho}/10 · forno ${result.detail.forno}/15 · corte ${result.detail.corte}/10 · embalagem ${result.detail.embalagem}/5 · cliente ${result.detail.satisfacao}/5${result.entrega!==null?' · delivery '+result.entrega+'/100':''}`;detail.textContent=detailText();btn.before(detail);
      const retry=document.createElement('button');retry.className='mgGate';retry.textContent='Tentar salvar novamente';retry.hidden=true;btn.before(retry);
      const replay=document.createElement('button');replay.className='mgGate';replay.textContent='Jogar de novo';btn.before(replay);
      replay.onclick=()=>{ui.el.querySelector('.mgx').click();if(replayTurn)replayTurn();else turnoMozer({moradores,world,look,som,recompensa,entregaCidade,replayTurn,livreMoto,notify,treino});};
      let sending=false,confirmed=false;
      const submit=async()=>{
        if(sending||confirmed||!turn)return;sending=true;retry.hidden=true;replay.disabled=true;btn.disabled=true;say(resumo()+' · confirmando turno…');
        try{result=await request('/api/mozer/turno',{method:'POST',body:JSON.stringify(dados)});if(accountLocal()!==turn.account)throw Error('Conta alterada; recibo preservado.');const p=salvarTurno(result);if(p.novo)recompensa(result);savePending(null);confirmed=true;state.score=result;render();detail.textContent=detailText();if(ui.el.isConnected)say(resumo()+' · nível '+p.nivel+' · '+(result.foraRanking?'fora do ranking':'ranking confirmado')+(dados.delivery&&!result.deliveryVerified?' · delivery não verificado':''));}
        catch(e){if(ui.el.isConnected){say(resumo()+' · salvo para tentar novamente: '+e.message);retry.hidden=false;}}
        finally{sending=false;replay.disabled=false;btn.disabled=false;}
      };
      retry.onclick=submit;if(turn)submit();else say(resumo()+' · treino sem recompensa online.');
      const share = document.createElement('button');
      share.className = 'mgGate'; share.textContent = 'Compartilhar resultado';
      share.onclick = async () => {
        const text = `Fiz ${result.pontos} pontos no Turno na Mozer 🍕 Guarapari Pixel`;
        if (navigator.share) { try { await navigator.share({ text, url: new URL('./',location.href).href }); } catch {} }
        else { try { await navigator.clipboard.writeText(`${text} ${new URL('./',location.href).href}`); say('Resultado copiado para compartilhar.'); } catch {} }
      };
      btn.before(share);
      const rank=document.createElement('button');rank.className='mgGate';rank.textContent='🏆 Pizzaiolos da semana';
      const rankList=document.createElement('ol');rankList.className='mozerRanking';rankList.hidden=true;btn.before(rankList);
      rank.onclick=async()=>{rank.disabled=true;try{const r=await request('/api/mozer/ranking');rankList.replaceChildren(...r.top.map(x=>{const li=document.createElement('li');li.textContent=`${x.nome} · ${x.pontos} pts · ${x.turnos} turnos${x.eu?' (você)':''}`;return li;}));rankList.hidden=false;if(!r.top.length)say('Primeiro turno da semana!');}catch{say('Ranking indisponível agora.');}finally{rank.disabled=false;}};
      btn.before(rank);
    };
    ui.el.querySelector('.mgx').onclick = () => { ui.close(); resolve(state.fim); };
    btn.onclick = () => { if (state.fim) { ui.el.querySelector('.mgx').click(); return; } if (state.etapa === 0) { state.inicio = gameNow(); advance(); } else if (state.etapa === 3 && state.postos.length) advance(); else if (state.etapa === 4) { state.forno = (gameNow() - state.fornoInicio) / 6000; advance(); } else if(state.etapa===6){state.boxProgress=1;advance();} else if (state.etapa === 7 && !state.corrida) finish(); };
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX-r.left)*300/r.width, y: (e.clientY-r.top)*190/r.height }; };
    function chooseDelivery(moto){
      if(ui.phase!=='play'||state.etapa!==7||state.fim||state.cityDelivery||state.corrida)return;
      if(!moto){finish();return;}
      const path=rotaMozer(world,cliente?.home,livreMoto);
      if(!path.length){say('Não há rota disponível. Sirva no balcão.');return;}
      if(entregaCidade){startCityDelivery(path);return;}
      state.corrida={lane:1,progress:0,last:gameNow(),hits:0,collided:new Set(),distance:clamp(path.length,15,110),home:cliente?.home,path};som('motor');render();
    }
    counter.onclick=()=>chooseDelivery(false);rider.onclick=()=>chooseDelivery(true);
    function applyPoint(p){
      const r=Math.hypot(p.x-150,p.y-103),a=Math.atan2(p.y-103,p.x-150),sector=(Math.floor((a+Math.PI)/TAU*12)+12)%12;
      if(state.etapa===1||state.etapa===2){
        const rolling=state.etapa===1;if(r>70||(rolling&&r<12))return;
        const set=rolling?state.massa:state.molho;
        if(!rolling&&r<55&&state.sauceMarks.length<240&&!state.sauceMarks.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<5))state.sauceMarks.push({...p});
        const hits=rolling?[sector]:SAUCE_ZONES.flatMap((q,i)=>Math.hypot(q.x-p.x,q.y-p.y)<=14?[i]:[]);
        for(const n of hits)if(!set.has(n)){set.add(n);state.combo++;feedback(p,set.size===12?'PERFEITO!':state.combo%3===0?'COMBO!':'+1');som('concha');}
        if(set.size>=12)advance();
      }else if(state.etapa===3&&r<52&&state.ativo&&state.postos.length<180&&!state.postos.some(q=>q.item===state.ativo&&Math.hypot(q.x-p.x,q.y-p.y)<8)){
        state.postos.push({...p,item:state.ativo});feedback(p,'+');if(state.postos.length%3===0)som('concha');
      }
    }
    const touch=e=>{
      if(ui.phase!=='play'||state.fim||state.etapa===0)return;
      e.preventDefault();const p=pos(e),stage=state.etapa;state.tool=p;
      if(stage>=1&&stage<=3){
        const from=lastPoint||p,steps=Math.max(1,Math.min(30,Math.ceil(Math.hypot(p.x-from.x,p.y-from.y)/5)));
        for(let i=1;i<=steps&&state.etapa===stage;i++)applyPoint({x:from.x+(p.x-from.x)*i/steps,y:from.y+(p.y-from.y)*i/steps});
        if(state.etapa===stage)lastPoint=p;
      }else if(stage===5){if(cutStart)cutPreview=p;}
      else if(stage===6&&boxStart){state.boxProgress=clamp((p.y-boxStart.y)/100,0,1);if(state.boxProgress>=.9){state.boxProgress=1;advance();}}
      else if(stage===7){if(state.corrida)state.corrida.lane=p.x<150?0:1;else if(p.y>88&&p.y<145)chooseDelivery(p.x>=150);}
      render();
    };
    const TAU=Math.PI*2;let activePointer=null,cutStart=null,cutPreview=null,lastPoint=null,boxStart=null;
    async function startCityDelivery(path){
      if(state.cityDelivery)return;state.cityDelivery=true;btn.disabled=true;
      if(turn){say('Registrando rota no servidor…');try{await request('/api/mozer/delivery/start',{method:'POST',body:JSON.stringify({id:turn.id,path})});}catch{notify('Entrega será jogável, mas o ranking de delivery pode não ser confirmado.');}}
      if(!ui.el.isConnected){resolve(false);return;}ui.close();let delivery;
      try{delivery=await entregaCidade({path,cliente,pedido});}catch{delivery={ok:false};}
      if(!delivery?.ok){notify('Entrega cancelada. O pedido não foi cobrado; volte à Mozer para tentar novamente.');resolve(false);return;}
      state.delivery=true;state.deliveryHits=Math.max(0,Math.round(delivery.hits||0));
      ui=overlay('🍕 Entrega concluída','Concluir');ui.el.classList.add('mozerGame');c=hd(ui);cv=ui.cv;msg=ui.el.querySelector('.mgmsg');btn=ui.el.querySelector('.mgbtn');cv.before(stageNav,progress,ticket);cv.after(goal,deliveryChoices,tools);
      ui.el.querySelector('.mgx').onclick=()=>{ui.close();resolve(true);};finish();
    }
    cv.style.touchAction='none';
    cv.addEventListener('pointerdown', e => { if(activePointer!==null||e.button!==0)return;activePointer=e.pointerId;try{cv.setPointerCapture(e.pointerId);}catch{}if(state.etapa===6&&ui.phase==='play'){boxStart=pos(e);state.tool=boxStart;return;}if(state.etapa===5&&ui.phase==='play'){const p=pos(e);if(Math.hypot(p.x-150,p.y-103)>=40&&Math.hypot(p.x-150,p.y-103)<=82){cutStart=p;cutPreview=p;render();}return;}touch(e); });
    cv.addEventListener('pointermove', e => { if (e.pointerId===activePointer) touch(e); });
    const release=()=>{activePointer=null;cutStart=cutPreview=null;lastPoint=null;boxStart=null;state.tool=null;};
    cv.addEventListener('pointerup',e=>{if(e.pointerId!==activePointer)return;if(state.etapa===5&&cutStart&&ui.phase==='play'){const end=pos(e),dx=end.x-cutStart.x,dy=end.y-cutStart.y,len=Math.hypot(dx,dy),cross=Math.abs(dx*(cutStart.y-103)-dy*(cutStart.x-150))/Math.max(1,len);if(len>=85&&cross<=18&&Math.hypot(end.x-150,end.y-103)>=40){const n=pedido.gigante?24:8,a=Math.atan2(cutStart.y-103,cutStart.x-150);const i=(Math.round((a+Math.PI)/Math.PI* n/2)+n)%n;state.cortes.add(i);state.cortes.add((i+n/2)%n);feedback(end,'✓');som('concha');if(state.cortes.size>=n)advance();}}release();render();});
    for(const ev of ['pointercancel','lostpointercapture'])cv.addEventListener(ev,release);ui.el.addEventListener('gp:release',release);
    function render() {
      if (!ui.el.isConnected) return;
      tools.hidden=state.fim||state.etapa!==3;
      for(const b of tools.querySelectorAll('[data-ingrediente]'))b.setAttribute('aria-pressed',String(b.dataset.ingrediente===state.ativo));
      undo.disabled=!state.postos.length;
      const ptext=state.fim?'Turno concluído':`Etapa ${state.etapa+1}/8 · ${etapas[state.etapa]}`;if(progress.textContent!==ptext)progress.textContent=ptext;
      for(const [i,e] of [...stageNav.children].entries()){e.dataset.state=state.fim||i<state.etapa?'done':i===state.etapa?'current':'next';}
      deliveryChoices.hidden=state.fim||state.etapa!==7||Boolean(state.corrida)||Boolean(state.cityDelivery);
      const hint=['Confira o sabor e os ingredientes antes de aceitar.','Passe o rolo pelas marcas douradas.','Comece no centro e cubra toda a superfície.','Escolha ingredientes e distribua sobre toda a pizza.','Retire a pizza na faixa verde.','Faça cortes retos de uma borda à outra.','Deslize a tampa para fechar a caixa.','Escolha balcão ou entrega de moto.'][state.etapa]||'';
      if(goal.textContent!==(state.fim?'Pedido concluído!':hint))goal.textContent=state.fim?'Pedido concluído!':hint;
      hdReset(c);kitchenArt(c);
      if(state.etapa===0||state.fim){orderArt(c,state,uniformeMozer(look),desenharBonecoHD,marca,safeUser,pedido,state.fim);if(state.fim&&state.score){c.fillStyle='#34774c';c.beginPath();if(c.roundRect)c.roundRect(164,147,70,16,7);else c.rect(164,147,70,16);c.fill();c.fillStyle='#fff4d6';c.font='bold 10px system-ui';c.textAlign='center';c.fillText(state.score.pontos+'/100',199,158);}}
      else if(state.etapa===4){if(!state.fornoInicio)state.fornoInicio=gameNow();ovenArt(c,state,gameNow(),ui.light);say('Retire na faixa verde: observe a crosta e o queijo.');btn.textContent='TIRAR DO FORNO';btn.hidden=false;}
      else if(state.etapa===6){packageArt(c,state,gameNow(),ui.light,marca,state.boxProgress);say('Deslize a tampa para fechar ou use o botão.');btn.textContent='FECHAR CAIXA';btn.hidden=false;}
      else if(state.etapa===7){
        if(!state.corrida){packageArt(c,state,gameNow(),ui.light,marca,1);say('Pizza pronta! Escolha como servir.');btn.hidden=true;}
        else{
          const r=state.corrida;c.fillStyle='#7d9b68';c.fillRect(0,23,300,167);c.fillStyle='#b9ad8f';c.fillRect(54,23,192,167);c.fillStyle='#484b50';c.fillRect(65,23,170,167);
          c.fillStyle='#f7d8a5';for(let y=-30;y<190;y+=27)c.fillRect(148,y+(r.progress*7)%27,4,12);
          for(let i=0;i<7;i++){const y=(i*35+r.progress*7)%235-30;for(const x of [16,267]){c.fillStyle='#876348';c.fillRect(x,y+10,5,13);c.fillStyle='#386a43';c.beginPath();c.ellipse(x+2,y+8,13,10,0,0,TAU);c.fill();}}
          for(const car of traffic(r)){const x=car.lane?180:98,y=car.y;c.fillStyle='#252a31';c.beginPath();if(c.roundRect)c.roundRect(x-4,y+1,30,23,5);else c.rect(x-4,y+1,30,23);c.fill();c.fillStyle='#c95e48';c.beginPath();if(c.roundRect)c.roundRect(x-2,y,26,19,4);else c.rect(x-2,y,26,19);c.fill();c.fillStyle='#b6d6d9';c.fillRect(x+2,y+3,18,5);c.fillStyle='#ffe6a8';c.fillRect(x,y+15,4,2);c.fillRect(x+18,y+15,4,2);}
          const mx=r.lane?193:108;drawMozerMoto(c,mx,150,Math.PI/2,true,look);progressArt(c,'ENTREGA · '+Math.round(r.progress/r.distance*100)+'%',r.progress,r.distance);say('Toque à esquerda ou direita para desviar do trânsito.');btn.hidden=true;
        }
      }else{
        pizzaArt(c,state,gameNow(),ui.light);
        if(state.etapa===1||state.etapa===2){
          const set=state.etapa===1?state.massa:state.molho;progressArt(c,(state.etapa===1?'ABRIR MASSA':'ESPALHAR MOLHO')+' · '+set.size+'/12',set.size,12);
          for(let n=0;n<12;n++){const a=(n+.5)*TAU/12-Math.PI,q=state.etapa===1?{x:150+49*Math.cos(a),y:103+49*Math.sin(a)}:SAUCE_ZONES[n],x=q.x,y=q.y;c.beginPath();c.arc(x,y,3.1,0,TAU);c.fillStyle=set.has(n)?'#6fa777':'#ffda85';c.fill();c.strokeStyle='#785938';c.lineWidth=.7;c.stroke();}
          toolArt(c,state.etapa,state.tool);say(state.etapa===1?'Role a massa sobre as marcas.':'Faça uma espiral do centro às bordas.');btn.hidden=true;
        }else if(state.etapa===3){
          const q=coverage(pedido,state.postos);progressArt(c,'COBERTURA · '+Math.round(q.value*100)+'%',q.value,1);
          if(state.ativo){const placed=state.postos.filter(p=>p.item===state.ativo);const covered=new Set(placed.map(p=>(Math.floor((Math.atan2(p.y-103,p.x-150)+Math.PI)/TAU*8)+8)%8));for(let i=0;i<8;i++){const a=(i+.5)*TAU/8-Math.PI,x=150+48*Math.cos(a),y=103+48*Math.sin(a);c.beginPath();c.arc(x,y,1.8,0,TAU);c.fillStyle=covered.has(i)?'#83b774':'rgba(255,238,177,.8)';c.fill();}}
          if(state.ativo&&state.tool)ingredientArt(c,state.ativo,state.tool.x,state.tool.y,0,1.25,2);
          say((state.ativo?labels[state.ativo]+' · '+state.postos.filter(p=>p.item===state.ativo).length+'/'+(pedido.gigante?10:6):'Escolha um ingrediente')+(q.extras.length?' · retire os extras':' · distribua por toda a pizza'));btn.textContent='PÔR NO FORNO';btn.hidden=!state.postos.length;
        }else if(state.etapa===5){
          const n=pedido.gigante?24:8;progressArt(c,'FATIAS · '+state.cortes.size+'/'+n,state.cortes.size,n);
          for(let i=0;i<n;i++){const a=i*TAU/n-Math.PI;c.beginPath();c.moveTo(150,103);c.lineTo(150+56*Math.cos(a),103+56*Math.sin(a));c.lineWidth=state.cortes.has(i)?1.8:.7;c.strokeStyle=state.cortes.has(i)?'#673720':'rgba(255,247,213,.62)';if(!state.cortes.has(i))c.setLineDash([3,4]);c.stroke();c.setLineDash([]);}
          if(cutStart&&cutPreview){c.strokeStyle='#fff0c2';c.lineWidth=2;c.beginPath();c.moveTo(cutStart.x,cutStart.y);c.lineTo(cutPreview.x,cutPreview.y);c.stroke();toolArt(c,5,cutPreview);}
          say('Siga as linhas pontilhadas de borda a borda.');btn.hidden=true;
        }
        if(state.feedback&&gameNow()-state.feedback.at<450){const f=state.feedback;c.save();c.globalAlpha=1-(gameNow()-f.at)/450;c.font='bold 11px system-ui';c.textAlign='center';c.fillStyle='#fff5c9';c.strokeStyle='#315b3c';c.lineWidth=2;c.strokeText(f.label,f.x,f.y-8);c.fillText(f.label,f.x,f.y-8);c.restore();}
      }
    }
    ui.el.querySelector('.mgbox > .mgGate').addEventListener('click', () => { if (state.etapa===0) { state.inicio = gameNow(); advance(); } });
    const loop = now => { if (!ui.el.isConnected || state.fim) return; if(ui.phase==='play'&&state.corrida){const r=state.corrida,dt=clamp((now-r.last)/1000,0,.05);r.last=now;r.progress+=dt*5;for(const car of traffic(r)){if(car.lane===r.lane&&car.y+20>=131&&car.y<=170&&!r.collided.has(car.id)){r.collided.add(car.id);r.hits++;som('batida');}}if(r.progress>=r.distance){state.delivery=true;finish();return;}render();}else if(ui.phase==='play'&&(state.etapa===4||state.feedback&&now-state.feedback.at<500))render();ui.frame(loop); };
    render(); ui.frame(loop);
  });
}
