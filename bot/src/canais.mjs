// Stories, Reels e DMs do robô. Tudo desligado por padrão: cada parte tem sua chave no bot/.env.
//   PUBLICAR_IG=1  publica de verdade os Stories/Reels que VOCÊ aprovou (sem isso: só mostra no log)
//   DMS=1          lê as DMs e guarda na caixa (bot/data/caixa-dm.json) e envia as respostas que você aprovou
//   DMS_AUTO=1     responde sozinho SÓ o cadastro padrão (NOME + PROFISSÃO, VOTO, código de visual), 1x por pessoa por dia
// Conversa livre nunca é automática: vai pra caixa e só sai com sua aprovação (node bot/src/insta.mjs responder …).
import fs from 'node:fs';
import path from 'node:path';
import { parseComment } from './parse.mjs';

const lerJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const gravarJSON = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o, null, 1)); fs.renameSync(t, f); };
const JANELA = 23.5 * 3600e3; // a Meta só deixa responder DM até 24 h depois da última mensagem da pessoa
// só o que é cadastro mesmo (NOME + PROFISSÃO, VOTO, código de visual) recebe resposta automática; o resto vai pra caixa
const cadastroPadrao = (t, u) => /\bvoto\b/i.test(t) || /\bG(?:P[0-9A-Z]{9}|Q[0-9A-Z]{11}|R[0-9A-Z]{13})\b/.test(t.toUpperCase()) || ['cidadao', 'crime'].includes(parseComment(t, u).kind);
const paraDM = t => t.replace(/\bComenta\b/g, 'Manda').replace(/\bcomenta\b/g, 'manda').replace(/\bcomentário\b/g, 'mensagem');

// não deixa e-mail, telefone, CPF ou chave Pix no log do robô (LGPD)
const esconder = t => String(t || '').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[e-mail]').replace(/\d[\d\s()./-]{6,}\d/g, '[número]');
export function criarCanais({ ig, db, decide, log, botDir, E, dryRun, eu, plantao = null }) {
  const dir = path.join(botDir, 'data');
  const pubDir = path.join(dir, 'publicacoes'), saidaDir = path.join(dir, 'dm-saida');
  const caixaFile = path.join(dir, 'caixa-dm.json');
  const pubAoVivo = !dryRun && E.PUBLICAR_IG === '1' && !E.MOCK_FILE;
  const dmLigado = E.DMS === '1';
  const dmAuto = dmLigado && E.DMS_AUTO === '1';
  const dmAoVivo = !dryRun && dmLigado;
  let publicando = false, dmErroAte = 0;
  const env = () => db.d.dm ||= { vistas: {}, caixa: [], fila: [], auto: {}, enviadas: [] };

  // ---------- Stories e Reels aprovados ----------
  function publicacoes() {
    if (!fs.existsSync(pubDir)) return [];
    return fs.readdirSync(pubDir).map(id => ({ id, f: path.join(pubDir, id, 'item.json') })).filter(x => fs.existsSync(x.f)).map(x => ({ ...lerJSON(x.f, {}), _f: x.f, id: x.id }));
  }
  function salvarItem(it) { const { _f, ...o } = it; gravarJSON(_f, o); }
  async function publicarAprovadas() {
    if (publicando) return;
    const agora = Date.now();
    const it = publicacoes().filter(p => p.status === 'aprovado' && (!p.quando || Date.parse(p.quando) <= agora)).sort((a, b) => Date.parse(a.quando || 0) - Date.parse(b.quando || 0))[0];
    if (!it) return;
    if (!pubAoVivo) {
      log(`[simulação] publicaria ${it.tipo} "${it.id}"${it.legenda ? ' | ' + it.legenda.slice(0, 80) : ''} (ligue PUBLICAR_IG=1 para publicar de verdade)`);
      Object.assign(it, { status: 'simulado', simuladoEm: new Date().toISOString() }); salvarItem(it); return;
    }
    publicando = true;
    Object.assign(it, { status: 'publicando', inicioEm: new Date().toISOString() }); salvarItem(it);
    log(`publicando ${it.tipo} "${it.id}"…`);
    (async () => {
      try {
        const buf = fs.readFileSync(path.join(pubDir, it.id, it.arquivo));
        const r = await ig.publicar({ tipo: it.tipo, buf, legenda: it.legenda, log: s => log(`${it.id}: ${s}`) });
        Object.assign(it, { status: 'publicado', publicadoEm: new Date().toISOString(), ...r }); salvarItem(it);
        log(`PUBLICADO ${it.tipo} "${it.id}" ${r.permalink || r.mediaId}`);
      } catch (e) {
        Object.assign(it, { status: 'erro', erro: e.message, erroEm: new Date().toISOString() }); salvarItem(it);
        log(`falha ao publicar "${it.id}": ${e.message}`);
      } finally { publicando = false; }
    })();
  }

  // ---------- DMs ----------
  async function lerDMs() {
    if (!dmLigado || Date.now() < dmErroAte) return 0;
    const dm = env(), primeira = !dm.iniciado;
    let convs;
    try { convs = (await ig.conversas()).data || []; }
    catch (e) { log('DMs: não consegui ler (', e.message, ') — tento de novo em 15 min'); dmErroAte = Date.now() + 15 * 60e3; return 0; }
    let n = 0;
    for (const cv of convs) {
      const msgs = (cv.messages?.data || []).slice().sort((a, b) => Date.parse(a.created_time) - Date.parse(b.created_time));
      // você respondeu pelo celular? marca as mensagens anteriores à sua última resposta
      const nossa = Math.max(0, ...msgs.filter(m => m.from?.username === eu()).map(m => Date.parse(m.created_time) || 0));
      if (nossa) for (const c of dm.caixa) if (c.conv === cv.id && c.em <= nossa && !c.respondida) c.respondida = 'você respondeu pelo app';
      for (const m of msgs) {
        if (dm.vistas[m.id]) continue;
        dm.vistas[m.id] = Date.now();
        const u = m.from?.username, de = m.from?.id, texto = String(m.message || '').trim();
        if (!u || u === eu()) continue; // mensagens nossas
        n++;
        const em = Date.parse(m.created_time) || Date.now();
        let acao = 'caixa', resp = null;
        const dentro = Date.now() - em < JANELA;
        const jaRespondido = (dm.auto[u] || 0) > Date.now() - 864e5;
        if (!texto) acao = 'midia';
        else if (!primeira && dentro && plantao?.ligado && (resp = plantao.naDM(u, texto, em))) { acao = 'gotham'; dm.fila.push({ para: de, u, texto: resp, gotham: true, em: Date.now() }); }
        else if (!primeira && dmAuto && dentro && !jaRespondido && cadastroPadrao(texto, u)) {
          const d = decide({ id: 'dm_' + m.id, username: u, text: texto });
          if (d?.acao === 'responder') { acao = 'auto'; resp = paraDM(d.texto); dm.auto[u] = Date.now(); dm.fila.push({ para: de, u, texto: resp, auto: true, em: Date.now() }); }
          else if (d?.acao === 'ocultar') acao = 'ofensa';
        } else if (texto) {
          const k = parseComment(texto, u).kind; // só uma dica pra você na caixa (não cadastra nada)
          acao = k === 'ofensa' ? 'ofensa' : k === 'cidadao' || k === 'crime' ? 'caixa (parece cadastro)' : 'caixa';
        }
        dm.caixa.push({ conv: cv.id, de, u, texto: texto.slice(0, 1000), em, acao, resp, antiga: primeira || undefined, respondida: em <= nossa ? 'você respondeu pelo app' : undefined });
        log(`DM @${u}: "${esconder(texto).slice(0, 80)}" -> ${acao}${resp ? ' | ' + resp : ''}`);
      }
    }
    dm.iniciado = true;
    dm.caixa = dm.caixa.slice(-800);
    const ids = Object.entries(dm.vistas); if (ids.length > 6000) dm.vistas = Object.fromEntries(ids.sort((a, b) => b[1] - a[1]).slice(0, 4000));
    gravarJSON(caixaFile, { atualizado: new Date().toISOString(), modo: dmAoVivo ? (dmAuto ? 'ao vivo + cadastro automático' : 'ao vivo (só respostas aprovadas)') : 'simulação', mensagens: dm.caixa });
    return n;
  }

  function ultimaDe(u) { return [...env().caixa].reverse().find(m => m.u === u); }
  async function enviarDMs() {
    if (!dmLigado) return;
    const dm = env();
    // respostas que você aprovou (o insta.mjs grava um arquivo por resposta)
    if (fs.existsSync(saidaDir)) for (const f of fs.readdirSync(saidaDir).filter(f => f.endsWith('.json'))) {
      const o = lerJSON(path.join(saidaDir, f), null); fs.mkdirSync(path.join(saidaDir, 'feitas'), { recursive: true });
      fs.renameSync(path.join(saidaDir, f), path.join(saidaDir, 'feitas', f));
      if (o?.u && o?.texto) dm.fila.push({ u: o.u.replace(/^@/, ''), texto: o.texto, aprovada: true, em: Date.now() });
    }
    const hora = Date.now() - 3600e3; dm.enviadas = (dm.enviadas || []).filter(t => t > hora);
    while (dm.fila.length && dm.enviadas.length < 30) {
      const it = dm.fila[0], ult = ultimaDe(it.u), para = it.para || ult?.de;
      if (!para || !ult || Date.now() - ult.em > JANELA) { log(`DM para @${it.u} não enviada: passou de 24 h desde a última mensagem dela (regra da Meta)`); dm.fila.shift(); continue; }
      try {
        if (!dmAoVivo || (it.auto && !dmAuto)) log(`[simulação] mandaria DM para @${it.u}: ${it.texto}`);
        else { await ig.enviarDM(para, it.texto); log(`DM enviada para @${it.u}${it.auto ? ' (cadastro automático)' : it.gotham ? ' (plantão Gothampari)' : ' (aprovada por você)'}`); }
        ult.respondida = it.texto; dm.fila.shift(); dm.enviadas.push(Date.now()); db.save();
      } catch (e) { log('falha ao mandar DM:', e.message); if (e.status === 400) dm.fila.shift(); return; }
      if (dmAoVivo && !E.MOCK_FILE) await new Promise(r => setTimeout(r, 4000 + Math.random() * 6000));
    }
  }

  const resumo = () => `publicação ${pubAoVivo ? 'AO VIVO' : 'simulação'} · DMs ${!dmLigado ? 'desligadas' : dmAoVivo ? (dmAuto ? 'ao vivo + cadastro automático' : 'ao vivo, só aprovadas') : 'simulação'}`;
  return { publicarAprovadas, lerDMs, enviarDMs, resumo };
}
