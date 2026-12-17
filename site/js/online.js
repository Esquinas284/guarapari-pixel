import { fundadorConfirmado,arrobaFundador,lookNaruto,TITULO_FUNDADOR } from './fundador.js';
import { visualPresente } from './kiss.js';
import { restoreCatGift,canGesture } from './apoiadores.js';
import { isPublicPeer,stableSnapshot,sameSession,saveStartupChoice } from './qualidade.js';
import {homeRoom,homePeers,movementPacket} from './salas.js';
import { GESTOS,gestoValido,gestoAtual,desenharGesto } from './social.js';
import {gestureClock} from './animacao54.js';
import { drawMozerMoto } from './mozer-room.js';
import { desenharJet } from './jet-ski.js';
import { desenharCarroHD } from './veiculos.js';
import { desenharBonecoHD } from './boneco.js';
const localApi = new URLSearchParams(location.search).get('api');
export const BACKEND = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^http:\/\/127\.0\.0\.1:\d+$/.test(localApi||'') ? localApi : 'https://207-244-243-1.sslip.io';
const KEY='gp_online', REC='gp_online_recovery';
let identidadeConfirmada=null;
export function fundadorAtivo(){return fundadorConfirmado(identidadeConfirmada);}
let token=localStorage.getItem(KEY),accountId=null,version=0,ready=false,busy=false,conflict=false,last='',saved=0,ws,retry=1000,stopped=false,game,online=0,peers=new Map(),previousTime=0;
const badge=document.createElement('button');badge.id='onlineStatus';badge.textContent='Conectando à cidade…';badge.title='Ver jogadores online e conexão da cidade';
Object.assign(badge.style,{position:'fixed',left:'8px',top:'108px',zIndex:'55',maxWidth:'calc(100vw - 16px)',font:'11px monospace',background:'#142e36ed',color:'#bdebc4',border:'1px solid #417361',borderRadius:'6px',padding:'7px',cursor:'pointer'});document.body.append(badge);
let sentMove='',sentAt=0;
let message='Conectando',authenticated=false,reconnectTimer=null,left=false,features={},mapPlayers=[],mapAt=0,mapBusy=false,chatPollBusy=false;
function status(text){if(text)message=text;badge.textContent=pendingCloud?'☁ Escolher progresso':authenticated?`● ${online} online`:'○ '+(stopped?'Sessão encerrada':'Reconectando');badge.dataset.connected=String(authenticated);badge.title=message+' · Ver cidade online';}
export async function request(path,options={}){const r=await fetch(BACKEND+path,{...options,headers:{'content-type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers},signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(12000):options.signal});let b;try{b=await r.json();}catch{const e=new Error('Resposta inválida do servidor. Tente novamente.');e.status=r.status;throw e;}if(!r.ok){const e=new Error(b.erro||'Servidor indisponível');e.status=r.status;e.data=b;throw e;}return b;}
function snapshot(){return stableSnapshot(localStorage);}
function apply(b,preservePending=false){
  const previousId=accountId;accountId=b.id;version=b.version;saved=b.saved;
  let meta;try{meta=JSON.parse(localStorage.getItem('gp_online_meta'));}catch{}
  const current=JSON.stringify(snapshot());
  if(preservePending&&saved&&meta?.id===b.id&&meta.version===b.version&&typeof meta.last==='string'&&current!==meta.last){last=meta.last;return;}
  if(Object.keys(b.state||{}).length||(previousId&&previousId!==b.id)||(meta?.id&&meta.id!==b.id)){localStorage.setItem('guarapari_backup_before_cloud',current);for(const k of Object.keys(snapshot()))localStorage.removeItem(k);for(const [k,v]of Object.entries(b.state))localStorage.setItem(k,v);}
  localStorage.setItem('gp_id',JSON.stringify(b.id));last=b.saved?JSON.stringify(snapshot()):'';
  localStorage.setItem('gp_online_meta',JSON.stringify({id:accountId,version,last}));
}
let bootRequest = null, pendingCloud = null, stateHydrated = false;
export function markHydrated() { stateHydrated = true; }
export function initialize() {
  if (ready || stopped || pendingCloud) return Promise.resolve();
  return bootRequest ||= connectAccount().finally(() => { bootRequest = null; });
}
async function connectAccount() {
  try {
    let b;
    if (token) {
      try { b = await request('/api/state'); }
      catch (e) {
        if (e.status !== 401) throw e;
        token = null;
        localStorage.removeItem(KEY);
      }
    }
    if (!b) {
      const recovery = localStorage.getItem(REC);
      b = await request('/api/session', { method: 'POST', body: JSON.stringify(recovery ? { recovery } : {}) });
      if (stopped) return;
      token = b.token;
      localStorage.setItem(KEY, token);
      if (b.recovery) localStorage.setItem(REC, b.recovery);
    }
    if (stopped) return;
    let meta;
    try { meta = JSON.parse(localStorage.getItem('gp_online_meta')); } catch {}
    const local = snapshot(), decision = saveStartupChoice(b, meta, local, stateHydrated);
    if (decision === 'choose') {
      pendingCloud = b;
      status('Há progresso na nuvem. Abra Conta e recuperação para escolher.');
      return;
    }
    if (decision === 'apply') apply(b, true);
    else {
      accountId = b.id;
      version = b.version;
      saved = b.saved;
      last = b.saved ? (meta?.id === b.id && meta.version === b.version ? meta.last : JSON.stringify(local)) : '';
      localStorage.setItem('gp_id', JSON.stringify(b.id));
      localStorage.setItem('gp_online_meta', JSON.stringify({ id: accountId, version, last }));
    }
    identidadeConfirmada = { u: b.u, temPin: !!b.temPin };
    if (b.u) localStorage.setItem('gp_arroba', JSON.stringify(identidadeConfirmada));
    else if ('u' in b) localStorage.removeItem('gp_arroba');
    ready = true;
    document.dispatchEvent(new Event('gp:identity-ready'));
    status(saved ? 'Salvo ' + new Date(saved).toLocaleTimeString('pt-BR') : 'Conta conectada');
    connect();
    request('/api/saude').then(h => { online = h.online || 0; features = h.features || features; status(); }).catch(() => {});
  } catch { status('Offline · progresso neste aparelho'); }
}
let saveQueued=false;
export async function save(force=false){
  if(!ready||conflict||stopped)return false;
  if(busy){saveQueued=true;return false;}
  if(game?.on&&game.p&&!game.dentro&&!game.ilha)localStorage.setItem('gp_pos',JSON.stringify(game.p.modo==='jet'?(game.jetRetorno||game.spotsJogo.jet):{x:game.p.x,y:game.p.y}));
  const s=snapshot(),raw=JSON.stringify(s);if(!force&&raw===last)return true;busy=true;const session={token,id:accountId};const current=()=>sameSession(session,{token,id:accountId,stopped});status('Salvando…');
  try{const b=await request('/api/state',{method:'PUT',body:JSON.stringify({version,state:s}),keepalive:raw.length<60000});if(!current())return false;version=b.version;saved=b.saved;last=raw;localStorage.setItem('gp_online_meta',JSON.stringify({id:accountId,version,last}));status('Salvo '+new Date(saved).toLocaleTimeString('pt-BR'));return true;}
  catch(e){
    if(!current())return false;
    if(e.status===409){
      conflict=true;
      if(e.data?.id===accountId&&e.data.state)pendingCloud=e.data;
      status('Outra sessão salvou. Confira as versões na conta.');
    }else status('Sem confirmação · tentando novamente');
    return false;
  }finally{
    busy=false;
    if(saveQueued){saveQueued=false;if(current()&&!conflict)scheduleSave();}
  }
}
let saveTimer;
export function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>save(),1500);}
function connect(){
  if(!ready||stopped||ws?.readyState===0||ws?.readyState===1)return;
  clearTimeout(reconnectTimer);authenticated=false;left=false;sentMove='';sentAt=0;
  const sock=new WebSocket(BACKEND.replace(/^http/,'ws')+'/api/live');ws=sock;
  sock.onopen=()=>{if(ws!==sock)return;sock.send(JSON.stringify({type:'auth',token}));};
  sock.onmessage=e=>{if(ws!==sock)return;try{
    const m=JSON.parse(e.data);
    if(m.type==='ready'){authenticated=true;retry=1000;accountId=m.id||accountId;features=m.features||features;status('Conectado');chatCb?.();return;}
    if (m.type === 'police_assist' || m.type === 'police_assist_done') {
      game?.policia?.ouvirRadio(m);
      return;
    }
    if(m.type.startsWith('praca')){praca?.ouvir(m);return;}
    if(m.type==='chat'||m.type==='chat_aviso'||m.type==='chat_apagar'){recebeChat(m);return;}
    if(m.type==='world'){if(!authenticated){authenticated=true;retry=1000;chatCb?.();}online=m.online||0;for(const id of m.removed||[])peers.delete(id);for(const p of m.players||[]){const old=peers.get(p.id);const sameRoom=old?.room===p.room;const especial=p.nome==='@o.yagoporto'&&p.fundador===true;const look=restoreCatGift(p.nome?.startsWith('@')?p.nome:null,visualPresente(p.nome?.startsWith('@')?p.nome:null,p.look));peers.set(p.id,{...old,...p,look,especial,...gestureClock({...p,gesto:gestoValido(p.gesto)&&canGesture(p.nome,p.gesto)?p.gesto:null},old),dx:sameRoom?(old?.dx??p.x):p.x,dy:sameRoom?(old?.dy??p.y):p.y});}status();}
  }catch{}};
  sock.onclose=e=>{if(ws!==sock)return;authenticated=false;peers.clear();mapPlayers=[];mapAt=0;online=0;ws=null;
    if(e.code===4001){stopped=true;conflict=true;status('Conta aberta em outro aparelho');}
    else{status('Reconectando…');if(!stopped){reconnectTimer=setTimeout(connect,retry+Math.random()*500);retry=Math.min(15000,retry*1.8);}}
    chatCb?.();
  };sock.onerror=()=>{if(ws===sock)sock.close();};
}
export function sendPolice(type, ref) {
  if (!features.policeAssist || !authenticated || ws?.readyState !== 1) return false;
  ws.send(JSON.stringify({type, ref}));
  return true;
}
export function attach(g){game=g;}
export function presence(){return {online,players:[...peers.values()].filter(isPublicPeer).map(p=>({id:p.id,x:p.x,y:p.y,look:p.look,moving:p.moving})),self:game?.p?{x:game.p.x,y:game.p.y,look:game.p.look}:null};}
export function nearbyPlayers(pos,r=15){return [...peers.values()].filter(p=>isPublicPeer(p)&&Math.hypot(p.x-pos.x,p.y-pos.y)<r).sort((a,b)=>Math.hypot(a.x-pos.x,a.y-pos.y)-Math.hypot(b.x-pos.x,b.y-pos.y));}
export function homeSupported(){return !!features.homeRooms;}
export function homeSocialSupported(){return !!features.homeSocial;}
export function homeOccupants(D,t){if(!homeSupported()||!D||D.qg||D.posto||D.aero||D.brigada||!authenticated)return [];const list=homePeers(peers.values(),D.mozer?'place:mozer':homeRoom(D.dono?.u),accountId);for(const p of list){if(t!=null){const dt=Math.min(.1,Math.max(0,t-(p.homeT??t)));p.homeT=t;const f=1-Math.exp(-dt*18);p.dx+=(p.x-p.dx)*f;p.dy+=(p.y-p.dy)*f;}}return list;}
// ---- praça (sala leve): funciona antes de a cidade existir. Enquanto está aberta, ela manda a posição no lugar do jogo.
let praca=null;
export function entrarPraca(h){praca=h;left=false;sentMove='';}
export function sairPraca(){praca=null;sentMove='';peers.clear();try{if(ws?.readyState===1)ws.send(JSON.stringify({type:'leave'}));left=true;}catch{}}
export function pracaPeers(){return praca?[...peers.values()].filter(p=>p.room==='place:praca'&&p.id!==accountId):[];}
export function pracaSuporta(){return !!features.praca;}
export function meuId_(){return accountId;}
export function enviarPraca(m){if(!praca||!authenticated||ws?.readyState!==1)return false;try{ws.send(JSON.stringify(m));return true;}catch{return false;}}
export async function esperarConta(ms=9000){const ate=Date.now()+ms;while(!authenticated&&!stopped&&Date.now()<ate)await new Promise(r=>setTimeout(r,120));return authenticated;}
function moverPraca(){
 if(document.hidden||!authenticated||ws?.readyState!==1||ws.bufferedAmount>32768)return;
 const raw=JSON.stringify({type:'move',room:'place:praca',roomV:1,modo:'pe',...praca.pacote()}),t=Date.now();if(raw===sentMove&&t-sentAt<1000)return;
 try{ws.send(raw);left=false;sentMove=raw;sentAt=t;}catch{}
}
setInterval(()=>{
 if(praca)return moverPraca();
 if(document.hidden||!game||!authenticated||ws?.readyState!==1)return;
 if(!game.on){if(!left&&!stopped){try{ws.send(JSON.stringify({type:'leave'}));left=true;peers.clear();sentMove='';}catch{}}return;}
 const p=game.p;if(!p||ws.bufferedAmount>32768)return;
 const packet=movementPacket(game,homeSupported(),gestoAtual);if(!packet)return;
 const raw=JSON.stringify({type:'move',...packet,look:p.look,nome:p.nome.replace(/^@/,'')});
 const t=Date.now();if(!left&&raw===sentMove&&t-sentAt<1000)return;
 try{ws.send(raw);left=false;sentMove=raw;sentAt=t;}catch{}
},120);
export function draw(ctx,t,P,view){if(!game?.on||game.dentro||game.ilha)return;const dt=Math.min(.1,Math.max(0,t-previousTime));previousTime=t;for(const p of peers.values()){if(!isPublicPeer(p))continue;const f=1-Math.exp(-dt*18);p.dx+=(p.x-p.dx)*f;p.dy+=(p.y-p.dy)*f;if(Number.isFinite(p.ang)){const prev=p.drawAng??p.ang;p.drawAng=prev+Math.atan2(Math.sin(p.ang-prev),Math.cos(p.ang-prev))*f;}if(p.dx<view.x-20||p.dy<view.y-25||p.dx>view.x+view.w+20||p.dy>view.y+view.h+20)continue;
  // mesmo tamanho do seu boneco (HD, meio pixel do mapa) e uma marquinha verde-água no chão
  P(Math.round(p.dx)-3,Math.round(p.dy)+1,7,1,'rgba(100,233,211,.85)');if(p.modo==='jet')desenharJet(ctx,p.dx,p.dy,p.ang,t,p.moving,p.look);else if(p.modo==='moto')drawMozerMoto(ctx,p.dx,p.dy,p.drawAng??p.ang,p.moving,p.look);else if(p.modo==='carro')desenharCarroHD(ctx,p.dx,p.dy,p.drawAng??p.ang,p.veic?.cor,t,null,p.moving,p.veic?.modelo);else desenharGesto(ctx,(x,y,pose)=>desenharBonecoHD(ctx,x,y,p.look||{},t,{walk:p.moving,ang:p.ang,pose}),p.dx,p.dy+1,p.look,t,gestoAtual(p),p.gestoInicio);}}
// nome dos outros jogadores na tela, no mesmo estilo do seu (texto nítido, fora da escala do mapa)
export function labels(ctx,toScreen){if(!game?.on||game.dentro||game.ilha)return;ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';const compact=typeof window!=='undefined'&&window.innerWidth<760;ctx.font='600 '+(compact?10:12)+'px "Pixelify Sans", sans-serif';
  for(const p of peers.values()){if(!isPublicPeer(p)||p.dx==null)continue;const [sx,sy]=toScreen(p.dx,p.dy-11);const txt=(p.modo==='jet'?'🌊 ':p.modo==='carro'?'🚘 ':p.modo==='moto'?'🛵 ':'● ')+String(p.nome||'Visitante')+(!p.especial&&p.nivel?' · nv '+p.nivel:'');ctx.lineWidth=compact?2.5:3.5;ctx.strokeStyle='rgba(11,23,48,.95)';ctx.strokeText(txt,sx,sy-6);ctx.fillStyle=p.especial?'#FFD166':'#64e9d3';ctx.fillText(txt,sx,sy-6);if(!p.especial&&p.look?.supportTitle){ctx.font='600 9px "Pixelify Sans", sans-serif';ctx.strokeText(p.look.supportTitle,sx,sy-20);ctx.fillStyle='#FFD166';ctx.fillText(p.look.supportTitle,sx,sy-20);ctx.font='600 '+(compact?10:12)+'px "Pixelify Sans", sans-serif';}if(p.look?.skinPresente==='naruto'){ctx.font='600 10px "Pixelify Sans", sans-serif';ctx.strokeText(TITULO_FUNDADOR,sx,sy-22);ctx.fillText(TITULO_FUNDADOR,sx,sy-22);ctx.font='600 12px "Pixelify Sans", sans-serif';}}ctx.restore();}
badge.onclick=()=>{document.dispatchEvent(new CustomEvent('gp:online'));};
export function liveStatus(){return {online,connected:conectadoChat(),message,saved,players:(game?.dentro?homeOccupants(game.dentro):game?.ilha?[]:[...peers.values()].filter(isPublicPeer)).map(p=>({nome:String(p.nome||'Visitante').slice(0,50),nivel:Number(p.nivel)||null}))};}
export function openAccount(){
  if(document.querySelector('#accountDialog'))return;
  const dialog=document.createElement('dialog');dialog.id='accountDialog';dialog.setAttribute('aria-label','Conta e recuperação');Object.assign(dialog.style,{maxWidth:'min(420px,90vw)',background:'#142e36',color:'#fff',border:'2px solid #64e9d3',borderRadius:'10px',padding:'20px'});
  dialog.innerHTML='<h3>Sua conta na cidade</h3><p>Guarde seu código de recuperação em local privado. Ele permite acessar seu progresso em outro aparelho.</p><button id="showRecovery">Mostrar meu código</button><pre id="privateCode" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><p>Recuperar conta ou receber progresso de outro endereço:</p><input id="accountCode" type="password" autocomplete="off" placeholder="Cole o código" style="width:100%;box-sizing:border-box"><p><button id="recoverAccount">Recuperar conta</button> <button id="receiveTransfer">Receber transferência</button></p><p>Para levar o progresso deste endereço ao oficial, gere um código temporário e cole na opção Receber transferência do site oficial. O código expira em 5 minutos e só funciona uma vez.</p><button id="createTransfer">Gerar transferência</button><p id="accountMessage" role="status"></p><button id="closeAccount">Fechar</button>';
  document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();const q=s=>dialog.querySelector(s),info=s=>q('#accountMessage').textContent=s;
  q('#showRecovery').onclick=()=>q('#privateCode').textContent=localStorage.getItem(REC)||'Use uma transferência para vincular outro aparelho. Guarde o código original da conta.';
  q('#closeAccount').onclick=()=>dialog.close();
  if (pendingCloud) {
    const choice = document.createElement('section');
    choice.innerHTML = '<h4>Progresso encontrado na nuvem</h4><p>Você pode continuar neste aparelho ou carregar o progresso da nuvem. Ao carregar, uma cópia local do progresso atual será guardada.</p><button id="cloudRestore">Carregar progresso da nuvem</button> <button id="cloudKeep">Continuar neste aparelho</button>';
    dialog.prepend(choice);
    q('#cloudKeep').onclick = () => { choice.remove(); info('O progresso local continua disponível. O salvamento na nuvem está em pausa.'); };
    q('#cloudRestore').onclick = () => {
      const cloud = pendingCloud;
      if (!cloud) return;
      stopped = true;
      localStorage.setItem('guarapari_backup_before_cloud', JSON.stringify(snapshot()));
      apply(cloud);
      location.reload();
    };
  }
  async function receive(transfer){try{const code=q('#accountCode').value.trim();if(!code)return;const b=await request(transfer?'/api/transfer/redeem':'/api/session',{method:'POST',body:JSON.stringify(transfer?{code}:{recovery:code})});ready=false;stopped=true;ws?.close();localStorage.setItem('guarapari_backup_before_recovery',JSON.stringify(snapshot()));token=b.token;localStorage.setItem(KEY,token);if(!transfer)localStorage.setItem(REC,code);else localStorage.removeItem(REC);apply(b);location.reload();}catch(e){info(e.message);}}
  q('#recoverAccount').onclick=()=>receive(false);q('#receiveTransfer').onclick=()=>receive(true);
  q('#createTransfer').onclick=async()=>{try{if(!await save(true))return info('Aguarde a confirmação do salvamento antes de transferir.');const b=await request('/api/transfer',{method:'POST',body:'{}'});q('#privateCode').textContent=b.code;info('Código de uso único. Abra esquinas284.github.io/guarapari-pixel/ e use Receber transferência.');}catch(e){info(e.message);}};
};
setInterval(()=>save(),10000);document.addEventListener('visibilitychange',()=>{if(document.hidden)save();else if(ready&&!stopped&&!authenticated)connect();});window.addEventListener('pagehide',()=>save());
window.addEventListener('online',()=>{ if(!ready) void initialize(); else { connect(); void save(); } });


setInterval(()=>{if(!document.hidden&&ready&&!game?.on)request('/api/saude').then(h=>{online=h.online||0;features=h.features||features;status();}).catch(()=>{});},15000);
// ---- entrar com o @ do Instagram (moradores). Guarda o @ confirmado pelo servidor; o PIN é opcional.
export function meuArroba(){try{return JSON.parse(localStorage.getItem('gp_arroba')||'null');}catch{return null;}}
export async function entrarComArroba(u,pin){
  await bootRequest;
  const b=await request('/api/login',{method:'POST',body:JSON.stringify({u,pin:pin||undefined})});
  ready=false;stopped=true;try{ws?.close();}catch{}
  localStorage.setItem('guarapari_backup_before_login',JSON.stringify(snapshot()));
  token=b.token;localStorage.setItem(KEY,token);
  if (b.recovery) localStorage.setItem(REC,b.recovery);
  else if (b.id !== accountId) localStorage.removeItem(REC);
  apply(b);identidadeConfirmada={u:b.u,temPin:!!b.temPin};
  localStorage.setItem('gp_arroba',JSON.stringify({u:b.u,temPin:!!b.temPin}));localStorage.setItem('gp_eu',JSON.stringify({u:b.u}));
  return b;
}
export async function definirPin(pin){const b=await request('/api/pin',{method:'POST',body:JSON.stringify({pin})});const a=meuArroba();if(a){a.temPin=b.temPin;localStorage.setItem('gp_arroba',JSON.stringify(a));}if(identidadeConfirmada)identidadeConfirmada.temPin=!!b.temPin;return b;}
export async function sairDaConta(){await save(true);ready=false;stopped=true;authenticated=false;clearTimeout(reconnectTimer);ws?.close();localStorage.setItem('guarapari_backup_before_logout',JSON.stringify(snapshot()));for(const k of Object.keys(snapshot()))localStorage.removeItem(k);localStorage.removeItem(KEY);localStorage.removeItem(REC);localStorage.removeItem('gp_online_meta');token=null;accountId=null;identidadeConfirmada=null;}
// ---- chat da cidade (o servidor filtra; aqui guarda as últimas, silencia quem a pessoa quiser e mostra balão em cima da cabeça)
const chatLog=[];let chatCb=null,meuId=null;
const mudos=()=>{try{return new Set(JSON.parse(localStorage.getItem('gp_mudos')||'[]'));}catch{return new Set();}};
function recebeChat(m){
  if(m.type==='chat_apagar'){for(let i=chatLog.length-1;i>=0;i--)if(chatLog[i].de===m.de)chatLog.splice(i,1);chatCb?.();return;}
  if(m.type==='chat_aviso'){chatCb?.(m);return;}
  if(!m.id||typeof m.texto!=='string'||(m.de!==accountId&&mudos().has(m.de)))return;if(chatLog.some(x=>x.id===m.id)){if(m.de===accountId&&m.cid)chatCb?.(m);return;}
  chatLog.push(m);if(chatLog.length>40)chatLog.shift();{const idade=Math.max(0,Date.now()-(Number(m.at)||Date.now()));if(idade<15000&&balaoOk(m))falas.set(m.de,{texto:m.texto,em:performance.now()-idade});}
  if(m.de===accountId){meuBalao={texto:m.texto,em:performance.now()};}
  chatCb?.(m);
}
let meuBalao=null,balaoOk=()=>true;
export function filtrarBaloes(f){balaoOk=f;}
export function chat(){return chatLog.filter(m=>m.de===accountId||!mudos().has(m.de));}
export function aoChat(cb){chatCb=cb;}
export function chatHttp(){return !!(features.chatHttp&&ready&&!stopped);}
export async function atualizarChat(){if(!chatHttp()||chatPollBusy)return;chatPollBusy=true;try{const b=await request('/api/chat');if(Array.isArray(b.messages)){for(const m of b.messages)if(!chatLog.some(x=>x.id===m.id))recebeChat(m);}}catch{}finally{chatPollBusy=false;}}
export async function enviarChat(texto,cid){const t=String(texto||'').trim().slice(0,120);if(!t||!conectadoChat())return false;
 if(chatHttp()){try{const m=await request('/api/chat',{method:'POST',body:JSON.stringify({texto:t,cid})});if(m.type==='chat'){recebeChat(m);return true;}return false;}catch(e){if(e.data?.type==='chat_aviso'){recebeChat(e.data);return true;}if(ws?.readyState===1&&authenticated){try{ws.send(JSON.stringify({type:'chat',texto:t,cid}));return true;}catch{}}return false;}}
 try{ws.send(JSON.stringify({type:'chat',texto:t,cid}));return true;}catch{return false;}
}
export function mapaOnline(){const nearby=game?.on&&!game.dentro&&!game.ilha?[...peers.values()].filter(isPublicPeer):[];const global=!!(features.cityMap&&mapAt&&Date.now()-mapAt<15000);const list=new Map((global?mapPlayers:[]).map(p=>[p.id,p]));for(const p of nearby)list.set(p.id,p);return {global,online,players:[...list.values()].map(p=>({id:p.id,nome:String(p.nome||'Visitante').slice(0,50),nivel:p.nivel,x:p.x,y:p.y}))};}
export async function atualizarMapa(){if(!features.cityMap||!ready||stopped||mapBusy||Date.now()-mapAt<3000)return;mapBusy=true;try{const b=await request('/api/live-map');mapPlayers=(Array.isArray(b.players)?b.players:[]).filter(isPublicPeer);mapAt=Date.now();online=b.online||0;}catch{}finally{mapBusy=false;}}

export function denunciar(de){if(ws?.readyState===1)ws.send(JSON.stringify({type:'denunciar',de}));silenciar(de);}
export function silenciar(de){const s=mudos();s.add(de);localStorage.setItem('gp_mudos',JSON.stringify([...s]));for(let i=chatLog.length-1;i>=0;i--)if(chatLog[i].de===de)chatLog.splice(i,1);chatCb?.();}
export function souEu(de){return de===accountId;}
export function conectadoChat(){return !!(ready&&!stopped&&(features.chatHttp||(authenticated&&ws?.readyState===1)));}
// balão de fala (tela) em cima de quem falou: fica o tempo de ler com calma (5 a 15 s, pelo tamanho) e some devagar
export const tempoBalao=texto=>Math.max(7000,Math.min(16000,4000+String(texto||'').length*100));
const falas=new Map(); // conta -> última fala {texto, em}
export function baloes(ctx,toScreen){
  if(!game?.on||game.dentro||game.ilha)return;const agora=performance.now();
  const desenha=(texto,wx,wy,idade,alto=false)=>{const dur=tempoBalao(texto),k=idade/dur;if(k>=1)return;const alfa=k>0.9?(1-k)/0.1:1;
    const [sx,sy]=toScreen(wx,wy-11);ctx.save();ctx.globalAlpha=alfa;ctx.font='600 13px "Pixelify Sans", sans-serif';
    const palavras=String(texto).split(' '),linhas=[''];for(const p of palavras){const tt=(linhas[linhas.length-1]+' '+p).trim();if(ctx.measureText(tt).width>190&&linhas[linhas.length-1])linhas.push(p);else linhas[linhas.length-1]=tt;}
    if(linhas.length>4){linhas.length=4;linhas[3]=linhas[3].slice(0,-1)+'…';}
    const w=Math.min(206,Math.max(...linhas.map(l=>ctx.measureText(l).width))+16),h=linhas.length*16+8,top=sy-(alto?34:22)-h;
    ctx.fillStyle='rgba(255,255,255,.97)';ctx.strokeStyle='#0B1730';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect?ctx.roundRect(sx-w/2,top,w,h,7):ctx.rect(sx-w/2,top,w,h);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(sx-5,top+h-1);ctx.lineTo(sx+5,top+h-1);ctx.lineTo(sx,top+h+6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#0B1730';ctx.textAlign='center';ctx.textBaseline='middle';linhas.forEach((l,i)=>ctx.fillText(l,sx,top+12+i*16));ctx.restore();};
  for(const p of peers.values()){const f=falas.get(p.id);if(f&&p.dx!=null)desenha(f.texto,p.dx,p.dy,agora-f.em);}
  if(meuBalao&&game.p)desenha(meuBalao.texto,game.p.x,game.p.y,agora-meuBalao.em,!!(game.quests?.titulo||game.carreira?.cargo?.()));
}
