// Quem achou o tesouro de 1677? Só LÊ o banco do multiplayer (não altera nada).
// Uso no servidor:  sudo node tools/quem-achou-tesouro.mjs /srv/guaraparipixel-online/data/city.sqlite
// O banco não guarda a hora exata da descoberta: o relatório mostra todas as pistas que existem por conta.
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.argv[2] || '/srv/guaraparipixel-online/data/city.sqlite', { readOnly: true });
const tem = t => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t);
const J = (s, k, d = null) => { try { const v = s[k]; return v == null ? d : JSON.parse(v); } catch { return s[k] ?? d; } };
const hora = ms => ms ? new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '-';
const handles = tem('handles') ? new Map(db.prepare('SELECT account, u FROM handles').all().map(r => [r.account, r.u])) : new Map();
const ledger = tem('conquistas') ? new Map(db.prepare("SELECT account, observado, origem FROM conquistas WHERE evento='tesouro-1677'").all().map(r => [r.account, r])) : new Map();
const scores = tem('scores') ? new Map(db.prepare('SELECT account, name, xp, updated FROM scores').all().map(r => [r.account, r])) : new Map();
const out = [];
for (const a of db.prepare('SELECT id, state, created, saved, version FROM accounts').all()) {
  let s = {}; try { s = JSON.parse(a.state || '{}'); } catch {}
  const achou = J(s, 'gp_tesouro') === true || s.gp_tesouro === 'true';
  const q = J(s, 'gp_quests', {}) || {}, feitas = q.feitas || [];
  const fezQuest2 = feitas.includes('tesouro-2'), buracos = J(s, 'gp_buracos', []) || [];
  if (!achou && !fezQuest2 && !ledger.has(a.id)) continue;
  const sc = scores.get(a.id), eu = J(s, 'gp_eu', {}) || {};
  out.push({
    arroba: handles.get(a.id) ? '@' + handles.get(a.id) : null, nome: sc?.name || eu.nome || eu.u || null,
    contaCriada: hora(a.created), ultimoSalvamento: hora(a.saved), salvamentos: a.version,
    caminho: fezQuest2 ? 'caçada nova (quest com pistas)' : buracos.length ? 'caçada nova (sem fechar a quest)' : 'mapa achado cavando (jeito antigo)',
    buracosDoMapa: buracos.join(', ') || '-', questsFeitas: feitas.length, titulos: (J(s, 'gp_titulos', {})?.tem || []).join(', ') || '-',
    xp: sc?.xp ?? J(s, 'gp_xp', 0), registroNoHall: ledger.get(a.id) ? `${ledger.get(a.id).origem} ${hora(ledger.get(a.id).observado)}` : '-',
    _criada: a.created || 0,
  });
}
out.sort((x, y) => x._criada - y._criada);
console.log(`\n💰 Contas que acharam o tesouro de 1677: ${out.length}\n(ordem: conta mais antiga primeiro. O banco NÃO tem a hora exata da descoberta)\n`);
for (const r of out) { delete r._criada; console.log(JSON.stringify(r, null, 1), '\n'); }
if (tem('chat')) { const ms = db.prepare("SELECT nome, texto, at FROM chat WHERE apagada=0 AND (texto LIKE '%tesour%' OR texto LIKE '%baú%' OR texto LIKE '%bau%' OR texto LIKE '%achei%' OR texto LIKE '%1677%') ORDER BY at").all();
  console.log(`💬 Mensagens do chat sobre o tesouro: ${ms.length}`); for (const m of ms) console.log(`  ${hora(m.at)} ${m.nome}: ${m.texto}`); }
db.close();
