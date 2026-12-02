// Garante pelo menos 1 resposta da conta para cada pessoa que comentou nos posts recentes.
// Quem já recebeu qualquer resposta da @guaraparipixel (do robô ou à mão) fica de fora.
//   node bot/src/pendentes.mjs            -> só mostra quem está sem resposta e o que seria respondido
//   node bot/src/pendentes.mjs --aplicar  -> coloca na fila do robô (PARE o robô antes; ele envia no ritmo de sempre)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IG } from './ig.mjs';
import { parseComment } from './parse.mjs';
import { pickReply } from './replies.mjs';
import { BAIRRO, PROF } from '../../site/js/config.js';

const botDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(botDir, '.env');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2]; }
const E = process.env;
const aplicar = process.argv.includes('--aplicar');
const dias = Number((process.argv.find(a => a.startsWith('--dias=')) || '--dias=30').slice(7));
const dbFile = path.resolve(botDir, E.DB_FILE || 'data/db.json');
const d = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
const ig = new IG(fs.readFileSync(path.resolve(botDir, E.TOKEN_FILE || '.token'), 'utf8').trim(), { igUserId: E.IG_USER_ID, version: E.IG_API_VERSION });

const me = await ig.me(); const eu = me.username;
const media = ((await ig.recentMedia(25)).data || []).filter(m => !m.timestamp || Date.now() - Date.parse(m.timestamp) < dias * 864e5);
async function comentarios(id) {
  const out = []; let after = null;
  for (let page = 0; page < 40; page++) {
    const pede = lim => ig.call('GET', `/${id}/comments`, { fields: 'id,text,timestamp,username,replies{username}', limit: lim, ...(after ? { after } : {}) });
    let r; try { r = await pede(50); } catch (e) { if (!/reduce the amount/i.test(e.message)) throw e; r = await pede(15); }
    out.push(...(r.data || [])); after = r.paging?.cursors?.after; if (!r.paging?.next) break;
  }
  return out;
}
const pessoas = new Map(); // @ -> { respondido, ultimo }
for (const md of media) {
  for (const c of await comentarios(md.id)) {
    const u = c.username; if (!u || u === eu) continue;
    const p = pessoas.get(u) || { respondido: false, ultimo: null, n: 0 };
    p.n++;
    if ((c.replies?.data || []).some(r => r.username === eu)) p.respondido = true;
    if (!p.ultimo || String(c.timestamp) > String(p.ultimo.timestamp)) p.ultimo = c;
    pessoas.set(u, p);
  }
}
const naFila = new Set((d.fila || []).map(f => f.u));
const cands = new Map((d.eleicao?.candidatos || []).map(c => [c.num, c]));
const pend = [];
for (const [u, p] of pessoas) {
  if (p.respondido || naFila.has(u)) continue;
  const c = p.ultimo, k = parseComment(c.text, u).kind;
  if (k === 'ofensa') continue;
  const m = d.moradores.find(x => x.u === u), voto = d.eleicao?.votos?.[u];
  let texto;
  if (m && m.s === 'ilha_rasa') texto = pickReply('pendentePreso', { n: m.n });
  else if (m) {
    const prof = (m.pt || PROF[m.p]?.nome || 'morador(a)').replace('(a)', '').replace(/\/.*/, '').replace(/^\p{Lu}(?!\p{Lu})/u, ch => ch.toLowerCase());
    const b = m.b !== 'outros' && BAIRRO[m.b] ? ` em ${BAIRRO[m.b].nome}` : '';
    texto = pickReply(voto ? 'pendenteVotou' : 'pendenteMorador', { n: m.n, p: prof, b, c: cands.get(voto)?.n || '', num: voto || '' });
  } else texto = pickReply('convite', {});
  pend.push({ id: c.id, u, texto, em: Date.now(), pendente: true, morador: !!m, ts: c.timestamp });
}
pend.sort((a, b) => String(b.ts).localeCompare(String(a.ts))); // quem comentou por último recebe primeiro
const resp = [...pessoas.values()].filter(p => p.respondido).length;
console.log(`${media.length} posts · ${pessoas.size} pessoas comentaram · ${resp} já tinham resposta · ${naFila.size} já na fila · ${pend.length} sem resposta`);
console.log(`  sem resposta: ${pend.filter(x => x.morador).length} moradores, ${pend.filter(x => !x.morador).length} ainda não moram (recebem o convite)`);
for (const x of pend.slice(0, 12)) console.log(`  @${x.u}: ${x.texto}`);
if (aplicar) {
  d.fila.push(...pend);
  fs.writeFileSync(dbFile, JSON.stringify(d, null, 1));
  console.log(`${pend.length} respostas na fila. No ritmo atual (até ${E.MAX_REPLIES_PER_HOUR || 60}/h) leva ~${Math.ceil(pend.length / Number(E.MAX_REPLIES_PER_HOUR || 60))} h.`);
}
