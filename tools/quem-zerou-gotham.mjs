// Quem zerou o Gothampari, em ordem? Só LÊ o banco do multiplayer (não altera nada).
// Uso no servidor:  sudo node /srv/apps/guaraparipixel/tools/quem-zerou-gotham.mjs
// A ordem é a hora em que o SERVIDOR recebeu o save com o jogo zerado (tabela conquistas, evento 'gothampari').
// Os avisos (⚠️) são pra conferir antes de pagar o prêmio: o cliente ainda é quem diz que zerou.
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.argv[2] || '/srv/guaraparipixel-online/data/city.sqlite', { readOnly: true });
const ABRE = Date.parse(process.env.GOTHAM_ABRE || '2026-12-03T19:00:00-03:00');
const hora = ms => ms ? new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '-';
const mmss = ms => { const s = Math.round((ms || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const tem = n => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(n);
const temScores = tem('scores');
const avisosDe = (r, g) => { const av = [];
  if (!r.u) av.push('sem @ (não entrou com o @: não vale o prêmio até entrar)');
  if ((g.tempo || 0) < 240000) av.push('tempo de jogo abaixo de 4 min');
  if (g.inicio && g.inicio < ABRE - 3600000) av.push('começou bem antes de abrir');
  if (g.fim && g.fim < ABRE) av.push('relógio do aparelho diz que terminou ANTES de abrir');
  if (r.created > ABRE) av.push('conta criada depois que abriu');
  return av; };
const gDe = r => { try { return JSON.parse(JSON.parse(r.state || '{}').gp_gotham || '{}'); } catch { return {}; } };
// 1) ordem oficial: tabela conquistas (só existe depois da atualização do servidor)
if (tem('conquistas')) {
  const rows = db.prepare(`SELECT c.seq, c.account, c.observado, h.u, a.state, a.created, a.version${temScores ? ', s.xp' : ''}
    FROM conquistas c JOIN accounts a ON a.id = c.account LEFT JOIN handles h ON h.account = c.account${temScores ? ' LEFT JOIN scores s ON s.account = c.account' : ''}
    WHERE c.evento = 'gothampari' ORDER BY c.observado, c.seq`).all();
  console.log(`
🦇 Zeraram o Gothampari (ordem oficial do servidor): ${rows.length}  (abriu ${hora(ABRE)})
`);
  rows.forEach((r, i) => { const g = gDe(r), av = avisosDe(r, g);
    console.log(`${i + 1}º  ${r.u ? '@' + r.u : '(sem @)'}  ·  servidor viu às ${hora(r.observado)} (+${mmss(r.observado - ABRE)} depois de abrir)`);
    console.log(`    tempo no jogo ${mmss(g.tempo)} · terminou no aparelho ${hora(g.fim)} · conta criada ${hora(r.created)} · ${r.version} salvamentos · XP ${r.xp ?? '-'}`);
    if (av.length) console.log('    ⚠️ ' + av.join(' · ')); });
} else console.log('\n⚠️ Servidor ainda sem a tabela conquistas (não foi atualizado): veja a lista pelos saves abaixo.');
// 2) conferência pelos saves: quem tem o jogo zerado guardado na conta (vale também pra quem zerou antes da atualização)
const salvos = db.prepare("SELECT a.id, a.state, a.created, a.version, a.saved, h.u FROM accounts a LEFT JOIN handles h ON h.account = a.id WHERE a.state LIKE '%gp_gotham%'").all()
  .map(r => ({ ...r, g: gDe(r) })).filter(r => r.g.fase >= 6 && r.g.fim).sort((x, y) => x.g.fim - y.g.fim);
console.log(`
📒 Conferência pelos saves (hora do APARELHO, dá pra falsificar; o último save confirma que chegou): ${salvos.length}
`);
salvos.forEach((r, i) => { const av = avisosDe(r, r.g);
  console.log(`${i + 1}.  ${r.u ? '@' + r.u : '(sem @)'}  ·  terminou no aparelho ${hora(r.g.fim)} · tempo ${mmss(r.g.tempo)} · último save no servidor ${hora(r.saved)} · conta criada ${hora(r.created)}`);
  if (av.length) console.log('    ⚠️ ' + av.join(' · ')); });
db.close();
