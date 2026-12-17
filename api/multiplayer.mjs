import http from 'node:http';
import { RECIPES, INGREDIENTS, levelMozer, xpMozer, coverage, scoreMozer } from './mozer-rules.mjs';
import {cleanSupport,canGesture} from './apoiadores.mjs';
import {roomMove,roomVisible,homeSocial} from './salas.mjs';
import {criarPraca} from './praca.mjs';
import {limparTexto} from './filtro.mjs';
const FEATURES=Object.freeze({chatHttp:true,cityMap:true,conquistas:true,jet:true,gestos:true,fundador:true,carros:true,homeRooms:true,homeSocial:true,gestureSeq:true,policeAssist:true,mozerRules:3,praca:1});
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { WebSocketServer, WebSocket } from 'ws';
import { initConquistas, observarTesouro, resumoTesouro, observarGotham, resumoGotham } from './conquistas.mjs';
const dir = process.env.DATA_DIR || './data';
mkdirSync(dir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(dir + '/city.sqlite');
db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, recovery TEXT UNIQUE NOT NULL, created INTEGER NOT NULL, version INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT '{}', saved INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, account TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS scores(account TEXT PRIMARY KEY, name TEXT NOT NULL, xp INTEGER DEFAULT 0, peixes INTEGER DEFAULT 0, fresco INTEGER DEFAULT 0, album INTEGER DEFAULT 0, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS mozer_scores(week TEXT NOT NULL, account TEXT NOT NULL, name TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, turns INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, PRIMARY KEY(week,account));
CREATE TABLE IF NOT EXISTS mozer_turns(id TEXT PRIMARY KEY, account TEXT NOT NULL, recipe TEXT NOT NULL, created INTEGER NOT NULL, result TEXT);
CREATE INDEX IF NOT EXISTS mozer_turns_account ON mozer_turns(account,created);
CREATE TABLE IF NOT EXISTS mozer_profiles(account TEXT PRIMARY KEY,xp INTEGER NOT NULL DEFAULT 0,turns INTEGER NOT NULL DEFAULT 0,perfect INTEGER NOT NULL DEFAULT 0,deliveries INTEGER NOT NULL DEFAULT 0,best INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS mozer_weekly_quality(account TEXT NOT NULL,week TEXT NOT NULL,best INTEGER NOT NULL DEFAULT 0,perfect INTEGER NOT NULL DEFAULT 0,delivery_total INTEGER NOT NULL DEFAULT 0,deliveries INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(account,week));
CREATE TABLE IF NOT EXISTS mozer_daily(account TEXT NOT NULL,day TEXT NOT NULL,turns INTEGER NOT NULL DEFAULT 0,perfect INTEGER NOT NULL DEFAULT 0,deliveries INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(account,day));
CREATE TABLE IF NOT EXISTS transfers(hash TEXT PRIMARY KEY, account TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS handles(u TEXT PRIMARY KEY, account TEXT UNIQUE NOT NULL, pin TEXT, created INTEGER NOT NULL);
PRAGMA user_version=2;`);
initConquistas(db);
// registro histórico do chat da cidade (fica salvo; mensagens apagadas por denúncia saem também)
db.exec('CREATE TABLE IF NOT EXISTS chat(seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL, de TEXT NOT NULL, nome TEXT NOT NULL, texto TEXT NOT NULL, at INTEGER NOT NULL, apagada INTEGER NOT NULL DEFAULT 0); CREATE INDEX IF NOT EXISTS chat_at ON chat(at);');
// ---- entrar com o @ do Instagram (só moradores da cidade). Quem quiser protege o @ com um PIN de 4 a 6 números.
const CIDADE_ARQ = process.env.CIDADE_FILE || '/srv/apps/guaraparipixel/site/data/cidade.json';
const CIDADE_URL = process.env.CIDADE_URL || 'https://esquinas284.github.io/guarapari-pixel/data/cidade.json';
let moradores = new Map(), moradoresEm = 0;
async function carregaMoradores() {
  if (Date.now() - moradoresEm < 120000 && moradores.size) return moradores;
  let j = null; try { j = JSON.parse(readFileSync(CIDADE_ARQ, 'utf8')); } catch {}
  if (!j) try { j = await (await fetch(CIDADE_URL + '?v=' + Date.now(), { signal: AbortSignal.timeout(8000) })).json(); } catch {}
  if (j?.moradores?.length) { moradores = new Map(j.moradores.map(m => [String(m.u).toLowerCase(), m])); moradores.prefeito = j.prefeito || process.env.CIDADE_PREFEITO || 'paulottauil'; /* a lista gerada na VPS não traz o eleito */ moradoresEm = Date.now(); }
  return moradores;
}
const normU = u => String(u || '').trim().replace(/^@+/, '').toLowerCase();
const handleOf = id => one('SELECT u, pin FROM handles WHERE account=?', id);
const handleFundador='o.yagoporto';const excluido=id=>handleOf(id)?.u===handleFundador;const filtroRanking="NOT EXISTS (SELECT 1 FROM handles h WHERE h.account=scores.account AND h.u='o.yagoporto')";
const origins = new Set(['https://guaraparipixel.vercel.app','https://guaraparipixel-ten.vercel.app','https://esquinas284.github.io', ...(process.env.ORIGINS || '').split(',').filter(Boolean)]);
const hash = s => createHash('sha256').update(s).digest('hex');
const secret = () => randomBytes(32).toString('base64url');
const one = (sql,...v) => db.prepare(sql).get(...v);
const run = (sql,...v) => db.prepare(sql).run(...v);
const now = () => Date.now();
const mozerWeek=()=>{const d=new Date(now()-3*3600000);const day=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-day);return d.toISOString().slice(0,10);};
const mozerDay=()=>new Date(now()-3*3600000).toISOString().slice(0,10);
function mozerProfile(id){
 const existing=one('SELECT * FROM mozer_profiles WHERE account=?',id);if(existing)return existing;
 const legacy=one('SELECT COALESCE(SUM(points),0) points,COALESCE(SUM(turns),0) turns FROM mozer_scores WHERE account=?',id);
 run('INSERT OR IGNORE INTO mozer_profiles(account,xp,turns) VALUES(?,?,?)',id,Math.min(3645,Math.round(legacy.points*.4+legacy.turns*8)),legacy.turns);
 return one('SELECT * FROM mozer_profiles WHERE account=?',id);
}
function publicMozer(id){const p=mozerProfile(id),day=mozerDay(),d=one('SELECT turns,perfect,deliveries FROM mozer_daily WHERE account=? AND day=?',id,day)||{turns:0,perfect:0,deliveries:0};return {xp:p.xp,nivel:levelMozer(p.xp),turnos:p.turns,perfeitas:p.perfect,entregas:p.deliveries,recorde:p.best,daily:{day,...d}};}
const peers = new Map(), buckets = new Map(), assists = new Map(), mozerTrips=new Map();
function observeMozerTrip(id,pos,mode,t){const trip=mozerTrips.get(id);if(!trip||trip.done||t-trip.created>7200000||pos.room!=='city'||mode!=='moto')return;
 const current=trip.path[trip.index],near=p=>Math.hypot(pos.x-p.x,pos.y-p.y)<=13;
 if(!trip.started){if(!near(trip.path[0]))return;trip.started=t;trip.last={x:pos.x,y:pos.y,at:t};if(trip.path.length===1)trip.done=true;return;}
 const last=trip.last,d=Math.hypot(pos.x-last.x,pos.y-last.y),dt=(t-last.at)/1000;if(dt<=0||d>Math.max(18,dt*125+8))return;
 let idx=trip.index;for(let i=trip.index;i<Math.min(trip.path.length,trip.index+5);i++){if(near(trip.path[i]))idx=i;}
 if(idx===trip.index&&!near(current))return;trip.index=idx;trip.last={x:pos.x,y:pos.y,at:t};trip.travel+=d;
 if(trip.index===trip.path.length-1&&near(trip.path.at(-1))&&t-trip.started>=Math.max(0,(trip.path.length-2)*8/125*1000)&&trip.travel>=Math.max(0,(trip.path.length-3)*8*.7))trip.done=true;
}
function policePosition(id) {
  const position = peers.get(id)?.state;
  if (position?.room !== 'city' || now() - position.at > 5000) return null;
  const account = one('SELECT state FROM accounts WHERE id=?', id);
  try {
    const career = JSON.parse(JSON.parse(account.state).gp_carreira);
    return career?.atual === 'policial' ? position : null;
  } catch { return null; }
}
function policeAssist(id, ws, message) {
  if (peers.get(id)?.ws !== ws) return;
  if (message.type === 'police_call') {
    if (!limit('police:'+id, 1, 180000)) return;
    const position = policePosition(id);
    if (!position) return;
    const ref = randomUUID(), at = now();
    assists.set(ref, { from: id, x: position.x, y: position.y, at });
    const offer = { type: 'police_assist', ref, de: id, x: position.x, y: position.y, at };
    for (const [other, peer] of peers) {
      if (other !== id && peer.state?.room === 'city') send(peer.ws, offer);
    }
    return;
  }
  if (typeof message.ref !== 'string' || message.ref.length !== 36) return;
  const call = assists.get(message.ref);
  if (!call || call.from === id || now() - call.at > 150000) return;
  const requester = policePosition(call.from), helper = policePosition(id);
  if (!requester || !helper || Math.hypot(helper.x - call.x, helper.y - call.y) > 45 ||
      Math.hypot(requester.x - call.x, requester.y - call.y) > 105) return;
  assists.delete(message.ref);
  send(ws, { type: 'police_assist_done', ref: message.ref });
  send(peers.get(call.from)?.ws, { type: 'police_assist_done', ref: message.ref });
}
function limit(key, n, ms) { const t=now(); let b=buckets.get(key); if (!b || t>b.until) {b={n:0,until:t+ms};buckets.set(key,b);} return ++b.n<=n; }
function session(token) { if(typeof token!=='string'||token.length>100)return null; return one('SELECT a.* FROM accounts a JOIN sessions s ON s.account=a.id WHERE s.hash=? AND s.expires>?',hash(token),now()); }
function issue(id) { const token=secret();run('INSERT INTO sessions VALUES(?,?,?)',hash(token),id,now()+180*86400000); return token; }
function publicAccount(a) {const h=handleOf(a.id);return {id:a.id,version:a.version,state:JSON.parse(a.state),saved:a.saved,u:h?.u||null,temPin:!!h?.pin};}
function reply(req,res,status,data) { const h={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};if(origins.has(req.headers.origin)){h['Access-Control-Allow-Origin']=req.headers.origin;h.Vary='Origin';h['Access-Control-Allow-Headers']='content-type,authorization';h['Access-Control-Allow-Methods']='GET,POST,PUT,OPTIONS';}res.writeHead(status,h);res.end(status===204?'':JSON.stringify(data)); }
async function body(req) { let s='';for await(const c of req){s+=c;if(Buffer.byteLength(s)>262144)throw Object.assign(new Error('Dados muito grandes'),{status:413});}try{const value=JSON.parse(s||'{}');if(!value||typeof value!=='object'||Array.isArray(value))throw new Error();return value;}catch{throw Object.assign(new Error('JSON inválido'),{status:400});} }
function cleanState(s) { if(!s||typeof s!=='object'||Array.isArray(s))throw new Error('Estado inválido');const out=Object.create(null);for(const [k,v] of Object.entries(s)){if(!/^gp_[a-z0-9_]{1,48}$/.test(k)||/token|recovery|online|transfer/.test(k))throw new Error('Chave inválida');if(typeof v!=='string'||v.length>100000)throw new Error('Valor inválido');out[k]=v;}if(Object.keys(out).length>150)throw new Error('Estado inválido');return out; }
const caps={xp:900,peixes:6,fresco:60,album:20}, abs={xp:5000000,peixes:100000,fresco:500,album:5000};
function score(a,b) {
  const old=one('SELECT * FROM scores WHERE account=?',a.id);
  const elapsed=Math.min(60,Math.max(0,(now()-(old?.updated||a.created))/60000));
  const row={};for(const k of Object.keys(caps)){const v=b[k]??0;if(!Number.isSafeInteger(v)||v<0||v>abs[k])throw new Error('Pontuação inválida');if(v>(old?.[k]||0)+Math.floor(caps[k]*elapsed)+(old?0:caps[k]))throw new Error('Pontuação excede limite de evolução');row[k]=Math.max(old?.[k]||0,v);}
  const h=handleOf(a.id);const name=h?'@'+h.u:String(b.nome||'Visitante').normalize('NFC').replace(/[^\p{L}\p{N} ._'\-]/gu,'').trim().slice(0,24)||'Visitante';
  run('INSERT INTO scores VALUES(?,?,?,?,?,?,?) ON CONFLICT(account) DO UPDATE SET name=excluded.name,xp=excluded.xp,peixes=excluded.peixes,fresco=excluded.fresco,album=excluded.album,updated=excluded.updated',a.id,name,row.xp,row.peixes,row.fresco,row.album,now());
}
const server=http.createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://local'),p=u.pathname,o=req.headers.origin;
    if(o&&!origins.has(o))return reply(req,res,403,{erro:'Origem não autorizada'});
    if(req.method==='OPTIONS')return reply(req,res,204,{});
    if(req.method==='GET'&&(p==='/health'||p==='/api/saude')){one('SELECT 1');return reply(req,res,200,{ok:true,version:'multiplayer-3-homes',features:FEATURES,online:[...peers.values()].filter(p=>p.state).length,jogadores:one('SELECT COUNT(*) n FROM scores').n,...(process.env.TEST_MODE==='1'?{metrics:{memory:process.memoryUsage(),cpu:process.cpuUsage()}}:{})});}
    if(req.method==='GET'&&p==='/api/praca')return reply(req,res,200,praca.resumo());
    const ip=req.socket.remoteAddress;
    // aviso oficial no chat (📢 Guarapari Pixel): só de dentro da própria VPS, sem passar pelo proxy, e com a chave de data/admin-chat.token
    if(p==='/api/admin/aviso'&&req.method==='POST'){
      if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip)||req.headers['x-forwarded-for']||req.headers['x-real-ip'])return reply(req,res,404,{erro:'Não encontrado'});
      let chave='';try{chave=readFileSync(dir+'/admin-chat.token','utf8').trim();}catch{}
      const dada=String(req.headers['x-admin-token']||''),h1=createHash('sha256').update(dada).digest(),h2=createHash('sha256').update(chave).digest();
      if(chave.length<20||!timingSafeEqual(h1,h2))return reply(req,res,403,{erro:'Chave inválida'});
      const b=await body(req);const r=avisoAdmin(b.texto);return reply(req,res,r?200:400,r||{erro:'Escreva o aviso (até 200 letras).'});
    }
    if(p==='/api/session'&&req.method==='POST'){
      if(!limit('new:'+ip,200,60000))return reply(req,res,429,{erro:'Aguarde'});
      const b=await body(req);let a;let recovery;
      if(b.recovery){if(typeof b.recovery!=='string'||b.recovery.length>100)return reply(req,res,400,{erro:'Código inválido'});a=one('SELECT * FROM accounts WHERE recovery=?',hash(b.recovery.trim()));if(!a)return reply(req,res,401,{erro:'Código inválido'});}
      else {const id='p'+randomBytes(12).toString('hex');recovery=secret();run('INSERT INTO accounts(id,recovery,created) VALUES(?,?,?)',id,hash(recovery),now());a=one('SELECT * FROM accounts WHERE id=?',id);}
      return reply(req,res,200,{...publicAccount(a),token:issue(a.id),...(recovery?{recovery}:{})});
    }
    const a=session((req.headers.authorization||'').replace(/^Bearer /,''));
    if(p==='/api/login'&&req.method==='POST'){
      if(!limit('login:'+ip,40,60000))return reply(req,res,429,{erro:'Muitas tentativas. Espera um minutinho.'});
      const b=await body(req);const u=normU(b.u);
      if(!/^[a-z0-9._]{1,30}$/.test(u))return reply(req,res,400,{erro:'Digite seu @ do Instagram'});
      const m=(await carregaMoradores()).get(u);
      if(!m)return reply(req,res,404,{erro:'Esse @ ainda não mora na cidade',naoMora:true});
      const h=one('SELECT * FROM handles WHERE u=?',u);
      let conta, recovery;
      if(!h){ // primeira vez: o @ fica com esta conta (se ela ainda não tem @) ou com uma conta nova
        conta=a&&!handleOf(a.id)?a:null;
        if(!conta){const id='p'+randomBytes(12).toString('hex');recovery=secret();run('INSERT INTO accounts(id,recovery,created) VALUES(?,?,?)',id,hash(recovery),now());conta=one('SELECT * FROM accounts WHERE id=?',id);}
        run('INSERT INTO handles VALUES(?,?,?,?)',u,conta.id,null,now());
      } else {
        if(h.pin){
          if(!b.pin)return reply(req,res,401,{erro:'Esse @ é protegido por PIN',precisaPin:true});
          if(!limit('pin:'+u,8,15*60000))return reply(req,res,429,{erro:'Muitas tentativas de PIN. Tenta de novo em 15 minutos.',precisaPin:true});
          if(hash(u+':'+String(b.pin))!==h.pin)return reply(req,res,401,{erro:'PIN errado',precisaPin:true});
        }
        conta=one('SELECT * FROM accounts WHERE id=?',h.account);
      }
      return reply(req,res,200,{...publicAccount(conta),token:issue(conta.id),...(recovery?{recovery}:{}),u,temPin:!!(h&&h.pin),morador:{n:m.n,pt:m.pt,p:m.p,b:m.b}});
    }
    if(p==='/api/conquistas/gothampari'&&req.method==='GET'){return reply(req,res,200,resumoGotham(db,a?.id));}
    if(p==='/api/conquistas/tesouro'&&req.method==='GET'){return reply(req,res,200,resumoTesouro(db,a?.id));}
    if(p==='/api/ranking'&&req.method==='GET'){
      const cat=Object.hasOwn(caps,u.searchParams.get('cat'))?u.searchParams.get('cat'):'xp';
      const rows=db.prepare(`SELECT * FROM scores WHERE ${cat}>0 AND ${filtroRanking} ORDER BY ${cat} DESC,updated ASC LIMIT 50`).all();
      const pub=j=>({nome:j.name,nivel:Math.floor((1+Math.sqrt(1+j.xp/7.5))/2),xp:j.xp,peixes:j.peixes,fresco:j.fresco,album:j.album,eu:j.account===a?.id});
      const me=a&&!excluido(a.id)&&one('SELECT * FROM scores WHERE account=?',a.id);const pos=me&&me[cat]>0?one(`SELECT COUNT(*)+1 n FROM scores WHERE ${filtroRanking} AND (${cat}>? OR (${cat}=? AND updated<?))`,me[cat],me[cat],me.updated).n:0;
      return reply(req,res,200,{cat,total:one(`SELECT COUNT(*) n FROM scores WHERE ${cat}>0 AND ${filtroRanking}`).n,top:rows.map(pub),voce:pos?{...pub(me),pos}:null});
    }
    if(p==='/api/mozer/ranking'&&req.method==='GET'){
      const week=mozerWeek(),kindRaw=new URL(req.url,'http://localhost').searchParams.get('kind'),kind=['quality','best','delivery','total'].includes(kindRaw)?kindRaw:'quality';const order={quality:'CAST(s.points AS REAL)/MAX(s.turns,1) DESC,s.turns DESC',best:'COALESCE(q.best,0) DESC,s.points DESC',delivery:'CAST(q.delivery_total AS REAL)/MAX(q.deliveries,1) DESC,q.deliveries DESC',total:'s.points DESC,s.turns DESC'}[kind]||'s.points DESC';const filter=kind==='quality'?' AND s.turns>=3':kind==='delivery'?' AND q.deliveries>=3':'';
      const rows=db.prepare('SELECT s.*,COALESCE(q.best,0) best,COALESCE(q.perfect,0) perfect,COALESCE(q.delivery_total,0) delivery_total,COALESCE(q.deliveries,0) deliveries FROM mozer_scores s LEFT JOIN mozer_weekly_quality q ON s.week=q.week AND s.account=q.account WHERE s.week=?'+filter+' ORDER BY '+order+',s.updated ASC LIMIT 20').all(week);
      return reply(req,res,200,{week,kind,top:rows.map((r,i)=>({pos:i+1,nome:r.name,pontos:r.points,turnos:r.turns,media:Math.round(r.points/Math.max(1,r.turns)),recorde:r.best,perfeitas:r.perfect,delivery:Math.round(r.delivery_total/Math.max(1,r.deliveries)),entregas:r.deliveries,eu:r.account===a?.id}))});
    }
    if(!a)return reply(req,res,401,{erro:'Sessão necessária'});
    if(!limit('account:'+a.id,180,60000))return reply(req,res,429,{erro:'Aguarde'});
    if(p==='/api/passo'&&req.method==='POST'){const b=await body(req);return praca.passo(a.id,b.p)?reply(req,res,200,{ok:true}):reply(req,res,400,{erro:'Passo desconhecido'});}
    if(p==='/api/mozer/profile'&&req.method==='GET')return reply(req,res,200,publicMozer(a.id));
    if(p==='/api/mozer/start'&&req.method==='POST'){
      const bodyStart=await body(req);
      if(!limit('mozer-start:'+a.id,12,60000))return reply(req,res,429,{erro:'Aguarde antes de iniciar outro turno'});
      const profile=publicMozer(a.id);
      const active=one('SELECT id,recipe,created FROM mozer_turns WHERE account=? AND result IS NULL AND created>? ORDER BY created DESC LIMIT 1',a.id,now()-7200000);
      if(active&&bodyStart.discard!==true)return reply(req,res,200,{id:active.id,pedido:JSON.parse(active.recipe),nivel:profile.nivel,profile,account:a.id,resumed:true,rules:3});
      if(active&&bodyStart.discard===true)run('DELETE FROM mozer_turns WHERE id=? AND account=? AND result IS NULL',active.id,a.id);
      run('DELETE FROM mozer_turns WHERE created<? AND result IS NULL',now()-7200000);
      const available=RECIPES.filter(r=>r.level<=profile.nivel),recipe=available[Math.floor(Math.random()*available.length)];
      const pedido={...recipe,gigante:profile.nivel>=6&&Math.random()<.15};
      const id=randomUUID();run('INSERT INTO mozer_turns(id,account,recipe,created) VALUES(?,?,?,?)',id,a.id,JSON.stringify(pedido),now());
      return reply(req,res,200,{id,pedido,nivel:profile.nivel,profile,account:a.id,rules:3});
    }
    if(p==='/api/mozer/delivery/start'&&req.method==='POST'){
      const b=await body(req),turn=typeof b.id==='string'&&one('SELECT id FROM mozer_turns WHERE id=? AND account=? AND result IS NULL AND created>?',b.id,a.id,now()-7200000),pos=peers.get(a.id)?.state;
      if(!turn||pos?.room!=='place:mozer'||now()-pos.at>8000)return reply(req,res,409,{erro:'Entre na pizzaria conectado para registrar a entrega'});
      if(!Array.isArray(b.path)||!b.path.length||b.path.length>1600||b.path.some((p,i)=>!Number.isInteger(p?.x)||!Number.isInteger(p?.y)||p.x<0||p.x>=96||p.y<0||p.y>=240||(i>0&&Math.abs(p.x-b.path[i-1].x)+Math.abs(p.y-b.path[i-1].y)!==1))||Math.abs(b.path[0].x-48)>7||Math.abs(b.path[0].y-114)>7)return reply(req,res,400,{erro:'Rota de entrega inválida'});
      const path=b.path.map(p=>({x:p.x*8+4,y:p.y*8+4}));if(new Set(b.path.map(p=>p.x+','+p.y)).size!==path.length)return reply(req,res,400,{erro:'Rota contém retorno inválido'});
      mozerTrips.set(a.id,{id:b.id,path,created:now(),index:0,started:0,last:null,travel:0,done:false});
      return reply(req,res,200,{ok:true});
    }
    if(p==='/api/mozer/turno'&&req.method==='POST'){
      const b=await body(req);
      if(typeof b.id!=='string'||b.id.length>64)return reply(req,res,400,{erro:'Inicie um turno válido'});
      const turn=one('SELECT * FROM mozer_turns WHERE id=? AND account=?',b.id,a.id);
      if(!turn)return reply(req,res,404,{erro:'Turno não encontrado'});
      if(turn.result)return reply(req,res,200,JSON.parse(turn.result));
      const elapsed=(now()-turn.created)/1000,pedido=JSON.parse(turn.recipe),target=pedido.gigante?24:8;
      const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
      if(b.rules!==3||elapsed<8||elapsed>7200||!integer(b.massa,12,12)||!integer(b.molho,12,12)||!integer(b.cortes,target,target)||!Number.isFinite(b.forno)||b.forno<0||b.forno>1200||!Number.isFinite(b.tempo)||b.tempo<4||b.tempo>elapsed+2||b.embalado!==true||typeof b.delivery!=='boolean'||!integer(b.batidas,0,1000)||(!b.delivery&&b.batidas!==0)||!Array.isArray(b.postos)||b.postos.length>180||!coverage(pedido,b.postos).valid||!Array.isArray(b.stages)||b.stages.length!==7||b.stages.some((v,i)=>!Number.isFinite(v)||v<0||v>b.tempo+.2||(i>0&&v<b.stages[i-1]))||Math.abs((b.stages[3]-b.stages[2])/6-b.forno)>.25)
        return reply(req,res,400,{erro:'Dados do turno inválidos ou expirados'});
      const trip=mozerTrips.get(a.id),verifiedDelivery=b.delivery&&trip?.id===b.id&&trip.done===true;
      const score=scoreMozer({...b,pedido,corteAlvo:target,tempo:b.stages[5],delivery:verifiedDelivery,batidas:verifiedDelivery?b.batidas:0}),week=mozerWeek(),day=mozerDay(),foraRanking=excluido(a.id),name=handleOf(a.id)?.u?'@'+handleOf(a.id).u:'Visitante';
      mozerProfile(a.id);
      db.exec('BEGIN IMMEDIATE');
      let result;
      try{
        const perfect=score.pontos>=95?1:0,delivered=verifiedDelivery?1:0,xp=xpMozer(score.pontos);
        run('UPDATE mozer_profiles SET xp=xp+?,turns=turns+1,perfect=perfect+?,deliveries=deliveries+?,best=MAX(best,?) WHERE account=?',xp,perfect,delivered,score.pontos,a.id);
        run('INSERT INTO mozer_daily(account,day,turns,perfect,deliveries) VALUES(?,?,1,?,?) ON CONFLICT(account,day) DO UPDATE SET turns=turns+1,perfect=perfect+excluded.perfect,deliveries=deliveries+excluded.deliveries',a.id,day,perfect,delivered);
        result={ok:true,id:b.id,week,...score,deliveryVerified:!!verifiedDelivery,foraRanking,profile:publicMozer(a.id),xpGanho:xp};
        run('UPDATE mozer_turns SET result=? WHERE id=?',JSON.stringify(result),b.id);
        if(!foraRanking){run('INSERT INTO mozer_scores(week,account,name,points,turns,updated) VALUES(?,?,?,?,1,?) ON CONFLICT(week,account) DO UPDATE SET points=points+excluded.points,turns=turns+1,name=excluded.name,updated=excluded.updated',week,a.id,name,score.pontos,now());run('INSERT INTO mozer_weekly_quality(account,week,best,perfect,delivery_total,deliveries) VALUES(?,?,?,?,?,?) ON CONFLICT(account,week) DO UPDATE SET best=MAX(best,excluded.best),perfect=perfect+excluded.perfect,delivery_total=delivery_total+excluded.delivery_total,deliveries=deliveries+excluded.deliveries',a.id,week,score.pontos,perfect,score.entrega??0,delivered);}
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      mozerTrips.delete(a.id);return reply(req,res,200,result);
    }
    if(p==='/api/chat'&&req.method==='GET'){return reply(req,res,200,{messages:historico.slice(-30)});}
    if(p==='/api/chat'&&req.method==='POST'){const b=await body(req);const result=falar(a.id,peers.get(a.id),b);return reply(req,res,result.type==='chat'?200:400,result);}
    if(p==='/api/live-map'&&req.method==='GET'){if(!limit('map:'+a.id,30,60000))return reply(req,res,429,{erro:'Aguarde antes de atualizar'});const active=[...peers.values()].map(p=>p.state).filter(p=>p&&now()-p.at<30000);return reply(req,res,200,{online:active.length,players:active.filter(p=>p.id!==a.id&&p.room==='city').map(p=>({id:p.id,nome:p.nome,nivel:p.nivel,x:Math.min(767,Math.round(p.x/8)*8),y:Math.min(1919,Math.round(p.y/8)*8)}))});}
    if(p==='/api/state'&&req.method==='GET'){const h=handleOf(a.id);return reply(req,res,200,{...publicAccount(a),u:h?.u||null,temPin:!!h?.pin});}
    if(p==='/api/pin'&&req.method==='POST'){
      const h=handleOf(a.id);if(!h)return reply(req,res,400,{erro:'Entre com seu @ primeiro'});
      const b=await body(req);const pin=String(b.pin??'');
      if(pin&&!/^\d{4,6}$/.test(pin))return reply(req,res,400,{erro:'O PIN tem de 4 a 6 números'});
      run('UPDATE handles SET pin=? WHERE u=?',pin?hash(h.u+':'+pin):null,h.u);const peer=peers.get(a.id);if(peer)peer.identity=null;return reply(req,res,200,{ok:true,temPin:!!pin});
    }
    if(p==='/api/conquistas/tesouro/autorizar'&&req.method==='POST'){const b=await body(req);if(typeof b.autorizar!=='boolean')return reply(req,res,400,{erro:'Escolha inválida'});const r=run("UPDATE conquistas SET compartilhavel=? WHERE evento='tesouro-1677' AND account=?",b.autorizar?1:0,a.id);if(!r.changes)return reply(req,res,404,{erro:'Salve sua conquista primeiro'});return reply(req,res,200,resumoTesouro(db,a.id));}
    if(p==='/api/state'&&req.method==='PUT'){
      const b=await body(req);
      const current=one('SELECT * FROM accounts WHERE id=?',a.id);
      if(!current||b.version!==current.version)return reply(req,res,409,{erro:'Outra sessão salvou seu progresso. Recarregue para continuar.',...(current?publicAccount(current):{})});
      const state=cleanState(b.state),saved=now();
      db.exec('BEGIN IMMEDIATE');try{const r=run('UPDATE accounts SET state=?,version=version+1,saved=? WHERE id=? AND version=?',JSON.stringify(state),saved,a.id,current.version);if(!r.changes){db.exec('ROLLBACK');return reply(req,res,409,{erro:'Conflito de versão'});}observarTesouro(db,a.id,state,saved);observarGotham(db,a.id,state,saved);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      return reply(req,res,200,{ok:true,version:current.version+1,saved});
    }
    if(p==='/api/placar'&&req.method==='POST'){
      if(!limit('score:'+a.id,1,4000))return reply(req,res,429,{erro:'Aguarde'});
      const b=await body(req);if(excluido(a.id))return reply(req,res,200,{ok:true,foraRanking:true});score(a,b);const peer=peers.get(a.id);if(peer)peer.identity=null;return reply(req,res,200,{ok:true});
    }
    if(p==='/api/transfer'&&req.method==='POST'){const code=secret();run('INSERT INTO transfers VALUES(?,?,?)',hash(code),a.id,now()+300000);return reply(req,res,200,{code,expires:300});}
    if(p==='/api/transfer/redeem'&&req.method==='POST'){
      const b=await body(req);if(typeof b.code!=='string'||b.code.length>100)return reply(req,res,400,{erro:'Código inválido'});
      const t=db.prepare('DELETE FROM transfers WHERE hash=? AND expires>? RETURNING account').get(hash(b.code),now());if(!t)return reply(req,res,400,{erro:'Código inválido ou expirado'});return reply(req,res,200,{...publicAccount(one('SELECT * FROM accounts WHERE id=?',t.account)),token:issue(t.account)});
    }
    reply(req,res,404,{erro:'Rota não encontrada'});
  }catch(e){reply(req,res,e.status||400,{erro:e.status?e.message:'Requisição inválida: '+e.message});}
});
// ---- chat da cidade: só texto curto, sem link/telefone/contato, filtro de palavrão, limite por pessoa, denúncia
// nome de visitante aparece pra todo mundo: passa pelo mesmo filtro do chat
const nomesVistos=new Map();function nomeVisitante(n){const k=String(n||'').slice(0,40);if(nomesVistos.has(k))return nomesVistos.get(k);const limpo=k.replace(/[^\p{L}\p{N} ._'\-]/gu,'').trim().slice(0,24),r=limpo?limparTexto(limpo):null,v=r&&!r.bloqueado&&r.texto===limpo?limpo:'Visitante';if(nomesVistos.size>2000)nomesVistos.clear();nomesVistos.set(k,v);return v;}
const historico=db.prepare('SELECT id,de,nome,texto,at FROM chat WHERE apagada=0 ORDER BY seq DESC LIMIT 40').all().reverse().map(m=>({type:'chat',...m,...(m.de==='admin'?{admin:true}:{})})), denuncias=new Map(), caladoAte=new Map(), ultimaFala=new Map();
const limparChat=limparTexto;
function falar(id,peer,b){
  const cid=typeof b.cid==='string'&&/^[a-zA-Z0-9_-]{8,60}$/.test(b.cid)?b.cid:null;
  const aviso=texto=>{const m={type:'chat_aviso',texto,cid,erro:texto};if(peer)send(peer.ws,m);return m;};
  if(cid){const old=historico.find(m=>m.de===id&&m.cid===cid);if(old){if(peer)send(peer.ws,old);return old;}}
  const t=now();if((caladoAte.get(id)||0)>t)return aviso('Você está sem poder falar no chat por um tempo.');
  if(t-(ultimaFala.get(id)||0)<2500||!limit('chat:'+id,12,60000))return aviso('Calma! Espera um pouquinho pra mandar outra.');
  const r=limparChat(b.texto);if(!r)return aviso('Escreva uma mensagem.');if(r.bloqueado)return aviso(r.bloqueado);
  ultimaFala.set(id,t);const h=handleOf(id),st=peer?.state;
  const m={type:'chat',id:randomBytes(6).toString('hex'),cid,de:id,nome:h?'@'+h.u:(st?.nome||'Visitante'),texto:r.texto,at:t};
  historico.push(m);if(historico.length>40)historico.shift();try{run('INSERT OR IGNORE INTO chat(id,de,nome,texto,at) VALUES(?,?,?,?,?)',m.id,m.de,m.nome,m.texto,m.at);}catch{}for(const q of peers.values())send(q.ws,m);return m;
}
function avisoAdmin(texto){
  const t=String(texto||'').normalize('NFC').replace(/[ -<>]/g,'').replace(/\s+/g,' ').trim().slice(0,200);if(!t)return null;
  const m={type:'chat',id:randomBytes(6).toString('hex'),de:'admin',nome:'📢 Guarapari Pixel',admin:true,texto:t,at:now()};
  historico.push(m);if(historico.length>40)historico.shift();try{run('INSERT OR IGNORE INTO chat(id,de,nome,texto,at) VALUES(?,?,?,?,?)',m.id,m.de,m.nome,m.texto,m.at);}catch{}for(const q of peers.values())send(q.ws,m);return m;
}
function denunciar(id,b){
  const alvo=String(b.de||'');if(!alvo||alvo==='admin'||alvo===id||!peers.has(alvo)&&!historico.some(m=>m.de===alvo))return;
  const set=denuncias.get(alvo)||new Set();set.add(id);denuncias.set(alvo,set);
  if(set.size>=3){try{run('UPDATE chat SET apagada=1 WHERE de=?',alvo);}catch{}caladoAte.set(alvo,now()+24*3600e3);denuncias.delete(alvo);for(let i=historico.length-1;i>=0;i--)if(historico[i].de===alvo)historico.splice(i,1);for(const q of peers.values())send(q.ws,{type:'chat_apagar',de:alvo});}
}
// PRACA_FESTA (só teste): começo da festa em milissegundos
const festaTeste=process.env.TEST_MODE==='1'&&Number(process.env.PRACA_FESTA);
const praca=criarPraca({db,peers,now,limit,carregaMoradores,handleOf,send:(ws,m)=>send(ws,m),...(festaTeste?{presenca:Number(process.env.PRACA_PRESENCA)||undefined,festa:t=>({id:'2026-01-02',ini:festaTeste,fim:festaTeste+7200000,ativa:t>=festaTeste&&t<festaTeste+7200000})}:{})});
const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{if(new URL(req.url,'http://x').pathname!=='/api/live'||!origins.has(req.headers.origin)){socket.destroy();return;}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));});
const send=(ws,m)=>{if(ws.readyState!==WebSocket.OPEN||ws.bufferedAmount>=65536)return false;try{ws.send(JSON.stringify(m));return true;}catch{return false;}};
wss.on('connection',ws=>{
  let id=null,last=0,count=0,window=now();ws.alive=true;ws.on('pong',()=>ws.alive=true);
  const authTimeout=setTimeout(()=>{if(!id)ws.close(1008,'auth');},5000);
  ws.on('message',raw=>{try{
    if(now()-window>1000){count=0;window=now();}if(++count>20)return ws.close(1008,'rate');
    const b=JSON.parse(raw);if(!id){const a=b.type==='auth'&&session(b.token);if(!a)return ws.close(1008,'auth');id=a.id;clearTimeout(authTimeout);const previous=peers.get(id);if(previous)previous.ws.close(4001,'Outra sessão conectada');peers.set(id,{ws,state:null,seen:new Map(),identity:null,lastWorld:0,lastCount:-1});send(ws,{type:'ready',id,features:FEATURES});for(const m of historico.slice(-20))send(ws,m);return;}
    if (b.type === 'police_call' || b.type === 'police_arrive') return policeAssist(id, ws, b);
    if(b.type==='leave'){const peer=peers.get(id);if(peer?.ws===ws){peer.state=null;peer.seen.clear();peer.lastWorld=0;}return;}
    if(b.type==='chat'){const peer=peers.get(id);if(peer?.ws===ws)falar(id,peer,b);return;}
    if(b.type==='praca_frase'||b.type==='praca_bexiga'){if(peers.get(id)?.ws===ws)praca.mensagem(id,b);return;}
    if(b.type==='denunciar'){denunciar(id,b);return;}
    if(b.type!=='move'||now()-last<80)return;last=now();
    const peer=peers.get(id);if(peer?.ws!==ws)return;const pos=roomMove(b,id);if(!pos)return;
    const old=peer.state,t=now();if(old&&old.room===pos.room&&Math.hypot(old.x-pos.x,old.y-pos.y)>Math.max(100,(t-old.at)/1000*160))return;
    observeMozerTrip(id,pos,b.modo,t);
    if(!peer.identity||t-peer.identity.at>5000){const h=handleOf(id),xp=one('SELECT xp FROM scores WHERE account=?',id)?.xp||0;peer.identity={h,xp,at:t};}
    let look=Object.create(null);if(b.look&&typeof b.look==='object')for(const [k,v]of Object.entries(b.look).slice(0,40))if(/^[a-zA-Z0-9_]{1,24}$/.test(k)&&typeof v==='string'&&(/^[#a-zA-Z0-9_ \-]{0,40}$/.test(v)||(k==='supportTitle'&&v.length<=40)))look[k]=v;
    const {h,xp}=peer.identity,fundador=h?.u===handleFundador&&!!h.pin;if(!fundador)delete look.fundador;if(h?.u==='lucianasandrinin'&&(b.look?.catGiftV===1||b.look?.catGiftV==='1'))look.catGiftV=1;else delete look.catGiftV;look=cleanSupport(h?.u,look);if(look.festa&&!praca.temItem(id,look.festa))delete look.festa;const legacy=h?.u==='o.yagoporto'?'naruto':h?.u==='tapiokz'?'kiss':null;if(legacy){look.skinPresente=look.skinPresente==='normal'?'normal':legacy;}else delete look.skinPresente;
    peer.state={id,...pos,...homeSocial({...b,roomV:pos.roomV},pos.room,h?.u),fundador,modo:pos.room==='city'&&['jet','carro','moto'].includes(b.modo)?b.modo:'pe',veic:pos.room==='city'&&b.modo==='carro'?{modelo:['popular','esportivo','viatura','suv','classico','supercarro'].includes(b.veic?.modelo)?b.veic.modelo:'emprestado',cor:/^#[0-9a-f]{6}$/i.test(b.veic?.cor||'')?b.veic.cor:'#C8553D'}:null,ang:Number.isFinite(b.ang)?b.ang:0,moving:!!b.moving,gesto:(pos.room==='city'||pos.roomV===1)&&!['jet','carro','moto'].includes(b.modo)&&!b.moving&&['wave','dance','clap','cheer','heart','sit','starburst','victoryspin','laugh','bow','thumb'].includes(b.gesto)&&(pos.roomV!==1||b.gesto!=='sit')&&canGesture(h?.u,b.gesto)?b.gesto:null,gestoSeq:Number.isSafeInteger(b.gestoSeq)&&b.gestoSeq>=0&&b.gestoSeq<2147483647?b.gestoSeq:0,look,nome:h?'@'+h.u:nomeVisitante(b.nome),nivel:Math.floor((1+Math.sqrt(1+xp/7.5))/2),at:t};
  }catch{ws.close(1008,'message');}});
  ws.on('close',()=>{clearTimeout(authTimeout);if(peers.get(id)?.ws===ws)peers.delete(id);});ws.on('error',()=>{});
});
setInterval(()=>{
 const t=now(),groups=new Map();let total=0;for(const [id,trip] of mozerTrips)if(t-trip.created>7200000)mozerTrips.delete(id);
 for(const p of peers.values()){if(p.state&&t-p.state.at>30000){p.state=null;p.seen.clear();}if(!p.state)continue;total++;const {at,...pub}=p.state;const list=groups.get(pub.room)||[];list.push({pub,encoded:JSON.stringify(pub)});groups.set(pub.room,list);}
 for(const p of peers.values()){if(!p.state)continue;const next=new Map(),changed=[];
  for(const {pub,encoded} of groups.get(p.state.room)||[]){if(!roomVisible(p.state,pub))continue;next.set(pub.id,encoded);if(p.seen.get(pub.id)!==encoded)changed.push(pub);}
  const removed=[...p.seen.keys()].filter(id=>!next.has(id));
  if(!changed.length&&!removed.length&&p.lastCount===total&&t-p.lastWorld<1000)continue;
  if(send(p.ws,{type:'world',online:total,players:changed,removed})){p.seen=next;p.lastWorld=t;p.lastCount=total;}
 }
},150).unref();
setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue;}ws.alive=false;ws.ping();}for(const [k,b]of buckets)if(b.until<now())buckets.delete(k);for(const [key,request] of assists)if(now()-request.at>150000)assists.delete(key);run('DELETE FROM sessions WHERE expires<?',now());run('DELETE FROM transfers WHERE expires<?',now());},30000).unref();
const port=Number(process.env.PORT||5191);server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Guarapari Pixel multiplayer listening',port));
function stop(){for(const ws of wss.clients)ws.close(1001,'reiniciando');server.close(()=>{db.close();process.exit(0);});setTimeout(()=>process.exit(0),4000).unref();}process.on('SIGTERM',stop);process.on('SIGINT',stop);
