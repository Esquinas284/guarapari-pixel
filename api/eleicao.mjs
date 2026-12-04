// Eleição fictícia: a conta e a janela são verificadas no servidor.
const defaults = {
  inscricoesAbrem: '2026-12-05T03:00:00Z',
  inscricoesFecham: '2026-12-08T03:00:00Z',
  votacaoAbre: '2026-12-11T03:00:00Z',
  votacaoFecha: '2026-12-13T03:00:00Z',
};
const config = Object.fromEntries(Object.entries(defaults).map(([key, value]) => {
  const env = 'ELEICAO_' + key.replace(/[A-Z]/g, c => '_' + c).toUpperCase();
  const raw = process.env[env] || value;
  const time = Date.parse(raw);
  if (!Number.isFinite(time)) throw new Error(`${env} inválida`);
  return [key, time];
}));
if (!(config.inscricoesAbrem < config.inscricoesFecham && config.inscricoesFecham <= config.votacaoAbre && config.votacaoAbre < config.votacaoFecha)) throw new Error('Calendário da eleição inválido');
const finalists = (process.env.ELEICAO_FINALISTAS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const prohibited = /\b(?:https?:|www\.|instagram|tiktok|whatsapp|pix|bolsonaro|lula|pt|pl|mdb|psol|prefeitura|governo|nike|adidas|coca.?cola|merda|porra|caralho|puta|fdp|idiota|racist\w*)\b/i;
export function initEleicao(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS eleicao_candidatos(account TEXT PRIMARY KEY REFERENCES accounts(id), nome TEXT NOT NULL, promessa TEXT NOT NULL, criado INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS eleicao_votos(account TEXT PRIMARY KEY REFERENCES accounts(id), candidato TEXT NOT NULL REFERENCES eleicao_candidatos(account), criado INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS eleicao_votos_candidato ON eleicao_votos(candidato);`);
}
function all(db) { return db.prepare(`SELECT c.account id,h.u,c.nome,c.promessa,c.criado,COUNT(v.account) votos FROM eleicao_candidatos c LEFT JOIN handles h ON h.account=c.account LEFT JOIN eleicao_votos v ON v.candidato=c.account GROUP BY c.account ORDER BY c.criado,c.account`).all(); }
function ballot(rows) {
  if (rows.length <= 12) return rows;
  if (finalists.length !== 12) return null;
  const chosen = finalists.map(id => rows.find(r => r.id === id || r.u === id)).filter(Boolean);
  return chosen.length === 12 && new Set(chosen.map(r => r.id)).size === 12 ? chosen : null;
}
export function resumoEleicao(db, account = null, time = Date.now()) {
  const rows = all(db), eligible = ballot(rows), votes = db.prepare('SELECT COUNT(*) n FROM eleicao_votos').get().n;
  const encerrada = time >= config.votacaoFecha;
  const candidates = (eligible || rows).map(({id,u,nome,promessa,votos}) => ({id,u,nome,promessa,votos,finalista:!!eligible?.some(r => r.id===id)}));
  const order = [...(eligible || [])].sort((a,b) => b.votos-a.votos || a.criado-b.criado || a.id.localeCompare(b.id));
  return {calendario:config,inscricoesAbertas:time>=config.inscricoesAbrem&&time<config.inscricoesFecham,urnaAberta:time>=config.votacaoAbre&&time<config.votacaoFecha&&!!eligible,apuracaoPendente:rows.length>12&&!eligible,encerrada,total:votes,candidatos:candidates,vencedor:encerrada&&votes>0&&eligible?{id:order[0].id,nome:order[0].nome,promessa:order[0].promessa,votos:order[0].votos}:null,voce:account?{candidato:!!rows.find(r=>r.id===account),votou:!!db.prepare('SELECT 1 FROM eleicao_votos WHERE account=?').get(account)}:null};
}
export function candidatar(db, account, body, time = Date.now()) {
  if (time < config.inscricoesAbrem || time >= config.inscricoesFecham) return {status:403,erro:'Inscrições fechadas'};
  if (db.prepare('SELECT 1 FROM eleicao_candidatos WHERE account=?').get(account)) return {status:409,erro:'Você já se candidatou'};
  const nome = typeof body.nome === 'string' ? body.nome.normalize('NFC').trim().replace(/\s+/g,' ') : '';
  const promessa = typeof body.promessa === 'string' ? body.promessa.normalize('NFC').trim().replace(/\s+/g,' ') : '';
  if ([...nome].length<2 || [...nome].length>32 || !/^[\p{L}\p{N} .'-]+$/u.test(nome)) return {status:400,erro:'Nome: 2 a 32 letras, sem símbolos'};
  if (!promessa || [...promessa].length>80 || /[<>\u0000-\u001f]/.test(promessa) || prohibited.test(nome+' '+promessa)) return {status:400,erro:'Promessa: até 80 caracteres, sem ofensa, política real, marcas ou links'};
  db.prepare('INSERT INTO eleicao_candidatos(account,nome,promessa,criado) VALUES(?,?,?,?)').run(account,nome,promessa,time);
  return {status:201,ok:true};
}
export function votar(db, account, candidate, time = Date.now()) {
  if (time < config.votacaoAbre || time >= config.votacaoFecha) return {status:403,erro:'Urna fechada'};
  const rows=all(db), eligible=ballot(rows);
  if (!eligible) return {status:503,erro:'Finalistas ainda não definidos'};
  if (typeof candidate !== 'string' || !eligible.some(c=>c.id===candidate)) return {status:400,erro:'Candidato inválido'};
  if (db.prepare('SELECT 1 FROM eleicao_votos WHERE account=?').get(account)) return {status:409,erro:'Seu voto já foi registrado e não pode ser alterado'};
  db.prepare('INSERT INTO eleicao_votos(account,candidato,criado) VALUES(?,?,?)').run(account,candidate,time);
  return {status:201,ok:true};
}
