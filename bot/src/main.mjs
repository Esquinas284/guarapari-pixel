// Robô do cartório de Guarapari Pixel.
// Lê comentários dos posts recentes (API oficial), cadastra moradores, responde e atualiza o site.
// Uso: node bot/src/main.mjs            (lê bot/.env)
//      MOCK_FILE=bot/test/comentarios.json ONCE=1 node bot/src/main.mjs   (simulação local)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IG, MockIG } from './ig.mjs';
import { parseComment, norm } from './parse.mjs';
import { pickReply } from './replies.mjs';
import { DB, exportSite } from './db.mjs';
import { criarPublicador } from './publicar.mjs';
import { criarCanais } from './canais.mjs';
import { criarPlantao } from './gotham.mjs';
import { lerCodigo } from '../../site/js/boneco.js';
import { PROF, BAIRRO } from '../../site/js/config.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const botDir = path.resolve(here, '..');
// .env simples (CHAVE=valor)
const envFile = path.join(botDir, '.env');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2]; }
const E = process.env;
const CFG = {
  dryRun: E.DRY_RUN !== '0',                       // padrão: NÃO responde de verdade (só mostra no log)
  pollS: Number(E.POLL_SECONDS || 60),
  maxPerHour: Number(E.MAX_REPLIES_PER_HOUR || 60),
  minGapS: Number(E.MIN_GAP_SECONDS || 12),
  maxAgeDays: Number(E.MAX_POST_AGE_DAYS || 7),
  launch: E.LANCAMENTO || '2026-12-01',
  dbFile: path.resolve(botDir, E.DB_FILE || 'data/db.json'),
  siteData: path.resolve(botDir, E.SITE_DATA || 'out/cidade.json'),
  tokenFile: path.resolve(botDir, E.TOKEN_FILE || '.token'),
  once: E.ONCE === '1',
};
const logFile = path.join(botDir, 'logs/bot.log');
let publicar = null; // definido abaixo, depois do log
fs.mkdirSync(path.dirname(logFile), { recursive: true });
const log = (...a) => { const s = `[${new Date().toISOString()}] ${a.join(' ')}`; console.log(s); fs.appendFileSync(logFile, s + '\n'); };

if (E.PUBLICAR_GIT === '1') publicar = criarPublicador({ repoDir: path.resolve(botDir, '..'), arquivo: CFG.siteData, intervaloS: Number(E.PUBLICAR_INTERVALO_S || 90), log });
const ig = E.MOCK_FILE ? new MockIG(path.resolve(E.MOCK_FILE), fs) : new IG(fs.existsSync(CFG.tokenFile) ? fs.readFileSync(CFG.tokenFile, 'utf8').trim() : E.IG_TOKEN, { igUserId: E.IG_USER_ID, version: E.IG_API_VERSION, pageId: E.FB_PAGE_ID });
if (!E.MOCK_FILE && !ig.token) {
  // sem token ainda: espera quieto e tenta de novo depois (o serviço reinicia sozinho)
  log('aguardando token: cole o token da Meta em bot/.token (verifico de novo em 5 min)');
  await new Promise(r => setTimeout(r, 300e3)); process.exit(0);
}
const db = new DB(CFG.dbFile);
db.d.fila ||= []; db.d.enviadas ||= [];
let myUser = null;

const diaAtual = () => Math.max(1, Math.floor((Date.now() - new Date(CFG.launch + 'T00:00:00-03:00').getTime()) / 864e5) + 1);

function decide(c) {
  const u = c.username || c.from?.username;
  if (!u) return null;
  // "VISUAL GPXXXXXXXXX": o visual que a pessoa montou no site (só vale pro próprio @, por isso vem pelo comentário)
  // ELEIÇÃO: "VOTO 10" ou "voto Godzilla" (1 voto por @, o primeiro vale)
  const el = db.d.eleicao;
  if (el && el.aberta && Date.now() < Date.parse(el.fecha) && /\bvoto\b|\bvoto\s*n[º°o]?\b/i.test(c.text || '')) {
    const t = norm(c.text || ''), num = (t.match(/\b(\d{2})\b/) || [])[1];
    const cand = el.candidatos.find(x => String(x.num) === num) || el.candidatos.find(x => t.includes(norm(x.n)) || t.includes(norm(x.u)));
    if (!cand) return { acao: 'responder', texto: pickReply('votoInvalido', { lista: el.candidatos.map(x => `${x.num} ${x.n}`).join(' · ') }) };
    el.votos ||= {};
    if (el.votos[u]) return { acao: 'nada' };
    const eleitor = db.byUser(u); // só morador vota (e preso não vota)
    if (!eleitor) return { acao: 'responder', texto: pickReply('votoSemCasa', {}) };
    if (eleitor.s === 'ilha_rasa') return { acao: 'responder', texto: pickReply('votoPreso', { n: eleitor.n }) };
    el.votos[u] = cand.num; log(`voto @${u}: ${cand.num} ${cand.n}`);
    return { acao: 'responder', texto: pickReply('voto', { c: cand.n, num: cand.num }) };
  }
  const cod = String(c.text || '').toUpperCase().match(/\bG(?:P[0-9A-Z]{9}|Q[0-9A-Z]{11}|R[0-9A-Z]{13})\b/);
  if (cod && lerCodigo(cod[0])) {
    const m = db.byUser(u);
    if (!m) return { acao: 'responder', texto: pickReply('visualSemCasa', {}) };
    m.v = cod[0]; m.vEm = new Date().toISOString();
    log(`visual novo @${u}: ${cod[0]}`);
    return { acao: 'responder', texto: pickReply('visual', { n: m.n }) };
  }
  const p = parseComment(c.text, c.username);
  if (p.kind === 'ignorar') return { acao: 'nada' };
  if (p.kind === 'ofensa') return { acao: 'ocultar' };
  if (p.kind === 'convite') {
    if (db.byUser(u) || db.d.convidados[u]) return { acao: 'nada' };
    db.d.convidados[u] = Date.now();
    return { acao: 'responder', texto: pickReply('convite', {}) };
  }
  if (p.kind === 'crime') {
    const { m, novo } = db.upsert(u, { n: p.nome, p: 'pescador', pt: 'Preso(a)', b: 'outros', s: 'ilha_rasa' }, diaAtual());
    return novo ? { acao: 'responder', texto: pickReply('crime', { n: m.n }) } : { acao: 'nada' };
  }
  // cidadão
  const prof = PROF[p.profId] || PROF['faz-tudo'];
  const pt = p.profTexto || null; // do jeito que a pessoa escreveu (respeita o gênero)
  // já mora aqui: comentário novo com o MESMO nome é correção (troca profissão/bairro); outro nome = campanha, recado, amigo… ignora
  const ex = db.byUser(u);
  if (ex) {
    const nomeDoArroba = norm(ex.n) === norm(u.replace(/[._\d]+/g, ' '));
    const mesmoNome = norm(p.nome).split(' ')[0] === norm(ex.n).split(' ')[0];
    if (!mesmoNome && !nomeDoArroba) return { acao: 'nada' };
    if (ex.corrigidoEm && Date.now() - Date.parse(ex.corrigidoEm) < 7 * 864e5) return { acao: 'nada' }; // 1 correção por semana
    const mud = {};
    if (nomeDoArroba && !mesmoNome) mud.n = p.nome;
    if (pt && norm(pt) !== norm(ex.pt || '')) { mud.pt = pt; mud.p = p.profId; }
    if (!p.sorteado && p.bairroId && p.bairroId !== ex.b) { mud.b = p.bairroId; mud.bt = p.bairroTexto; }
    if (!Object.keys(mud).length) return { acao: 'nada' };
    if (ex.s === 'ilha_rasa' && !mud.pt) return { acao: 'nada' };
    Object.assign(ex, mud, { s: 'ativo', atualizadoEm: new Date().toISOString(), corrigidoEm: new Date().toISOString() });
    log(`correção @${u}: ${JSON.stringify(mud)}`);
  }
  const { m, novo, atualizado: at0 } = ex ? { m: ex, novo: false, atualizado: true } : db.upsert(u, { n: p.nome, p: p.profId, pt, b: p.bairroId, bt: p.bairroTexto, s: 'ativo' }, diaAtual());
  const atualizado = at0;
  const nomeProf = (m.pt || prof.nome).replace('(a)', '').replace(/\/.*/, '');
  const bTxt = m.b !== 'outros' ? ` em ${BAIRRO[m.b]?.nome}${novo && p.sorteado ? ' (bairro sorteado 🎲)' : ''}` : '';
  const k = db.d.moradores.filter(x => x.s === 'ativo').indexOf(m) + 1; // nº entre os moradores ativos
  const vars = { n: m.n, p: nomeProf.replace(/^\p{Lu}(?!\p{Lu})/u, c => c.toLowerCase()), b: bTxt, k, b0: m.bt, c: db.d.moradores.filter(x => x.p === 'advogado').length };
  if (novo) {
    const kind = p.piada ? (k <= 20 ? 'piadaFundador' : 'piada') : k <= 20 ? 'fundador' : (m.b === 'outros' && m.bt) ? 'fora' : (m.p === 'advogado' && vars.c >= 3) ? 'advogado' : 'morador';
    return { acao: 'responder', texto: pickReply(kind, vars) };
  }
  if (atualizado) return { acao: 'responder', texto: pickReply('atualizado', vars) };
  return { acao: 'nada' };
}

async function coletar() {
  const me = await ig.me();
  myUser = me.username; db.d.seguidores = me.followers_count ?? db.d.seguidores;
  const media = (await ig.recentMedia(8)).data || [];
  const limite = Date.now() - CFG.maxAgeDays * 864e5;
  let novos = 0;
  // 1ª vez: cadastra quem já comentou, mas NÃO responde (você já respondeu esses à mão)
  const primeira = Object.keys(db.d.processados).length === 0 && E.RESPONDER_ANTIGOS !== '1';
  for (const md of media) {
    if (md.timestamp && new Date(md.timestamp).getTime() < limite) continue;
    const cs = (await ig.comments(md.id)).sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
    for (const c of cs) {
      if (db.wasProcessed(c.id)) continue;
      if ((c.username || c.from?.username) === myUser) { db.markProcessed(c.id, 'proprio'); continue; }
      const d = decide(c);
      db.markProcessed(c.id, d?.acao || 'nada'); novos++;
      if (d?.acao === 'responder' && !primeira) { // comentário novo fura a fila das respostas antigas pendentes
        const item = { id: c.id, u: c.username, texto: d.texto, em: Date.now() }, k = db.d.fila.findIndex(f => f.pendente);
        if (k < 0) db.d.fila.push(item); else db.d.fila.splice(k, 0, item);
        db.d.fila = db.d.fila.filter(f => !(f.pendente && f.u === c.username)); // já vai receber resposta agora
      }
      if (d?.acao === 'ocultar') db.d.fila.push({ id: c.id, u: c.username, ocultar: true, em: Date.now() });
      else if (d?.acao !== 'responder' && !primeira) { const t = plantao.noComentario(c.username, String(c.text || '')); if (t) { db.d.fila.unshift({ id: c.id, u: c.username, texto: t, em: Date.now() }); log(`GOTHAM comentário @${c.username} -> ${t}`); } }
      log(`comentário @${c.username}: "${String(c.text).slice(0, 80)}" -> ${d?.acao}${d?.texto ? ' | ' + d.texto : ''}`);
    }
  }
  return novos;
}

async function enviar() {
  const hora = Date.now() - 3600e3;
  db.d.enviadas = db.d.enviadas.filter(t => t > hora);
  while (db.d.fila.length && db.d.enviadas.length < CFG.maxPerHour) {
    if (fs.existsSync(path.join(botDir, 'PAUSE'))) { log('PAUSADO (apague bot/PAUSE para voltar)'); return; }
    const item = db.d.fila[0];
    try {
      if (CFG.dryRun) log(`[simulação] ${item.ocultar ? 'ocultaria' : 'responderia'} ${item.id}${item.texto ? ': ' + item.texto : ''}`);
      else if (item.ocultar) { await ig.hide(item.id); log(`ocultou ${item.id}`); }
      else { await ig.reply(item.id, item.texto); log(`respondeu @${item.u || '?'} (${item.id})`); }
      db.d.fila.shift(); db.d.enviadas.push(Date.now()); db.save();
    } catch (e) {
      log('falha ao enviar:', e.message);
      if (e.status === 400) db.d.fila.shift(); // comentário apagado etc.: desiste deste
      return;
    }
    if (!CFG.dryRun && !E.MOCK_FILE) await new Promise(r => setTimeout(r, (CFG.minGapS + Math.random() * CFG.minGapS) * 1000));
  }
}

const plantao = criarPlantao({ db, log, E, botDir });
const canais = criarCanais({ ig, db, decide, log, botDir, E, dryRun: CFG.dryRun, eu: () => myUser, plantao });

async function renovarToken() {
  if (E.MOCK_FILE) return;
  const last = db.d.tokenRenovadoEm || 0;
  if (Date.now() - last < 20 * 864e5) return;
  const r = await ig.refresh();
  if (r.access_token) { fs.writeFileSync(CFG.tokenFile, r.access_token, { mode: 0o600 }); db.d.tokenRenovadoEm = Date.now(); log('token renovado'); }
}

async function ciclo() {
  try {
    if (fs.existsSync(path.join(botDir, 'PAUSE'))) { log('PAUSADO'); return; }
    await renovarToken();
    const n = await coletar();
    db.save();
    await enviar();
    const dms = await canais.lerDMs(); if (dms) db.save();
    await canais.enviarDMs();
    await plantao.tique(it => { (db.d.dm ||= { vistas: {}, caixa: [], fila: [], auto: {}, enviadas: [] }).fila.push(it); db.save(); });
    await canais.publicarAprovadas();
    exportSite(db, CFG.siteData, diaAtual());
    if (publicar) publicar(`${db.d.moradores.length} moradores${n ? `, +${n} comentário(s)` : ''}`);
    if (n) log(`ciclo: ${n} comentário(s) novo(s) · ${db.d.moradores.length} moradores · ${db.d.seguidores} seguidores · fila ${db.d.fila.length}`);
  } catch (e) { log('erro no ciclo:', e.message); }
}

log(`robô iniciado (${CFG.dryRun ? 'SIMULAÇÃO: não responde de verdade' : 'AO VIVO'}) a cada ${CFG.pollS}s · ${canais.resumo()}${plantao.ligado ? ' · plantão Gothampari LIGADO' : ''}`);
await ciclo();
if (!CFG.once) setInterval(ciclo, CFG.pollS * 1000);
