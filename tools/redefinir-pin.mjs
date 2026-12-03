// Redefine o PIN de UM @ no banco do multiplayer, depois de confirmar pelo Instagram que é o dono.
// Uso (na VPS, rodando como o usuário do servidor, pra os arquivos do banco não mudarem de dono):
//   sudo -u gp-online node /srv/apps/guaraparipixel/tools/redefinir-pin.mjs <@> --ver        (só mostra a conta, não muda nada)
//   sudo -u gp-online node /srv/apps/guaraparipixel/tools/redefinir-pin.mjs <@> --confirmar  (gera o PIN e aplica)
// O que faz, numa transação só e só nessa conta: troca o PIN (sha256("<@>:<PIN>"), o mesmo do servidor)
// e apaga as sessões dela (quem estava logado precisa entrar de novo). NÃO mexe no progresso (accounts.state)
// nem em outras contas, e não precisa reiniciar o servidor (ele consulta o banco a cada pedido).
// O PIN aparece só neste terminal: não vai pra log nem pra arquivo.
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomInt } from 'node:crypto';

const args = process.argv.slice(2), u = String(args.find(a => !a.startsWith('--')) || '').trim().toLowerCase().replace(/^@/, '');
const dbArq = (args.find(a => a.startsWith('--db=')) || '').slice(5) || '/srv/guaraparipixel-online/data/city.sqlite';
const confirmar = args.includes('--confirmar');
if (!/^[a-z0-9._]{1,30}$/.test(u)) { console.log('uso: redefinir-pin.mjs <@> --ver | --confirmar'); process.exit(1); }
const hash = s => createHash('sha256').update(s).digest('hex');
const hora = ms => ms ? new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '-';
const db = new DatabaseSync(dbArq); db.exec('PRAGMA busy_timeout = 8000');
const h = db.prepare('SELECT u, account, pin, created FROM handles WHERE u = ?').get(u);
if (!h) { console.log(`@${u} não tem conta no jogo (nunca entrou com o @). Nada a fazer.`); process.exit(1); }
const conta = db.prepare('SELECT id, created, version, saved, length(state) AS tam FROM accounts WHERE id = ?').get(h.account);
const sess = db.prepare('SELECT COUNT(*) AS n, MAX(expires) AS ate FROM sessions WHERE account = ?').get(h.account);
console.log(`\n@${u}`);
console.log(`  @ ligado à conta em ${hora(h.created)} · conta criada ${hora(conta?.created)}`);
console.log(`  progresso: ${conta?.version ?? 0} salvamentos · último ${hora(conta?.saved)} · ${conta?.tam ?? 0} bytes (não será alterado)`);
console.log(`  PIN atual: ${h.pin ? 'tem PIN' : 'sem PIN'} · sessões abertas: ${sess.n}`);
if (!confirmar) { console.log('\n(só consulta; pra aplicar rode de novo com --confirmar)\n'); process.exit(0); }

let pin; do { pin = String(randomInt(0, 10000)).padStart(4, '0'); } while (/^(\d)\1{3}$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin));
const estadoAntes = db.prepare('SELECT state FROM accounts WHERE id = ?').get(h.account)?.state;
db.exec('BEGIN IMMEDIATE');
try {
  const a = db.prepare('UPDATE handles SET pin = ? WHERE u = ? AND account = ?').run(hash(u + ':' + pin), u, h.account);
  if (a.changes !== 1) throw new Error('esperava mudar 1 linha em handles, mudou ' + a.changes);
  const s = db.prepare('DELETE FROM sessions WHERE account = ?').run(h.account);
  const estadoDepois = db.prepare('SELECT state FROM accounts WHERE id = ?').get(h.account)?.state;
  if (estadoDepois !== estadoAntes) throw new Error('o progresso mudou durante a operação; nada foi aplicado');
  db.exec('COMMIT');
  console.log(`\n✅ PIN redefinido e ${s.changes} sessão(ões) encerrada(s). Progresso intacto. Nenhuma outra conta foi tocada.`);
  console.log('\n  ┌────────────────────────┐');
  console.log(`  │  PIN TEMPORÁRIO: ${pin}  │`);
  console.log('  └────────────────────────┘');
  console.log(`\nPasse o PIN só pra @${u} (pelo direct). No jogo: Conta → Entrar com @ → @${u} + PIN. Depois dá pra trocar o PIN no menu Conta.\n`);
} catch (e) { db.exec('ROLLBACK'); console.log('\n❌ Nada foi alterado:', e.message); process.exit(1); }
db.close();
