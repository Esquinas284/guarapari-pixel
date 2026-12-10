import { overlay, hd, hdReset } from './minigames.js';
import { desenharBonecoHD } from './boneco.js';
import { request, scheduleSave } from './online.js';
import { gameNow } from './estabilidade55.js';
import { MAP_W, MAP_H } from './config.js';
import { RECIPES, INGREDIENTS, levelMozer, coverage, scoreMozer } from './mozer-rules.js';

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
let kitchenCache=null;
function cozinha(c){
 if(!kitchenCache){kitchenCache=document.createElement('canvas');kitchenCache.width=300;kitchenCache.height=190;drawKitchen(kitchenCache.getContext('2d'));}
 c.drawImage(kitchenCache,0,0,300,190);
}
function drawKitchen(c){
  const wall=c.createLinearGradient(0,27,0,190);wall.addColorStop(0,'#3C2B29');wall.addColorStop(.65,'#59372B');wall.addColorStop(1,'#221B20');c.fillStyle=wall;c.fillRect(0,27,300,163);
  c.fillStyle='#170F13';c.fillRect(0,27,300,34);c.fillStyle='#A7683C';c.fillRect(0,58,300,3);
  for(let x=12;x<290;x+=48){c.fillStyle='#7F4A35';c.fillRect(x,34,34,15);c.fillStyle='#C78A54';c.fillRect(x+4,32,25,3);}
  const wood=c.createLinearGradient(0,139,0,190);wood.addColorStop(0,'#B27B4F');wood.addColorStop(.25,'#7C4933');wood.addColorStop(1,'#3F2928');c.fillStyle=wood;c.fillRect(0,139,300,51);
  for(let x=0;x<300;x+=43){c.fillStyle='rgba(255,216,146,.08)';c.fillRect(x,151,2,37);}
  c.fillStyle='rgba(255,238,201,.09)';for(let i=0;i<16;i++){const x=(i*89)%300,y=146+(i*37)%43;c.beginPath();c.arc(x,y,.6+(i%3)*.4,0,7);c.fill();}
}
function pizza(c,state){
  const dough=state.etapa===1?24+40*state.massa.size/12:64,heat=state.etapa===4?Math.max(0,(gameNow()-state.fornoInicio)/6000):state.etapa>=5?state.forno:0;
  c.save();c.fillStyle='rgba(32,19,17,.45)';c.beginPath();c.ellipse(150,108,dough+5,dough*.90+3,0,0,7);c.fill();c.restore();
  const crust=c.createRadialGradient(140,85,8,150,103,Math.max(24,dough));crust.addColorStop(0,heat>.88?'#D58C49':'#FFE0A0');crust.addColorStop(.78,heat>.88?'#874321':heat>.35?'#DA9140':'#E3A95A');crust.addColorStop(1,heat>.95?'#44241A':'#92502B');c.fillStyle=crust;c.beginPath();c.arc(150,103,state.etapa===1?24+40*state.massa.size/12:64,0,7);c.fill();
  c.fillStyle=state.etapa>=5?(state.forno>.85?'#783622':state.forno<.35?'#D46843':'#A74729'):state.etapa>=3?'#B33D2B':'#F8DCAB';c.beginPath();c.arc(150,103,state.etapa===1?18+37*state.massa.size/12:55,0,7);c.fill();
  if(state.etapa>=1){for(let i=0;i<22;i++){const a=i*2.399963,r=dough*(.88+.08*((i%4)/4));c.fillStyle=heat>.5?'rgba(86,39,17,.45)':'rgba(151,86,42,.18)';c.fillRect(150+r*Math.cos(a),103+r*Math.sin(a),1.5+i%2,1+i%2);}}
  if(state.etapa===2)for(const n of state.molho){const a=(n+.5)*Math.PI/6;c.fillStyle='#D44A32';c.beginPath();c.ellipse(150+28*Math.cos(a),103+28*Math.sin(a),20,12,a,0,7);c.fill();}
  if(state.etapa>=3)for(const q of state.postos){const {x,y,item}=q;c.fillStyle=cores[item];c.beginPath();if(item==='queijo'||item==='parmesao'||item==='gorgonzola'){c.save();c.translate(x,y);c.rotate((x+y)%3);if(heat>.35){c.fillStyle=item==='gorgonzola'?'#C8CE9B':'#F4DB8D';c.ellipse(0,0,6,3,.4,0,Math.PI*2);c.fill();c.fillStyle=heat>.65?'#C8893F':'#FFE9AA';c.fillRect(-2,-1,3,1);}else{for(let i=0;i<5;i++){c.fillStyle=i%2?'#F7E6AA':'#FDF1C8';c.fillRect(-5+i*2,-3+(i%3)*2,3,1.8);}}c.restore();}else if(item==='manjericao'){c.fillStyle='#398B42';c.ellipse(x,y,5,2.8,.65,0,Math.PI*2);c.fill();c.strokeStyle='#A1C467';c.lineWidth=.65;c.beginPath();c.moveTo(x-3,y-2);c.lineTo(x+3,y+2);c.stroke();}else if(item==='cebola'){c.strokeStyle='#D8BCE0';c.lineWidth=1.6;c.arc(x,y,4,.3,5.7);c.stroke();}else if(item==='cogumelo'){c.fillStyle='#AD886E';c.arc(x,y,5,Math.PI,Math.PI*2);c.fill();c.fillStyle='#EBD6A6';c.fillRect(x-1.5,y,3,4);}else if(item==='azeitona'){c.strokeStyle='#394A39';c.lineWidth=2.5;c.arc(x,y,3,0,Math.PI*2);c.stroke();}else if(item==='bacon'){c.fillStyle='#B66C45';c.fillRect(x-5,y-2,10,4);c.fillStyle='#E6A883';c.fillRect(x-3,y-1,5,1);}else if(item==='calabresa'||item==='tomate'){c.arc(x,y,item==='tomate'?6:5,0,Math.PI*2);c.fill();c.fillStyle=item==='tomate'?'#F5C074':'#E99D86';for(let i=0;i<3;i++)c.fillRect(x-2+i*2,y-1+(i%2)*2,1.5,1.5);}else if(item==='ovo'){c.ellipse(x,y,7,4,.4,0,7);c.fillStyle='#FFF5DB';c.fill();c.beginPath();c.arc(x,y,2.5,0,7);c.fillStyle='#E5A634';c.fill();}else if(item==='catupiry'){c.strokeStyle=cores[item];c.lineWidth=3;c.moveTo(x-5,y+3);c.quadraticCurveTo(x,y-5,x+5,y+2);c.stroke();}else{c.moveTo(x-5,y-1);c.lineTo(x+1,y-4);c.lineTo(x+5,y);c.lineTo(x+2,y+4);c.lineTo(x-4,y+3);c.closePath();c.fill();c.fillStyle='rgba(105,54,29,.3)';c.fillRect(x-1,y,3,1);}}
}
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
    const charada = pedido.nome === 'Tomatíssima' && Math.random() < .6;
    const state = { stages:[],embalado:false,etapa: 0, massa: new Set(), molho: new Set(), escolhidos: [], ativo: null, postos: [], forno: 0, cortes: new Set(), delivery: false, deliveryHits:0, inicio: 0, fornoInicio: 0, entregue: false, fim: false, corrida: null };
    const etapas = ['PEDIDO', 'MASSA', 'MOLHO', 'COBERTURA', 'FORNO A LENHA', 'CORTE', 'EMBALAGEM', 'ENTREGA'];
    const order = (charada ? 'Quero uma bem vermelha!' : `Quero ${pedido.nome}!`) + (pedido.gigante ? ' GIGANTE, 24 fatias.' : '');
    const safeUser = cliente ? '@' + String(cliente.u).replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 30) : 'Cliente da orla';
    const say = s => { if(msg.textContent!==s) msg.textContent=s; };
    const ticket=document.createElement('div');ticket.className='mozerTicket';ticket.textContent=`${turn?'🧾':'🧪 Treino sem ranking ·'} ${safeUser} · ${order} · ${pedido.itens.join(', ')}`;cv.before(ticket);
    const tools=document.createElement('div');tools.className='mozerTools';cv.after(tools);
    const undo=document.createElement('button');undo.type='button';undo.className='mozerUndo';undo.textContent='Desfazer ingrediente';undo.onclick=()=>{if(ui.phase!=='play'||state.etapa!==3)return;state.postos.pop();render();};
    const labels={queijo:'🧀 Queijo',calabresa:'🔴 Calabresa',tomate:'🍅 Tomate',frango:'🍗 Frango',catupiry:'🥛 Catupiry',presunto:'🍖 Presunto',ovo:'🥚 Ovo',cebola:'🧅 Cebola',manjericao:'🌿 Manjericão',bacon:'🥓 Bacon',parmesao:'🧀 Parmesão',gorgonzola:'🧀 Gorgonzola',cogumelo:'🍄 Cogumelo',azeitona:'🫒 Azeitona'};
    for(const item of INGREDIENTS.filter(k=>sabores.some(r=>r.level<=nivel&&r.itens.includes(k))||pedido.itens.includes(k))){const b=document.createElement('button');b.type='button';b.dataset.ingrediente=item;b.textContent=labels[item];b.onclick=()=>{if(ui.phase==='play'){state.ativo=item;render();}};tools.append(b);}tools.append(undo);
    const progress=document.createElement('div');progress.className='mozerProgress';progress.setAttribute('role','status');ticket.before(progress);
    const advance = () => { if(state.etapa>=1&&state.etapa<=7)state.stages.push(Math.max(0,(gameNow()-state.inicio)/1000));if(state.etapa===6)state.embalado=true;state.etapa++; activePointer=null;cutStart=cutPreview=null;som('concha'); render(); };
    const finish = () => {
      if (state.fim) return;
      state.fim = true;
      const dados={rules:3,id:turn?.id,massa:state.massa.size,molho:state.molho.size,forno:state.forno,cortes:state.cortes.size,tempo:Math.max(0,(gameNow()-state.inicio)/1000),delivery:state.delivery,batidas:state.deliveryHits||state.corrida?.hits||0,postos:state.postos.map(p=>({...p})),stages:state.stages.slice(),embalado:state.embalado};
      dados.stages.push(dados.tempo);
      let result=scoreMozer({...dados,pedido,corteAlvo:pedido.gigante?24:8,tempo:dados.stages[5]});
      if(turn)savePending({account:turn.account,dados});
      const resumo=()=>`${'⭐'.repeat(result.estrelas)} · ${result.pontos}/100 · ${result.certo?'Receita correta':'Confira a receita'}`;
      render();btn.hidden=false;ui.result(()=>ui.el.querySelector('.mgx').click());
      const detail=document.createElement('div');detail.className='mozerTicket';const detailText=()=>`Receita ${result.detail.receita}/25 · distribuição ${result.detail.cobertura}/20 · massa ${result.detail.massa}/10 · molho ${result.detail.molho}/10 · forno ${result.detail.forno}/15 · corte ${result.detail.corte}/10 · embalagem ${result.detail.embalagem}/5 · cliente ${result.detail.satisfacao}/5${result.entrega!==null?' · delivery '+result.entrega+'/100':''}`;detail.textContent=detailText();btn.before(detail);
      const retry=document.createElement('button');retry.className='mgGate';retry.textContent='Tentar salvar novamente';retry.hidden=true;btn.before(retry);
      const replay=document.createElement('button');replay.className='mgGate';replay.textContent='Jogar de novo';btn.before(replay);
      replay.onclick=()=>{ui.el.querySelector('.mgx').click();if(replayTurn)replayTurn();else turnoMozer({moradores,world,look,som,recompensa,entregaCidade,replayTurn,livreMoto,notify,treino});};
      let sending=false,confirmed=false;
      const submit=async()=>{
        if(sending||confirmed||!turn)return;sending=true;retry.hidden=true;replay.disabled=true;btn.disabled=true;say(resumo()+' · confirmando turno…');
        try{result=await request('/api/mozer/turno',{method:'POST',body:JSON.stringify(dados)});if(accountLocal()!==turn.account)throw Error('Conta alterada; recibo preservado.');const p=salvarTurno(result);if(p.novo)recompensa(result);savePending(null);confirmed=true;detail.textContent=detailText();if(ui.el.isConnected)say(resumo()+' · nível '+p.nivel+' · '+(result.foraRanking?'fora do ranking':'ranking confirmado')+(dados.delivery&&!result.deliveryVerified?' · delivery não verificado':''));}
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
    btn.onclick = () => { if (state.fim) { ui.el.querySelector('.mgx').click(); return; } if (state.etapa === 0) { state.inicio = gameNow(); advance(); } else if (state.etapa === 3 && state.postos.length) advance(); else if (state.etapa === 4) { state.forno = (gameNow() - state.fornoInicio) / 6000; advance(); } else if(state.etapa===6)advance(); else if (state.etapa === 7 && !state.corrida) finish(); };
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX-r.left)*300/r.width, y: (e.clientY-r.top)*190/r.height }; };
    const touch = e => {
      if (ui.phase !== 'play' || state.fim || state.etapa === 0) return;
      e.preventDefault(); const p = pos(e), a = Math.atan2(p.y - 103, p.x - 150), sector = (Math.floor((a + Math.PI) / (Math.PI * 2) * 12) + 12) % 12;
      if (state.etapa === 1 || state.etapa === 2) {
        if (Math.hypot(p.x - 150, p.y - 103) < 70) (state.etapa === 1 ? state.massa : state.molho).add(sector);
        if ((state.etapa === 1 ? state.massa : state.molho).size >= 12) advance();
      } else if (state.etapa === 3) {
        if (Math.hypot(p.x - 150, p.y - 103) < 52 && state.ativo && state.postos.length<180 && !state.postos.some(q=>q.item===state.ativo&&Math.hypot(q.x-p.x,q.y-p.y)<8)) state.postos.push({ x:p.x,y:p.y, item:state.ativo });
      } else if (state.etapa === 5) { if(cutStart)cutPreview=p; }
      else if (state.etapa === 7) {
        if (!state.corrida) { if(p.y>88&&p.y<145){if(p.x<150)finish();else {const home=cliente?.home,path=rotaMozer(world,home,livreMoto);if(!path.length){say('Destino sem rota. Escolha balcão.');return;}if(entregaCidade){startCityDelivery(path);return;}state.corrida={lane:1,progress:0,last:gameNow(),hits:0,collided:new Set(),distance:clamp(path.length,15,110),home,path};som('motor');} } }
        else state.corrida.lane=p.x<150?0:1;
      }
      render();
    };
    let activePointer=null,cutStart=null,cutPreview=null;
    async function startCityDelivery(path){
      if(state.cityDelivery)return;state.cityDelivery=true;btn.disabled=true;
      if(turn){say('Registrando rota no servidor…');try{await request('/api/mozer/delivery/start',{method:'POST',body:JSON.stringify({id:turn.id,path})});}catch{notify('Entrega será jogável, mas o ranking de delivery pode não ser confirmado.');}}
      if(!ui.el.isConnected){resolve(false);return;}ui.close();let delivery;
      try{delivery=await entregaCidade({path,cliente,pedido});}catch{delivery={ok:false};}
      if(!delivery?.ok){notify('Entrega cancelada. O pedido não foi cobrado; volte à Mozer para tentar novamente.');resolve(false);return;}
      state.delivery=true;state.deliveryHits=Math.max(0,Math.round(delivery.hits||0));
      ui=overlay('🍕 Entrega concluída','Concluir');ui.el.classList.add('mozerGame');c=hd(ui);cv=ui.cv;msg=ui.el.querySelector('.mgmsg');btn=ui.el.querySelector('.mgbtn');cv.before(progress,ticket);cv.after(tools);
      ui.el.querySelector('.mgx').onclick=()=>{ui.close();resolve(true);};finish();
    }
    cv.style.touchAction='none';
    cv.addEventListener('pointerdown', e => { if(activePointer!==null||e.button!==0)return;activePointer=e.pointerId;try{cv.setPointerCapture(e.pointerId);}catch{}if(state.etapa===5&&ui.phase==='play'){const p=pos(e);if(Math.hypot(p.x-150,p.y-103)>=40&&Math.hypot(p.x-150,p.y-103)<=82){cutStart=p;cutPreview=p;render();}return;}touch(e); });
    cv.addEventListener('pointermove', e => { if (e.pointerId===activePointer) touch(e); });
    const release=()=>{activePointer=null;cutStart=cutPreview=null;};
    cv.addEventListener('pointerup',e=>{if(e.pointerId!==activePointer)return;if(state.etapa===5&&cutStart&&ui.phase==='play'){const end=pos(e),dx=end.x-cutStart.x,dy=end.y-cutStart.y,len=Math.hypot(dx,dy),cross=Math.abs(dx*(cutStart.y-103)-dy*(cutStart.x-150))/Math.max(1,len);if(len>=85&&cross<=18&&Math.hypot(end.x-150,end.y-103)>=40){const n=pedido.gigante?24:8,a=Math.atan2(cutStart.y-103,cutStart.x-150);const i=(Math.round((a+Math.PI)/Math.PI* n/2)+n)%n;state.cortes.add(i);state.cortes.add((i+n/2)%n);if(state.cortes.size>=n)advance();}}release();render();});
    for(const ev of ['pointercancel','lostpointercapture'])cv.addEventListener(ev,release);ui.el.addEventListener('gp:release',release);
    function render() {
      if (!ui.el.isConnected) return;
      tools.hidden=state.fim||state.etapa!==3;
      for(const b of tools.querySelectorAll('[data-ingrediente]'))b.setAttribute('aria-pressed',String(b.dataset.ingrediente===state.ativo));
      undo.disabled=!state.postos.length;
      const ptext=state.fim?'Turno concluído':`Etapa ${state.etapa+1}/8 · ${etapas[state.etapa]}`;if(progress.textContent!==ptext)progress.textContent=ptext;
      hdReset(c); c.fillStyle = '#0B1730'; c.fillRect(0,0,300,190);
      c.fillStyle = '#241D20'; c.fillRect(0,0,300,27); c.fillStyle = '#FFD166'; c.font = 'bold 12px Montserrat,sans-serif'; c.textAlign='center'; c.fillText('MOZER · ' + (state.fim ? 'FIM DO TURNO' : etapas[state.etapa]),150,18);
      cozinha(c);
      if (state.etapa === 0 || state.fim) {
        c.fillStyle='rgba(10,20,31,.9)';c.fillRect(15,38,270,134);
        if(marca.complete&&marca.naturalWidth)c.drawImage(marca,19,42,58,53);c.save();c.translate(65,151);c.scale(3.8,3.8);desenharBonecoHD(c,0,0,uniformeMozer(look),0);c.restore();
        c.fillStyle='#fff'; c.font='bold 12px Montserrat,sans-serif'; c.fillText(state.fim?'SEU RESULTADO':safeUser,205,77,150);
        c.fillStyle='#FFD166'; c.font='11px Montserrat,sans-serif'; c.fillText(state.fim?'Uniforme Mozer':'Confira a comanda',205,103,150);
        c.fillStyle='#fff'; c.fillText(state.fim?'Compartilhe seu turno!':`NÍVEL ${nivel} · toque em COMEÇAR`,205,129);
      } else if (state.etapa === 4) {
        if (!state.fornoInicio) state.fornoInicio = gameNow();
        c.fillStyle='#3A2421';c.fillRect(35,39,230,120);const glow=c.createRadialGradient(150,123,5,150,123,72);glow.addColorStop(0,'#FFE9A0');glow.addColorStop(.55,'#ED6B2A');glow.addColorStop(1,'#54261E');c.fillStyle=glow;c.beginPath();c.arc(150,124,59,Math.PI,0);c.fill();
        c.fillStyle='#231B1C';c.beginPath();c.arc(150,125,43,Math.PI,0);c.fill();c.save();c.translate(150,134);c.scale(.48,.24);c.translate(-150,-103);pizza(c,state);c.restore();
        for(let i=0;i<(ui.light?3:8);i++){const t=gameNow()*.001,xx=109+i*13,yy=118-((t*17+i*21)%58);c.fillStyle=i%2?'#FFCA6D':'#E65C27';c.beginPath();c.arc(xx,yy,1.5+i%3,0,7);c.fill();}
        c.fillStyle='#FFD166'; c.fillRect(40,164,220,10); c.fillStyle='#49AA70'; c.fillRect(40+220*.51,164,220*.18,10);
        const t = clamp((gameNow()-state.fornoInicio)/6000,0,1); c.fillStyle='#fff'; c.fillRect(40+t*220,160,3,18);
        say('Tire a pizza quando o marcador entrar na faixa verde.'); btn.textContent='TIRAR DO FORNO'; btn.hidden=false;
      } else if(state.etapa===6){
        c.fillStyle='#9B734B';c.fillRect(75,38,150,137);c.fillStyle='#C3A078';c.fillRect(78,31,144,8);if(marca.complete&&marca.naturalWidth)c.drawImage(marca,128,31,44,8);c.fillStyle='#D8B581';c.fillRect(81,44,138,125);pizza(c,state);c.strokeStyle='#F6D395';c.strokeRect(75,38,150,137);say('Sua pizza está pronta. Feche a caixa!');btn.textContent='FECHAR CAIXA';btn.hidden=false;
      } else if (state.etapa === 7) {
        if(!state.corrida){
          c.fillStyle='#15202D';c.fillRect(15,45,270,115);c.fillStyle='#fff';c.font='bold 13px Montserrat,sans-serif';c.fillText('Como vai entregar?',150,75);
          c.fillStyle='#FFD166';c.fillRect(22,93,118,43);c.fillRect(160,93,118,43);c.fillStyle='#0B1730';c.fillText('BALCÃO',81,119);c.fillText('MOTO → CASA',219,119);
          say('Balcão ou moto até a casa do morador?');btn.hidden=true;
        }else{
          const r=state.corrida;c.fillStyle='#385E45';c.fillRect(0,27,300,163);c.fillStyle='#454C56';c.fillRect(68,27,164,163);
          c.strokeStyle='#F9E3A1';c.lineWidth=2;c.setLineDash([10,9]);c.beginPath();c.moveTo(150,28);c.lineTo(150,190);c.stroke();c.setLineDash([]);
          for(const car of traffic(r)){const yy=car.y,lane=car.lane;c.fillStyle='#263847';c.fillRect(lane?174:91,yy,30,20);c.fillStyle='#E63946';c.fillRect(lane?177:94,yy+3,24,14);c.fillStyle='#A9CEDA';c.fillRect(lane?179:96,yy+5,20,5);}
          const mx=r.lane?193:108;c.fillStyle='#12161A';c.fillRect(mx-4,131,8,10);c.fillRect(mx-4,158,8,12);c.fillStyle='#D93238';c.fillRect(mx-7,139,14,20);c.fillStyle='#B8C4C9';c.fillRect(mx-10,139,20,3);c.fillStyle='#F9C75F';c.fillRect(mx-5,134,10,9);c.fillStyle='#18191C';c.fillRect(mx-11,151,22,13);c.strokeStyle='#E4B359';c.strokeRect(mx-10,152,20,11);c.font='bold 5px sans-serif';c.fillStyle='#F4D277';c.fillText('MOZER',mx,159);
          c.fillStyle='#142331';c.fillRect(10,38,280,27);c.fillStyle='#FFD166';c.font='bold 10px Montserrat,sans-serif';c.fillText(`MOZER → ${safeUser} · ${Math.round(r.progress/r.distance*100)}%`,150,55);
          if(world&&r.path.length){const spot=r.path[Math.min(r.path.length-1,Math.floor(r.progress/r.distance*r.path.length))];c.fillStyle='#132535';c.fillRect(240,68,53,53);for(let yy=-3;yy<=3;yy++)for(let xx=-3;xx<=3;xx++){const v=world.get(spot.x+xx,spot.y+yy);c.fillStyle=v===11||v===12?'#83929A':v===13?'#D9C5A6':v<=2?'#439FBA':'#4E7852';c.fillRect(245+(xx+3)*6,73+(yy+3)*6,6,6);}c.fillStyle='#FFD166';c.beginPath();c.arc(266,94,3,0,7);c.fill();}
          c.fillStyle='#0B1730';c.fillRect(15,163,60,23);c.fillRect(225,163,60,23);c.fillStyle='#fff';c.fillText('← ESQ',45,178);c.fillText('DIR →',255,178);
          say('Toque à esquerda ou direita para desviar do trânsito.');btn.hidden=true;
        }
      } else {
        pizza(c,state);
        if(state.etapa===3){const quality=coverage(pedido,state.postos);say(`${state.ativo?labels[state.ativo]:'Escolha um ingrediente'} · cobertura ${Math.round(quality.value*100)}%${quality.extras.length?' · retire ingredientes extras':''}`);btn.textContent='PÔR NO FORNO';btn.hidden=!state.postos.length;}
        else if(state.etapa===5){c.strokeStyle='#5C3527';for(const n of state.cortes){const a=n*Math.PI*2/(pedido.gigante?24:8)-Math.PI;c.beginPath();c.moveTo(150,103);c.lineTo(150+54*Math.cos(a),103+54*Math.sin(a));c.stroke();}if(cutStart&&cutPreview){c.strokeStyle='#FFF2C4';c.lineWidth=2;c.beginPath();c.moveTo(cutStart.x,cutStart.y);c.lineTo(cutPreview.x,cutPreview.y);c.stroke();c.lineWidth=1;}say(`Deslize de uma borda à oposta · ${state.cortes.size}/${pedido.gigante?24:8} fatias`);btn.hidden=true;}
        else {const n=(state.etapa===1?state.massa:state.molho).size;say(`${state.etapa===1?'Abra a massa em círculo':'Espalhe o molho por toda a massa'} · ${n}/12`);btn.hidden=true;}
      }
    }
    ui.el.querySelector('.mgbox > .mgGate').addEventListener('click', () => { if (state.etapa===0) { state.inicio = gameNow(); advance(); } });
    const loop = now => { if (!ui.el.isConnected || state.fim) return; if(ui.phase==='play'&&state.corrida){const r=state.corrida,dt=clamp((now-r.last)/1000,0,.05);r.last=now;r.progress+=dt*5;for(const car of traffic(r)){if(car.lane===r.lane&&car.y+20>=131&&car.y<=170&&!r.collided.has(car.id)){r.collided.add(car.id);r.hits++;som('batida');}}if(r.progress>=r.distance){state.delivery=true;finish();return;}render();}else if(state.etapa===4&&ui.phase==='play')render();ui.frame(loop); };
    render(); ui.frame(loop);
  });
}
