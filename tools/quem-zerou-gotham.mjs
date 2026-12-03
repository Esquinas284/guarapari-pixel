// Quem zerou o Gothampari, em ordem? Só LÊ o banco do multiplayer (não altera nada).
// Uso no servidor:  sudo node /srv/apps/guaraparipixel/tools/quem-zerou-gotham.mjs
// A ordem é a hora em que o SERVIDOR recebeu o save com o jogo zerado (tabela conquistas, evento 'gothampari').
// Os avisos (⚠️) são pra conferir antes de pagar o prêmio: o cliente ainda é quem diz que zerou.
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.argv[2] || '/srv/guaraparipixel-online/data/city.sqlite', { readOnly: true });
const ABRE = Date.parse(process.env.GOTHAM_ABRE || '2026-12-03T19:00:00-03:00');
const hora = ms => ms ? new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '-';
const mmss = ms => { const s = Math.round((ms || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const rows = db.prepare(`SELECT c.seq, c.account, c.observado, h.u, a.state, a.created, a.version, s.xp
  FROM conquistas c JOIN accounts a ON a.id = c.account LEFT JOIN handles h ON h.account = c.account LEFT JOIN scores s ON s.account = c.account
  WHERE c.evento = 'gothampari' ORDER BY c.observado, c.seq`).all();
console.log(`\n🦇 Zeraram o Gothampari: ${rows.length}  (abriu ${hora(ABRE)})\n`);
rows.forEach((r, i) => {
  let st = {}, g = {}; try { st = JSON.parse(r.state || '{}'); g = JSON.parse(st.gp_gotham || '{}'); } catch {}
  const avisos = [];
  if (!r.u) avisos.push('sem @ (não entrou com o @: não vale o prêmio até entrar)');
  if ((g.tempo || 0) < 240000) avisos.push('tempo de jogo abaixo de 4 min');
  if (g.inicio && g.inicio < ABRE - 3600000) avisos.push('começou bem antes de abrir');
  if (r.created > ABRE) avisos.push('conta criada depois que abriu');
  console.log(`${i + 1}º  ${r.u ? '@' + r.u : '(sem @)'}  ·  servidor viu às ${hora(r.observado)} (+${mmss(r.observado - ABRE)} depois de abrir)`);
  console.log(`    tempo no jogo ${mmss(g.tempo)} · terminou no aparelho ${hora(g.fim)} · conta criada ${hora(r.created)} · ${r.version} salvamentos · XP ${r.xp ?? '-'}`);
  if (avisos.length) console.log('    ⚠️ ' + avisos.join(' · '));
});
db.close();
